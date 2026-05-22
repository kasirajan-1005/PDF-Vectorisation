// ─────────────────────────────────────────────────────────────────
//  utils/chunker.js
//  Splits page text into overlapping chunks for better retrieval.
//
//  Why overlap?
//  If a sentence is cut right at a chunk boundary, important context
//  would be lost. Overlapping a few characters from the previous
//  chunk ensures that boundary sentences are still captured.
// ─────────────────────────────────────────────────────────────────

/**
 * Splits a single page's text into overlapping chunks.
 *
 * @param {string} text       - The raw text for one page.
 * @param {number} pageNum    - The page number (for metadata).
 * @param {number} chunkSize  - Target character length per chunk (default 500).
 * @param {number} overlap    - Characters to repeat from the previous chunk (default 100).
 * @returns {Array<{ text: string, page: number, chunkIndex: number }>}
 */
export function chunkPageText(text, pageNum, chunkSize = 500, overlap = 100) {
  const chunks = [];

  if (!text || text.trim().length === 0) {
    return chunks; // Skip blank pages
  }

  let start = 0;
  let chunkIndex = 0;

  while (start < text.length) {
    // Slice a window of `chunkSize` characters starting at `start`
    const end = Math.min(start + chunkSize, text.length);
    const chunkText = text.slice(start, end).trim();

    if (chunkText.length > 0) {
      chunks.push({
        text: chunkText,
        page: pageNum,
        chunkIndex, // useful for debugging which chunk came first
      });
      chunkIndex++;
    }

    // Move the window forward, but step back by `overlap` characters
    // so the next chunk shares some context with this one
    start += chunkSize - overlap;
  }

  return chunks;
}

/**
 * Processes all pages extracted from a PDF and returns a flat list of chunks.
 *
 * @param {Array<{ page: number, text: string }>} pages
 * @param {number} chunkSize
 * @param {number} overlap
 * @returns {Array<{ text: string, page: number, chunkIndex: number }>}
 */
export function chunkAllPages(pages, chunkSize = 500, overlap = 100) {
  const allChunks = [];

  for (const { page, text } of pages) {
    const pageChunks = chunkPageText(text, page, chunkSize, overlap);
    allChunks.push(...pageChunks);
  }

  console.log(`✂️  Created ${allChunks.length} chunk(s) from ${pages.length} page(s).`);
  return allChunks;
}
