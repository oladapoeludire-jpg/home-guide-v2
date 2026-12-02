// Public API of the core package: data, answers schema, engine and data validator.
export { buildPlan, PlanError } from './engine/buildPlan.ts';
export { ENGINE_VERSION } from './engine/version.ts';
export { ANSWERS_VERSION, validateAnswers, fillAnswers, type Answers } from './answers/answers.ts';
export { loadData, defaultDataDir, buildManifest, dataVersionOf, ENGINE_FILES } from './data/load.ts';
export { decodeEntry, lookupKey, normalisePostal, LOOKUP_VERSION } from './data/lookup.ts';
export { holds, allHold, parseCondition } from './data/conditions.ts';
export { deriveKeys, conditionsTri } from './engine/derive.ts';
export { selectTasks, dateTasks } from './engine/tasks.ts';
export { buildSystems, buildEmergency } from './engine/systems.ts';
export { validateData } from './validate/validate.ts';
export type * from './data/types.ts';

import type { Data, Task } from './data/types.ts';
/** One task's data by id (for the website's generic task pages). */
export function getTask(data: Data, id: string): Task | undefined {
  for (const f of data.tasks) for (const t of f.tasks) if (t.id === id) return t;
  return undefined;
}
/** Every task, in file order. */
export function listTasks(data: Data): Task[] {
  return data.tasks.flatMap((f) => f.tasks);
}
