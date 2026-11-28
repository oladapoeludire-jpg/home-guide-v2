// Validates task sources. No dependencies. Read-only.
// Run: node scripts/validate.mjs
//
// - Every entry in a task's "sources" must match data/schema/source.schema.json,
//   and every field it says it supports must exist in that task.
// - Every entry in "legacy_sources" must be a name-only {org, title} object.
// - Reports tasks with zero verified sources (safety tasks listed first).
// Exits 1 if any source fails validation; missing sources are reported, not failed.
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const schema = JSON.parse(readFileSync(join(root, "data", "schema", "source.schema.json"), "utf8"));
const taskDir = join(root, "data", "tasks");

// Minimal JSON Schema checker for the keywords source.schema.json uses.
function check(value, s, path, errs) {
  const type = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  if (s.type && s.type !== type) return errs.push(`${path}: expected ${s.type}, got ${type}`);
  if (s.enum && !s.enum.includes(value)) errs.push(`${path}: "${value}" not one of ${s.enum.join(", ")}`);
  if (type === "string") {
    if (s.minLength && value.length < s.minLength) errs.push(`${path}: shorter than ${s.minLength}`);
    if (s.maxLength && value.length > s.maxLength) errs.push(`${path}: longer than ${s.maxLength}`);
    if (s.pattern && !new RegExp(s.pattern).test(value)) errs.push(`${path}: "${value}" does not match ${s.pattern}`);
    if (s.format === "date" && Number.isNaN(Date.parse(value + "T00:00:00Z"))) errs.push(`${path}: not a real date`);
  }
  if (type === "array") {
    if (s.minItems && value.length < s.minItems) errs.push(`${path}: fewer than ${s.minItems} items`);
    if (s.maxItems && value.length > s.maxItems) errs.push(`${path}: more than ${s.maxItems} items`);
    if (s.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) errs.push(`${path}: duplicate items`);
    if (s.items) value.forEach((v, i) => check(v, s.items, `${path}[${i}]`, errs));
  }
  if (type === "object") {
    for (const k of s.required || []) if (!(k in value)) errs.push(`${path}: missing "${k}"`);
    for (const [k, v] of Object.entries(value)) {
      if (s.properties && s.properties[k]) check(v, s.properties[k], `${path}.${k}`, errs);
      else if (s.additionalProperties === false) errs.push(`${path}: unexpected field "${k}"`);
    }
  }
}

function fieldExists(task, f) {
  const m = f.match(/^(title|why|how|how_short)(?:\[(\d+)\])?$/);
  if (!m) return false;
  const [, k, i] = m;
  if (i === undefined) return k in task;
  return Array.isArray(task[k]) && Number(i) < task[k].length;
}

const tasks = [];
for (const file of readdirSync(taskDir).filter((f) => f.endsWith(".json")).sort()) {
  const data = JSON.parse(readFileSync(join(taskDir, file), "utf8"));
  for (const t of data.tasks) tasks.push({ file, t });
}

const errors = [];
let sourceCount = 0, legacyCount = 0;
for (const { file, t } of tasks) {
  const where = `${t.id} (${file})`;
  if (!Array.isArray(t.sources)) { errors.push(`${where}: "sources" must be an array`); continue; }
  t.sources.forEach((s, i) => {
    sourceCount++;
    const errs = [];
    check(s, schema, `sources[${i}]`, errs);
    for (const sup of Array.isArray(s.supports) ? s.supports : [])
      for (const f of Array.isArray(sup.fields) ? sup.fields : [])
        if (!fieldExists(t, f)) errs.push(`sources[${i}].supports: field "${f}" not in task`);
    if (s.link_status && s.link_status !== "ok") errs.push(`sources[${i}]: link_status is "${s.link_status}"`);
    for (const e of errs) errors.push(`${where}: ${e}`);
  });
  if (t.legacy_sources !== undefined) {
    if (!Array.isArray(t.legacy_sources)) errors.push(`${where}: "legacy_sources" must be an array`);
    else t.legacy_sources.forEach((s, i) => {
      legacyCount++;
      const keys = Object.keys(s).sort().join(",");
      if (keys !== "org,title") errors.push(`${where}: legacy_sources[${i}] should have only org and title (has ${keys})`);
    });
  }
}

const noSources = tasks.filter(({ t }) => Array.isArray(t.sources) && t.sources.length === 0);
const safetyNone = noSources.filter(({ t }) => t.safety === true);
const otherNone = noSources.filter(({ t }) => t.safety !== true);

console.log(`Tasks: ${tasks.length}`);
console.log(`Verified sources: ${sourceCount} on ${tasks.length - noSources.length} tasks`);
console.log(`Legacy (name-only) sources: ${legacyCount} on ${tasks.filter(({ t }) => t.legacy_sources?.length).length} tasks`);
console.log(`Safety tasks: ${tasks.filter(({ t }) => t.safety === true).length}`);
console.log();
console.log(`Schema errors: ${errors.length}`);
for (const e of errors) console.log(`  ${e}`);
console.log();
console.log(`Tasks with zero verified sources: ${noSources.length}`);
console.log(`  Safety tasks with zero verified sources: ${safetyNone.length}`);
for (const { file, t } of safetyNone) console.log(`    ${t.id}  (${file})`);
console.log(`  Other tasks with zero verified sources: ${otherNone.length}`);
for (const { file, t } of otherNone) console.log(`    ${t.id}  (${file})${t.legacy_sources?.length ? "  [has legacy]" : ""}`);

process.exit(errors.length ? 1 : 0);
