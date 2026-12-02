// Derived keys and the three-state condition check used for task selection. Pure.
// Rules are written out in docs/engine-spec.md.
import { parseCondition } from '../data/conditions.ts';

/** true, false, or null (not known: the buyer said "not sure", or a derived key can't be settled). */
export type Tri = boolean | null;
export type Answers = Record<string, string | boolean | null>;

const OLDER = new Set(['before_1950', '1950_79', '1980_99']);
const UNKNOWN_HEAT = new Set(['not_sure', 'other']);

/** Adds the derived keys (stage 2). Values may be null where the answers can't settle them. */
export function deriveKeys(a: Record<string, string | boolean>): Answers {
  const out: Answers = { ...a };
  const ht = a.heating_type as string;
  const wh = a.water_heater_type as string;
  const boilerFuel = a.boiler_fuel as string;

  // Heating type "wood stove" also means the home has a wood stove; wood burning means a chimney (old engine rule).
  if (ht === 'wood_stove') out.has_wood_stove = true;
  if (out.has_wood_fireplace === true || out.has_wood_stove === true) out.has_chimney = true;

  out.has_forced_air = ['gas_furnace', 'oil_furnace', 'electric_furnace', 'heat_pump'].includes(ht) || a.cooling_type === 'central_ac'
    ? true : UNKNOWN_HEAT.has(ht) ? null : false;

  out.fuel_burning_heat = ['gas_furnace', 'oil_furnace', 'wood_stove'].includes(ht) || (ht === 'boiler' && boilerFuel !== 'electric')
    ? true : UNKNOWN_HEAT.has(ht) ? null : false;

  // Safety key (Dapo 2026-12-01): any fuel-burning appliance, attached garage, fireplace, or "not sure" counts as yes.
  out.has_co_source = out.fuel_burning_heat !== false
    || wh === 'tank_gas' || wh === 'tankless_gas' || wh === 'not_sure'
    || a.has_gas_fireplace === true || a.has_wood_fireplace === true || out.has_wood_stove === true
    || a.has_gas_range === true || a.has_generator === true || a.has_garage === true;
  return out;
}

/**
 * Three-state check of one condition list. false if any condition is definitely false; null if none is false but
 * one depends on a "not sure" answer or an unsettled derived key; true otherwise.
 * "not sure" for year built counts as older (old engine rule: age-of-home checks are included).
 */
export function conditionsTri(conds: string[], a: Answers): Tri {
  let unknown = false;
  for (const c of conds) {
    const r = conditionTri(c, a);
    if (r === false) return false;
    if (r === null) unknown = true;
  }
  return unknown ? null : true;
}

export function conditionTri(expr: string, a: Answers): Tri {
  let unknown = false;
  for (const atom of parseCondition(expr)) {
    const v = a[atom.key];
    let r: Tri;
    if (atom.values === null) r = v === null || v === undefined ? (v === null ? null : false) : v === true;
    else if (v === 'not_sure' && !atom.values.includes('not_sure')) r = atom.key === 'year_built' && atom.values.some((x) => OLDER.has(x)) ? true : null;
    else r = typeof v === 'string' && atom.values.includes(v);
    if (r !== null && atom.negate) r = !r;
    // "!key=x" when the answer is "not sure": the home might not have x, so treat it as true (old engine rule).
    if (r === null && atom.negate && atom.values !== null) r = true;
    if (r === true) return true;
    if (r === null) unknown = true;
  }
  return unknown ? null : false;
}

/** Keys whose "not sure" answer makes a condition list not known (for the heating rule in engine-spec §3.1). */
export function unknownKeys(conds: string[], a: Answers): string[] {
  const keys = new Set<string>();
  for (const c of conds) if (conditionTri(c, a) === null)
    for (const atom of parseCondition(c)) {
      const v = a[atom.key];
      if (v === null || (v === 'not_sure' && atom.values && !atom.values.includes('not_sure'))) keys.add(atom.key);
    }
  return [...keys].sort();
}
