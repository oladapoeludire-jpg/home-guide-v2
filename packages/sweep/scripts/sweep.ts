// Runs the sweep on every test home and prints the failures, grouped by check and rule, with how many homes each hits.
// Run from the repo root: node packages/sweep/scripts/sweep.ts [home-id-prefix ...]   (--json writes every failure)
import { HOMES } from '../src/homes.ts';
import { sweepHome, type Failure } from '../src/checks.ts';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const homes = args.length ? HOMES.filter((h) => args.some((a) => h.id.startsWith(a))) : HOMES;
const all: Failure[] = [];
const t0 = Date.now();
for (const h of homes) all.push(...await sweepHome(h));
if (process.argv.includes('--json')) { console.log(JSON.stringify(all, null, 1)); process.exit(0); }
// Group by check and a normalised detail (quotes and dates collapsed), so one rule shows once with its homes.
const groups = new Map<string, { n: number; homes: Set<string>; eg: Failure }>();
for (const f of all) {
  const key = `${f.check} | ${f.where.replace(/^(PDF page|email|plan|calendar) [\d-]+$/, '$1').replace(/page \d+/, 'page N')} | ${f.detail.replace(/\d{4}-\d{2}-\d{2}/g, 'DATE').replace(/-?\d+ days/g, 'N days')}`;
  const g = groups.get(key) ?? { n: 0, homes: new Set(), eg: f };
  g.n++; g.homes.add(f.home); groups.set(key, g);
}
for (const [k, g] of [...groups].sort()) console.log(`${String(g.homes.size).padStart(3)} homes ${String(g.n).padStart(4)}x  ${k}  [e.g. ${g.eg.home}]`);
console.log(`\n${all.length} failures in ${homes.length} homes, ${groups.size} groups, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
