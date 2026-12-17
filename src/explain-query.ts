// Usage: npm run explain -- "your question here" [--k 3]
// Shows what retrieval does for one question: the query vector (a sample of its numbers),
// and the top chunks with their full text, metadata, and similarity score.
import "dotenv/config";
import { supabase } from "./db.js";
import { embedQuery } from "./embed.js";

interface MatchRow {
  document_id: string;
  chunk_index: number;
  content: string;
  metadata: Record<string, unknown>;
  similarity: number;
}

function parseArgs(argv: string[]): { question: string; k: number } {
  let k = 3;
  const words: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--k") {
      k = Number(argv[++i]);
    } else {
      words.push(argv[i]);
    }
  }
  const question = words.join(" ").trim();
  if (!question) throw new Error('Usage: npm run explain -- "your question" [--k 3]');
  if (!Number.isInteger(k) || k < 1) throw new Error("--k must be a positive integer");
  return { question, k };
}

async function main(): Promise<void> {
  const { question, k } = parseArgs(process.argv.slice(2));

  // Step 1: the question becomes a vector.
  const vector = await embedQuery(question);
  console.log(`Question: "${question}"`);
  console.log(`Query vector: ${vector.length} numbers. First 8: [${vector.slice(0, 8).map((n) => n.toFixed(4)).join(", ")}]`);

  // Step 2: the database compares it with every stored chunk vector and sorts by distance.
  const { data, error } = await supabase.rpc("match_chunks", {
    query_embedding: JSON.stringify(vector),
    match_count: k,
    min_similarity: 0.25
  });
  if (error) throw error;

  // Step 3: show the winners in full.
  const rows = (data ?? []) as MatchRow[];
  console.log(`\nTop ${rows.length} chunks (similarity = 1 - cosine distance, higher is closer):\n`);
  rows.forEach((row, i) => {
    const page = row.metadata?.page !== undefined ? `, page ${row.metadata.page}` : "";
    console.log(`#${i + 1}  similarity ${row.similarity.toFixed(4)}  (doc ${row.document_id.slice(0, 8)}, chunk ${row.chunk_index}${page})`);
    console.log("-".repeat(70));
    console.log(row.content);
    console.log("");
  });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
