// First 90 days / Catch-up checklist (plan format 1.2.0). Pure. Same condition rules as tasks (engine-spec §3.1):
// a "not sure" answer shows safety items and leaves out the rest; heating type "not sure" leaves out heating items.
import type { Data } from '../data/types.ts';
import { conditionsTri, unknownKeys, type Answers } from './derive.ts';

export function buildChecklist(data: Data, a: Answers) {
  const C = data.checklists;
  const items = C.items.filter((it) => {
    const c = conditionsTri(it.conditions, a);
    if (c === false) return false;
    if (c === null && (!it.safety || unknownKeys(it.conditions, a).includes('heating_type'))) return false;
    return true;
  }).map((it) => ({
    id: it.id, title: it.title, minutes: it.minutes, note: it.note, steps: it.steps, who: it.who, blank: it.blank, safety: it.safety,
    sources: it.sources.map((s) => ({ publisher: s.publisher as string, title: s.title as string, url: s.url as string })),
  }));
  // Owned less than a year: First 90 days. Anything else, including "not sure": Catch-up (old engine rule).
  const title = a.owned_years === 'under_1' ? C.titles.first_90_days : C.titles.catch_up;
  return { title: title as 'First 90 days' | 'Catch-up checklist', items };
}
