// Plan format v1.4.0: the one fixed schema between the engine and everything else.
// The JSON Schema (plan.schema.json) is the source of truth; these types mirror it for TypeScript code.
import { readFileSync } from 'node:fs';
import { checkSchema, type Schema } from './schema-check.ts';

export { checkSchema, realDate, type Schema } from './schema-check.ts';

export const PLAN_VERSION = '1.4.0';
/** Major versions a writer built for this package accepts. */
export const PLAN_MAJOR = 1;

export const planSchema: Schema = JSON.parse(readFileSync(new URL('../plan.schema.json', import.meta.url), 'utf8'));

export type Country = 'CA' | 'US';
export type DateString = string; // YYYY-MM-DD
export type MMDD = string; // e.g. "1001"

export interface Flag { name: string; label: string }
export interface SourceRef { publisher: string; title: string; url: string }
export interface TaskCost { low: number; high: number; currency: 'CAD' | 'USD'; label: string; estimate: boolean }

export interface PlanTask {
  id: string; title: string; category: string; category_label: string; why: string;
  how: string[]; how_short: string[]; minutes: [number, number]; who: 'DIY' | 'Pro' | 'DIY or Pro';
  cost: TaskCost | null; frequency: 'once' | 'yearly' | 'twice_yearly' | 'every_n_years' | 'monthly';
  every_years: number | null; repeat_rule: string; priority: number; safety: boolean; condo_note: string | null;
  sources: SourceRef[]; plan_dates: DateString[]; season_windows: { start: MMDD; end: MMDD }[];
  due_month_label: string; task_url: string | null;
  /** 1.4.0: how often the job comes round, in plain words ("Yearly, around snowmelt (mid-April)") */
  how_often: string;
  /** 1.1.0: set when the task is a catch-up; plan_dates keep the usual climate dates. */
  catch_up_date?: string | null;
}

export interface AfterStormTask {
  id: string; title: string; category: string; category_label: string; why: string;
  how: string[]; how_short: string[]; minutes: [number, number]; who: 'DIY' | 'Pro' | 'DIY or Pro';
  cost: TaskCost | null; event: string; priority: number; safety: boolean; condo_note: string | null;
  sources: SourceRef[]; task_url: string | null;
}

export interface PlanSystem {
  row: 'heating' | 'air_conditioning' | 'water_heater' | 'roof' | 'sump_pump';
  system_id: string; label: string; plan_year: number | null;
  plan_source: 'From your answers' | 'Estimated from year built' | null;
  life_low: number | null; life_high: number | null; life_text: string | null; watch_at_least: boolean;
  status: 'OK' | 'Watch' | 'Plan to replace' | null; status_text: string | null; tip: string | null;
  cost: { low: number | null; high: number | null; open_ended: boolean; currency: 'CAD' | 'USD'; note: string | null } | null;
}

export interface Shutoff { id: string; label: string; how: string; where_to_look: string; sources: SourceRef[] }
export interface IfThisHappens { id: string; title: string; steps: string[]; sources: SourceRef[] }
export interface Call { id: string; label: string; number: string | null; where_to_find: string | null; extra_blanks: string[] }

export interface Plan {
  meta: { plan_version: '1.4.0'; engine_version: string; data_version: string; lookup_version: string; answers_version: string; as_of: DateString };
  home: {
    first_name: string | null; postal_code: string; lookup_key: string; country: Country; province_state: string | null;
    place_name: { text: string; kind: 'near' | 'in' };
    home_type: 'detached' | 'townhouse' | 'condo' | 'mobile';
    year_built: 'before_1950' | '1950_79' | '1980_99' | '2000_14' | '2015_plus' | 'not_sure';
    answers: Record<string, string | boolean | null>;
  };
  units: { currency: 'CAD' | 'USD'; currency_label: 'Cost (CAD)' | 'Cost (USD)'; temperature: 'C' | 'F'; date_format: 'mmm d, yyyy' };
  climate: {
    lookup_key: string; confidence: 'normal' | 'low' | 'fallback'; frost_group: 'regular' | 'some_years' | 'never' | 'unknown';
    frost_estimated: boolean; flags: Flag[]; unknown_flags: Flag[]; dates: Record<string, string | null>;
  };
  tasks: PlanTask[];
  after_storm: AfterStormTask[];
  systems: PlanSystem[];
  emergency: { shutoffs: Shutoff[]; who_to_call: Call[]; trades: string[]; /** 1.3.0 */ if_this_happens: IfThisHappens[] };
  credits: { text: string; links: { label: string; url: string }[] }[];
  /** 1.2.0 */
  checklist?: { title: 'First 90 days' | 'Catch-up checklist'; items: { id: string; title: string; minutes: number; note: string; steps: string[]; who: 'DIY' | 'Pro' | 'DIY or Pro'; blank: string | null; safety: boolean; sources: SourceRef[] }[] };
}

/** Check a plan against plan.schema.json. Returns a list of problems (empty when valid). */
export function validatePlan(plan: unknown): string[] {
  return checkSchema(plan, planSchema);
}

/** For writers: refuse any plan whose major version this package doesn't know. */
export function assertPlanVersion(plan: { meta?: { plan_version?: string } }): void {
  const v = plan?.meta?.plan_version ?? '';
  if (Number(v.split('.')[0]) !== PLAN_MAJOR) throw new Error(`Plan version ${v || '(missing)'} is not supported (expects ${PLAN_MAJOR}.x)`);
}
