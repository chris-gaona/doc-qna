// Reads a file and returns its text, one entry per page.
// PDFs yield real page numbers, which we store with each chunk for citations.
// Plain text and Markdown have no pages, so they come back as a single entry with page null.

import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";

export interface PageText {
  page: number | null; // 1-based for PDFs, null for files without pages
  text: string;
}

export async function extractPages(path: string): Promise<PageText[]> {
  const buffer = await readFile(path);

  if (extname(path).toLowerCase() === ".pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: false });
    return text.map((pageText, i) => ({ page: i + 1, text: pageText }));
  }

  return [{ page: null, text: buffer.toString("utf8") }];
}
