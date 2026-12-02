// The condition grammar shared by tasks, systems and emergency rows (data/vocab.json "condition_grammar").
// "key" (true), "!key" (false), "key=a,b" (any of the values), "!key=a,b" (none of them), "a|b" (any one holds).

export interface Atom { key: string; values: string[] | null; negate: boolean }

export function parseCondition(expr: string): Atom[] {
  return expr.split('|').map((part) => {
    const negate = part.startsWith('!');
    const body = negate ? part.slice(1) : part;
    const eq = body.indexOf('=');
    return eq < 0 ? { key: body, values: null, negate } : { key: body.slice(0, eq), values: body.slice(eq + 1).split(','), negate };
  });
}

export function holds(expr: string, answers: Record<string, string | boolean | undefined>): boolean {
  return parseCondition(expr).some((a) => {
    const v = answers[a.key];
    const yes = a.values === null ? v === true : typeof v === 'string' && a.values.includes(v);
    return a.negate ? !yes : yes;
  });
}

export function allHold(conds: string[], answers: Record<string, string | boolean | undefined>): boolean {
  return conds.every((c) => holds(c, answers));
}
