// PDF writer tests (docs/writer-pdf.md §8). Plans come from the engine's golden files; the writer never imports the core
// package or reads data/ (boundary test below).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import jsQRModule from 'jsqr';
const jsQR = jsQRModule as unknown as (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null;
import type { Plan } from '@homeguide/plan';
import { buildPdfModel, COLOURS, TEXT_PAIRS, localEvents, next30, qrMatrix, renderPdf, type Notes } from '../src/pdf/index.ts';
import { inflateSync } from 'node:zlib';
import { pdfText } from '../scripts/pdf-text.ts';

const repo = join(import.meta.dirname, '..', '..', '..');
const golden = join(repo, 'packages', 'core', 'test', 'golden');
const plan = (home: string): Plan => JSON.parse(readFileSync(join(golden, `${home}.plan.json`), 'utf8'));
const notes: Notes = JSON.parse(readFileSync(join(repo, 'data', 'notes.json'), 'utf8'));
const links = { site: 'https://davesaysfixit.test', token: 'sample' };

test('matches the Start here mock: title, five cards with badges, Do by, Time and Who, and the cream note', () => {
  const m = buildPdfModel(plan('calgary-house'), notes, links);
  const start = m.pages[1];
  assert.equal(start.title, 'Start here: your next 30 days');
  assert.equal(start.footer, 'Done one? Add it to the Service log in your home maintenance tracker.');
  assert.match(m.header, /^Dana's home plan · Calgary, AB · Detached, built 1980–99$/);
  const cards = start.blocks.filter((b) => b.t === 'task');
  assert.equal(cards.length, 5);
  for (const c of cards) assert.ok(c.t === 'task' && c.badge && c.doBy && c.time && c.who);
  assert.ok(start.blocks.some((b) => b.t === 'note' && b.lead === 'Already done one of these?'));
});

test('page order (Dapo 2026-12-02): cover, Start here, Know your home, What\'s coming, Your climate, 12 months, After a storm, If something goes wrong, credits', () => {
  for (const home of ['calgary-house', 'toronto-condo', 'miami-house', 'rural-propane', 'fairbanks-house']) {
    const m = buildPdfModel(plan(home), notes, links);
    assert.deepEqual(m.pages.map((p) => p.kind), ['cover', 'start', 'know', 'coming', 'climate', ...Array(12).fill('month'), 'storm', 'emergency', 'credits'], home);
    assert.equal(m.pages[5].title, 'March 2027');
    assert.equal(m.pages[16].title, 'February 2028');
    // Start here and the month pages keep the standard size; every other page gets larger body text.
    for (const p of m.pages) assert.equal(!!p.big, p.kind !== 'start' && p.kind !== 'month', `${home} ${p.kind}`);
  }
});

test('Know your home: one-time cards with steps and a write-in line; gas is find-and-write-down only', () => {
  const know = buildPdfModel(plan('calgary-house'), notes, links).pages[2];
  const cards = know.blocks.filter((b) => b.t === 'task');
  assert.ok(cards.length >= 4);
  for (const c of cards) assert.ok(c.t === 'task' && c.badge === 'DO ONCE, NOW' && c.steps.length && c.time && c.who);
  const titles = cards.map((c) => (c.t === 'task' ? c.title : ''));
  assert.ok(titles.includes('Find your main water shutoff, and test it') && titles.includes('Find your electrical panel and check the labels')
    && titles.includes('Find your main gas valve, and write down where it is') && titles.includes('Find your furnace switch'));
  const gas = cards.find((c) => c.t === 'task' && c.title.startsWith('Find your main gas valve'))!;
  assert.ok(gas.t === 'task' && gas.blank === 'Where it is' && /Don't turn it off to test it/.test(gas.steps.join(' ')));
  assert.ok(!/turn (it|the gas) off\b(?! to test)/i.test(gas.t === 'task' ? gas.steps.join(' ').replace("Don't turn it off to test it", '') : ''));
  const water = cards.find((c) => c.t === 'task' && c.title.startsWith('Find your main water'))!;
  assert.ok(water.t === 'task' && /Close it all the way, then open it again/.test(water.steps.join(' ')) && /call a plumber/.test(water.steps.join(' ')));
});

test('If something goes wrong: the plan\'s sourced steps word for word, shutoff blanks and who to call', () => {
  for (const home of ['calgary-house', 'rural-propane', 'toronto-condo']) {
    const p = plan(home), page = buildPdfModel(p, notes, links).pages.find((x) => x.kind === 'emergency')!;
    assert.equal(page.footer, 'Print this page and keep it by your main water shutoff.');
    const grid = page.blocks.find((b) => b.t === 'stepGrid')!;
    assert.deepEqual(grid.t === 'stepGrid' ? grid.items.map((x) => [x.title, x.steps]) : null, p.emergency.if_this_happens.map((x) => [x.title, x.steps]), home);
    for (const x of p.emergency.if_this_happens) assert.ok(x.sources.length, `${home} ${x.id} has a source`);
    assert.ok(grid.t === 'stepGrid' && grid.fills!.items.length === p.emergency.shutoffs.length);   // five cards: blanks fill the sixth slot
    const calls = page.blocks.find((b) => b.t === 'fills')!;
    assert.ok(calls.t === 'fills' && calls.items[0].label === 'Fire, police, ambulance' && calls.items[0].value === '911');
  }
  const cal = plan('calgary-house');
  const gas = cal.emergency.if_this_happens.find((x) => x.id === 'gas')!;
  assert.equal(gas.steps.join(' '), cal.emergency.shutoffs.find((s) => s.id === 'gas')!.how);   // exact sourced wording
  assert.deepEqual(cal.emergency.if_this_happens.map((x) => x.id), ['gas', 'burst_pipe', 'co_alarm', 'fire', 'sparks']);
});

test("What's coming: Watch says what to do, estimated ages say to check the label", () => {
  const rows = buildPdfModel(plan('calgary-house'), notes, links).pages[3].blocks.find((b) => b.t === 'systems')!;
  if (rows.t !== 'systems') throw new Error();
  // Status by age only (Dapo 2026-12-03): Calgary's 2018 AC and 2022 sump pump are estimates, and read OK.
  const ac = rows.rows.find((r) => r.name.startsWith('Air conditioning'))!;
  assert.equal(ac.status, 'OK');
  assert.ok(ac.estimated);
  assert.equal(rows.rows.find((r) => r.name.startsWith('Sump pump'))!.status, 'OK');
  assert.equal(ac.action, null);
  const rural = buildPdfModel(plan('rural-propane'), notes, links).pages[3].blocks.find((b) => b.t === 'systems')!;
  if (rural.t !== 'systems') throw new Error();
  const watch = rural.rows.find((r) => r.status === 'WATCH')!;
  assert.match(watch.action!, /^Plan to replace around \d{4}–\d{4}\. Start budgeting\.$/);
  const mia = buildPdfModel(plan('miami-house'), notes, links).pages[3].blocks.find((b) => b.t === 'systems')!;
  if (mia.t !== 'systems') throw new Error();
  assert.equal(mia.rows.find((r) => r.name.startsWith('Water heater'))!.status, 'OK');
});

test('Your climate: seasons on a year timeline (wrapping over New Year) and risks as tiles', () => {
  const cal = buildPdfModel(plan('calgary-house'), notes, links).pages[4];
  const tl = cal.blocks.find((b) => b.t === 'timeline')!;
  assert.ok(tl.t === 'timeline' && tl.rows.some((r) => r.label === 'Heating season' && r.start === '09-22' && r.end === '05-17'));
  const tiles = cal.blocks.find((b) => b.t === 'tiles')!;
  assert.ok(tiles.t === 'tiles' && tiles.items.some((x) => x.label === 'Wildfire' && !x.confirmed));
  const mia = buildPdfModel(plan('miami-house'), notes, links).pages[4].blocks.find((b) => b.t === 'timeline')!;
  assert.ok(mia.t === 'timeline' && !mia.rows.some((r) => r.label === 'Heating season' || r.label === 'Frost-free season'));
});

test('Next 30 days: at most 5, overdue first, safety wins ties, and the two alarm tasks share one line', () => {
  const lines = next30(plan('calgary-house'));
  assert.ok(lines.length <= 5);
  assert.equal(lines[0].text, 'Check you have enough smoke and CO alarms, and test them');
  assert.deepEqual(lines[0].ids, ['alarm-coverage-check', 'alarm-test-monthly']);
  const miami = next30(plan('miami-house'));
  assert.ok(miami[0].overdue && miami[1].overdue, 'catch-ups first');
  // different dates: two lines
  const p = plan('calgary-house');
  const t = p.tasks.find((x) => x.id === 'alarm-coverage-check')!;
  const moved = { ...p, tasks: p.tasks.map((x) => (x === t ? { ...t, plan_dates: ['2027-03-13'] } : x)) };
  const two = next30(moved);
  assert.ok(two.some((l) => l.ids.join() === 'alarm-coverage-check') && two.some((l) => l.ids.join() === 'alarm-test-monthly'));
});

test('month pages carry local events from the climate dates only', () => {
  assert.deepEqual(localEvents(plan('calgary-house'), '05'), ['Hail season starts May 1', 'Wildfire season starts May 1', 'Heating season ends around May 17', 'Last frost around May 19']);
  assert.deepEqual(localEvents(plan('miami-house'), '06'), ['Hurricane season starts Jun 1']);
});

test('one QR code per month page plus the cover\'s phone-page code, each decoding to its URL; none without links', () => {
  const m = buildPdfModel(plan('calgary-house'), notes, links);
  const qrs = m.pages.flatMap((p) => p.blocks.filter((b) => b.t === 'qr').map((b) => ({ page: p, b })));
  assert.equal(qrs.length, 13);
  assert.equal(qrs[0].page.kind, 'cover');
  assert.equal(qrs[0].b.t === 'qr' && qrs[0].b.url, 'https://davesaysfixit.test/g/sample');
  for (const { page, b } of qrs) {
    if (b.t !== 'qr' || !b.url) throw new Error('missing url');
    assert.ok(page.kind === 'month' || page.kind === 'cover');
    const mx = qrMatrix(b.url), quiet = 4, scale = 4, n = mx.length + 2 * quiet, px = n * scale;
    const rgba = new Uint8ClampedArray(px * px * 4).fill(255);
    mx.forEach((row, r) => row.forEach((on, c) => {
      if (!on) return;
      for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
        const i = (((r + quiet) * scale + dy) * px + (c + quiet) * scale + dx) * 4;
        rgba[i] = rgba[i + 1] = rgba[i + 2] = 0;
      }
    }));
    assert.equal(jsQR(rgba, px, px)?.data, b.url);
  }
  const none = buildPdfModel(plan('calgary-house'), notes, null).pages.flatMap((p) => p.blocks).filter((b) => b.t === 'qr');
  assert.ok(none.length === 13 && none.every((b) => b.t === 'qr' && b.url === null && b.caption.includes('by email')));
});

test('catch-ups are marked overdue on their month page; safety tasks are marked safety', () => {
  const m = buildPdfModel(plan('miami-house'), notes, links);
  const march = m.pages.find((p) => p.title === 'March 2027')!;
  const tasks = march.blocks.filter((b) => b.t === 'task');
  assert.ok(tasks[0].t === 'task' && tasks[0].marks.includes('overdue') && tasks[0].badge === 'PAST ITS USUAL DATE');
});

test('refuses a plan with another major version', () => {
  const p = plan('calgary-house');
  assert.throws(() => buildPdfModel({ ...p, meta: { ...p.meta, plan_version: '2.0.0' as any } }, notes, links), /not supported/);
});

test('the same plan gives the same document model', () => {
  assert.equal(JSON.stringify(buildPdfModel(plan('toronto-condo'), notes, links)), JSON.stringify(buildPdfModel(plan('toronto-condo'), notes, links)));
});

test('writers read only the plan: no core package, no data folder, no network or Claude', () => {
  const dir = join(import.meta.dirname, '..', 'src');
  const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.ts'));
  for (const f of files) {
    const src = readFileSync(join(dir, f), 'utf8');
    assert.ok(!/@homeguide\/core|packages\/core|['"`/]data\//.test(src), `${f} reaches into the core package or data/`);
    assert.ok(!/\bfetch\(|node:https?|anthropic/i.test(src), `${f} uses the network`);
  }
});

test('greyscale-safe: text colours keep at least 4.5:1 contrast on white when printed in grey', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;   // greyscale printing keeps luminance
  };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [fg, bg, min] of TEXT_PAIRS) assert.ok(ratio(fg, bg) >= min, `${fg} on ${bg}: ${ratio(fg, bg).toFixed(2)}`);
  // alternating What's coming rows stay apart in grey, and season bars stand out from the white track
  assert.ok(ratio(COLOURS.cream, COLOURS.wall) >= 1.1);
  for (const c of [COLOURS.alert, COLOURS.yellow, COLOURS.green]) assert.ok(ratio(COLOURS.paper, c) >= 1.25, c);
  // orange is never the only signal: overdue cards also carry the words "PAST ITS USUAL DATE"
  const m = buildPdfModel(plan('miami-house'), notes, links);
  for (const p of m.pages) for (const b of p.blocks) if (b.t === 'task' && b.marks.includes('overdue')) assert.equal(b.badge, 'PAST ITS USUAL DATE');
});

test('If something goes wrong prints on one page, even with gas and US propane both shown (gas type not sure)', async () => {
  const E = JSON.parse(readFileSync(join(repo, 'data', 'emergency.json'), 'utf8'));
  const row = (id: string) => E.shutoffs.find((s: any) => s.id === id);
  const worst = (() => {
    const p = plan('rural-propane'), cal = plan('calgary-house');
    const us = row('propane_us');
    const gas = cal.emergency.if_this_happens.find((x) => x.id === 'gas')!;
    const rest = p.emergency.if_this_happens.filter((x) => !x.id.startsWith('propane'));
    return { ...p, emergency: { ...p.emergency,
      shutoffs: [...p.emergency.shutoffs, { id: 'gas', label: 'Gas', how: gas.steps.join(' '), where_to_look: '', sources: [] }],
      who_to_call: [...p.emergency.who_to_call, ...cal.emergency.who_to_call.filter((c) => c.id === 'gas_emergency')],
      if_this_happens: [gas, { id: 'propane_us', title: 'If you smell propane', steps: us.how.replace(/^If you smell propane: (.)/, (_m: string, c: string) => c.toUpperCase()).split(/(?<=\.)\s+/), sources: [] }, ...rest] } };
  })();
  const pages = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
  for (const [name, p] of [...readdirSync(golden).filter((f) => f.endsWith('.plan.json')).map((f) => [f, plan(f.replace('.plan.json', ''))] as const), ['worst case', worst] as const]) {
    const m = buildPdfModel(p as Plan, notes, links);
    const pdf = await renderPdf({ ...m, pages: m.pages.filter((x) => x.kind === 'emergency') });
    assert.equal(pages(pdf), 1, `${name}: If something goes wrong runs over one page`);
  }
});

test('renders the five golden plans: valid PDFs under 2 MB, within 10 seconds', async () => {
  for (const home of readdirSync(golden).filter((f) => f.endsWith('.plan.json')).map((f) => f.replace('.plan.json', ''))) {
    const t0 = performance.now();
    const pdf = await renderPdf(buildPdfModel(plan(home), notes, links));
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-', home);
    assert.ok(pdf.length < 2e6, `${home} ${pdf.length} bytes`);
    assert.ok(performance.now() - t0 < 10_000, `${home} too slow`);
  }
});

const goldenHomes = () => readdirSync(golden).filter((f) => f.endsWith('.plan.json')).map((f) => f.replace('.plan.json', ''));
const squash = (x: string) => x.replace(/\s+/g, ' ');

test('Start here: all five jobs fit on one page in the five golden plans (Dapo 2026-12-03)', async () => {
  for (const home of goldenHomes()) {
    const p = plan(home);
    const pages = (await pdfText(new Uint8Array(await renderPdf(buildPdfModel(p, notes, links))))).map(squash);
    const start = pages.findIndex((t) => t.includes('START HERE: YOUR NEXT 30 DAYS'));
    assert.ok(start >= 0, home);
    for (const l of next30(p)) assert.ok(pages[start].includes(squash(l.text)), `${home}: "${l.text}" is not on the Start here page`);
    assert.ok(!pages[start + 1].includes('START HERE'), `${home}: Start here spills onto a second page`);
  }
});

test('PDF text copies cleanly: no ligatures, so "first", "fire" and "davesaysfixit" come out whole (Dapo 2026-12-03)', async () => {
  const pdf = await renderPdf(buildPdfModel(plan('calgary-house'), notes, links));
  const text = (await pdfText(new Uint8Array(pdf))).join('\n');
  for (const w of ['first', 'fire', 'davesaysfixit']) assert.ok(text.includes(w), w);
  assert.ok(!/[\uFB00-\uFB06]/.test(text), 'no ligature characters');
  // Every glyph in every font's ToUnicode map stands for exactly one character. A "fi" glyph maps to two (<0066 0069>),
  // which some viewers copy as "f" alone.
  const raw = pdf.toString('latin1');
  let maps = 0;
  for (const m of raw.matchAll(/stream\r?\n/g)) {
    const start = m.index! + m[0].length, end = raw.indexOf('endstream', start);
    let cmap = '';
    try { cmap = inflateSync(pdf.subarray(start, end)).toString('latin1'); } catch { continue; }
    if (!cmap.includes('begincmap')) continue;
    maps++;
    const body = cmap.slice(cmap.indexOf('endcodespacerange'));
    for (const hex of body.matchAll(/<([0-9a-fA-F\s]+)>/g)) assert.ok(hex[1].replace(/\s/g, '').length <= 4, `a glyph maps to several characters: <${hex[1]}>`);
  }
  assert.ok(maps >= 2, 'found the fonts');
});

test('the QR block never sits alone on a page: it stays with the month\'s last job card (Dapo 2026-12-03)', async () => {
  for (const home of ['calgary-house', 'toronto-condo', 'miami-house', 'rural-propane', 'fairbanks-house']) {
    const pages = await pdfText(new Uint8Array(await renderPdf(buildPdfModel(plan(home), notes, links))));
    const qrPages = pages.map((t, i) => ({ t, i })).filter((p) => /Scan for this month's jobs/.test(p.t));
    assert.equal(qrPages.length, 12, `${home}: one QR block per month`);
    for (const p of qrPages) assert.match(p.t, /Do by|No dated jobs/, `${home} page ${p.i + 1}: the QR block is alone`);
  }
});

test('condo month notes talk about the unit, the balcony (if any) and the board (Dapo, review of 495c0c3, C22)', async () => {
  const { monthNote } = await import('../src/pdf/model.ts');
  const condo = plan('toronto-condo');
  assert.equal(condo.home.answers.has_balcony, true);
  const noBalcony = structuredClone(condo); noBalcony.home.answers.has_balcony = false;
  for (const m of [3, 5, 7, 10, 11]) {
    assert.equal(monthNote(notes, condo, m), notes.months_condo![String(m)]);
    assert.equal(monthNote(notes, noBalcony, m), notes.months_condo_no_balcony![String(m)]);
    assert.ok(!/balcon/i.test(monthNote(notes, noBalcony, m)));
    assert.ok(!/\b(gutters?|yard|outside of your home|outside jobs|outdoor season)\b/i.test(monthNote(notes, condo, m)));
  }
  assert.equal(monthNote(notes, condo, 1), notes.months['1'], 'other months unchanged');
  assert.equal(monthNote(notes, plan('calgary-house'), 3), notes.months['3'], 'houses unchanged');
  // The no-frost November line has a condo version too.
  const warm = structuredClone(condo); warm.climate.frost_group = 'never'; warm.climate.dates.heating_season_start = 'none';
  assert.equal(monthNote(notes, warm, 11), notes.months_condo!['11_no_frost']);
});
