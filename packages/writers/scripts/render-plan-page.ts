// Renders sample phone plan pages from the golden plans, opened on each plan's start date, with screenshots at 375 px and
// 1024 px (headless Google Chrome, when it's installed; the HTML is written either way).
// Run from the repo root: npm run plan-page-samples [home ...] -> samples/plan-page/<home>.html, <home>-375.png, <home>-1024.png
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { planPage, type PageLinks } from '../src/page/index.ts';

const repo = new URL('../../../', import.meta.url).pathname;
const notes = JSON.parse(readFileSync(join(repo, 'data', 'notes.json'), 'utf8'));
// All three sample homes by default, so none goes stale.
const homes = process.argv.slice(2).length ? process.argv.slice(2) : ['calgary-house', 'miami-house', 'toronto-condo'];
const site = 'https://davesaysfixit.test';
const links: PageLinks = {
  site, token: 'sample', pdf: `${site}/files/sample/guide.pdf`, ics: `${site}/files/sample/calendar.ics`,
  sheetCopy: 'https://docs.google.com/spreadsheets/d/SAMPLE/copy', xlsx: `${site}/files/sample/home-maintenance-tracker.xlsx`,
  preferences: `${site}/g/sample/email-preferences`,
};
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const out = join(repo, 'samples', 'plan-page');
mkdirSync(out, { recursive: true });
for (const home of homes) {
  const plan = JSON.parse(readFileSync(join(repo, 'packages', 'core', 'test', 'golden', `${home}.plan.json`), 'utf8'));
  const html = planPage(plan, notes, links, { today: plan.meta.as_of });
  const file = join(out, `${home}.html`);
  writeFileSync(file, html);
  console.log(`${file}: ${(html.length / 1024).toFixed(0)} KB`);
  if (!existsSync(CHROME)) continue;
  for (const [w, h] of [[375, 2400], [1024, 1600]]) {
    const png = join(out, `${home}-${w}.png`);
    // Headless Chrome won't make a window narrower than 500 px, so the page goes in an iframe of the right width, and the
    // screenshot is cropped to it (sips, on a Mac).
    // sips crops from the centre, so the iframe sits centred in a window 150 px wider than it.
    const pad = w < 500 ? 75 : 0;
    const frame = join(tmpdir(), `plan-page-${home}-${w}.html`);
    writeFileSync(frame, `<!DOCTYPE html><html><body style="margin:0 0 0 ${pad}px"><iframe src="file://${file}" width="${w}" height="${h}" style="border:0;display:block"></iframe></body></html>`);
    execFileSync(CHROME, ['--headless', '--disable-gpu', '--hide-scrollbars', `--window-size=${w + 2 * pad},${h}`, `--screenshot=${png}`, `file://${frame}`], { stdio: 'ignore' });
    if (pad) execFileSync('sips', ['--cropToHeightWidth', String(h), String(w), png], { stdio: 'ignore' });
    console.log(`  ${png}`);
  }
}
