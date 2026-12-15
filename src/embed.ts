// Calls the Voyage AI embeddings API.
// Documents and queries use different input_type values, which tells the model how to embed each side.

import { requireEnv } from "./config.js";

const VOYAGE_URL = "https://api.voyageai.com/v1/embeddings";

export const EMBEDDING_MODEL = "voyage-3";
// Must match the vector(1024) column in the migration.
export const EMBEDDING_DIMENSIONS = 1024;

export type InputType = "document" | "query";

interface VoyageResponse {
  data: { embedding: number[]; index: number }[];
}

export async function embedTexts(texts: string[], inputType: InputType): Promise<number[][]> {
  const response = await fetch(VOYAGE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireEnv("VOYAGE_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: texts,
      model: EMBEDDING_MODEL,
      input_type: inputType,
    }),
  });

  if (!response.ok) {
    throw new Error(`Voyage API error ${response.status}: ${await response.text()}`);
  }

  const json = (await response.json()) as VoyageResponse;
  // Voyage returns results with an index; sort so output order matches input order.
  const embeddings = json.data
    .sort((a, b) => a.index - b.index)
    .map((item) => item.embedding);

  for (const embedding of embeddings) {
    if (embedding.length !== EMBEDDING_DIMENSIONS) {
      throw new Error(
        `Expected ${EMBEDDING_DIMENSIONS} dimensions, got ${embedding.length}. ` +
          "The vector column in the migration must match the model."
      );
    }
  }

  return embeddings;
}

export function embedDocuments(texts: string[]): Promise<number[][]> {
  return embedTexts(texts, "document");
}

export async function embedQuery(text: string): Promise<number[]> {
  const [embedding] = await embedTexts([text], "query");
  return embedding;
}
