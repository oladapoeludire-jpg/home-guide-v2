// Data loader: reads the data files from a folder laid out like the repo's data/ (or the packed copy) and works out
// the data version. This is the only part of the core package that touches files; the engine itself never does.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Data, ManifestEntry } from './types.ts';

/** The files the engine reads, relative to the data folder (task files are added by listing data/tasks). */
export const ENGINE_FILES = [
  'vocab.json',
  'emergency.json',
  'checklists.json',
  'emergency-steps.json',
  'places.json',
  'systems.json',
  'costs/whats-coming-sources.json',
  'climate/lookup.json',
];

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const REPO_DATA_DIR = resolve(HERE, '../../../../data');
export const PACKED_DATA_DIR = resolve(HERE, '../../data-packed');

/** Repo data/ while developing in this repo; the packed copy when the package is used on its own. */
export function defaultDataDir(): string {
  return existsSync(join(REPO_DATA_DIR, 'vocab.json')) ? REPO_DATA_DIR : PACKED_DATA_DIR;
}

export function engineFileList(dir: string): string[] {
  const tasks = readdirSync(join(dir, 'tasks')).filter((f) => f.endsWith('.json')).sort().map((f) => `tasks/${f}`);
  return [...ENGINE_FILES, ...tasks];
}

export function buildManifest(dir: string): ManifestEntry[] {
  return engineFileList(dir).map((path) => {
    const bytes = readFileSync(join(dir, path));
    return { path, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: statSync(join(dir, path)).size };
  });
}

/** Short hash of the manifest: the data_version stamped on every plan. */
export function dataVersionOf(manifest: ManifestEntry[]): string {
  const text = manifest.map((m) => `${m.path} ${m.sha256}\n`).sort().join('');
  return createHash('sha256').update(text).digest('hex').slice(0, 12);
}

function readJson(dir: string, path: string): any {
  return JSON.parse(readFileSync(join(dir, path), 'utf8'));
}

export function loadData(dir: string = defaultDataDir()): Data {
  const manifest = buildManifest(dir);
  const packed = join(dir, 'manifest.json');
  if (existsSync(packed)) {
    const stored = readJson(dir, 'manifest.json') as { files: ManifestEntry[] };
    const mismatch = stored.files.filter((f) => manifest.find((m) => m.path === f.path)?.sha256 !== f.sha256);
    if (mismatch.length || stored.files.length !== manifest.length) throw new Error(`Packed data doesn't match its manifest: ${mismatch.map((m) => m.path).join(', ') || 'file list differs'}`);
  }
  return {
    dataVersion: dataVersionOf(manifest),
    manifest,
    vocab: readJson(dir, 'vocab.json'),
    emergency: readJson(dir, 'emergency.json'),
    checklists: readJson(dir, 'checklists.json'),
    emergencySteps: readJson(dir, 'emergency-steps.json'),
    places: readJson(dir, 'places.json'),
    systems: readJson(dir, 'systems.json'),
    costs: readJson(dir, 'costs/whats-coming-sources.json'),
    lookup: readJson(dir, 'climate/lookup.json'),
    tasks: engineFileList(dir).filter((p) => p.startsWith('tasks/')).map((p) => {
      const j = readJson(dir, p);
      return { file: p.slice('tasks/'.length), category: j.category, tasks: j.tasks };
    }),
  };
}
