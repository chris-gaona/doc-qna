// Usage: npm run ingest -- path/to/file.pdf (or .txt / .md)
// Loads .env first (the import order matters: dotenv runs before ./db.js reads the env).
import "dotenv/config";
import { basename } from "node:path";
import { chunkText } from "./chunk.js";
import { embedDocuments } from "./embed.js";
import { extractPages } from "./extract.js";
import { supabase } from "./db.js";

const EMBED_BATCH_SIZE = 32;

async function main(): Promise<void> {
  const path = process.argv[2];
  if (!path) {
    throw new Error("Usage: npm run ingest -- <path-to-file>");
  }

  // Chunk each page separately so every chunk knows which page it came from.
  const pages = await extractPages(path);
  const chunks = pages.flatMap((page) =>
    chunkText(page.text).map((chunk) => ({
      content: chunk.content,
      metadata: page.page === null ? {} : { page: page.page },
    }))
  );
  if (chunks.length === 0) {
    throw new Error(`No text found in ${path}. Scanned PDFs need OCR first.`);
  }

  // Embed in batches to keep each API request small.
  const embeddings: number[][] = [];
  for (let i = 0; i < chunks.length; i += EMBED_BATCH_SIZE) {
    const batch = chunks.slice(i, i + EMBED_BATCH_SIZE).map((c) => c.content);
    embeddings.push(...(await embedDocuments(batch)));
  }

  // One row in documents...
  const { data: document, error: documentError } = await supabase
    .from("documents")
    .insert({ title: basename(path), source: path })
    .select("id")
    .single();
  if (documentError) throw documentError;

  // ...and one row per chunk. chunk_index runs across the whole document.
  // pgvector accepts the "[0.1,0.2,...]" text form.
  const rows = chunks.map((chunk, i) => ({
    document_id: document.id,
    chunk_index: i,
    content: chunk.content,
    embedding: JSON.stringify(embeddings[i]),
    metadata: chunk.metadata,
  }));

  const { error: chunkError } = await supabase.from("chunks").insert(rows);
  if (chunkError) {
    // No transaction over the REST API, so clean up the orphaned document by hand.
    await supabase.from("documents").delete().eq("id", document.id);
    throw chunkError;
  }

  console.log(`Ingested ${basename(path)}: ${pages.length} page(s), ${chunks.length} chunks`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
