// The sweep's test homes (Dapo's review of c7cdd66): every home type x 9 places, two different set-ups for each, plus a
// home in each place that answers "not sure" to every question and a condo that answers "not sure" to all the rest (90). Built by code from a fixed seed, so the set is the same on
// every run. The five golden homes (packages/core/test/homes) are separate and don't change.
import type { Answers } from '../../core/src/answers/answers.ts';

export interface SweepHome { id: string; place: string; as_of: string; answers: Answers }

export const PLACES = [
  { id: 'calgary', postal: 'T2E 1A1' },
  { id: 'toronto', postal: 'M5V 2T6' },
  { id: 'halifax', postal: 'B3H 1A1' },
  { id: 'vancouver', postal: 'V6B 1A1' },
  { id: 'rural-on', postal: 'K0L 1B0' },
  { id: 'miami', postal: '33133' },
  { id: 'houston', postal: '77002' },
  { id: 'phoenix', postal: '85004' },
  { id: 'fairbanks', postal: '99701' },
] as const;

export const TYPES = ['detached', 'townhouse', 'condo', 'mobile'] as const;

/** Four "today" dates, so catch-ups, Start here and the 12 months start at different points in the year. */
const AS_OF = ['2027-03-01', '2026-12-15', '2027-06-20', '2027-09-05'];

const V = {
  year_built: ['before_1950', '1950_79', '1980_99', '2000_14', '2015_plus'],
  heating_type: ['gas_furnace', 'oil_furnace', 'electric_furnace', 'boiler', 'heat_pump', 'mini_split', 'electric_baseboard', 'radiant_floor', 'wood_stove', 'other'],
  age: ['under_5', '5_10', '10_15', 'over_15', 'not_sure'],
  boiler_fuel: ['gas', 'oil', 'electric'],
  cooling_type: ['central_ac', 'heat_pump', 'mini_split', 'window', 'evaporative', 'none'],
  water_heater_type: ['tank_gas', 'tank_electric', 'tankless_gas', 'tankless_electric', 'heat_pump'],
  foundation: ['finished_basement', 'unfinished_basement', 'crawlspace', 'slab'],
  flood: ['yes', 'no', 'not_sure'],
  roof_material: ['asphalt_shingle', 'metal', 'tile_slate', 'wood_shake', 'flat'],
  owned_years: ['under_1', '1_5', 'over_5'],
  gas_fuel: ['natural_gas', 'propane'],
  deck_material: ['wood', 'composite'],
  patio_material: ['concrete', 'pavers', 'stone'],
  water_source: ['city', 'well'],
  sewer: ['city', 'septic'],
} as const;

const BOOLS = ['has_wood_fireplace', 'has_gas_fireplace', 'has_wood_stove', 'has_chimney', 'has_generator', 'has_humidifier',
  'has_dehumidifier', 'has_radon_system', 'has_leak_sensors', 'has_dishwasher', 'has_disposal', 'has_gas_range', 'has_dryer',
  'has_skylights', 'has_garage', 'has_porch', 'has_balcony', 'has_grill'] as const;
/** Outside features: houses get them at random; condos only get a balcony, a garage or a grill. */
const OUTSIDE = ['has_gutters', 'has_deck', 'has_patio', 'has_pergola', 'has_lawn', 'has_sprinklers', 'has_fence', 'has_shed',
  'has_retaining_wall', 'has_trees_near_house', 'has_pool', 'has_hot_tub'] as const;
const BELOW = ['has_sump_pump', 'has_backwater_valve', 'has_window_wells', 'has_french_drain'] as const;

/** A small fixed-seed random number generator (mulberry32), so the homes are the same on every run. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function build(): SweepHome[] {
  const homes: SweepHome[] = [];
  const r = rng(20261204);
  let n = 0;
  // Cycle each list with a different step so every value turns up across the set (a test checks this).
  const cyc = <T>(xs: readonly T[], k: number) => xs[(n * k + Math.floor(n / xs.length)) % xs.length];
  for (const place of PLACES) {
    for (const type of TYPES) {
      for (const setup of ['a', 'b']) {
        const a: Answers = { postal_code: place.postal, home_type: type, first_name: n % 3 ? 'Sam' : undefined };
        a.year_built = cyc(V.year_built, 3);
        a.heating_type = cyc(V.heating_type, 7);
        a.heating_age = cyc(V.age, 2);
        if (a.heating_type === 'boiler') a.boiler_fuel = cyc(V.boiler_fuel, 1);
        a.cooling_type = cyc(V.cooling_type, 5);
        a.water_heater_type = cyc(V.water_heater_type, 3);
        a.water_heater_age = cyc(V.age, 3);
        a.flood = cyc(V.flood, 1);
        a.roof_material = cyc(V.roof_material, 3);
        a.roof_age = cyc(V.age, 4);
        a.owned_years = cyc(V.owned_years, 2);
        for (const k of BOOLS) a[k] = r() < 0.4;
        if (type === 'condo') {
          for (const k of OUTSIDE) a[k] = false;
          a.water_source = 'city'; a.sewer = 'city';
          a.has_wood_stove = false; a.has_generator = false;
        } else {
          a.foundation = type === 'mobile' ? (setup === 'a' ? 'crawlspace' : 'slab') : cyc(V.foundation, 3);
          if (a.foundation !== 'slab') for (const k of BELOW) a[k] = r() < 0.5;
          for (const k of OUTSIDE) a[k] = r() < 0.45;
          if (a.has_deck) a.deck_material = cyc(V.deck_material, 1);
          if (a.has_patio) a.patio_material = cyc(V.patio_material, 1);
          a.water_source = place.id === 'rural-on' || r() < 0.15 ? 'well' : 'city';
          a.sewer = place.id === 'rural-on' || r() < 0.15 ? 'septic' : 'city';
        }
        if (a.has_gas_range || a.has_gas_fireplace || a.heating_type === 'gas_furnace' || String(a.water_heater_type).endsWith('gas')) {
          a.gas_fuel = place.id === 'rural-on' || place.id === 'fairbanks' ? 'propane' : cyc(V.gas_fuel, 1);
        }
        for (const k of Object.keys(a)) if (a[k] === undefined) delete a[k];
        homes.push({ id: `${place.id}-${type}-${setup}`, place: place.id, as_of: AS_OF[n % AS_OF.length], answers: a });
        n++;
      }
    }
    // "Not sure" on every question: every choice answered "not sure" and every yes/no left blank.
    homes.push({ id: `${place.id}-all-not-sure`, place: place.id, as_of: AS_OF[n % AS_OF.length], answers: allNotSure(place.postal) });
    n++;
    // "Not sure" home type counts as a detached house, so a condo answering "not sure" to everything else too.
    homes.push({ id: `${place.id}-condo-not-sure`, place: place.id, as_of: AS_OF[n % AS_OF.length], answers: { ...allNotSure(place.postal), home_type: 'condo' } });
    n++;
  }
  return homes;
}

/** Every choice question answered "not sure"; yes/no questions have no "not sure" value, so they're left unanswered. */
export function allNotSure(postal: string): Answers {
  const a: Answers = { postal_code: postal };
  for (const k of ['home_type', 'year_built', 'heating_type', 'heating_age', 'cooling_type', 'water_heater_type', 'water_heater_age',
    'foundation', 'flood', 'roof_material', 'roof_age', 'owned_years', 'boiler_fuel', 'gas_fuel', 'deck_material', 'patio_material']) a[k] = 'not_sure';
  return a;
}

export const HOMES: SweepHome[] = build();
