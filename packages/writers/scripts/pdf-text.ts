// Extracts the text of a PDF, page by page, with pdf.js. Used by the PDF tests (copied text, search, screen readers).
// Run: node packages/writers/scripts/pdf-text.ts <file.pdf>
import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function pdfText(data: Uint8Array): Promise<string[]> {
  const doc = await getDocument({ data, useSystemFonts: false, verbosity: 0 }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent({ disableNormalization: true });
    pages.push(c.items.map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : '') : '')).join(''));
  }
  await doc.cleanup?.();
  return pages;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pages = await pdfText(new Uint8Array(readFileSync(process.argv[2])));
  pages.forEach((p, i) => console.log(`--- page ${i + 1}\n${p}`));
}
