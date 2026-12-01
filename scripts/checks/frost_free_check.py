"""Frost-free and season-fallback check (report only; changes no data).

Run:  python3 scripts/checks/frost_free_check.py
Reads data/climate/provenance.jsonl.gz and data/climate/lookup.json and prints the counts used in
data/review/frost-free-termites.md. Python 3, standard library only. Doesn't import or change the climate build.
"""
import gzip, json
from collections import Counter, defaultdict
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]


def crossing(values, threshold, direction):
    """Same interpolation as the climate build's crossing() (copied, so this check imports nothing from the build)."""
    from datetime import date, timedelta
    for m in range(12):
        a, b = values[m], values[(m + 1) % 12]
        if (direction == 'down' and a >= threshold > b) or (direction == 'up' and a < threshold <= b):
            frac = (a - threshold) / (a - b)
            d0 = date(2001, m + 1, 15)
            d1 = date(2001 if m < 11 else 2002, (m + 1) % 12 + 1, 15)
            return (d0 + timedelta(days=round((d1 - d0).days * frac))).strftime('%m-%d')
    return None


def load():
    recs = {}
    with gzip.open(REPO / 'data/climate/provenance.jsonl.gz', 'rt') as f:
        for line in f:
            r = json.loads(line)
            recs[r['key']] = r
    return recs


def bucket(share):
    if share is None:
        return 'unknown'
    if share == 0:
        return '0% (no frost in any year)'
    if share < 10:
        return 'under 10%'
    if share < 25:
        return '10% to under 25%'
    return '25% to under 50%'


def main():
    recs = load()
    lk = json.loads((REPO / 'data/climate/lookup.json').read_text())
    print(f'Places in provenance: {len(recs):,}; in lookup: {len(lk["e"]):,}')

    fb = {k: r for k, r in recs.items() if r['dates']['last_frost'][1] == 'fallback'}
    print(f'\n## Places with backup frost dates (1 March / 1 December): {len(fb):,}')
    print('Country:', dict(Counter(r['country'] for r in fb.values())))
    by = defaultdict(Counter)
    for r in fb.values():
        by[bucket(r['values']['frost_share']['value'])][r.get('state') or '(no state)'] += 1
    print('\n| Share of years with a frost (32 °F / 0 °C) | Places | By state or territory |\n|---|---|---|')
    for b in ['0% (no frost in any year)', 'under 10%', '10% to under 25%', '25% to under 50%', 'unknown']:
        if by[b]:
            print(f'| {b} | {sum(by[b].values()):,} | ' + ', '.join(f'{s} {n}' for s, n in by[b].most_common()) + ' |')
    srcs = Counter(r['values']['frost_share']['src'] for r in fb.values())
    print('\nFrost share source:', dict(srcs), '; stations:', len({r['values']['frost_share']['st']['id'] for r in fb.values()}))

    o = 16
    lf, ff = lk['dates'].index('lf'), lk['dates'].index('ff')
    z3 = [k for k, v in lk['e'].items() if k not in recs and v[o + 4 * lf:o + 4 * lf + 4] == '0301' and v[o + 4 * ff:o + 4 * ff + 4] == '1201']
    print(f'ZIP3 fallback keys (not in provenance) carrying the same backup dates: {len(z3)}')

    print('\n## Heating season backup dates (1 November to 1 March)')
    H = Counter()
    HS = defaultdict(Counter)
    for r in recs.values():
        if r['dates']['heating_season_start'][1] != 'fallback':
            continue
        m = (r['values'].get('monthly_mean_c') or {}).get('value')
        why = 'no monthly data' if not m else ('monthly mean 10 °C or more all year' if min(m) >= 10 else ('monthly mean below 10 °C all year' if max(m) < 10 else 'other'))
        H[why] += 1
        HS[why][r.get('state') or '(no state)'] += 1
    for w, n in H.most_common():
        print(f'- {w}: {n:,} (' + ', '.join(f'{s} {c}' for s, c in HS[w].most_common(8)) + ')')
    print('  of the frost-backup places, warm all year:', sum(1 for r in fb.values() if r['dates']['heating_season_start'][1] == 'fallback'))

    print('\n## Cooling season')
    print(dict(Counter(r['dates']['cooling_season_start'][1] for r in recs.values())))
    C = Counter()
    CS = defaultdict(Counter)
    for r in recs.values():
        if r['dates']['cooling_season_start'][1] != 'fallback':
            continue
        m = (r['values'].get('monthly_max_c') or {}).get('value')
        if not m:
            why = 'no monthly data'
        else:
            thr = 29 if min(m) >= 15 else 20
            why = f'{thr} °C threshold: ' + ('above it all year' if min(m) >= thr else ('never reaches it' if max(m) < thr else 'other'))
        C[why] += 1
        CS[why][r.get('state') or '(no state)'] += 1
    for w, n in C.most_common():
        print(f'- {w}: {n:,} (' + ', '.join(f'{s} {c}' for s, c in CS[w].most_common(8)) + ')')

    print('\n## Proposed hot-place heating rule (warm-all-year places only; proposal, not applied)')
    print('Heating season = while the normal monthly mean is below 18 °C (the ECCC heating degree-day base).')
    P = Counter()
    for r in recs.values():
        if r['dates']['heating_season_start'][1] != 'fallback':
            continue
        m = (r['values'].get('monthly_mean_c') or {}).get('value')
        if not m or min(m) < 10:
            continue
        s, e = crossing(m, 18, 'down'), crossing(m, 18, 'up')
        if s and e:
            P['gets an 18 °C heating season'] += 1
        elif min(m) >= 18:
            P['mean 18 °C or more all year: no heating season'] += 1
        else:
            P['mean below 18 °C all year: no crossing'] += 1
    for w, n in P.most_common():
        print(f'- {w}: {n:,}')

    print('\n## Sample places')
    for k in ['33133', '85004', '32801', '90012', '96813', '94103', '77002']:
        r = recs[k]
        d = r['dates']
        print(f"- {k} {r.get('state')}: frost share {r['values']['frost_share']['value']}%, last frost {d['last_frost']}, "
              f"heating {d['heating_season_start'][0]}–{d['heating_season_end'][0]} ({d['heating_season_start'][1]}), "
              f"cooling {d['cooling_season_start'][0]}–{d['cooling_season_end'][0]} ({d['cooling_season_start'][1]})")


if __name__ == '__main__':
    main()
