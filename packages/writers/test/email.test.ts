// Email writer tests (docs/writer-email.md). Nothing is sent; these check what the writer makes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plan } from '@homeguide/plan';
import type { Notes } from '../src/pdf/index.ts';
import { next30 } from '../src/pdf/index.ts';
import { welcomeEmail, monthlyEmail, monthJobs, MONTHLY_MAX, SENDER_DEFAULTS, type EmailLinks } from '../src/email/index.ts';

const repo = join(import.meta.dirname, '..', '..', '..');
const golden = join(repo, 'packages', 'core', 'test', 'golden');
const homes = readdirSync(golden).filter((f) => f.endsWith('.plan.json')).map((f) => f.replace('.plan.json', ''));
const plan = (home: string): Plan => JSON.parse(readFileSync(join(golden, `${home}.plan.json`), 'utf8'));
const notes: Notes = JSON.parse(readFileSync(join(repo, 'data', 'notes.json'), 'utf8'));
const site = 'https://davesaysfixit.test';
const links: EmailLinks = {
  site, token: 'tok', pdf: `${site}/f/guide.pdf`, ics: `${site}/f/cal.ics`, sheetCopy: 'https://docs.google.com/spreadsheets/d/X/copy',
  xlsx: `${site}/f/sheet.xlsx`, unsubscribeAll: `${site}/u/tok?all=1`, unsubscribeThis: `${site}/u/tok?list=monthly`,
};
const sender = { ...SENDER_DEFAULTS, mailingAddress: '123 Example St, Calgary AB T2E 1A1' };

function footerChecks(html: string, text: string) {
  for (const s of ['Dave Says Fix It', '123 Example St, Calgary AB T2E 1A1', 'help@davesaysfixit.com', links.unsubscribeAll.replace('&', '&amp;'), 'Unsubscribe from all emails']) {
    assert.ok(html.includes(s), `html footer: ${s}`);
  }
  for (const s of ['Dave Says Fix It', '123 Example St', 'help@davesaysfixit.com', links.unsubscribeAll]) assert.ok(text.includes(s), `text footer: ${s}`);
  // Plain, nothing loaded from elsewhere: no images, scripts, web fonts or stylesheets.
  assert.ok(!/<img|<script|<link|@import|url\(/i.test(html));
  assert.match(html, /max-width:600px/);
  assert.match(html, /<meta name="viewport"/);
}

test('welcome: subject, every link Dapo listed, the Google Calendar notifications line, help email, footer', () => {
  for (const home of homes) {
    const p = plan(home);
    const e = welcomeEmail(p, notes, links, sender);
    assert.equal(e.subject, p.home.first_name ? `${p.home.first_name}, your home plan is ready` : 'Your home plan is ready');
    for (const href of [`${site}/g/tok`, links.pdf, links.ics, links.sheetCopy, links.xlsx]) {
      assert.ok(e.html.includes(`href="${href}"`), `${home}: ${href}`);
      assert.ok(e.text.includes(href), `${home} text: ${href}`);
    }
    assert.match(e.html, /Google Calendar doesn't keep the reminders in the file/);
    assert.match(e.html, /Questions\? Reply to this email or write to help@davesaysfixit\.com/);
    for (const l of next30(p)) assert.ok(e.text.includes(l.text), `${home}: start with ${l.text}`);
    assert.ok(!e.html.includes('Stop only these'), 'welcome has unsubscribe from all only');
    footerChecks(e.html, e.text);
  }
});

test('monthly: at most five jobs, safety first, then catch-ups; the rest counted; each with steps, time and a link', () => {
  for (const home of homes) {
    const p = plan(home);
    const y = Number(p.meta.as_of.slice(0, 4)), m = Number(p.meta.as_of.slice(5, 7));
    for (let k = 0; k < 12; k++) {
      const ym = `${y + Math.floor((m - 1 + k) / 12)}-${String(((m - 1 + k) % 12) + 1).padStart(2, '0')}`;
      const { jobs } = monthJobs(p, ym);
      const e = monthlyEmail(p, ym, notes, links, sender);
      const shown = jobs.slice(0, MONTHLY_MAX);
      for (let i = 1; i < jobs.length; i++) assert.ok(Number(jobs[i - 1].t.safety) >= Number(jobs[i].t.safety), `${home} ${ym}: safety first`);
      for (const j of shown) {
        assert.ok(e.text.includes(j.t.title), `${home} ${ym}: ${j.t.id}`);
        for (const s of j.t.how_short) assert.ok(e.text.includes(s));
        assert.ok(e.html.includes(`${site}/g/tok/${ym}#${j.t.id}`), 'link to the task on the month page while task_url is null');
      }
      for (const j of jobs.slice(MONTHLY_MAX)) assert.ok(!e.text.includes(`\n${j.t.title}`) || shown.some((s) => s.t.title === j.t.title), `${home} ${ym}: only five`);
      if (jobs.length > MONTHLY_MAX) assert.ok(e.text.includes(`And ${jobs.length - MONTHLY_MAX} more this month on your plan page`));
      for (const a of p.after_storm) assert.ok(!e.text.includes(a.title) || p.tasks.some((t) => t.title === a.title), `${home}: no after-storm jobs`);
      assert.ok(e.html.includes('Stop only these'));
      footerChecks(e.html, e.text);
    }
  }
});

test('monthly subject counts the jobs and the safety ones; task_url becomes "Watch Dave do it"', () => {
  const p = plan('calgary-house');
  const e = monthlyEmail(p, '2027-05', notes, links, sender);
  const { jobs } = monthJobs(p, '2027-05');
  assert.equal(e.subject, `May: ${jobs.length} jobs for your home, ${jobs.filter((j) => j.t.safety).length} for safety`);
  const first = jobs[0].t;
  const linked = { ...p, tasks: p.tasks.map((t) => (t.id === first.id ? { ...t, task_url: 'https://davesaysfixit.test/t/x' } : t)) };
  const e2 = monthlyEmail(linked, '2027-05', notes, links, sender);
  assert.match(e2.html, /href="https:\/\/davesaysfixit\.test\/t\/x"[^>]*>Watch Dave do it</);
});

test('no mailing address: refuses to make a sendable email; draft samples show a marked placeholder', () => {
  const p = plan('calgary-house');
  const none = { ...sender, mailingAddress: null };
  assert.throws(() => welcomeEmail(p, notes, links, none), /mailing address/);
  assert.throws(() => monthlyEmail(p, '2027-04', notes, links, none), /mailing address/);
  assert.match(welcomeEmail(p, notes, links, none, { draft: true }).html, /\[MAILING ADDRESS GOES HERE\]/);
});

test('text is escaped in the HTML', () => {
  const p = plan('calgary-house');
  const odd = { ...p, home: { ...p.home, first_name: 'Dana <b>&' } };
  const e = welcomeEmail(odd, notes, links, sender);
  assert.ok(e.html.includes('Dana &lt;b&gt;&amp;') && !e.html.includes('Dana <b>'));
});
