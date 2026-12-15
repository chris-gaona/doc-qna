// Splits text into overlapping character windows.
// Simple on purpose: it's the baseline we'll compare smarter chunking against.

export interface Chunk {
  index: number;
  content: string;
}

export interface ChunkOptions {
  size?: number; // characters per chunk
  overlap?: number; // characters shared with the previous chunk
}

export function chunkText(text: string, options: ChunkOptions = {}): Chunk[] {
  const size = options.size ?? 1000;
  const overlap = options.overlap ?? 150;
  if (overlap >= size) {
    throw new Error("overlap must be smaller than size");
  }

  const clean = text.replace(/\r\n/g, "\n").trim();
  const pieces: string[] = [];

  let start = 0;
  while (start < clean.length) {
    const end = Math.min(start + size, clean.length);
    const piece = clean.slice(start, end).trim();
    if (piece.length > 0) pieces.push(piece);
    if (end === clean.length) break;
    start = end - overlap;
  }

  return pieces.map((content, index) => ({ index, content }));
}
