// Writer 1: the PDF guide (docs/writer-pdf.md). Reads only the plan, plus the notes and links inputs.
export { buildPdfModel, next30, localEvents, taskMeta, type PdfModel, type Notes, type Links, type Block, type Page } from './model.ts';
export { renderPdf, pdfDocument, COLOURS, TEXT_PAIRS } from './render.ts';
export { qrMatrix } from './qr.ts';

import { buildPdfModel, type Links, type Notes } from './model.ts';
import { renderPdf } from './render.ts';
import type { Plan } from '@homeguide/plan';

/** Plan in, PDF bytes out. */
export async function writePdf(plan: Plan, notes: Notes, links: Links | null): Promise<Buffer> {
  return renderPdf(buildPdfModel(plan, notes, links));
}
