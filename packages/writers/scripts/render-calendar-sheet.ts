// Renders sample calendar files and workbooks from the golden plans.
// Run from the repo root: npm run calendar-sheet-samples [home ...] -> samples/calendar/<home>.ics, samples/log/<home>-home-maintenance-tracker.xlsx
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeIcs } from '../src/ics/index.ts';
import { writeXlsx } from '../src/sheet/index.ts';

const repo = new URL('../../../', import.meta.url).pathname;
const homes = process.argv.slice(2).length ? process.argv.slice(2) : ['calgary-house'];
mkdirSync(join(repo, 'samples', 'calendar'), { recursive: true });
mkdirSync(join(repo, 'samples', 'log'), { recursive: true });
for (const home of homes) {
  const plan = JSON.parse(readFileSync(join(repo, 'packages', 'core', 'test', 'golden', `${home}.plan.json`), 'utf8'));
  const ics = writeIcs(plan);
  const icsOut = join(repo, 'samples', 'calendar', `${home}.ics`);
  writeFileSync(icsOut, ics);
  const xlsxOut = join(repo, 'samples', 'log', `${home}-home-maintenance-tracker.xlsx`);
  writeFileSync(xlsxOut, await writeXlsx(plan));
  console.log(`${icsOut}: ${(ics.match(/BEGIN:VEVENT/g) ?? []).length} events\n${xlsxOut}`);
}
