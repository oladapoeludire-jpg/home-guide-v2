import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadData, REPO_DATA_DIR } from '../src/data/load.ts';
import type { Data } from '../src/data/types.ts';

export const REPO = join(REPO_DATA_DIR, '..');
let cached: Data | null = null;
export function data(): Data { return (cached ??= loadData(REPO_DATA_DIR)); }
/** A deep copy to break on purpose. */
export function copy(): Data { return structuredClone(data()); }
export const sourceSchema = JSON.parse(readFileSync(join(REPO_DATA_DIR, 'schema', 'source.schema.json'), 'utf8'));
