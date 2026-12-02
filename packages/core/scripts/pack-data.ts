// Pack step: copy the engine-read data files into packages/core/data-packed/ with a manifest (file, size, sha256)
// and the data version, so the core package can be used on its own (e.g. by a future app or API).
// Run from the repo root: npm run pack-data   (optional argument: another output folder)
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildManifest, dataVersionOf, PACKED_DATA_DIR, REPO_DATA_DIR } from '../src/data/load.ts';

export function packData(from = REPO_DATA_DIR, to = PACKED_DATA_DIR): { dataVersion: string; files: number } {
  const manifest = buildManifest(from);
  rmSync(to, { recursive: true, force: true });
  for (const m of manifest) {
    mkdirSync(dirname(join(to, m.path)), { recursive: true });
    copyFileSync(join(from, m.path), join(to, m.path));
  }
  const dataVersion = dataVersionOf(manifest);
  writeFileSync(join(to, 'manifest.json'), JSON.stringify({ data_version: dataVersion, files: manifest }, null, 2) + '\n');
  return { dataVersion, files: manifest.length };
}

if (import.meta.main) {
  const out = process.argv[2] ?? PACKED_DATA_DIR;
  const r = packData(REPO_DATA_DIR, out);
  console.log(`Packed ${r.files} files into ${out}; data version ${r.dataVersion}`);
}
