// Throwaway inventory of data/tasks/*.json. No dependencies. Read-only.
// Run: node scripts/inventory.mjs
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "tasks");
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();

const tasks = [];
const fileShapes = {};
for (const file of files) {
  const data = JSON.parse(readFileSync(join(dir, file), "utf8"));
  let list;
  if (Array.isArray(data)) {
    list = data;
    fileShapes[file] = "array";
  } else {
    // Find the array of task objects inside the file object.
    const arrKey = Object.keys(data).find((k) => Array.isArray(data[k]));
    list = arrKey ? data[arrKey] : [];
    fileShapes[file] = `object { ${Object.keys(data).join(", ")} } (tasks under "${arrKey}")`;
  }
  for (const t of list) tasks.push({ file, task: t });
}

const line = (s = "") => console.log(s);

line(`Files: ${files.length}`);
for (const f of files) line(`  ${f}: ${fileShapes[f]}`);
line();
line(`Total tasks: ${tasks.length}`);
line();

// Tasks per category (by file, and by the task's own category field if present).
const perFile = {};
const perCat = {};
for (const { file, task } of tasks) {
  perFile[file] = (perFile[file] || 0) + 1;
  const c = task.category ?? "(no category field)";
  perCat[c] = (perCat[c] || 0) + 1;
}
line("Tasks per file:");
for (const f of files) line(`  ${String(perFile[f] || 0).padStart(4)}  ${f}`);
line();
line(`Tasks per category field (${Object.keys(perCat).length} categories):`);
for (const [c, n] of Object.entries(perCat).sort()) line(`  ${String(n).padStart(4)}  ${c}`);
line();

// Field names and how many tasks have each (present, not undefined).
const fields = {};
for (const { task } of tasks)
  for (const k of Object.keys(task)) fields[k] = (fields[k] || 0) + 1;
line(`Field names (${Object.keys(fields).length}), tasks that have each:`);
for (const [k, n] of Object.entries(fields).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])))
  line(`  ${String(n).padStart(4)}  ${k}`);
line();

// Duplicate ids.
const ids = {};
for (const { file, task } of tasks) (ids[task.id] ||= []).push(file);
const dups = Object.entries(ids).filter(([, v]) => v.length > 1);
const missingId = tasks.filter(({ task }) => task.id === undefined).length;
line(`Duplicate task ids: ${dups.length}`);
for (const [id, where] of dups) line(`  ${id}: ${where.join(", ")}`);
if (missingId) line(`Tasks with no id: ${missingId}`);
line();

// Priority and sources, using the field names discovered above.
const priorityKey = Object.keys(fields).find((k) => /priority/i.test(k));
const sourcesKey = Object.keys(fields).find((k) => /^sources?$/i.test(k));
if (priorityKey) {
  const dist = {};
  for (const { task } of tasks) {
    const p = task[priorityKey] ?? "(missing)";
    dist[p] = (dist[p] || 0) + 1;
  }
  line(`Priority field "${priorityKey}" distribution:`);
  for (const [p, n] of Object.entries(dist).sort()) line(`  ${String(n).padStart(4)}  priority ${p}`);
  line(`Tasks with ${priorityKey} 5: ${dist[5] || 0}`);
} else line("No priority-like field found.");
line();
if (sourcesKey) {
  const none = tasks.filter(({ task }) => {
    const s = task[sourcesKey];
    return s === undefined || s === null || (Array.isArray(s) && s.length === 0) || s === "";
  });
  line(`Tasks with no sources (field "${sourcesKey}" missing or empty): ${none.length}`);
  for (const { file, task } of none) line(`  ${task.id}  (${file})`);
} else line("No sources-like field found.");
