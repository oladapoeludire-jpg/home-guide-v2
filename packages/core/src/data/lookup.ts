// Climate lookup: postal code -> lookup key, and the short string format (version step10) -> fields. Pure functions.
import type { Lookup } from './types.ts';

export const LOOKUP_VERSION = 'step10';
export const ENTRY_PATTERN = /^[01?]{16}(?:\d{4}|\?{4}|-{4}){13}[nlf][rsn?]e?$/;
export const KEY_PATTERN = /^(?:[A-Z]\d[A-Z]|\d{5}|\d{3}\*)$/;

const CONF: Record<string, 'normal' | 'low' | 'fallback'> = { n: 'normal', l: 'low', f: 'fallback' };
const GROUP: Record<string, 'regular' | 'some_years' | 'never' | 'unknown'> = { r: 'regular', s: 'some_years', n: 'never', '?': 'unknown' };

export interface Climate {
  flags: Record<string, boolean | null>;
  /** MM-DD, 'none' (doesn't happen here) or null (unknown). */
  dates: Record<string, string | null>;
  confidence: 'normal' | 'low' | 'fallback';
  frostGroup: 'regular' | 'some_years' | 'never' | 'unknown';
  frostEstimated: boolean;
}

export function realMMDD(mmdd: string): boolean {
  const m = Number(mmdd.slice(0, 2)), d = Number(mmdd.slice(2, 4));
  if (m < 1 || m > 12 || d < 1) return false;
  return d <= [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

export function decodeEntry(s: string, lookup: Lookup): Climate {
  if (!ENTRY_PATTERN.test(s)) throw new Error(`Bad climate lookup entry: ${s}`);
  const flags: Record<string, boolean | null> = {};
  lookup.flags.forEach((code, i) => { flags[lookup.flag_names[code]] = s[i] === '?' ? null : s[i] === '1'; });
  const dates: Record<string, string | null> = {};
  lookup.dates.forEach((code, i) => {
    const t = s.slice(16 + 4 * i, 20 + 4 * i);
    dates[lookup.date_names[code]] = t === '????' ? null : t === '----' ? 'none' : `${t.slice(0, 2)}-${t.slice(2)}`;
  });
  const rest = s.slice(16 + 4 * lookup.dates.length);
  return { flags, dates, confidence: CONF[rest[0]], frostGroup: GROUP[rest[1]], frostEstimated: rest.slice(2) === 'e' };
}

/** Normalise what the buyer typed. Returns null when it isn't a Canadian postal code or a US ZIP. */
export function normalisePostal(raw: string): { postal: string; country: 'CA' | 'US' } | null {
  const t = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (/^[A-Z]\d[A-Z](\d[A-Z]\d)?$/.test(t)) return { postal: t.length === 6 ? `${t.slice(0, 3)} ${t.slice(3)}` : t, country: 'CA' };
  if (/^\d{5}(-?\d{4})?$/.test(t)) return { postal: t.slice(0, 5), country: 'US' };
  return null;
}

/** The lookup key for a postal code: the FSA in Canada; the ZIP itself in the US, or its ZIP3 fallback. */
export function lookupKey(postal: string, country: 'CA' | 'US', lookup: Lookup): string | null {
  if (country === 'CA') {
    const fsa = postal.slice(0, 3);
    return lookup.e[fsa] ? fsa : null;
  }
  const zip = postal.slice(0, 5);
  if (lookup.e[zip]) return zip;
  return lookup.e[`${zip.slice(0, 3)}*`] ? `${zip.slice(0, 3)}*` : null;
}
