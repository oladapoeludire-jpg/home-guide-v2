// The sweep's checks can fail: each family is shown a broken copy of a real home's outputs and must report it. Also, every
// group C entry in src/after-launch.ts still matches something (an entry that matches nothing was fixed: take it off the
// list and out of docs/after-launch.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOMES } from '../src/homes.ts';
import { CHECKS, makeOutputs, sweepHome, type Failure, type Outputs } from '../src/checks.ts';
import { AFTER_LAUNCH } from '../src/after-launch.ts';

const home = (id: string) => HOMES.find((h) => h.id === id)!;
const cache = new Map<string, Outputs>();
async function outputs(id: string): Promise<Outputs> {
  if (!cache.has(id)) cache.set(id, await makeOutputs(home(id)));
  return structuredClone(cache.get(id)!);
}
function run(name: keyof typeof CHECKS, o: Outputs): Failure[] {
  const f: Failure[] = [];
  CHECKS[name](o, f);
  return f;
}
const found = (f: Failure[], re: RegExp) => f.some((x) => re.test(`${x.where} | ${x.detail}`));

test('the set: at least 60 homes, every home type in 9 places, every answer value used, "not sure" on everything', () => {
  assert.ok(HOMES.length >= 60, String(HOMES.length));
  const places = new Set(HOMES.map((h) => h.place));
  assert.equal(places.size, 9);
  for (const p of places) for (const t of ['detached', 'townhouse', 'condo', 'mobile']) assert.ok(HOMES.some((h) => h.place === p && h.answers.home_type === t), `${p} ${t}`);
  for (const p of places) assert.ok(HOMES.some((h) => h.place === p && h.answers.heating_type === 'not_sure' && h.answers.home_type === 'not_sure'), `${p}: all not sure`);
  for (const k of ['heating_type', 'cooling_type', 'water_heater_type', 'roof_material', 'year_built', 'foundation']) {
    const seen = new Set(HOMES.map((h) => h.answers[k]));
    assert.ok(seen.size >= 5, `${k}: ${[...seen]}`);
  }
});

test('climate fit catches snow wording in Miami and a storm event the climate lacks', async () => {
  const o = await outputs('miami-detached-a');
  assert.deepEqual(run('climate fit', o).filter((x) => /snow|frost/.test(x.detail)), []);
  o.plan.tasks[0].how = [...o.plan.tasks[0].how, 'Shovel the snow off the walk.'];
  o.plan.after_storm.push({ ...o.plan.after_storm[0], id: 'x', event: 'heavy_snow' });
  const f = run('climate fit', o);
  assert.ok(found(f, /snow or meltwater wording.*Shovel the snow/), 'snow wording');
  assert.ok(found(f, /After a storm event "heavy_snow"/), 'storm event');
});

test('home fit catches a gutter job in a condo and a pool step in a home without a pool', async () => {
  const o = await outputs('calgary-condo-a');
  const before = run('home fit', o).length;
  o.plan.tasks[0] = { ...o.plan.tasks[0], id: 'x-gutters', title: 'Clean the gutters', safety: false, how: ['Scoop out the gutters.'], how_short: ['Scoop out the gutters.'] };
  o.plan.tasks[1] = { ...o.plan.tasks[1], id: 'x-pool', safety: false, how: [...o.plan.tasks[1].how, 'Test the pool water.'] };
  const f = run('home fit', o);
  assert.ok(f.length > before);
  assert.ok(found(f, /x-gutters \| gutters not in this home/));
  assert.ok(found(f, /x-pool \| pool not in this home/));
});

test('data catches a row with no typical life, a safety job with no source and a §3.3a flag that is wrong', async () => {
  const o = await outputs('calgary-detached-a');
  o.plan.systems[0] = { ...o.plan.systems[0], life_text: null } as never;
  const safe = o.plan.tasks.find((t) => t.safety)!;
  safe.sources = [];
  const g = o.plan.tasks.find((t) => t.id === 'gutter-clean');
  if (g) g.safety = true;
  const f = run('data', o);
  assert.ok(found(f, /has no typical life/));
  assert.ok(found(f, new RegExp(`${safe.id} \\| safety job with no source`)));
  if (g) assert.ok(found(f, /gutter-clean \| safety flag on a job §3.3a took it off/));
});

test('data catches a replacement cost with no checked source and a Know your home safety item with no source', async () => {
  const o = await outputs('calgary-detached-a');
  const s = o.plan.systems.find((x) => x.cost && x.cost.low !== null)!;
  s.cost = { ...s.cost!, low: 1, high: 2 };
  s.system_id = 'x-no-such-system';
  const it = o.plan.checklist!.items.find((x) => x.safety)!;
  it.sources = [];
  const g = o.plan.checklist!.items.find((x) => x.id === 'find-water-shutoff');
  if (g) g.safety = true;
  const t = o.plan.tasks[0];
  t.cost = { low: 10, high: 20, currency: 'CAD', label: 'x', estimate: true } as never;
  const f = run('data', o);
  assert.ok(found(f, /has a cost with no entry in the costs file/), 'cost');
  assert.ok(found(f, new RegExp(`plan ${t.id} \\| cost with no source for the figure`)), 'task cost');
  assert.ok(found(f, new RegExp(`checklist ${it.id} \\| safety item with no source`)), 'checklist source');
  if (g) assert.ok(found(f, /checklist find-water-shutoff \| safety flag on an item §3.3a took it off/), 'checklist flag');
});

test('layout catches Start here running over, a page holding only a QR block and an empty month page', async () => {
  const o = await outputs('calgary-detached-a');
  assert.deepEqual(run('layout', o), []);
  const s = o.pdfPages.findIndex((p) => p.includes('START HERE: YOUR NEXT 30 DAYS'));
  o.pdfPages.splice(s + 1, 0, 'DAVE SAYS FIX IT header\nSTART HERE: YOUR NEXT 30 DAYS (continued)\nmore cards and more cards\nfooter Page 3');
  o.pdfPages.push("DAVE SAYS FIX IT header\nScan for this month's jobs and videos\nfooter Page 40");
  const m = o.modelPages.find((p) => p.kind === 'month')!;
  m.blocks = [];
  const f = run('layout', o);
  assert.ok(found(f, /Start here runs onto a second page/));
  assert.ok(found(f, /page holds only a QR block/));
  assert.ok(found(f, /month page has no jobs/));
});

test('dates and labels catch an off-season date, a wrong How often, a duplicate in a month and an unknown How often', async () => {
  const o = await outputs('calgary-detached-a');
  const f0 = run('dates and labels', o).filter((x) => !/twice-yearly job only/.test(x.detail));
  assert.deepEqual(f0, []);
  const m = o.plan.tasks.find((t) => t.season_windows.length === 1)!;
  const w = m.season_windows[0];
  const outside = Number(w.end.slice(0, 2)) % 12 + 1;   // the month after the window ends
  m.plan_dates = [`2027-${String(outside).padStart(2, '0')}-15`];
  const y = o.plan.tasks.find((t) => /^Yearly \(/.test(t.how_often) || /^Yearly, /.test(t.how_often))!;
  y.how_often = 'Yearly (mid-February)';
  y.plan_dates = ['2027-05-15'];
  const d = o.plan.tasks.find((t) => t.frequency === 'yearly' && t !== y && t !== m)!;
  o.plan.tasks.push({ ...d });
  o.plan.tasks.push({ ...d, id: 'x-shape', title: 'Odd one', how_often: 'Now and then' });
  const f = run('dates and labels', o);
  assert.ok(found(f, new RegExp(`${m.id} \\| .* is outside its season`)), 'off-season');
  assert.ok(found(f, new RegExp(`${y.id} \\| How often "Yearly \\(mid-February\\)" but the date is 2027-05-15`)), 'how often');
  assert.ok(found(f, /twice in the month/), 'duplicate');
  assert.ok(found(f, /calendar writer refused the plan/), 'the calendar writer refuses an off-season date too');
  assert.ok(found(f, /x-shape \| How often "Now and then" has a shape/), 'unknown shape');
});

test('emails catch more than 3 jobs, a link outside the allowed pages and a wrong subject', async () => {
  const o = await outputs('calgary-detached-a');
  assert.deepEqual(run('emails', o), []);
  const e = o.emails.find((x) => /your top 3 jobs/.test(x.subject))!;
  const extra = o.plan.tasks.filter((t) => !e.html.includes(`#${t.id}"`)).slice(0, 2);
  e.html += extra.map((t) => `<a href="https://davesaysfixit.test/g/tok/${e.ym}#${t.id}">x</a>`).join('') + '<a href="https://example.com/offer">deal</a>';
  e.subject = e.subject.replace(/your top 3 jobs.*/, 'your top 2 jobs');
  const f = run('emails', o);
  assert.ok(found(f, /jobs in the email \(top 3 rule\)/), 'top 3');
  assert.ok(found(f, /link outside the allowed pages: https:\/\/example.com\/offer/), 'link');
  assert.ok(found(f, /subject ".*" should end/), 'subject');
});

test('plan page catches an outside link, a missing job anchor, a job the plan lacks, an email address and a broken email link', async () => {
  const o = await outputs('calgary-detached-a');
  assert.deepEqual(run('plan page', o), []);
  const pg = o.pages.find((x) => x.ym)!;
  const e = o.emails.find((x) => x.ym === pg.ym)!;
  const t = o.plan.tasks.find((x) => pg.html.includes(` id="${x.id}"`))!;
  pg.html = pg.html.replace(` id="${t.id}"`, '').replace('</footer>', '<a href="https://example.com/offer">deal</a><span class="name">Paint the fence purple</span><p>sam@example.com</p></footer>');
  e.html += `<a href="https://davesaysfixit.test/g/tok/${pg.ym}#not-a-job">x</a>`;
  const f = run('plan page', o);
  assert.ok(found(f, /link outside the allowed pages: https:\/\/example.com\/offer/), 'link');
  assert.ok(found(f, new RegExp(`no anchor for ${t.id}`)), 'anchor');
  assert.ok(found(f, /job "Paint the fence purple" isn't in the plan/), 'job');
  assert.ok(found(f, /email address other than help@/), 'email');
  assert.ok(found(f, /email links to #not-a-job/), 'email link');
});

test('climate fit reads the plan page', async () => {
  const o = await outputs('miami-detached-a');
  o.pages[0].html = o.pages[0].html.replace('</main>', '<p>Shovel the snow off the walk.</p></main>');
  assert.ok(found(run('climate fit', o), /plan page \| snow or meltwater wording.*Shovel/));
});

/** One home where each group C entry turns up (from the full sweep). */
const C_SAMPLES: Record<string, string> = {
  C4: 'miami-detached-a', C5: 'houston-detached-a', C6: 'miami-townhouse-a',
  C7: 'calgary-detached-b', C8: 'calgary-townhouse-a', C9: 'calgary-detached-a', C10: 'calgary-condo-a', C11: 'calgary-condo-a', C12: 'toronto-mobile-a',
  C13: 'calgary-detached-a', C14: 'calgary-condo-a', C15: 'calgary-detached-a', C16: 'calgary-detached-a', C17: 'calgary-detached-b', C18: 'calgary-detached-a',
  C19: 'calgary-detached-a', C20: 'houston-detached-b', C23: 'calgary-detached-b', C24: 'calgary-townhouse-a',
};

test('every group C entry still turns up (take fixed ones off src/after-launch.ts and docs/after-launch.md)', async () => {
  assert.deepEqual(Object.keys(C_SAMPLES), AFTER_LAUNCH.map((k) => k.id));
  const byHome = new Map<string, Failure[]>();
  for (const id of new Set(Object.values(C_SAMPLES))) byHome.set(id, await sweepHome(home(id)));
  for (const k of AFTER_LAUNCH) assert.ok(byHome.get(C_SAMPLES[k.id])!.some(k.match), `${k.id} (${k.title}) no longer turns up in ${C_SAMPLES[k.id]}`);
});
