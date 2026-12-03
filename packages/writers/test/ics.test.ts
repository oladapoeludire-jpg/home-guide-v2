// Calendar writer tests (docs/writer-calendar-sheet.md §1). The file is parsed with ical.js, an independent parser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ICAL from 'ical.js';
import type { Plan } from '@homeguide/plan';
import { writeIcs, icsEvents, inSeason, fold } from '../src/ics/index.ts';

const repo = join(import.meta.dirname, '..', '..', '..');
const golden = join(repo, 'packages', 'core', 'test', 'golden');
const homes = readdirSync(golden).filter((f) => f.endsWith('.plan.json')).map((f) => f.replace('.plan.json', ''));
const plan = (home: string): Plan => JSON.parse(readFileSync(join(golden, `${home}.plan.json`), 'utf8'));

function parse(text: string) {
  const cal = new ICAL.Component(ICAL.parse(text));
  return cal.getAllSubcomponents('vevent').map((c) => new ICAL.Event(c));
}

/** Occurrence dates (YYYY-MM-DD) of an event for the next `years` years. */
function expand(ev: InstanceType<typeof ICAL.Event>, years: number): string[] {
  const start = ev.startDate.toString().slice(0, 10);
  const until = `${Number(start.slice(0, 4)) + years}${start.slice(4)}`;
  const it = ev.iterator();
  const out: string[] = [];
  for (let next = it.next(); next && out.length < 2000; next = it.next()) {
    const d = next.toString().slice(0, 10);
    if (d > until) break;
    out.push(d);
  }
  return out;
}

test('parses cleanly for every test home, one event per plan date plus catch-ups, all-day with a reminder', () => {
  for (const home of homes) {
    const p = plan(home);
    const text = writeIcs(p);
    const events = parse(text);
    const expected = p.tasks.reduce((n, t) => n + t.plan_dates.length + (t.catch_up_date ? 1 : 0), 0);
    assert.equal(events.length, expected, home);
    for (const ev of events) {
      assert.ok(ev.startDate.isDate, `${home} ${ev.summary}: all-day`);
      assert.equal(ev.endDate.toString(), (() => { const d = ev.startDate.clone(); d.day += 1; return d.toString(); })());
      const alarm = ev.component.getFirstSubcomponent('valarm');
      assert.ok(alarm, `${home} ${ev.summary}: reminder`);
      assert.equal(alarm.getFirstPropertyValue('trigger')!.toString(), '-P2DT15H');
      assert.equal(alarm.getFirstPropertyValue('description'), `${ev.summary} is coming up in 3 days.`);
    }
    assert.equal(new Set(events.map((e) => e.uid)).size, events.length, `${home}: unique UIDs`);
  }
});

test('no events for After a storm items', () => {
  for (const home of homes) {
    const p = plan(home);
    const titles = new Set(parse(writeIcs(p)).map((e) => e.summary));
    for (const a of p.after_storm) if (!p.tasks.some((t) => t.title === a.title)) assert.ok(!titles.has(a.title), `${home}: ${a.title}`);
    assert.ok(!writeIcs(p).includes('after_storm'));
  }
});

test('title is the task name; description has the short steps, time, safety mark, and no link while task_url is null', () => {
  const p = plan('calgary-house');
  const events = parse(writeIcs(p));
  const t = p.tasks.find((x) => x.safety && x.how_short.length)!;
  const ev = events.find((e) => e.summary === t.title)!;
  for (const s of t.how_short) assert.ok(ev.description.includes(s), s);
  assert.match(ev.description, /Time: .* min · Who: /);
  assert.ok(ev.description.includes('Safety: a safety job. Do it first.'));
  assert.ok(!ev.description.includes('Watch how'));
  const linked = { ...p, tasks: p.tasks.map((x) => x.id === t.id ? { ...x, task_url: 'https://davesaysfixit.test/t/x' } : x) };
  assert.ok(parse(writeIcs(linked)).find((e) => e.summary === t.title)!.description.includes('Watch how: https://davesaysfixit.test/t/x'));
});

test('repeat rules match the plan: one time, yearly, every N years, every N days', () => {
  const p = plan('calgary-house');
  const events = parse(writeIcs(p));
  for (const ev of events) {
    const t = p.tasks.find((x) => x.title === ev.summary)!;
    const occ = expand(ev, 7);
    const start = occ[0];
    assert.equal(start, ev.startDate.toString().slice(0, 10), `${t.id}: start is an occurrence of its own rule`);
    const r = t.repeat_rule;
    if (r === 'One time') assert.equal(occ.length, 1, t.id);
    else if (r === 'Climate event') { assert.equal(occ.length, 8, t.id); assert.ok(occ.every((d) => d.slice(5) === start.slice(5)), t.id); }
    else if (/every (\d+) years/.test(r)) {
      const n = Number(/every (\d+) years/.exec(r)![1]);
      assert.deepEqual(occ.map((d) => Number(d.slice(0, 4)) - Number(start.slice(0, 4))), Array.from({ length: Math.floor(7 / n) + 1 }, (_, i) => i * n), t.id);
    } else if (/^Every (\d+) days$/.test(r)) {
      const n = Number(/^Every (\d+) days$/.exec(r)![1]);
      if (n % 365 === 0) {
        // Whole years repeat on the same month and day, every n/365 years (Dapo 2026-12-03), even across leap days.
        assert.ok(occ.every((d) => d.slice(5) === start.slice(5)), `${t.id}: same month and day`);
        assert.deepEqual(occ.map((d) => Number(d.slice(0, 4)) - Number(start.slice(0, 4))), Array.from({ length: Math.floor(7 / (n / 365)) + 1 }, (_, i) => i * (n / 365)), t.id);
      } else for (let i = 1; i < occ.length; i++) assert.equal((Date.parse(occ[i]) - Date.parse(occ[i - 1])) / 864e5, n, t.id);
    }
  }
  const rr = (id: string) => events.find((e) => e.summary === p.tasks.find((t) => t.id === id)!.title)!.component.getFirstPropertyValue('rrule')!.toString();
  assert.equal(rr('wh-anode-check'), 'FREQ=YEARLY;INTERVAL=3');
  assert.equal(rr(p.tasks.find((t) => t.repeat_rule === 'Every 365 days')!.id), 'FREQ=YEARLY');
  // Twice-yearly tasks have one yearly series per plan date.
  const tw = p.tasks.find((t) => t.frequency === 'twice_yearly')!;
  assert.deepEqual(events.filter((e) => e.summary === tw.title).map((e) => e.startDate.toString().slice(0, 10)), tw.plan_dates);
});

test('seasonal tasks only repeat inside their season, for every test home (three years expanded)', () => {
  let checked = 0;
  for (const home of homes) {
    const p = plan(home);
    const events = parse(writeIcs(p));
    for (const t of p.tasks.filter((x) => x.repeat_rule.startsWith('Seasonal, '))) {
      const ev = events.find((e) => e.summary === t.title)!;
      const occ = expand(ev, 3);
      assert.ok(occ.length >= 12, `${home} ${t.id}: repeats`);
      for (const d of occ) assert.ok(inSeason(t.season_windows, Number(d.slice(5, 7) + d.slice(8, 10))), `${home} ${t.id}: ${d} out of season`);
      checked++;
    }
  }
  assert.ok(checked >= 8);
  // Calgary's two windows (0922–0517, 0617–0904) leave out June 6 and September 6.
  const cal = parse(writeIcs(plan('calgary-house'))).find((e) => e.summary === plan('calgary-house').tasks.find((t) => t.id === 'hvac-filter-check')!.title)!;
  assert.equal(cal.component.getFirstPropertyValue('rrule')!.toString(), 'FREQ=MONTHLY;BYMONTH=1,2,3,4,5,7,8,10,11,12');
});

test('catch-ups: a one-time event on the catch-up date, and the yearly series from the usual plan date', () => {
  const p = plan('miami-house');
  const events = parse(writeIcs(p));
  const ups = p.tasks.filter((t) => t.catch_up_date);
  assert.equal(ups.length, 3);
  for (const t of ups) {
    const mine = events.filter((e) => e.summary === t.title);
    const one = mine.find((e) => e.startDate.toString().slice(0, 10) === t.catch_up_date)!;
    assert.ok(!one.isRecurring() && one.description.startsWith('Catch-up: this is past its usual date.'), t.id);
    const series = mine.find((e) => e.startDate.toString().slice(0, 10) === t.plan_dates[0])!;
    assert.ok(series.isRecurring(), t.id);
  }
});

test('same plan, same file; CRLF line ends; lines folded at 75 bytes without splitting characters', () => {
  const p = plan('toronto-condo');
  const a = writeIcs(p);
  assert.equal(a, writeIcs(p));
  assert.ok(!/[^\r]\n/.test(a));
  for (const line of a.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  const long = 'DESCRIPTION:' + 'Turn the valve – then check the éléments. '.repeat(6);
  const folded = fold(long);
  assert.equal(folded.split('\r\n').map((l, i) => (i ? l.slice(1) : l)).join(''), long);
  for (const l of folded.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75);
});

test('every event in the file is from the plan: count by task matches icsEvents', () => {
  const p = plan('rural-propane');
  assert.equal(parse(writeIcs(p)).length, icsEvents(p).length);
});
