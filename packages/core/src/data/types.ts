// Shapes of the data files the engine reads. The validator (src/validate) checks the files against these rules.

export type Condition = string; // grammar in data/vocab.json: "key", "!key", "key=a,b", "!key=a", "a|b"

export interface TaskTiming {
  anchor?: string;
  offset_days?: number;
  rule?: string;
  fallback?: { anchor: string; offset_days: number };
  season?: string;
  after?: string;
  if?: Condition;
  /** keep this task's dates inside a named season (§4.8) */
  window?: 'spring' | 'summer' | 'fall' | 'winter';
  /** §4.2 a one-time task tied to a season under way needs this many months of the season left, else it waits for the next season */
  min_months_left?: number;
}

export interface Task {
  id: string;
  category: string;
  title: string;
  why: string;
  how: { text: string; if?: Condition }[];
  how_short: string[];
  minutes: [number, number];
  who: string;
  cost: { USD: [number, number]; CAD: [number, number]; label: string; estimate: boolean } | null;
  frequency: string;
  every_years?: number;
  timing: TaskTiming[] | TaskTiming;
  conditions: Condition[];
  climate_requires: string[];
  climate_boost: string[];
  priority: number;
  safety: boolean;
  section?: string;
  condo_note?: { covered_by?: string; reason?: string };
  replaces?: string[];
  sources: Record<string, unknown>[];
  legacy_sources?: { org: string; title: string }[];
  /**
   * Climate-fit wording (Dapo 2026-12-03, engine-spec §3.8): where the home has no frost, or no heating season, the first
   * matching variant's fields replace the task's own. Fields left out keep the task's own text.
   */
  variants?: TaskVariant[];
}

export interface TaskVariant {
  /** no_frost / no_heating_season / no_hurricane: climate (§3.8). condo: the home is a condo (Dapo, review of c7cdd66). */
  when: 'no_frost' | 'no_heating_season' | 'no_hurricane' | 'condo' | 'lacks';
  /**
   * With when 'lacks': the variant applies unless this condition is yes, the same test a step's `if` uses, so the short
   * lines drop what the steps drop (sweep, Dapo's review of c7cdd66: winter supplies without a furnace filter line).
   */
  lacks?: Condition;
  title?: string;
  why?: string;
  how?: { text: string; if?: Condition }[];
  how_short?: string[];
  /** null: no cost shown, when the task's figure covers steps the variant leaves out (condo winter supplies: "for de-icer and supplies"). */
  cost?: null;
}

export interface TaskFile { file: string; category: string; tasks: Task[] }

export interface Lookup {
  version: string;
  period: string;
  format: string;
  flags: string[];
  flag_names: Record<string, string>;
  dates: string[];
  date_names: Record<string, string>;
  frost_groups?: Record<string, string>;
  e: Record<string, string>;
  [k: string]: unknown;
}

export interface VocabIntake {
  key: string;
  screen: string;
  type: 'choice' | 'bool' | 'text';
  question: string;
  values?: { value: string; label: string }[];
  default?: string | boolean;
  /** used instead of `default` when the answer is "not sure" or missing: the first rule whose condition holds */
  default_rule?: { if: Condition; value: boolean | string }[];
  required?: boolean;
  pattern?: string;
  shows_if?: Condition[];
  /** The answer the engine uses when shows_if doesn't hold (the question isn't asked), whatever was sent. */
  hidden_value?: string | boolean;
  feeds?: string;
  note?: string;
}

export interface VocabOther {
  key: string;
  type: 'choice' | 'bool';
  values?: string[];
  default?: string | boolean;
  default_rule?: { if: Condition; value: boolean | string }[];
  rule?: string;
  note?: string;
}

export interface Vocab {
  version: string;
  intake: VocabIntake[];
  never_asked: VocabOther[];
  derived: VocabOther[];
  categories: Record<string, string>;
  climate_flags: Record<string, string>;
  seasons: string[];
  after_events: string[];
  anchors_extra: string[];
  who: string[];
  frequencies: string[];
  [k: string]: unknown;
}

export interface Places {
  credit: string;
  regions: Record<string, string>;
  places: Record<string, [string | null, string]>;
  [k: string]: unknown;
}

export interface EmergencySourceRef { id: string; fields: string[] }
export interface Emergency {
  version: string;
  shutoffs: {
    id: string; label: string; shows_when: Condition[]; how: string; where_to_look: string;
    where_to_look_condo?: string; where_to_look_condo_when?: Condition[]; sources: EmergencySourceRef[];
  }[];
  who_to_call: {
    id: string; label: string; shows_when: Condition[]; number: string | null; where_to_find: string | null;
    extra_blanks: string[]; sources: EmergencySourceRef[];
  }[];
  trades: { trade: string; shows_when: Condition[] }[];
  sources: (Record<string, unknown> & { id: string })[];
  [k: string]: unknown;
}

export interface SystemsFile {
  systems: {
    id: string; name: string; row: string; conditions: Condition[]; life_low: number | null; life_high: number | null;
    life_text: string | null; cost_system?: string | null; sources: Record<string, unknown>[]; tip?: string | null; status_text?: string | null;
    [k: string]: unknown;
  }[];
  [k: string]: unknown;
}

export interface CostsFile {
  entries: (Record<string, unknown> & { id: string; system: string; country: string; currency: string; role: string })[];
  [k: string]: unknown;
}

export interface ChecklistItem {
  id: string; title: string; minutes: number; note: string; steps: string[]; who: 'DIY' | 'Pro' | 'DIY or Pro'; blank: string | null;
  conditions: Condition[]; safety: boolean; sources: Record<string, unknown>[];
}
export interface EmergencySteps { version: string; items: { id: string; title: string; shows_when: Condition[]; steps: string[]; sources: Record<string, unknown>[] }[]; [k: string]: unknown }
export interface Checklists { version: string; titles: { first_90_days: string; catch_up: string }; items: ChecklistItem[]; [k: string]: unknown }

export interface ManifestEntry { path: string; sha256: string; bytes: number }

export interface Data {
  dataVersion: string;
  manifest: ManifestEntry[];
  vocab: Vocab;
  tasks: TaskFile[];
  lookup: Lookup;
  systems: SystemsFile;
  costs: CostsFile;
  places: Places;
  emergency: Emergency;
  checklists: Checklists;
  emergencySteps: EmergencySteps;
}
