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
  xlsx: `${site}/f/home-maintenance-log.xlsx`, unsubscribeAll: `${site}/u/tok?all=1`, unsubscribeThis: `${site}/u/tok?list=monthly`,
};
const sender = { ...SENDER_DEFAULTS, mailingAddress: '123 Example St, Calgary AB T2E 1A1' };
/** Buyers never see the word "sheet" (Dapo 2026-12-02), except in the name of Google Sheets. */
const noSheet = (s: string, where: string) => assert.ok(!/\bsheets?\b/i.test(s.replace(/Google Sheets/g, '')), `${where}: says sheet`);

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
    // Dapo's order: plan page button, Your guide (PDF, then the log), Never miss a job (calendar), Start with, help.
    const order = ['Open your plan page', '>Your guide<', 'Your home guide (PDF)', 'Download your guide<', 'Your home maintenance log', 'Make your copy in Google Sheets', 'Download for Excel',
      '>Never miss a job<', 'Add to your calendar<', 'On an iPhone or Mac', "Google Calendar doesn't keep", '>Start with<', 'Questions?'];
    const at = order.map((s) => e.html.indexOf(s));
    assert.ok(at.every((x, i) => x > 0 && (i === 0 || x > at[i - 1])), `${home}: welcome order ${at}`);
    for (const s of ['Every job for your home, month by month, with the steps, rough costs and what to do in an emergency. Print it or keep it on your phone.',
      "Mark jobs done as you go, and it shows what's due and what's overdue. Over time it builds a dated record of the care your home gets. That's handy for insurance claims, and it shows buyers the home was looked after when you sell.",
      "Add your plan to your calendar, and each job reminds you a couple of days before it's due, even if you never open another email from us."]) assert.ok(e.text.includes(s), `${home}: ${s.slice(0, 30)}`);
    assert.ok(!/resale|value|price/i.test(e.text.split('\n--\n')[0]), `${home}: no resale value claim`);
    noSheet(e.html, home); noSheet(e.text, home); noSheet(e.preview, home);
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
        assert.ok(e.html.includes(`href="${site}/g/tok/${ym}#${j.t.id}" style="color:#2A2019;font-weight:700;">See how to do it<`), 'See how to do it, to the month page while task_url is null');
      }
      for (const j of jobs.slice(MONTHLY_MAX)) assert.ok(!e.text.includes(`\n${j.t.title}`) || shown.some((s) => s.t.title === j.t.title), `${home} ${ym}: only five`);
      if (jobs.length > MONTHLY_MAX) assert.ok(e.text.includes(`And ${jobs.length - MONTHLY_MAX} more this month on your plan page`));
      for (const a of p.after_storm) assert.ok(!e.text.includes(a.title) || p.tasks.some((t) => t.title === a.title), `${home}: no after-storm jobs`);
      assert.ok(e.html.includes('Stop only these'));
      assert.ok(!e.html.includes('Watch Dave do it'), 'no video links passed in');
      assert.ok(e.text.includes('Done one? Type the date in Last done in your log.'));
      noSheet(e.html, `${home} ${ym}`); noSheet(e.text, `${home} ${ym}`);
      footerChecks(e.html, e.text);
    }
  }
});

test('monthly subject counts the jobs and the safety ones; "Watch Dave do it" only where a video exists, else "See how to do it"', () => {
  const p = plan('calgary-house');
  const e = monthlyEmail(p, '2027-05', notes, links, sender);
  const { jobs } = monthJobs(p, '2027-05');
  assert.equal(e.subject, `May: ${jobs.length} jobs for your home, ${jobs.filter((j) => j.t.safety).length} for safety`);
  const first = jobs[0].t;
  const linked = { ...p, tasks: p.tasks.map((t) => (t.id === first.id ? { ...t, task_url: 'https://davesaysfixit.test/t/x' } : t)) };
  const e2 = monthlyEmail(linked, '2027-05', notes, links, sender);
  assert.match(e2.html, /href="https:\/\/davesaysfixit\.test\/t\/x"[^>]*>See how to do it</);
  assert.ok(!e2.html.includes('Watch Dave do it'));
  const e3 = monthlyEmail(linked, '2027-05', notes, { ...links, videos: new Set([first.id]) }, sender);
  assert.match(e3.html, /href="https:\/\/davesaysfixit\.test\/t\/x"[^>]*>Watch Dave do it</);
  assert.equal(e3.html.split('Watch Dave do it').length - 1, 1, 'only the job with a video');
});

test('monthly order: within the same priority the earliest date first; April in Calgary as Dapo reviewed it', () => {
  for (const home of homes) {
    const p = plan(home);
    for (let mo = 1; mo <= 12; mo++) {
      const { jobs } = monthJobs(p, `2027-${String(mo).padStart(2, '0')}`);
      for (let i = 1; i < jobs.length; i++) {
        const a = jobs[i - 1], b = jobs[i];
        if (a.t.safety === b.t.safety && a.catchUp === b.catchUp && a.t.priority === b.t.priority) assert.ok(a.date <= b.date, `${home} ${mo}: ${a.t.id} before ${b.t.id}`);
      }
    }
  }
  const april = monthJobs(plan('calgary-house'), '2027-04').jobs.map((j) => j.t.id);
  assert.deepEqual(april, ['basement-moisture-check', 'sump-pump-test', 'downspout-extensions', 'spring-melt-prep', 'hail-season-prep', 'dishwasher-clean']);
});

test('Also this month keeps the Safety badge on safety checks', () => {
  const p = plan('calgary-house');
  const e = monthlyEmail(p, '2027-04', notes, links, sender);
  const { monthly } = monthJobs(p, '2027-04');
  assert.ok(monthly.some((t) => t.safety) && monthly.some((t) => !t.safety));
  const line = e.text.split('\n').find((l) => l.startsWith('Also this month:'))!;
  for (const t of monthly) assert.ok(line.includes(t.safety ? `${t.title} (Safety)` : t.title) && (t.safety || !line.includes(`${t.title} (Safety)`)), t.id);
  const html = e.html.slice(e.html.indexOf('Also this month:'));
  assert.equal(html.slice(0, html.indexOf('</p>')).split('>SAFETY<').length - 1, monthly.filter((t) => t.safety).length);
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
