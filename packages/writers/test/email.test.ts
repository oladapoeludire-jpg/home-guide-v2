// Email writer tests (docs/writer-email.md). Nothing is sent; these check what the writer makes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plan } from '@homeguide/plan';
import type { Notes } from '../src/pdf/index.ts';
import { next30 } from '../src/pdf/index.ts';
import { welcomeEmail, monthlyEmail, monthJobs, MONTHLY_MAX, SENDER_DEFAULTS, type EmailLinks, type Email } from '../src/email/index.ts';

const repo = join(import.meta.dirname, '..', '..', '..');
const golden = join(repo, 'packages', 'core', 'test', 'golden');
const homes = readdirSync(golden).filter((f) => f.endsWith('.plan.json')).map((f) => f.replace('.plan.json', ''));
const plan = (home: string): Plan => JSON.parse(readFileSync(join(golden, `${home}.plan.json`), 'utf8'));
const notes: Notes = JSON.parse(readFileSync(join(repo, 'data', 'notes.json'), 'utf8'));
const site = 'https://davesaysfixit.test';
const links: EmailLinks = {
  site, token: 'tok', pdf: `${site}/f/guide.pdf`, ics: `${site}/f/cal.ics`, sheetCopy: 'https://docs.google.com/spreadsheets/d/X/copy',
  xlsx: `${site}/f/home-maintenance-tracker.xlsx`, unsubscribeAll: `${site}/u/tok?all=1`, unsubscribeThis: `${site}/u/tok?list=monthly`,
};
const sender = { ...SENDER_DEFAULTS, mailingAddress: '123 Example St, Calgary AB T2E 1A1' };
/** Buyers never see the word "sheet" (Dapo 2026-12-02), except in the name of Google Sheets. */
const noSheet = (s: string, where: string) => assert.ok(!/\bsheets?\b/i.test(s.replace(/Google Sheets/g, '')), `${where}: says sheet`);

function footerChecks(html: string, text: string) {
  // Every footer has Email preferences (Dapo 2026-12-04), on the plan page.
  assert.ok(html.includes(`<a href="${site}/g/tok/email-preferences" style="color:#2A2019;text-decoration:underline;">Email preferences</a>`), 'html: Email preferences');
  assert.ok(text.includes(`Email preferences: ${site}/g/tok/email-preferences`), 'text: Email preferences');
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
    const order = ['Open your plan page', '>Your guide<', 'Your home guide (PDF)', 'Download your guide (PDF)<', 'Your home maintenance tracker', 'Open in Google Sheets<', 'Download for Excel<',
      '>Never miss a job<', 'Add all jobs to your calendar<', 'On an iPhone or Mac', "Google Calendar doesn't keep", '>Start with<', 'Questions?'];
    const at = order.map((s) => e.html.indexOf(s));
    assert.ok(at.every((x, i) => x > 0 && (i === 0 || x > at[i - 1])), `${home}: welcome order ${at}`);
    for (const s of ['Every job for your home, month by month, with the steps, rough costs and what to do in an emergency. Print it or keep it on your phone.',
      "Add each job to the Service log tab as you go, and your tracker shows what's due and what's overdue. Over time it builds a dated record of the care your home gets. That's handy for insurance claims, and it shows buyers the home was looked after when you sell.",
      'This week: fill in your Emergency tab and print it.',
      "Add your plan to your calendar, and each job reminds you a couple of days before it's due, even if you never open another email from us."]) assert.ok(e.text.includes(s), `${home}: ${s.slice(0, 30)}`);
    assert.ok(!/resale|value|price/i.test(e.text.split('\n--\n')[0]), `${home}: no resale value claim`);
    noSheet(e.html, home); noSheet(e.text, home); noSheet(e.preview, home);
    assert.ok(e.text.includes('Questions? Reply to this email or write to help@davesaysfixit.com.'));
    assert.ok(e.html.includes('href="mailto:help@davesaysfixit.com" style="color:#2A2019;text-decoration:underline;">help@davesaysfixit.com</a>'));
    for (const l of next30(p)) assert.ok(e.text.includes(l.text), `${home}: start with ${l.text}`);
    // Start with counts 30 days from the day the email goes out: the same list as the PDF's first page on that day.
    const later = new Date(Date.parse(`${p.meta.as_of}T00:00:00Z`) + 20 * 86_400_000).toISOString().slice(0, 10);
    const e2 = welcomeEmail(p, notes, links, sender, { sendDate: later });
    for (const l of next30(p, later)) assert.ok(e2.text.includes(l.text), `${home}: start with from the send date ${l.text}`);
    assert.ok(!e.html.includes('Stop only these'), 'welcome has unsubscribe from all only');
    footerChecks(e.html, e.text);
  }
});

test('monthly: at most three jobs, safety first, then by due date; each with steps, time and one how-to link; one Service log line after the jobs', () => {
  for (const home of homes) {
    const p = plan(home);
    const y = Number(p.meta.as_of.slice(0, 4)), m = Number(p.meta.as_of.slice(5, 7));
    for (let k = 0; k < 12; k++) {
      const ym = `${y + Math.floor((m - 1 + k) / 12)}-${String(((m - 1 + k) % 12) + 1).padStart(2, '0')}`;
      const { jobs } = monthJobs(p, ym);
      const e = monthlyEmail(p, ym, notes, links, sender);
      const shown = jobs.slice(0, MONTHLY_MAX);
      for (let i = 1; i < jobs.length; i++) {
        assert.ok(Number(jobs[i - 1].t.safety) >= Number(jobs[i].t.safety), `${home} ${ym}: safety first`);
        if (jobs[i - 1].t.safety === jobs[i].t.safety) assert.ok(jobs[i - 1].date <= jobs[i].date, `${home} ${ym}: then by due date`);
      }
      for (const j of shown) {
        assert.ok(e.text.includes(j.t.title), `${home} ${ym}: ${j.t.id}`);
        for (const s of j.t.how_short) assert.ok(e.text.includes(s));
        assert.ok(e.html.includes(`href="${site}/g/tok/${ym}#${j.t.id}" style="color:#2A2019;text-decoration:underline;font-weight:700;">See how to do it&nbsp;→<`), 'See how to do it →, to the month page while task_url is null');
      }
      for (const j of jobs.slice(MONTHLY_MAX)) assert.ok(!e.text.includes(`\n${j.t.title}`) || shown.some((s) => s.t.title === j.t.title), `${home} ${ym}: only three`);
      const month = new Date(Date.UTC(2000, Number(ym.slice(5, 7)) - 1, 1)).toLocaleString('en-CA', { month: 'long', timeZone: 'UTC' });
      assert.ok(e.text.includes(`See your full ${month} plan →\n${site}/g/tok/${ym}`), `${home} ${ym}: full plan link`);
      // One tracker line after the jobs, not one per job (Dapo 2026-12-04).
      assert.equal(e.text.split('Add it to your Service log').length - 1, shown.length ? 1 : 0, 'one Service log line');
      if (shown.length) {
        assert.ok(e.text.includes(`Done one? Add it to your Service log →\n${site}/g/tok#tracker`), `${home} ${ym}: Service log line`);
        assert.ok(e.text.indexOf('Done one?') > e.text.indexOf(shown[shown.length - 1].t.title), 'after the jobs');
      }
      monthlyLinksOnlyToPlan(e, p, `${home} ${ym}`);
      assert.ok(e.text.startsWith(`${month} ${ym.slice(0, 4)}\n\n${month}'s focus: `), `${home} ${ym}: focus line`);
      for (const a of p.after_storm) assert.ok(!e.text.includes(a.title) || p.tasks.some((t) => t.title === a.title), `${home}: no after-storm jobs`);
      assert.ok(e.html.includes('Stop only these'));
      assert.ok(!e.html.includes('Watch Dave do it'), 'no video links passed in');
      assert.ok(e.text.includes("You're getting this because monthly reminders are part of your home plan."));
      noSheet(e.html, `${home} ${ym}`); noSheet(e.text, `${home} ${ym}`);
      footerChecks(e.html, e.text);
    }
  }
});

test('monthly subject counts the jobs and the safety ones; "Watch Dave do it" only where a video exists, else "See how to do it"', () => {
  const p = plan('calgary-house');
  const e = monthlyEmail(p, '2027-05', notes, links, sender);
  const { jobs } = monthJobs(p, '2027-05');
  // Only the jobs in the email count (Dapo 2026-12-04): "April: your top 3 jobs (1 for safety)", or without the brackets.
  const inMail = jobs.slice(0, MONTHLY_MAX), safe = inMail.filter((j) => j.t.safety).length;
  assert.equal(e.subject, `May: your top ${inMail.length} jobs${safe ? ` (${safe} for safety)` : ''}`);
  assert.equal(monthlyEmail(p, '2027-04', notes, links, sender).subject, 'April: your top 3 jobs (1 for safety)', 'April in Calgary, as Dapo wrote it');
  for (const home of homes) for (let mo = 1; mo <= 12; mo++) {
    const s = monthlyEmail(plan(home), `2027-${String(mo).padStart(2, '0')}`, notes, links, sender).subject;
    assert.match(s, /^[A-Z][a-z]+: (your top (job|[23] jobs)( \([123] for safety\))?|your monthly checks)$/, `${home} ${mo}: ${s}`);
  }
  const first = jobs[0].t;
  const linked = { ...p, tasks: p.tasks.map((t) => (t.id === first.id ? { ...t, task_url: 'https://davesaysfixit.test/t/x' } : t)) };
  const e2 = monthlyEmail(linked, '2027-05', notes, links, sender);
  assert.match(e2.html, /href="https:\/\/davesaysfixit\.test\/t\/x"[^>]*>See how to do it&nbsp;→</);
  assert.ok(!e2.html.includes('Watch Dave do it'));
  const e3 = monthlyEmail(linked, '2027-05', notes, { ...links, videos: new Set([first.id]) }, sender);
  assert.match(e3.html, /href="https:\/\/davesaysfixit\.test\/t\/x"[^>]*>Watch Dave do it&nbsp;→</);
  assert.equal(e3.html.split('Watch Dave do it').length - 1, 1, 'only the job with a video');
});

test('monthly order: within the same priority the earliest date first; April in Calgary as Dapo reviewed it', () => {
  for (const home of homes) {
    const p = plan(home);
    for (let mo = 1; mo <= 12; mo++) {
      const { jobs } = monthJobs(p, `2027-${String(mo).padStart(2, '0')}`);
      for (let i = 1; i < jobs.length; i++) {
        const a = jobs[i - 1], b = jobs[i];
        if (a.t.safety === b.t.safety) assert.ok(a.date <= b.date, `${home} ${mo}: ${a.t.id} before ${b.t.id}`);
      }
    }
  }
  const april = monthJobs(plan('calgary-house'), '2027-04').jobs.map((j) => j.t.id);
  // Spring melt moved to 14 days before snowmelt at priority 5 (Dapo 2026-12-03), so it shares 3 April with the sump test and comes first by name.
  assert.deepEqual(april, ['basement-moisture-check', 'spring-melt-prep', 'sump-pump-test', 'downspout-extensions', 'hail-season-prep', 'dishwasher-clean']);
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

/** Every <a> in the HTML: its attributes and its text. */
const anchors = (html: string) => [...html.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map((m) => ({ attrs: m[1], text: m[2] }));

test('every link is a button or underlined, in every email (Dapo\'s review of 6d3910c)', () => {
  for (const home of homes) {
    const p = plan(home);
    const emails = [welcomeEmail(p, notes, links, sender), monthlyEmail(p, '2027-05', notes, links, sender), monthlyEmail(p, '2027-04', notes, links, sender)];
    for (const e of emails) {
      const all = anchors(e.html);
      assert.ok(all.length >= 3);
      for (const a of all) {
        const button = /class="btn"/.test(a.attrs);
        assert.ok(button ? /display:block/.test(a.attrs) && /text-decoration:none/.test(a.attrs) : /text-decoration:underline/.test(a.attrs), `${home}: ${a.text}`);
      }
    }
  }
});

test('welcome buttons: the dark plan page button, then yellow buttons for the guide, the log (two) and the calendar; at least 44px; plain text puts the address on its own line', () => {
  const e = welcomeEmail(plan('calgary-house'), notes, links, sender);
  const buttons = anchors(e.html).filter((a) => /class="btn"/.test(a.attrs));
  assert.deepEqual(buttons.map((b) => b.text), ['Open your plan page', 'Download your guide (PDF)', 'Open in Google Sheets', 'Download for Excel', 'Add all jobs to your calendar']);
  assert.match(buttons[0].attrs, /color:#FFD23F/);
  for (const b of buttons.slice(1)) assert.match(b.attrs, /color:#2A2019/);
  // the cell around each secondary button is yellow with a dark border; the main one is dark
  assert.equal((e.html.match(/<td align="center" style="background:#FFD23F;border:2px solid #2A2019;">/g) ?? []).length, 4);
  assert.equal((e.html.match(/<td align="center" style="background:#2A2019;">/g) ?? []).length, 1);
  for (const b of buttons) {
    const [top, , bottom = top] = /padding:(\d+)px (\d+)px/.exec(b.attrs)!.slice(1).map(Number);
    const line = Number(/line-height:(\d+)px/.exec(b.attrs)![1]);
    const border = /color:#2A2019/.test(b.attrs) ? 4 : 0;
    assert.ok(top + bottom + line + border >= 44, `${b.text}: ${top + bottom + line + border}px`);
  }
  // the log's two buttons: each at most 272px, inline-block, so two fit the 560px column; a phone rule makes each full width
  assert.equal((e.html.match(/class="stack" style="display:inline-block;width:100%;max-width:272px/g) ?? []).length, 2);
  assert.match(e.html, /@media only screen and \(max-width:480px\)\{\.stack\{max-width:100%!important;/);
  for (const [label, href] of [['Open your plan page', `${site}/g/tok`], ['Download your guide (PDF)', links.pdf], ['Open in Google Sheets', links.sheetCopy],
    ['Download for Excel', links.xlsx], ['Add all jobs to your calendar', links.ics]]) assert.ok(e.text.includes(`${label}\n${href}\n`), label);
  // reason line above each download button, how-to lines below the calendar button
  const at = (x: string) => e.html.indexOf(x);
  assert.ok(at('Every job for your home') < at('Download your guide (PDF)<') && at('Add each job to the Service log tab as you go') < at('Open in Google Sheets<'));
  assert.ok(at('Add your plan to your calendar') < at('Add all jobs to your calendar<') && at('Add all jobs to your calendar<') < at('On an iPhone or Mac'));
});

/**
 * Monthly emails are reminders only (Dapo 2026-12-04): no offers, promotions or product mentions. Every link must go to
 * the buyer's plan pages, a task page from the plan, or one of Dave's videos. The footer's unsubscribe links and the help
 * address are the only other links allowed.
 */
const VIDEO_HOSTS = ['www.youtube.com', 'youtube.com', 'youtu.be'];
function monthlyLinksOnlyToPlan(e: Email, p: Plan, where: string) {
  const plan = `${site}/g/tok`;
  const taskPages = new Set(p.tasks.map((t) => t.task_url).filter((u): u is string => !!u));
  const footer = new Set([links.unsubscribeAll, links.unsubscribeThis, `mailto:${sender.helpEmail}`]);
  const hrefs = [...e.html.matchAll(/href="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  assert.ok(hrefs.length > 0);
  for (const h of hrefs) {
    const ok = h === plan || h.startsWith(`${plan}/`) || h.startsWith(`${plan}#`) || taskPages.has(h) || footer.has(h)
      || (/^https:\/\//.test(h) && VIDEO_HOSTS.includes(new URL(h).hostname));
    assert.ok(ok, `${where}: monthly email links outside the plan: ${h}`);
  }
  // The plain text has the same links.
  for (const u of e.text.match(/https?:\/\/\S+/g) ?? []) {
    assert.ok(u.startsWith(plan) || taskPages.has(u) || footer.has(u) || VIDEO_HOSTS.includes(new URL(u).hostname), `${where}: text links outside the plan: ${u}`);
  }
}

test('monthly link guard: catches a link anywhere but plan pages, task pages and Dave\'s videos', () => {
  const p = plan('calgary-house');
  const first = monthJobs(p, '2027-05').jobs[0].t;
  const withPage = (url: string) => ({ ...p, tasks: p.tasks.map((t) => (t.id === first.id ? { ...t, task_url: url } : t)) });
  monthlyLinksOnlyToPlan(monthlyEmail(withPage(`${site}/t/${first.id}`), '2027-05', notes, links, sender), withPage(`${site}/t/${first.id}`), 'task page');
  // A link to a shop slipped into an email fails, even when it sits in the plan's own data.
  const shop = monthlyEmail(p, '2027-05', notes, { ...links, tracker: 'https://shop.example.com/filters?ref=email' }, sender);
  assert.throws(() => monthlyLinksOnlyToPlan(shop, p, 'shop'), /links outside the plan: https:\/\/shop\.example\.com/);
  const wrongSite = { ...p, tasks: p.tasks.map((t) => (t.id === first.id ? { ...t, task_url: 'https://deals.example.com/x' } : t)) };
  assert.throws(() => monthlyLinksOnlyToPlan(monthlyEmail(wrongSite, '2027-05', notes, links, sender), p, 'deal'), /links outside the plan/);
});
