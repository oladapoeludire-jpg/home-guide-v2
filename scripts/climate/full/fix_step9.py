"""Step 9 overlay (Dapo's decisions of 2026-12-01 on 9f009d1): frost groups, hot-place heating rule, season fix for
places with no monthly data, and the US termite flag. Applied on top of the Step 8 result; downloads nothing.

Run:  python3 scripts/climate/full/fix_step9.py            (writes data/climate/lookup.json and provenance.jsonl.gz)
      python3 scripts/climate/full/fix_step9.py --out DIR  (writes the two files to DIR instead, for checking)
Reads the build checkpoints (canada.jsonl, us.jsonl), checkpoints/step8_fixes.json (written by fix_step8.py) and
data/climate/termite_bands.json (written once by scripts/climate/termites_trace.py). Never edits its inputs, so
re-running gives the same result. build_full.py's assemble step runs it after fix_step8.

What it changes (details and counts in data/review/frost-free-termites.md and data/review/climate-step9.md):
 1. Frost groups, from the NCEI/ECCC share of years with a frost (0 C / 32 F):
      r  freezes most years (50% or more, or real frost dates)  -> frost dates as before
      s  freezes some years (more than 0%, under 50%)            -> no frost dates
      n  never freezes (0%)                                      -> no frost dates
      ?  frost unknown
    "No frost dates" is the new date value ---- (doesn't happen here), not the old 1 March / 1 December backups.
    It applies to last_frost, first_frost, first_frost_prep, and to snowmelt and leaf_drop where those only fell
    back to the frost dates. The engine gives frost-dated tasks fixed dates there (decided; not in this file).
 2. Places with no monthly normals at their own stations borrow the monthly mean and maximum from the nearest
    place that has them, within 100 km and 300 m of elevation (the same limits as the Step 8 frost estimates),
    and their heating, cooling and humid season dates are worked out again from those.
 3. Hot-place heating rule: where the normal monthly mean is 10 C or more all year (so the 10 C heating rule never
    starts), the heating season runs while the mean is below 18 C (ECCC's heating degree-day base). Where the
    mean is 18 C or more all year, or between 10 C and 18 C all year, there are no heating season dates (----).
    Places with a mean below 10 C all year keep the old backup (open question in the Step 9 report).
 4. Termites (US): band from our traced grid of the Forest Service figure. Regions I and II = yes, III and IV = no.
    Within 25 km of a higher band, the place takes the higher band. A point outside the drawn outline (coast,
    islands) takes the nearest drawn band within 150 km. Hawaii yes (Region I), Alaska no (Region IV), Puerto
    Rico and the territories unknown (the engine shows the tasks: unknown counts as yes). Canada stays no.
"""
import gzip, json, math, sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from stream import CHECKPOINTS
from build_full import Grid, FLAGS, REPO, log, crossing
from fix_step8 import load_base, merged, conf, doy, md, FLAG_CODE, DATE_CODE, CONF_CODE, DATES2

VERSION = 'step9'
NONE = 'none'   # in provenance: this date doesn't happen here; in the lookup: ----
FROST_DATES = ['last_frost', 'first_frost', 'first_frost_prep']
WARM_MEAN, HOT_HEAT = 10, 18
TERMITE_YES = {'1', '2'}
TERMITE_EDGE_KM, TERMITE_SEA_KM = 25, 150
TERRITORIES = {'PR', 'VI', 'GU', 'MP', 'AS'}
GROUP_CODE = dict(regular='r', some_years='s', never='n', unknown='?')
FORMAT = ('Each entry is one string: 16 flag characters in the order of "flags" (1 yes, 0 no, ? unknown), then 13 dates as '
          'MMDD in the order of "dates" (???? unknown; ---- does not happen here, e.g. no frost or no heating season), then one '
          'confidence letter (n normal, l low, f ZIP3 fallback), then one frost group letter (r freezes most years, s freezes '
          'some years, n never freezes, ? unknown), then "e" if the frost dates are estimated (borrowed from a neighbour or a '
          'farther station).')


def val(r, k):
    x = r['values'].get(k)
    return x.get('value') if isinstance(x, dict) else None


# ------------------------------------------------------------------ 1. frost groups
def frost_group(r):
    lf, how = r['dates']['last_frost'][0], r['dates']['last_frost'][1]
    if how == 'fallback':
        share = val(r, 'frost_share')
        if share is None:
            return 'unknown'
        return 'never' if share == 0 else ('some_years' if share < 50 else 'regular')
    return 'unknown' if lf is None else 'regular'


def apply_frost(r, stats):
    g = frost_group(r)
    r['frost_group'] = g
    stats[f'frost group: {g}'] += 1
    if g not in ('never', 'some_years'):
        return
    why = 'no frost dates: never freezes (frost in 0% of years)' if g == 'never' else \
        f"no frost dates: freezes some years (frost in {val(r, 'frost_share'):g}% of years)"
    for k in FROST_DATES:
        r['dates'][k] = [NONE, why]
    if str(r['dates']['snowmelt'][1]).startswith('falls back to last_frost'):
        r['dates']['snowmelt'] = [NONE, why]
    if r['dates']['leaf_drop'][1] == 'fallback':
        r['dates']['leaf_drop'] = [NONE, why]


# ------------------------------------------------------------------ 2 and 3. seasons
def borrow_monthly(M, stats):
    have = [dict(key=k, lat=r['point']['lat'], lon=r['point']['lon'], elev=r['point'].get('elev'))
            for k, r in M.items() if val(r, 'monthly_mean_c') and val(r, 'monthly_max_c')]
    grid = Grid(have)
    for k, r in M.items():
        if val(r, 'monthly_mean_c') and val(r, 'monthly_max_c'):
            continue
        p = r['point']
        c = [x for x in grid.candidates(p['lat'], p['lon'], p.get('elev')) if x['key'] != k]
        if not c:
            stats['monthly normals: none within 100 km / 300 m (seasons unchanged)'] += 1
            continue
        n = c[0]
        src = M[n['key']]
        for vk in ('monthly_mean_c', 'monthly_max_c'):
            r['values'][vk] = dict(src['values'][vk], borrowed_from=n['key'], km=n['dist_km'], dz=n['delev_m'],
                                   note=f"borrowed from {n['key']} ({n['dist_km']} km, {n['delev_m']:+g} m): no monthly normals at this place's own stations")
        r['seasons_borrowed'] = n['key']
        stats['monthly normals: borrowed from a neighbour'] += 1
        recompute_cooling(r)
        r['dates']['heating_season_start'] = [None, 'to be worked out']   # forces the heating rules below
        r['dates']['heating_season_end'] = [None, 'to be worked out']


def recompute_cooling(r):
    mx = val(r, 'monthly_max_c')
    thr = 29 if min(mx) >= 15 else 20
    for k, dirn in (('cooling_season_start', 'up'), ('cooling_season_end', 'down')):
        c = crossing(mx, thr, dirn)
        r['dates'][k] = [c, f'calculated at {thr} C (borrowed monthly normals)'] if c else [r['dates'][k][0], r['dates'][k][1]]
    if str(r['dates']['humid_season_start'][1]).startswith('falls back to cooling_season_start'):
        r['dates']['humid_season_start'] = [r['dates']['cooling_season_start'][0], 'falls back to cooling_season_start']


def apply_heating(r, stats):
    hs = r['dates']['heating_season_start']
    if hs[1] not in ('fallback', 'to be worked out'):
        return
    m = val(r, 'monthly_mean_c')
    if not m:
        r['dates']['heating_season_start'], r['dates']['heating_season_end'] = ['11-01', 'fallback'], ['03-01', 'fallback']
        stats['heating: no monthly normals, backup kept'] += 1
        return
    tag = ' (borrowed monthly normals)' if r.get('seasons_borrowed') else ''
    s10, e10 = crossing(m, WARM_MEAN, 'down'), crossing(m, WARM_MEAN, 'up')
    if s10 and e10:
        r['dates']['heating_season_start'], r['dates']['heating_season_end'] = [s10, 'calculated' + tag], [e10, 'calculated' + tag]
        stats['heating: 10 C rule (borrowed normals)'] += 1
    elif min(m) >= WARM_MEAN:
        s, e = crossing(m, HOT_HEAT, 'down'), crossing(m, HOT_HEAT, 'up')
        if s and e:
            how = f'calculated at {HOT_HEAT} C (warm place: monthly mean {WARM_MEAN} C or more all year)' + tag
            r['dates']['heating_season_start'], r['dates']['heating_season_end'] = [s, how], [e, how]
            stats['heating: hot-place rule, 18 C season'] += 1
        else:
            why = (f'no heating season: monthly mean {HOT_HEAT} C or more all year' if min(m) >= HOT_HEAT
                   else f'no heating season dates: monthly mean between {WARM_MEAN} C and {HOT_HEAT} C all year') + tag
            r['dates']['heating_season_start'], r['dates']['heating_season_end'] = [NONE, why], [NONE, why]
            stats['heating: hot-place rule, ' + ('mean 18 C or more all year' if min(m) >= HOT_HEAT else 'mean 10-18 C all year')] += 1
    else:
        r['dates']['heating_season_start'], r['dates']['heating_season_end'] = ['11-01', 'fallback (monthly mean below 10 C all year; open question)'], ['03-01', 'fallback (monthly mean below 10 C all year; open question)']
        stats['heating: mean below 10 C all year, backup kept (open question)'] += 1


# ------------------------------------------------------------------ 4. termites
class Bands:
    def __init__(self):
        d = json.loads((REPO / 'data' / 'climate' / 'termite_bands.json').read_text())
        self.g, self.rows = d['grid'], d['rows']
        self.ni, self.nj = len(self.rows), len(self.rows[0])

    def cell(self, i, j):
        return self.rows[i][j] if 0 <= i < self.ni and 0 <= j < self.nj else '0'

    def at(self, lat, lon):
        g = self.g
        i, j = math.floor((lat - g['lat0']) / g['step']), math.floor((lon - g['lon0']) / g['step'])
        if not (0 <= i < self.ni and 0 <= j < self.nj):
            return None, 'outside the traced grid'
        own = self.cell(i, j)
        step = g['step']
        if own == '0':   # outside the drawn outline: nearest drawn band
            best = None
            rad = math.ceil(TERMITE_SEA_KM / (111.2 * step)) + 1
            for di in range(-rad, rad + 1):
                for dj in range(-2 * rad, 2 * rad + 1):
                    b = self.cell(i + di, j + dj)
                    if b == '0':
                        continue
                    d = km(lat, lon, g['lat0'] + (i + di + 0.5) * step, g['lon0'] + (j + dj + 0.5) * step)
                    if d <= TERMITE_SEA_KM and (best is None or d < best[0]):
                        best = (d, b)
            if best is None:
                return None, f'outside the drawn outline, no band within {TERMITE_SEA_KM} km'
            own, note = best[1], f'outside the drawn outline: nearest band {best[0]:.0f} km away'
        else:
            note = 'own cell'
        top = own
        rad = math.ceil(TERMITE_EDGE_KM / (111.2 * step)) + 1
        for di in range(-rad, rad + 1):
            for dj in range(-2 * rad, 2 * rad + 1):
                b = self.cell(i + di, j + dj)
                if b in '1234' and b < top and km(lat, lon, g['lat0'] + (i + di + 0.5) * step, g['lon0'] + (j + dj + 0.5) * step) <= TERMITE_EDGE_KM:
                    top = b
        if top != own:
            note += f'; Region {top} within {TERMITE_EDGE_KM} km (own Region {own})'
        return top, note


def km(a, b, c, d):
    p1, p2 = math.radians(a), math.radians(c)
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(d - b) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))


def apply_termites(r, bands, stats):
    roman = {'1': 'I', '2': 'II', '3': 'III', '4': 'IV'}
    if r['country'] != 'US':
        r['flags']['termite_zone'] = False
        r['values']['termite_band'] = dict(value=None, note='Canada: off at launch (decided)')
        return
    st, p = r.get('state'), r['point']
    if st == 'HI' or (st is None and p['lon'] < -150 and p['lat'] < 30):
        band, note = '1', 'Hawaii: Region I on the figure (inset)'
    elif st == 'AK' or (st is None and p['lat'] > 51):
        band, note = '4', 'Alaska: Region IV on the figure (inset)'
    elif st in TERRITORIES or (st is None and p['lon'] > -68 and p['lat'] < 20) or (st is None and p['lon'] > 140):
        band, note = None, 'not on the figure (Puerto Rico or a territory)'
    else:
        band, note = bands.at(p['lat'], p['lon'])
    r['flags']['termite_zone'] = None if band is None else band in TERMITE_YES
    r['values']['termite_band'] = dict(value=None if band is None else f'Region {roman[band]}', note=note,
                                       src='USDA Forest Service HGB 64 (2006) Figure 1, traced (data/climate/termite_bands.json)')
    stats[f"termites: {'unknown' if band is None else 'Region ' + roman[band]}"] += 1


# ------------------------------------------------------------------ assemble (short format, step9)
def enc_date(v):
    return '????' if v is None else ('----' if v == NONE else v.replace('-', ''))


def encode(f, d, c, g, est):
    fl = ''.join('?' if f[x] is None else ('1' if f[x] else '0') for x in FLAGS)
    return fl + ''.join(enc_date(d[x]) for x in DATES2) + CONF_CODE[c] + GROUP_CODE[g] + ('e' if est else '')


def decode(s):
    f = {x: (None if ch == '?' else ch == '1') for x, ch in zip(FLAGS, s[:16])}
    d = {}
    for i, x in enumerate(DATES2):
        t = s[16 + 4 * i:20 + 4 * i]
        d[x] = None if t == '????' else (NONE if t == '----' else f'{t[:2]}-{t[2:]}')
    rest = s[16 + 4 * len(DATES2):]
    c = {v: k for k, v in CONF_CODE.items()}[rest[0]]
    g = {v: k for k, v in GROUP_CODE.items()}[rest[1]]
    return f, d, c, g, rest[2:] == 'e'


def majority(values):
    top = Counter(values).most_common()
    return None if len(top) > 1 and top[0][1] == top[1][1] else top[0][0]


def assemble(M, out):
    entries, long_form = {}, {}
    for k, r in sorted(M.items()):
        f = {x: (None if r['flags'].get(x) is None else bool(r['flags'][x])) for x in FLAGS}
        d = {x: r['dates'][x][0] for x in DATES2}
        c, g, est = ('low' if r.get('seasons_borrowed') else conf(r)), r['frost_group'], bool(r.get('estimated'))
        entries[k] = encode(f, d, c, g, est)
        long_form[k] = (f, d, c, g, est)
    groups = defaultdict(list)
    for k, r in M.items():
        if r['country'] == 'US':
            groups[k[:3]].append(long_form[k])
    for z3, items in groups.items():
        f = {fl: majority([x[0][fl] for x in items]) for fl in FLAGS}
        g = majority([x[3] for x in items]) or 'unknown'
        d = {}
        for dd in DATES2:
            real = sorted(doy(x[1][dd]) for x in items if x[1][dd] not in (None, NONE))
            nones = sum(1 for x in items if x[1][dd] == NONE)
            if (dd in FROST_DATES and g in ('never', 'some_years')) or nones > len(real):
                d[dd] = NONE
            else:
                d[dd] = md(real[len(real) // 2]) if real else None
        entries[z3 + '*'] = encode(f, d, 'fallback', g, False)
        long_form[z3 + '*'] = (f, d, 'fallback', g, False)
    for k, s in entries.items():   # round trip every entry against the long form
        assert decode(s) == long_form[k], k
    out.mkdir(parents=True, exist_ok=True)
    doc = dict(version=VERSION, period='1991-2020', format=FORMAT,
               flags=[FLAG_CODE[x] for x in FLAGS], flag_names=dict((FLAG_CODE[x], x) for x in FLAGS),
               dates=[DATE_CODE[x] for x in DATES2], date_names=dict((DATE_CODE[x], x) for x in DATES2),
               frost_groups=dict((v, k) for k, v in GROUP_CODE.items()),
               termites='termite_zone (US): USDA Forest Service, Subterranean Termites: Their Prevention and Control in Buildings, '
                        'Home and Garden Bulletin 64 (2006), Figure 1, traced; Regions I and II = yes. Canada: no (off at launch).',
               e=entries)
    (out / 'lookup.json').write_text(json.dumps(doc, separators=(',', ':')))
    with gzip.open(out / 'provenance.jsonl.gz', 'wt') as fh:
        for k, r in sorted(M.items()):
            fh.write(json.dumps(r, separators=(',', ':')) + '\n')
    return len(entries), (out / 'lookup.json').stat().st_size


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    out = Path(argv[argv.index('--out') + 1]) if '--out' in argv else REPO / 'data' / 'climate'
    recs = load_base()
    fixes = json.loads((CHECKPOINTS / 'step8_fixes.json').read_text())
    M = merged(recs, fixes)
    stats = Counter()
    borrow_monthly(M, stats)
    bands = Bands()
    for r in M.values():
        apply_heating(r, stats)
        apply_frost(r, stats)
        apply_termites(r, bands, stats)
        r['fixes_step9'] = True
    n, size = assemble(M, out)
    for k, v in sorted(stats.items()):
        log(f'{k}: {v}')
    log(f'assembled {n} entries ({VERSION}); lookup.json {size / 1e6:.2f} MB in {out}')


if __name__ == '__main__':
    main()
