// Day 8 - Chunking: split a document into pieces small enough to retrieve precisely,
// large enough to keep their meaning. Sizes are in CHARACTERS here (about 4 chars per token).
export interface Chunk { index: number; text: string }

export function chunkText(text: string, size = 400, overlap = 60): Chunk[] {
  // 1) Natural boundaries first: paragraphs (blank lines), then sentences for very long paragraphs.
  const pieces: string[] = [];
  for (const para of text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)) {
    if (para.length <= size) { pieces.push(para); continue; }
    for (const s of para.split(/(?<=[.!?])\s+/)) {
      for (let i = 0; i < s.length; i += size) pieces.push(s.slice(i, i + size)); // hard-split giant sentences
    }
  }

  // 2) Pack pieces into chunks up to `size`, carrying a little overlap into the next chunk.
  const chunks: string[] = [];
  let cur = "";
  for (const piece of pieces) {
    if (cur && cur.length + piece.length + 2 > size) {
      chunks.push(cur);
      const tail = cur.slice(-overlap);
      cur = tail.slice(tail.indexOf(" ") + 1); // start the overlap on a word boundary
    }
    cur = cur ? `${cur}\n\n${piece}` : piece;
  }
  if (cur.trim()) chunks.push(cur);

  return chunks.map((t, index) => ({ index, text: t.trim() }));
}

// TRY: change size/overlap and print the chunks to see how boundaries move:
//   npx tsx -e "import {chunkText} from './chunker.ts'; import fs from 'node:fs'; console.log(chunkText(fs.readFileSync('docs/leave-policy.md','utf8')))"
