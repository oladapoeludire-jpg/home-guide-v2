// Writes the five golden plans: packages/core/test/golden/<home>.plan.json, one per sample home in test/homes/.
// Run from the repo root after reviewing a change on purpose: npm run golden
// The golden test compares every run against these files byte for byte, so any change to the engine or the data that
// moves a date, adds a task or changes a status shows up as a diff to review.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { buildPlan, loadData } from '../src/index.ts';

export const HOMES_DIR = new URL('../test/homes/', import.meta.url).pathname;
export const GOLDEN_DIR = new URL('../test/golden/', import.meta.url).pathname;

export function goldenText(file: string, data = loadData()): string {
  const h = JSON.parse(readFileSync(HOMES_DIR + file, 'utf8'));
  return JSON.stringify(buildPlan(h.answers, data, h.as_of), null, 2) + '\n';
}

if (import.meta.main) {
  const data = loadData();
  mkdirSync(GOLDEN_DIR, { recursive: true });
  for (const f of readdirSync(HOMES_DIR).filter((x) => x.endsWith('.json')).sort()) {
    const out = GOLDEN_DIR + f.replace('.json', '.plan.json');
    writeFileSync(out, goldenText(f, data));
    console.log(`wrote ${out}`);
  }
}
