// Data validator. Run from the repo root: npm run validate   (exit 1 on errors; warnings are printed, not failed)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadData, defaultDataDir } from '../src/data/load.ts';
import { checkNotes, validateData } from '../src/validate/validate.ts';

const dir = process.argv[2] ?? defaultDataDir();
const data = loadData(dir);
const sourceSchema = JSON.parse(readFileSync(join(dir, '..', 'data', 'schema', 'source.schema.json').replace('/data/../data/', '/data/'), 'utf8'));
const r = validateData(data, sourceSchema);
r.errors.push(...checkNotes(JSON.parse(readFileSync(join(dir, 'notes.json'), 'utf8'))));
console.log(`Data folder: ${dir}`);
console.log(`Data version: ${data.dataVersion}`);
for (const [k, v] of Object.entries(r.counts)) console.log(`  ${k}: ${v.toLocaleString('en-CA')}`);
console.log(`\nWarnings: ${r.warnings.length}`);
for (const w of r.warnings) console.log(`  ${w}`);
console.log(`\nErrors: ${r.errors.length}`);
for (const e of r.errors) console.log(`  ${e}`);
process.exit(r.errors.length ? 1 : 0);
