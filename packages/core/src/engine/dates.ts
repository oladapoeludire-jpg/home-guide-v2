// Calendar-date helpers. Dates are 'YYYY-MM-DD' strings; arithmetic uses UTC so time zones never matter.
// Pure: no clock.

export function toDate(s: string): Date {
  return new Date(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10))));
}

export function fmt(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(s: string, n: number): string {
  const d = toDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000);
}

/** Month-day ('MM-DD') in a given year; 29 February becomes 1 March in other years. */
export function onYear(mmdd: string, year: number): string {
  if (mmdd === '02-29' && !(year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0))) return `${year}-03-01`;
  return `${year}-${mmdd}`;
}

/** Saturday on or after (dir = 1) or on or before (dir = -1). */
export function saturday(s: string, dir: 1 | -1): string {
  const wd = toDate(s).getUTCDay(); // 0 Sunday .. 6 Saturday
  return addDays(s, dir === 1 ? (6 - wd + 7) % 7 : -((wd + 1) % 7));
}

export function monthIndex(s: string): number {
  return Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7)) - 1;
}

/** Is month-day 'MMDD' inside a window that may run across New Year? */
export function inWindow(mmdd: string, start: string, end: string): boolean {
  return start <= end ? mmdd >= start && mmdd <= end : mmdd >= start || mmdd <= end;
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
