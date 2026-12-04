"""Step 10 overlay (Dapo's review of c7cdd66, 2026-12-04): Canada's hurricane flag needs 5 or more Atlantic storms of
any status within 200 km in 1991-2020 (it was 3). Applied on top of the step9 lookup; downloads nothing.

Run:  python3 scripts/climate/full/fix_step10.py            (writes data/climate/lookup.json and provenance.jsonl.gz)
      python3 scripts/climate/full/fix_step10.py --out DIR  (writes the two files to DIR instead, for checking)
Reads data/climate/lookup.json and provenance.jsonl.gz and the HURDAT2 file the full build keeps
(CLIMATE_RAW/full/keep/hurdat2-1851-2025-092326.txt). Re-running on its own output gives the same result.
build_full.py and fix_step9.py are not changed: after a full rebuild, run this file again.

The rule, Canada only: hurricane_prone = at least 5 distinct Atlantic storms whose centre came within 200 km in
1991-2020 with winds of 34 knots or more, at any stage (tropical, subtropical or post-tropical), from NOAA HURDAT2.
Why not "still tropical": most storms are post-tropical by the time they reach Canada, so that rule dropped
Fredericton, Corner Brook and Gaspé (data/review/hurricane-tropical-check.md).
The US flag comes from FEMA's National Risk Index and doesn't count storms, so it doesn't change.
"""
import gzip, json, math, os, sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
RAW = Path(os.environ.get('CLIMATE_RAW', Path.home() / 'home-guide-climate-raw'))
HURDAT = RAW / 'full' / 'keep' / 'hurdat2-1851-2025-092326.txt'
PERIOD = (1991, 2020)
RADIUS_KM, MIN_KT, MIN_STORMS = 200, 34, 5
VERSION = 'step10'
RULE = ('Canada: at least 5 Atlantic storms with winds of 34 knots or more, at any stage including post-tropical, passing '
        'within 200 km in 1991-2020 (NOAA HURDAT2). US: FEMA National Risk Index rating, unchanged. (Dapo, review of c7cdd66.)')


def km(a, b, c, d):
    r = math.radians
    x = math.sin(r(c - a) / 2) ** 2 + math.cos(r(a)) * math.cos(r(c)) * math.sin(r(d - b) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(x))


def hurdat_points():
    pts, cur = [], None
    for line in HURDAT.read_text().splitlines():
        q = [x.strip() for x in line.split(',')]
        if q[0].startswith('AL') and len(q[0]) == 8:
            cur = q[0]
            continue
        if cur is None or len(q) < 7 or not q[0].isdigit():
            continue
        y = int(q[0][:4])
        if PERIOD[0] <= y <= PERIOD[1] and int(q[6]) >= MIN_KT:
            la = float(q[4][:-1]) * (1 if q[4].endswith('N') else -1)
            lo = float(q[5][:-1]) * (-1 if q[5].endswith('W') else 1)
            pts.append((cur, la, lo))
    return pts


def main():
    out = Path(sys.argv[sys.argv.index('--out') + 1]) if '--out' in sys.argv else REPO / 'data' / 'climate'
    out.mkdir(parents=True, exist_ok=True)
    lookup = json.loads((REPO / 'data' / 'climate' / 'lookup.json').read_text())
    hc = lookup['flags'].index('hc')
    pts = hurdat_points()
    rows, changes, stats = [], [], Counter()
    with gzip.open(REPO / 'data' / 'climate' / 'provenance.jsonl.gz', 'rt') as f:
        for line in f:
            r = json.loads(line)
            if r.get('country') == 'CA' and r['key'] in lookup['e']:
                la, lo = r['point']['lat'], r['point']['lon']
                storms = {sid for sid, a, b in pts if abs(a - la) < 2.5 and km(la, lo, a, b) <= RADIUS_KM}
                new = len(storms) >= MIN_STORMS
                old = r['flags'].get('hurricane_prone')
                r['flags']['hurricane_prone'] = new
                r['values']['hurricane_storms_200km'] = dict(value=len(storms), src='hurdat2', rule='5 or more, any status (step10)')
                e = lookup['e'][r['key']]
                lookup['e'][r['key']] = e[:hc] + ('1' if new else '0') + e[hc + 1:]
                stats[f'CA hurricane {old} -> {new}'] += 1
                if old != new:
                    changes.append((r['key'], r.get('province'), len(storms), old, new))
            rows.append(json.dumps(r, separators=(',', ':'), ensure_ascii=False))
    lookup['version'] = VERSION
    lookup['hurricane_rule'] = RULE
    (out / 'lookup.json').write_text(json.dumps(lookup, separators=(',', ':'), ensure_ascii=False))
    with gzip.open(out / 'provenance.jsonl.gz', 'wt', compresslevel=9) as f:
        f.writelines(rows)
    for k, v in sorted(stats.items()):
        print(f'{k}: {v}')
    print(f'changed: {len(changes)}')
    for c in sorted(changes):
        print('  %s %s: %d storms: %s -> %s' % c)


if __name__ == '__main__':
    main()
