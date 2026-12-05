// Phone plan page tests (docs/writer-plan-page.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plan } from '@homeguide/plan';
import type { Notes } from '../src/pdf/index.ts';
import { buildPdfModel, next30 } from '../src/pdf/model.ts';
import { COLOURS, TEXT_PAIRS } from '../src/pdf/render.ts';
import { esc, GOOGLE_NOTIFY } from '../src/email/index.ts';
import { planPage, planMonths, monthRows, PAGE_TEXT_PAIRS, type PageLinks } from '../src/page/index.ts';

const repo = join(import.meta.dirname, '..', '..', '..');
const golden = join(repo, 'packages', 'core', 'test', 'golden');
const homes = readdirSync(golden).filter((f) => f.endsWith('.plan.json')).map((f) => f.replace('.plan.json', ''));
const plan = (home: string): Plan => JSON.parse(readFileSync(join(golden, `${home}.plan.json`), 'utf8'));
const notes: Notes = JSON.parse(readFileSync(join(repo, 'data', 'notes.json'), 'utf8'));
const site = 'https://davesaysfixit.test';
const links: PageLinks = {
  site, token: 'tok', pdf: `${site}/f/guide.pdf`, ics: `${site}/f/cal.ics`, sheetCopy: 'https://docs.google.com/spreadsheets/d/X/copy',
  xlsx: `${site}/f/home-maintenance-tracker.xlsx`,
};
const page = (p: Plan, month?: string, today = p.meta.as_of) => planPage(p, notes, links, { today, month });
const ids = (html: string) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const unesc = (s: string) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('sections in Dapo\'s order, with their ids', () => {
  for (const home of homes) {
    const html = page(plan(home));
    const order = ['start-here', 'this-month', 'month-by-month', 'know-your-home', 'whats-coming', 'after-a-storm', 'if-something-goes-wrong', 'files'];
    const at = order.map((id) => html.indexOf(`<section id="${id}">`));
    assert.ok(at.every((i) => i > 0), `${home}: a section is missing`);
    assert.deepEqual([...at].sort((x, y) => x - y), at, `${home}: sections out of order`);
    assert.ok(html.indexOf('<header>') < at[0] && html.indexOf('<footer>') > at[7]);
    assert.ok(html.includes('id="tracker"') && html.includes('id="calendar"'));
  }
});

test('header: first name, near <place>, home type and year built; never an email address but help@', () => {
  const p = plan('calgary-house');
  const html = page(p);
  assert.ok(html.includes(`<h1>${esc(p.home.first_name ? `${p.home.first_name}'s home plan` : 'Your home plan')}</h1>`));
  assert.match(html, /<p class="where">Near Calgary, AB · Detached house, built 1980–99<\/p>/);
  for (const home of homes) {
    const h = page(plan(home));
    const emails = [...new Set(h.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [])];
    assert.deepEqual(emails, ['help@davesaysfixit.com'], `${home}: ${emails}`);
  }
});

test('private and light: noindex, no referrer, no external scripts, styles, fonts or images', () => {
  for (const home of homes) {
    const html = page(plan(home));
    assert.ok(html.includes('<meta name="robots" content="noindex, nofollow">'));
    assert.ok(html.includes('<meta name="referrer" content="no-referrer">'));
    assert.ok(!/<script[^>]+src|<img|<link|@import|url\(|@font-face|<iframe/i.test(html));
    assert.equal((html.match(/<script>/g) ?? []).length, 1, 'one inline script');
    assert.equal((html.match(/<style>/g) ?? []).length, 1, 'one inline style');
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    // Every link: the buyer's files, plan page anchors, task pages (none yet), or help@.
    const allowed = new Set([links.pdf, links.ics, links.sheetCopy, links.xlsx, `${site}/g/tok/email-preferences`, 'mailto:help@davesaysfixit.com']);
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      const u = unesc(href);
      assert.ok(u.startsWith('#') || u.startsWith('tel:') || allowed.has(u), `${home}: link ${u}`);
    }
  }
});

test('month by month: all 12 months with their anchors, only the opened month open, with a jump link', () => {
  for (const home of homes) {
    const p = plan(home);
    const months = planMonths(p);
    assert.equal(months.length, 12);
    const html = page(p);
    for (const ym of months) assert.ok(html.includes(`id="month-${ym}"`), `${home}: ${ym}`);
    assert.equal((html.match(/<details class="month"[^>]* open>/g) ?? []).length, 1);
    assert.ok(html.includes(`<details class="month" id="month-${months[0]}" open>`));
    assert.ok(!html.includes('Jump to'));
    const target = months[4];
    const opened = page(p, target);
    assert.ok(opened.includes(`<details class="month" id="month-${target}" open>`));
    assert.ok(opened.includes(`href="#month-${target}">Jump to `));
    // This month stays today's month; the opened month shows its own job cards, with their ids.
    const name = (ym: string) => `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;
    assert.ok(opened.includes(`<h2>This month: ${name(months[0])}</h2>`));
    const det = opened.slice(opened.indexOf(`id="month-${target}"`), opened.indexOf('</details>\n<details class="month"', opened.indexOf(`id="month-${target}"`)));
    for (const r of monthRows(p, target).rows) assert.ok(det.includes(` id="${r.t.id}"`), `${home}: ${r.t.id} not in the opened month`);
    // Opened at today's month: the jump goes to This month.
    assert.ok(page(p, months[0]).includes('href="#this-month">Jump to '));
    // A month outside the plan is ignored; today outside the plan is kept inside it.
    assert.ok(!page(p, '1999-01').includes('Jump to'));
    assert.ok(page(p, undefined, '2099-01-01').includes(`<details class="month" id="month-${months[11]}" open>`));
  }
});

test('anchors: every id unique, every plan task reachable, monthly email ids land in the opened month', () => {
  for (const home of homes) {
    const p = plan(home);
    for (const ym of [undefined, ...planMonths(p)]) {
      const html = page(p, ym);
      const all = ids(html);
      assert.equal(new Set(all).size, all.length, `${home} ${ym}: duplicate id ${all.filter((x, i) => all.indexOf(x) !== i)}`);
      const have = new Set(all);
      for (const t of p.tasks) assert.ok(have.has(t.id), `${home} ${ym}: no anchor for ${t.id}`);
      for (const t of p.after_storm) assert.ok(have.has(t.id), `${home} ${ym}: no anchor for ${t.id}`);
      if (!ym) continue;
      // The month's dated jobs carry their ids in that month (in This month, when it's today's month).
      const month = html.indexOf(`id="month-${ym}"`);
      const thisMonth = html.indexOf('<section id="this-month">'), byMonth = html.indexOf('<section id="month-by-month">');
      for (const r of monthRows(p, ym).rows) {
        const at = html.indexOf(` id="${r.t.id}"`);
        const inside: boolean = ym === planMonths(p)[0] ? at > thisMonth && at < byMonth : at > month && at < (html.indexOf('<details class="month"', month + 10) + 1 || html.indexOf('<section id="know-your-home">'));
        assert.ok(inside, `${home} ${ym}: ${r.t.id} lands outside its month`);
      }
    }
  }
});

test('cards: the plan\'s full steps and why, word for word, and the PDF safety line on safety jobs', () => {
  for (const home of homes) {
    const p = plan(home);
    const html = page(p);
    for (const t of p.tasks) {
      const at = html.indexOf(` id="${t.id}"`);
      const end = html.indexOf('</details>', at);
      const c = html.slice(at, end);
      assert.ok(c.includes(`<p>${esc(t.why)}</p>`), `${home}: ${t.id} why`);
      assert.ok(c.includes(`<ol>${t.how.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`), `${home}: ${t.id} steps`);
      assert.equal(c.includes('<p class="safety"><b>Safety:</b> a safety job. Do it first.</p>'), t.safety, `${home}: ${t.id} safety line`);
      assert.equal(/<span class="tag safe">SAFETY<\/span>/.test(c), t.safety, `${home}: ${t.id} safety tag`);
      assert.ok(!c.includes('See how to do it') && !c.includes('Watch Dave'), 'no task pages yet');
    }
  }
});

test('task page links appear once task_url is set; "Watch Dave do it" only where a video exists', () => {
  const p = plan('calgary-house');
  const [t1, t2] = p.tasks;
  t1.task_url = `${site}/tasks/${t1.id}`;
  t2.task_url = `${site}/tasks/${t2.id}`;
  const html = planPage(p, notes, { ...links, videos: new Set([t2.id]) }, { today: p.meta.as_of });
  const cardOf = (id: string) => html.slice(html.indexOf(` id="${id}"`), html.indexOf('</details>', html.indexOf(` id="${id}"`)));
  assert.ok(cardOf(t1.id).includes(`<a class="btn" href="${site}/tasks/${t1.id}">See how to do it</a>`));
  assert.ok(cardOf(t2.id).includes(`<a class="btn" href="${site}/tasks/${t2.id}">Watch Dave do it</a>`));
});

test('start here: the same next-30-days list as the PDF, overdue first', () => {
  for (const home of homes) {
    const p = plan(home);
    const html = page(p);
    const sec = html.slice(html.indexOf('<section id="start-here">'), html.indexOf('<section id="this-month">'));
    const names = [...sec.matchAll(/<span class="name">([^<]+)<\/span>/g)].map((m) => unesc(m[1]));
    assert.deepEqual(names, next30(p, p.meta.as_of).map((l) => (l.ids.length > 1 ? l.text : p.tasks.find((t) => t.id === l.ids[0])!.title)));
    assert.ok(!/ id="/.test(sec.replace('<section id="start-here">', '')), 'start here cards carry no ids');
  }
});

test('if something goes wrong: the gas and propane rules exactly as in the PDF', () => {
  for (const home of homes) {
    const p = plan(home);
    const html = page(p);
    const sec = html.slice(html.indexOf('<section id="if-something-goes-wrong">'), html.indexOf('<section id="files">'));
    const em = buildPdfModel(p, notes, null).pages.find((x) => x.kind === 'emergency')!;
    const grid = em.blocks.find((b) => b.t === 'stepGrid') as { items: { title: string; steps: string[] }[] };
    assert.ok(grid.items.length > 0);
    for (const x of grid.items) assert.ok(sec.includes(`<h4>${esc(x.title)}</h4><ol>${x.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`), `${home}: ${x.title}`);
    const gas = (p.emergency.if_this_happens ?? []).filter((x) => /gas|propane/i.test(x.title));
    for (const x of gas) assert.ok(sec.includes(`<h4>${esc(x.title)}</h4>`), `${home}: ${x.title}`);
    assert.ok(sec.includes('<a class="tel" href="tel:911">911</a>'));
  }
});

test('your files: PDF, tracker (Google Sheets and Excel) and calendar with the Google notifications line; footer', () => {
  const html = page(plan('toronto-condo'));
  const files = html.slice(html.indexOf('<section id="files">'), html.indexOf('</section>', html.indexOf('<section id="files">')));
  for (const s of [links.pdf, links.ics, links.sheetCopy, links.xlsx, 'Open in Google Sheets', 'Download for Excel', esc(GOOGLE_NOTIFY)]) assert.ok(files.includes(s), s);
  const foot = html.slice(html.indexOf('<footer>'));
  assert.ok(foot.includes('mailto:help@davesaysfixit.com') && foot.includes(`href="${site}/g/tok/email-preferences">Email preferences</a>`));
  assert.ok(/GeoNames/.test(foot));
});

test('contrast: every text pair the page draws passes WCAG AA, and the alert colour is never behind text', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (x: string, y: string) => { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p); return (a + 0.05) / (b + 0.05); };
  for (const [fg, bg, min] of PAGE_TEXT_PAIRS) assert.ok(ratio(fg, bg) >= min, `${fg} on ${bg}: ${ratio(fg, bg).toFixed(2)}`);
  const css = page(plan('calgary-house')).match(/<style>([\s\S]*?)<\/style>/)![1];
  assert.ok(!/background:var\(--(alert|green|line)\)/.test(css), 'alert, green or line behind text');
  // Each background the CSS sets is one of the pairs' backgrounds.
  const bgs = new Set(PAGE_TEXT_PAIRS.map((x) => x[1]));
  const vars: Record<string, string> = { wall: COLOURS.wall, ink: COLOURS.ink, yellow: COLOURS.yellow, cream: COLOURS.cream, paper: COLOURS.paper };
  for (const [, v] of css.matchAll(/background:var\(--(\w+)\)/g)) assert.ok(bgs.has(vars[v]), `background ${v}`);
});

test('opened mid-plan and after the plan ends: Start here counts from today, and its lead fits the count', () => {
  for (const home of homes) {
    const p = plan(home);
    const months = planMonths(p);
    for (const today of [`${months[6]}-15`, '2099-01-01']) {
      const html = page(p, undefined, today);
      const n = next30(p, today).length;
      const sec = html.slice(html.indexOf('<section id="start-here">'), html.indexOf('<section id="this-month">'));
      assert.equal((sec.match(/<details class="job/g) ?? []).length, n);
      if (n === 5) assert.ok(sec.includes('The five jobs'));
      else if (n) assert.ok(sec.includes('The jobs that matter most') && !sec.includes('five'));
      else assert.ok(sec.includes('Nothing is due in the next 30 days.') && !sec.includes('Already done one of these?'));
      for (const [, d] of sec.matchAll(/Do by (\w{3}) (\d+)/g)) assert.ok(d, 'has a date');
      assert.ok(html.includes(`<h2>This month: `));
      const all = ids(html);
      assert.equal(new Set(all).size, all.length, `${home} ${today}: duplicate ids`);
    }
  }
});

test('speed and access: tap targets 44 px, colours only from the PDF pairs, small file', () => {
  for (const home of homes) {
    const html = page(plan(home));
    const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
    for (const sel of ['summary{', '.btn{', '.tool{', 'footer a{', '.box a{', '.tel{']) assert.match(css.slice(css.indexOf(sel)), /^[^}]*min-height:(4[4-9]|[5-9]\d)px/, sel);
    const hex = new Set((css.match(/#[0-9A-Fa-f]{6}/g) ?? []).map((x) => x.toUpperCase()));
    const ok = new Set(Object.values(COLOURS).map((x) => x.toUpperCase()));
    for (const x of hex) assert.ok(ok.has(x), `colour ${x} not in COLOURS`);
    assert.ok(TEXT_PAIRS.length >= 7);
    assert.ok(html.length < 150_000, `${home}: ${html.length} bytes`);
  }
});

test('the same inputs always give the same page', () => {
  const p = plan('miami-house');
  assert.equal(page(p, planMonths(p)[3], '2027-05-02'), page(p, planMonths(p)[3], '2027-05-02'));
});
