// The engine: answers + data + as-of date in, one plan out.
// Pure: no network, no files, no clock, no randomness, no Claude. The same inputs always give the same plan.
// The whole plan: meta, home, units, climate box, tasks with dates, after-storm list, systems with ages, status and
// What's coming costs, emergency rows and contractor trades, credits (docs/engine-spec.md).
import { PLAN_VERSION, realDate, type Plan } from '@homeguide/plan';
import { ANSWERS_VERSION, fillAnswers, validateAnswers, type Answers } from '../answers/answers.ts';
import { decodeEntry, lookupKey, normalisePostal } from '../data/lookup.ts';
import type { Data } from '../data/types.ts';
import { ENGINE_VERSION } from './version.ts';
import { deriveKeys } from './derive.ts';
import { dateTasks, selectTasks, sortTasks, toAfterStorm, toPlanTask } from './tasks.ts';
import { buildEmergency, buildSystems } from './systems.ts';
import { buildChecklist } from './checklist.ts';

export class PlanError extends Error {
  problems: string[];
  constructor(problems: string[]) {
    super(`Can't build a plan: ${problems.join('; ')}`);
    this.problems = problems;
  }
}

export function buildPlan(answers: Answers, data: Data, asOf: string): Plan {
  const problems = validateAnswers(answers, data.vocab);
  if (!realDate(asOf)) problems.push(`asOf: "${asOf}" isn't a date (YYYY-MM-DD)`);
  const pc = typeof answers.postal_code === 'string' ? normalisePostal(answers.postal_code) : null;
  const key = pc ? lookupKey(pc.postal, pc.country, data.lookup) : null;
  if (pc && !key) problems.push(`postal_code: no climate data for "${pc.postal}"`);
  if (problems.length || !pc || !key) throw new PlanError(problems.length ? problems : ['postal_code is missing']);

  const filled = deriveKeys(fillAnswers(answers, data));
  const climate = decodeEntry(data.lookup.e[key], data.lookup);
  // Flood comes from the buyer's answer, never the postal code: "not sure" or no answer counts as yes.
  climate.flags.flood_prone = filled.flood !== 'no';

  const placeKey = pc.country === 'CA' ? pc.postal.slice(0, 3) : pc.postal;
  const place = data.places.places[placeKey];
  const regionCode = place?.[1] ?? null;
  const placeName = place?.[0]
    ? { text: `near ${place[0]}`, kind: 'near' as const }
    : { text: `in ${regionCode ? data.places.regions[regionCode] ?? regionCode : pc.country === 'CA' ? 'Canada' : 'the United States'}`, kind: 'in' as const };

  const currency = pc.country === 'CA' ? 'CAD' as const : 'USD' as const;
  const { selected } = selectTasks(data, filled, climate);
  const { dated } = dateTasks(selected, { asOf, climate, answers: filled });
  const tasks = sortTasks(dated.filter((d) => d.dates.length).map((d) => toPlanTask(d, data, currency)));
  const afterStorm = selected.filter((x) => x.event).map((x) => toAfterStorm(x, data, currency))
    .sort((a, b) => b.priority - a.priority || (a.id < b.id ? -1 : 1));

  const flagList = (want: boolean | null) => Object.keys(climate.flags).sort()
    .filter((f) => climate.flags[f] === want)
    .map((name) => ({ name, label: data.vocab.climate_flags[name] ?? name }));

  return {
    meta: {
      plan_version: PLAN_VERSION as '1.4.0',
      engine_version: ENGINE_VERSION,
      data_version: data.dataVersion,
      lookup_version: data.lookup.version,
      answers_version: ANSWERS_VERSION,
      as_of: asOf,
    },
    home: {
      first_name: typeof filled.first_name === 'string' && filled.first_name.trim() ? filled.first_name.trim() : null,
      postal_code: pc.postal,
      lookup_key: key,
      country: pc.country,
      province_state: regionCode,
      place_name: placeName,
      home_type: filled.home_type as Plan['home']['home_type'],
      year_built: filled.year_built as Plan['home']['year_built'],
      answers: Object.fromEntries(Object.entries(filled).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))),
    },
    units: pc.country === 'CA'
      ? { currency: 'CAD', currency_label: 'Cost (CAD)', temperature: 'C', date_format: 'mmm d, yyyy' }
      : { currency: 'USD', currency_label: 'Cost (USD)', temperature: 'F', date_format: 'mmm d, yyyy' },
    climate: {
      lookup_key: key,
      confidence: climate.confidence,
      frost_group: climate.frostGroup,
      frost_estimated: climate.frostEstimated,
      flags: flagList(true),
      unknown_flags: flagList(null),
      dates: climate.dates,
    },
    tasks,
    after_storm: afterStorm,
    systems: buildSystems(data, filled, asOf, pc.country, currency),
    emergency: buildEmergency(data, filled),
    checklist: buildChecklist(data, filled),
    credits: [
      {
        text: data.places.credit,
        links: [
          { label: 'GeoNames', url: 'https://www.geonames.org' },
          { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
        ],
      },
      ...(pc.country === 'US' ? [{
        text: 'Termite zones adapted from USDA Forest Service, Subterranean Termites: Their Prevention and Control in Buildings, Home and Garden Bulletin 64 (2006), Figure 1.',
        links: [{ label: 'USDA Forest Service', url: 'https://research.fs.usda.gov/treesearch/26674' }],
      }] : []),
    ],
  };
}
