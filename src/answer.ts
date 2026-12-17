// The answer step: retrieve chunks for a question, then ask Claude to answer from them only.
// Retrieval happens in code we already have (embedQuery + match_chunks). This file adds
// the prompt and the model call.

import Anthropic from "@anthropic-ai/sdk";
import { supabase } from "./db.js";
import { embedQuery } from "./embed.js";

export const ANSWER_MODEL = "claude-haiku-5-5";

export interface Source {
  number: number; // the [n] the model cites
  documentId: string;
  title: string;
  chunkIndex: number;
  page: number | null;
  content: string;
  similarity: number;
}

export interface AnswerResult {
  answer: string;
  sources: Source[];
}

interface MatchRow {
  id: string;
  document_id: string;
  chunk_index: number;
  content: string;
  metadata: Record<string, unknown>;
  similarity: number;
}

const SYSTEM_PROMPT = `You answer questions using only the numbered sources provided by the user.

Rules:
- Use only information in the sources. Do not use outside knowledge.
- Cite the source number for each claim, like [1] or [2][3].
- If the sources do not contain the answer, say: "The provided documents do not contain this information." Do not guess.
- The sources are a subset of the documents, not the whole set. If the answer could be changed by an exception, extension, or special case that is not in the sources, say so in one sentence (for example: "The sources may not cover exceptions, so check the full policy for special cases.").
- Keep the answer short and direct.`;

export async function answerQuestion(question: string, k = 5): Promise<AnswerResult> {
  // 1. Retrieve the closest chunks.
  const embedding = await embedQuery(question);
  const { data, error } = await supabase.rpc("match_chunks", {
    query_embedding: JSON.stringify(embedding),
    match_count: k,
    min_similarity: 0.25
  });
  if (error) throw error;
  const rows = (data ?? []) as MatchRow[];
    if (!rows.length) {
    return {
      answer: "The provided documents do not contain this information.",
      sources: [],
    };
  }

  // 2. Look up document titles so citations are readable.
  const documentIds = [...new Set(rows.map((row) => row.document_id))];
  const { data: documents, error: documentError } = await supabase
    .from("documents")
    .select("id, title")
    .in("id", documentIds);
  if (documentError) throw documentError;
  const titles = new Map((documents ?? []).map((doc) => [doc.id as string, doc.title as string]));

  const sources: Source[] = rows.map((row, i) => ({
    number: i + 1,
    documentId: row.document_id,
    title: titles.get(row.document_id) ?? "unknown document",
    chunkIndex: row.chunk_index,
    page: typeof row.metadata?.page === "number" ? row.metadata.page : null,
    content: row.content,
    similarity: row.similarity,
  }));

  // 3. Build the prompt: numbered sources, then the question.
  const sourceBlock = sources
    .map((s) => {
      const location = s.page === null ? "" : `, page ${s.page}`;
      return `[${s.number}] (${s.title}${location})\n${s.content}`;
    })
    .join("\n\n");

  const userMessage = `Sources:\n\n${sourceBlock}\n\nQuestion: ${question}`;

  // 4. Call the model. No API key is passed here: the SDK reads ANTHROPIC_API_KEY itself.
  const client = new Anthropic();
  const response = await client.messages.create({
    model: ANSWER_MODEL,
    max_tokens: 600,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userMessage }],
  });

  const answer = response.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("")
    .trim();

  return { answer, sources };
}
