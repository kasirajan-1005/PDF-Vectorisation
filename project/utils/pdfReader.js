// ─────────────────────────────────────────────────────────────────
//  utils/pdfReader.js
//  Reads a PDF file and returns text split by page number.
// ─────────────────────────────────────────────────────────────────

import fs from "fs";
import pdfParse from "pdf-parse/lib/pdf-parse.js"; // ESM-safe import

/**
 * Reads a PDF from disk and extracts text per page.
 *
 * @param {string} filePath - Absolute or relative path to the PDF file.
 * @returns {Promise<Array<{ page: number, text: string }>>}
 *   An array where each item represents one PDF page.
 */
export async function extractPagesFromPDF(filePath) {
  // Make sure the file actually exists before trying to read it
  if (!fs.existsSync(filePath)) {
    throw new Error(`PDF file not found at path: ${filePath}`);
  }

  const dataBuffer = fs.readFileSync(filePath);

  // pdf-parse accepts options; we use a custom pagerender to capture
  // per-page text so we can attach the correct page number to each chunk.
  const pages = [];

  const options = {
    // This callback is called once per page during parsing.
    // `pageData` gives us the raw page content from PDF.js.
    pagerender: async (pageData) => {
      const textContent = await pageData.getTextContent();

      // Join all text items on this page into a single string
      const pageText = textContent.items
        .map((item) => item.str)
        .join(" ")
        .replace(/\s+/g, " ") // collapse multiple spaces
        .trim();

      // pageData.pageNumber is 1-based
      pages.push({
        page: pageData.pageNumber,
        text: pageText,
      });

      return pageText;
    },
  };

  // Run the parser — this triggers our pagerender callback for every page
  await pdfParse(dataBuffer, options);

  // Sort by page number just in case callbacks arrived out of order
  pages.sort((a, b) => a.page - b.page);

  console.log(`📄 Extracted text from ${pages.length} page(s).`);
  return pages;
}
