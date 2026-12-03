// Writer 2: the calendar file (docs/writer-calendar-sheet.md §1). Reads only the plan.
// One series per plan date, all-day on the plan's Saturday, repeating as the plan's repeat rule says.
// After-storm items are never read, so they never get events.
import { createHash } from 'node:crypto';
import type { Plan, PlanTask } from '@homeguide/plan';
import { taskMeta } from '../pdf/model.ts';

export interface IcsOptions {
  /** Stable id for this buyer's plan, used in every UID. Defaults to a hash of the home and the plan's start date. */
  planId?: string;
}

const SAFETY = 'Safety: a safety job. Do it first.';
const CATCH_UP = 'Catch-up: this is past its usual date. Do it soon.';

/** Plan in, .ics text out (CRLF line ends, folded at 75 bytes). */
export function writeIcs(plan: Plan, opts: IcsOptions = {}): string {
  const planId = opts.planId ?? createHash('sha256')
    .update(`${plan.home.postal_code}|${plan.home.first_name ?? ''}|${plan.meta.as_of}`).digest('hex').slice(0, 16);
  const stamp = `${plan.meta.as_of.replaceAll('-', '')}T000000Z`;
  const name = plan.home.first_name ? `${plan.home.first_name}'s home plan` : 'Your home plan';
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dave Says Fix It//Home plan//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(name)}`,
  ];
  for (const ev of icsEvents(plan)) {
    lines.push('BEGIN:VEVENT', `UID:${ev.task.id}-${ev.n}@${planId}.davesaysfixit`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(ev.date)}`, `DTEND;VALUE=DATE:${compact(addDays(ev.date, 1))}`);
    if (ev.rrule) lines.push(`RRULE:${ev.rrule}`);
    lines.push(`SUMMARY:${esc(ev.task.title)}`, `DESCRIPTION:${esc(description(ev.task, ev.catchUp))}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P2DT15H', `DESCRIPTION:${esc(`${ev.task.title} is coming up in 3 days.`)}`, 'END:VALARM',
      'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export interface IcsEvent { task: PlanTask; n: number; date: string; rrule: string | null; catchUp: boolean }

/** The events the file holds, in plan order. Exported for tests. */
export function icsEvents(plan: Plan): IcsEvent[] {
  const out: IcsEvent[] = [];
  for (const t of plan.tasks) {
    let n = 1;
    if (t.catch_up_date) out.push({ task: t, n: n++, date: t.catch_up_date, rrule: null, catchUp: true });
    for (const date of t.plan_dates) out.push({ task: t, n: n++, date, rrule: rrule(t, date), catchUp: false });
  }
  return out;
}

/** The repeat rule for one series starting on `date`. The start date is always an occurrence of its own rule. */
export function rrule(t: PlanTask, date: string): string | null {
  const r = t.repeat_rule;
  if (r === 'One time') return null;
  if (r === 'Climate event') return 'FREQ=YEARLY';
  const years = /^Climate event, every (\d+) years$/.exec(r);
  if (years) return `FREQ=YEARLY;INTERVAL=${years[1]}`;
  const days = /^Every (\d+) days$/.exec(r);
  if (days) {
    // Dapo 2026-12-03: whole years repeat yearly (every 365 days -> yearly, 1,095 days -> every 3 years), so dates don't drift after leap days.
    // The Sheet still counts N days from Last done.
    const n = Number(days[1]);
    if (n % 365 === 0) return n === 365 ? 'FREQ=YEARLY' : `FREQ=YEARLY;INTERVAL=${n / 365}`;
    return `FREQ=DAILY;INTERVAL=${n}`;
  }
  if (/^Seasonal, every \d+ days$/.test(r)) {
    const months = seasonalMonths(t.season_windows, Number(date.slice(8, 10)));
    const startMonth = Number(date.slice(5, 7));
    if (!months.includes(startMonth)) throw new Error(`${t.id}: plan date ${date} is outside its season`);
    return `FREQ=MONTHLY;BYMONTH=${months.join(',')}`;
  }
  throw new Error(`${t.id}: unknown repeat rule "${r}"`);
}

/** Months (1-12) where the given day of the month falls inside one of the season windows. */
export function seasonalMonths(windows: { start: string; end: string }[], dayOfMonth: number): number[] {
  const months: number[] = [];
  for (let m = 1; m <= 12; m++) if (inSeason(windows, m * 100 + dayOfMonth)) months.push(m);
  return months;
}

/** True when MMDD (as a number) falls inside a window; windows can run across New Year. Same test as the Sheet's V and Y. */
export function inSeason(windows: { start: string; end: string }[], mmdd: number): boolean {
  return windows.some(({ start, end }) => {
    const s = Number(start), e = Number(end);
    return s <= e ? mmdd >= s && mmdd <= e : mmdd >= s || mmdd <= e;
  });
}

function description(t: PlanTask, catchUp: boolean): string {
  const m = taskMeta(t);
  const parts: string[] = [];
  if (catchUp) parts.push(CATCH_UP, '');
  t.how_short.forEach((s, i) => parts.push(`${i + 1}. ${s}`));
  parts.push('', `Time: ${m.time} · Who: ${m.who}`);
  if (t.safety) parts.push(SAFETY);
  if (t.task_url) parts.push(`Watch how: ${t.task_url}`);
  return parts.join('\n');
}

const compact = (d: string) => d.replaceAll('-', '');

function addDays(d: string, n: number): string {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

/** RFC 5545 text escaping: backslash, semicolon, comma, newline. */
export function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Fold a content line at 75 bytes without splitting a UTF-8 character; continuation lines start with a space. */
export function fold(line: string): string {
  const out: string[] = [];
  let cur = '', bytes = 0, limit = 75;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > limit) { out.push(cur); cur = ' '; bytes = 1; limit = 75; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n');
}
