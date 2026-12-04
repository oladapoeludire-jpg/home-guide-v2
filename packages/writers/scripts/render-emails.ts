// Renders sample emails from the golden plans as HTML (and plain text) files. Nothing is sent.
// Run from the repo root: npm run email-samples [home ...] -> samples/email/<home>-welcome.html, <home>-monthly-<YYYY-MM>.html
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { welcomeEmail, monthlyEmail, monthJobs, SENDER, type EmailLinks } from '../src/email/index.ts';

const repo = new URL('../../../', import.meta.url).pathname;
const notes = JSON.parse(readFileSync(join(repo, 'data', 'notes.json'), 'utf8'));
const homes = process.argv.slice(2).length ? process.argv.slice(2) : ['calgary-house'];
const site = 'https://davesaysfixit.test';
const links: EmailLinks = {
  site, token: 'sample', pdf: `${site}/files/sample/guide.pdf`, ics: `${site}/files/sample/calendar.ics`,
  sheetCopy: 'https://docs.google.com/spreadsheets/d/SAMPLE/copy', xlsx: `${site}/files/sample/home-maintenance-tracker.xlsx`,
  unsubscribeAll: `${site}/u/sample?all=1`, unsubscribeThis: `${site}/u/sample?list=monthly`, preferences: `${site}/g/sample/email-preferences`,
};
// The real sender and footer address from EMAIL_CONFIG (Dapo, 2026-12-04).
const sender = SENDER;
const out = join(repo, 'samples', 'email');
mkdirSync(out, { recursive: true });
for (const home of homes) {
  const plan = JSON.parse(readFileSync(join(repo, 'packages', 'core', 'test', 'golden', `${home}.plan.json`), 'utf8'));
  const w = welcomeEmail(plan, notes, links, sender);
  writeFileSync(join(out, `${home}-welcome.html`), w.html);
  writeFileSync(join(out, `${home}-welcome.txt`), `Subject: ${w.subject}\n\n${w.text}`);
  console.log(`${home}-welcome.html: ${w.subject}`);
  // The first monthly email is for the month after the plan starts; also the busiest month, to show the cap of five.
  const y = Number(plan.meta.as_of.slice(0, 4)), m = Number(plan.meta.as_of.slice(5, 7));
  const months = Array.from({ length: 12 }, (_, k) => `${y + Math.floor((m + k) / 12)}-${String(((m + k) % 12) + 1).padStart(2, '0')}`);
  const busiest = months.reduce((a, b) => (monthJobs(plan, b).jobs.length > monthJobs(plan, a).jobs.length ? b : a));
  // Months already in samples/email are re-rendered too, so no committed sample goes stale.
  const existing = readdirSync(out).map((f) => new RegExp(`^${home}-monthly-(\\d{4}-\\d{2})\\.html$`).exec(f)?.[1]).filter((x): x is string => !!x);
  for (const ym of [...new Set([months[0], busiest, ...existing])].sort()) {
    const e = monthlyEmail(plan, ym, notes, links, sender);
    writeFileSync(join(out, `${home}-monthly-${ym}.html`), e.html);
    writeFileSync(join(out, `${home}-monthly-${ym}.txt`), `Subject: ${e.subject}\n\n${e.text}`);
    console.log(`${home}-monthly-${ym}.html: ${e.subject}`);
  }
}
