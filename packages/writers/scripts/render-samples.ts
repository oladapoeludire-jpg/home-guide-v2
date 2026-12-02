// Renders sample PDFs from the golden plans, with the draft notes and a test address for the QR codes.
// Run from the repo root: npm run pdf-samples   -> samples/pdf/<home>.pdf
// No buyer PDFs until the site serves the month pages (Dapo 2026-12-02): the QR codes point at a .test address.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPdfModel, renderPdf } from '../src/pdf/index.ts';

const repo = new URL('../../../', import.meta.url).pathname;
const notes = JSON.parse(readFileSync(join(repo, 'data', 'notes.json'), 'utf8'));
const links = { site: 'https://davesaysfixit.test', token: 'sample' };
const homes = process.argv.slice(2).length ? process.argv.slice(2) : ['calgary-house', 'toronto-condo'];
mkdirSync(join(repo, 'samples', 'pdf'), { recursive: true });
for (const home of homes) {
  const plan = JSON.parse(readFileSync(join(repo, 'packages', 'core', 'test', 'golden', `${home}.plan.json`), 'utf8'));
  const t0 = Date.now();
  const pdf = await renderPdf(buildPdfModel(plan, notes, links));
  const out = join(repo, 'samples', 'pdf', `${home}.pdf`);
  writeFileSync(out, pdf);
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  console.log(`${out}: ${(pdf.length / 1e6).toFixed(2)} MB, ${pages} pages, ${Date.now() - t0} ms`);
}
