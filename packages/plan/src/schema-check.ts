// A small JSON Schema checker for the keywords our schemas use. No dependencies.
// Supported: type (string or list, including "null"), enum, const, pattern, minLength, maxLength, format "date",
// minimum, maximum, minItems, maxItems, uniqueItems, items, required, properties, additionalProperties (false or a
// schema), $ref to "#/$defs/...", anyOf.

export type Schema = {
  type?: string | string[];
  enum?: unknown[];
  const?: unknown;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  format?: string;
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  items?: Schema;
  required?: string[];
  properties?: Record<string, Schema>;
  additionalProperties?: boolean | Schema;
  $ref?: string;
  anyOf?: Schema[];
  $defs?: Record<string, Schema>;
  [k: string]: unknown;
};

function typeOf(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}

function typeMatches(actual: string, wanted: string): boolean {
  return actual === wanted || (wanted === 'number' && actual === 'integer');
}

export function realDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}

export function checkSchema(value: unknown, schema: Schema, root: Schema = schema, path = '$'): string[] {
  const errs: string[] = [];
  if (schema.$ref) {
    const name = schema.$ref.replace('#/$defs/', '');
    const target = root.$defs?.[name];
    if (!target) return [`${path}: unknown $ref ${schema.$ref}`];
    return checkSchema(value, target, root, path);
  }
  if (schema.anyOf) {
    const results = schema.anyOf.map((s) => checkSchema(value, s, root, path));
    if (results.every((r) => r.length)) errs.push(`${path}: matches none of the allowed shapes (${results.map((r) => r[0]).join(' | ')})`);
    return errs;
  }
  const t = typeOf(value);
  if (schema.type !== undefined) {
    const wanted = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!wanted.some((w) => typeMatches(t, w))) return [`${path}: expected ${wanted.join(' or ')}, got ${t}`];
  }
  if (schema.const !== undefined && value !== schema.const) errs.push(`${path}: must be ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) errs.push(`${path}: ${JSON.stringify(value)} is not one of ${schema.enum.map((e) => JSON.stringify(e)).join(', ')}`);
  if (t === 'string') {
    const s = value as string;
    if (schema.minLength !== undefined && s.length < schema.minLength) errs.push(`${path}: shorter than ${schema.minLength}`);
    if (schema.maxLength !== undefined && s.length > schema.maxLength) errs.push(`${path}: longer than ${schema.maxLength}`);
    if (schema.pattern && !new RegExp(schema.pattern).test(s)) errs.push(`${path}: "${s}" does not match ${schema.pattern}`);
    if (schema.format === 'date' && !realDate(s)) errs.push(`${path}: "${s}" is not a real date (YYYY-MM-DD)`);
  }
  if (t === 'integer' || t === 'number') {
    const n = value as number;
    if (schema.minimum !== undefined && n < schema.minimum) errs.push(`${path}: below ${schema.minimum}`);
    if (schema.maximum !== undefined && n > schema.maximum) errs.push(`${path}: above ${schema.maximum}`);
  }
  if (t === 'array') {
    const a = value as unknown[];
    if (schema.minItems !== undefined && a.length < schema.minItems) errs.push(`${path}: fewer than ${schema.minItems} items`);
    if (schema.maxItems !== undefined && a.length > schema.maxItems) errs.push(`${path}: more than ${schema.maxItems} items`);
    if (schema.uniqueItems && new Set(a.map((x) => JSON.stringify(x))).size !== a.length) errs.push(`${path}: duplicate items`);
    if (schema.items) a.forEach((x, i) => errs.push(...checkSchema(x, schema.items as Schema, root, `${path}[${i}]`)));
  }
  if (t === 'object') {
    const o = value as Record<string, unknown>;
    for (const k of schema.required ?? []) if (!(k in o)) errs.push(`${path}: missing "${k}"`);
    for (const [k, v] of Object.entries(o)) {
      if (schema.properties?.[k]) errs.push(...checkSchema(v, schema.properties[k], root, `${path}.${k}`));
      else if (schema.additionalProperties === false) errs.push(`${path}: unexpected field "${k}"`);
      else if (typeof schema.additionalProperties === 'object') errs.push(...checkSchema(v, schema.additionalProperties, root, `${path}.${k}`));
    }
  }
  return errs;
}
