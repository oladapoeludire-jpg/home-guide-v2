// Answers: the engine's other input. Version 1.0.0, built from data/vocab.json. Pure functions.
import { allHold } from '../data/conditions.ts';
import type { Data, Vocab } from '../data/types.ts';
import { normalisePostal } from '../data/lookup.ts';

export const ANSWERS_VERSION = '1.0.0';

export type Answers = Record<string, string | boolean | null | undefined>;
export type FilledAnswers = Record<string, string | boolean>;

/** Problems with the answers as given (empty when fine). Unknown keys and values are errors, not ignored. */
export function validateAnswers(answers: Answers, vocab: Vocab): string[] {
  const errs: string[] = [];
  const byKey = new Map(vocab.intake.map((q) => [q.key, q]));
  for (const [k, v] of Object.entries(answers)) {
    const q = byKey.get(k);
    if (!q) { errs.push(`unknown answer "${k}"`); continue; }
    if (v === null || v === undefined) continue;
    if (q.type === 'bool' && typeof v !== 'boolean') errs.push(`${k}: expected true or false`);
    if (q.type === 'choice' && !(typeof v === 'string' && q.values!.some((x) => x.value === v))) errs.push(`${k}: "${String(v)}" is not one of ${q.values!.map((x) => x.value).join(', ')}`);
    if (q.type === 'text' && typeof v !== 'string') errs.push(`${k}: expected text`);
    if (q.type === 'text' && typeof v === 'string' && q.pattern && !new RegExp(q.pattern).test(v.trim())) errs.push(`${k}: "${v}" isn't a valid value`);
  }
  for (const q of vocab.intake) if (q.required && (answers[q.key] === undefined || answers[q.key] === null || answers[q.key] === '')) errs.push(`missing required answer "${q.key}"`);
  if (typeof answers.postal_code === 'string' && !normalisePostal(answers.postal_code)) errs.push(`postal_code: "${answers.postal_code}" isn't a Canadian postal code or a US ZIP`);
  return errs;
}

/**
 * Every intake key with safe defaults applied, never-asked keys with their defaults, and the derived keys that
 * stage 1 needs (country, province, has_gas). The other derived keys are worked out in stage 2.
 */
export function fillAnswers(answers: Answers, data: Data): FilledAnswers {
  const out: FilledAnswers = {};
  for (const q of data.vocab.intake) {
    const v = answers[q.key];
    if (v !== undefined && v !== null && v !== '') out[q.key] = v;
    else if (q.default !== undefined) out[q.key] = q.default;
  }
  // "Not sure" home type counts as detached (old engine default, kept).
  if (out.home_type === 'not_sure') out.home_type = 'detached';
  // "Not sure" (no answer) with a default rule: the first rule that holds, else the plain default (engine-spec §3.1a).
  for (const q of data.vocab.intake) {
    const v = answers[q.key];
    if (q.default_rule && (v === undefined || v === null || v === '')) {
      const hit = q.default_rule.find((r) => allHold([r.if], out));
      if (hit) out[q.key] = hit.value;
    }
  }
  // A question that isn't asked for this home takes its hidden value (Dapo, review of 3be2592: condos aren't asked about
  // the foundation and have no basement or crawl space of their own).
  for (const q of data.vocab.intake) {
    if (q.hidden_value !== undefined && q.shows_if && !allHold(q.shows_if, out)) out[q.key] = q.hidden_value;
  }
  for (const k of data.vocab.never_asked) {
    const hit = k.default_rule?.find((r) => allHold([r.if], out));
    if (hit) out[k.key] = hit.value;
    else if (k.default !== undefined) out[k.key] = k.default;
  }
  const pc = normalisePostal(String(out.postal_code ?? ''));
  if (pc) {
    out.postal_code = pc.postal;
    out.country = pc.country;
    const region = (pc.country === 'CA' ? data.places.places[pc.postal.slice(0, 3)] : data.places.places[pc.postal])?.[1];
    if (pc.country === 'CA' && region) out.province = region;
  }
  out.has_gas = out.heating_type === 'gas_furnace' || (out.heating_type === 'boiler' && out.boiler_fuel === 'gas')
    || out.water_heater_type === 'tank_gas' || out.water_heater_type === 'tankless_gas'
    || out.has_gas_fireplace === true || out.has_gas_range === true;
  return out;
}
