"""Spot-check and unknown counts after the Step 8 fixes. Prints Markdown tables (report only; changes no data)."""
import gzip, json, subprocess, sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from fix_step8 import load_base, frost_targets, decode, FLAGS, DATES2
from build_full import REPO

FIXED = ['99701', '81611', 'X1A', 'X0A']
TOWN = {'99701': 'USW00026411', '81611': 'USC00050372'}   # Fairbanks Intl AP; Aspen 1SW (NCEI normals)
SHORT = dict(hard_freeze='freeze', heavy_snow='snow', freeze_thaw='f-t', ice_dam_risk='ice dam', heavy_rain='rain', high_humidity='humid',
             flood_prone='flood', hail_prone='hail', hurricane_prone='hurr.', high_wind='wind', tornado_prone='torn.', extreme_heat='heat',
             drought='drought', wildfire_risk='fire', termite_zone='termite', radon_zone='radon')


def mark(v):
    return '?' if v is None else ('yes' if v else '·')


def main():
    base = load_base()
    lk = json.loads((REPO / 'data/climate/lookup.json').read_text())
    prov = {}
    with gzip.open(REPO / 'data/climate/provenance.jsonl.gz', 'rt') as f:
        for line in f:
            r = json.loads(line)
            prov[r['key']] = r
    targets = frost_targets(base)
    rural = [k for k in targets if base[k]['country'] == 'CA' and k[1] == '0']
    by_letter = {}
    for k in rural:
        by_letter.setdefault(k[0], []).append(k)
    pick, i = [], 0
    while len(pick) < 10 and any(by_letter.values()):   # round robin over the first letter, so the 10 spread across provinces
        for L in sorted(by_letter):
            if by_letter[L] and len(pick) < 10:
                pick.append(by_letter[L].pop(0))
        i += 1
    pick = ['A0K', 'B0C', 'G0G', 'J0M', 'L0B', 'N0K', 'P0L', 'R0A', 'T0H', 'V0B']   # same 10 rural FSAs as the first fixes report
    keys = FIXED + [k for k in pick if k not in FIXED]
    print(f'Rural FSAs in the estimated set: {len(rural)}; picked: {", ".join(pick)}\n')
    print('| Place | Point (lat, lon, elev) | Frost before | Frost now (last / first) | First frost for fall prep | How | Freeze | Heat |')
    print('|---|---|---|---|---|---|---|---|')
    for k in keys:
        b, r = base[k], prov[k]
        f, d, c, est = decode(lk['e'][k])
        p = r['point']
        how = r['dates']['last_frost'][1]
        print(f"| {k} | {p['lat']}, {p['lon']}, {'none' if p['elev'] is None else round(p['elev'])} m | {b['dates']['last_frost'][0]} / {b['dates']['first_frost'][0]} | "
              f"{d['last_frost'] or 'unknown'} / {d['first_frost'] or 'unknown'} | {d['first_frost_prep'] or 'unknown'} | {how} | {mark(f['hard_freeze'])} | {mark(f['extreme_heat'])} |")
    normals = json.loads((Path.home() / 'home-guide-climate-raw/full/keep/ncei_normals_extract.json').read_text())
    print('\nTown stations for comparison (NCEI 1991–2020 normals, 50% dates at 0 °C):\n')
    for k, sid in TOWN.items():
        a = normals[sid]['ann']
        print(f"- {k}: {normals[sid]['name']} ({round(normals[sid]['elev'])} m): {a['ANN-TMIN-PRBLST-T32FP50'].replace('/', '-')} / {a['ANN-TMIN-PRBFST-T32FP50'].replace('/', '-')}")
    # unknown counts before and after
    old = json.loads(subprocess.run(['git', 'show', 'd093022:data/climate/lookup.json'], cwd=REPO, capture_output=True, text=True, check=True).stdout)
    print('\n| Flag | CA before | CA now | US before | US now |')
    print('|---|---|---|---|---|')
    for fl in FLAGS:
        row = []
        for country in ('CA', 'US'):
            ks = [k for k in base if base[k]['country'] == country]
            before = sum(1 for k in ks if old['entries'][k]['f'][fl] is None)
            now = sum(1 for k in ks if decode(lk['e'][k])[0][fl] is None)
            row += [before, now]
        if any(row):
            print(f'| {fl} | ' + ' | '.join(f'{x:,}' for x in row) + ' |')
    fb = Counter()
    for k in base:
        f, d, c, est = decode(lk['e'][k])
        if prov[k]['dates']['last_frost'][1] == 'fallback' and f['hard_freeze'] is not False:
            fb['frost-free fallback with freeze flag yes or unknown'] += 1
        if d['last_frost'] is None:
            fb['frost dates unknown'] += 1
        if est:
            fb['estimated'] += 1
    print('\n' + ', '.join(f'{k}: {v}' for k, v in sorted(fb.items())))
    print(f"\nlookup.json: {(REPO / 'data/climate/lookup.json').stat().st_size / 1e6:.2f} MB, {len(lk['e']):,} entries")


if __name__ == '__main__':
    main()
