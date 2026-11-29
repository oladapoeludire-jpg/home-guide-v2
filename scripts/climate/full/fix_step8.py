"""Step 8 fixes (Dapo's decisions on climate-step8-results.md), applied as an overlay on the build checkpoints.

Run:  python3 scripts/climate/full/fix_step8.py
Reads checkpoints/canada.jsonl and us.jsonl (the latest record per key), never edits them, writes
checkpoints/step8_fixes.json, then assembles data/climate/lookup.json (short format) and provenance.jsonl.gz.
Re-running gives the same result; only the "real" (calculated) frost dates in the build records are ever borrowed,
so estimates never chain.

Decisions applied:
 1. Frost dates where the build had no usable frost data, or used the frost-free fallback in a place that freezes:
    borrow from the nearest postal code with real frost dates (within 100 km and 300 m of elevation); if none, use the
    nearest station beyond that with real frost dates (same 300 m check). Never the 1 March / 1 December fallback.
    Marked "estimated".
 3. US extreme heat: where daily stations gave no answer, use the first NCEI 1991-2020 normals station in the usual
    matching order that has "days with a maximum at or above 90 F". 0.1 days a year or more = yes (checked against
    4,007 stations with both: no false yes); 0 stays unknown (those split 34 no / 31 yes).
 4. first_frost_prep: the earlier of the 1991-2020 first frost and the 2011-2020 one, both taken from the same
    station's daily summary (at least 8 complete recent years with a fall frost). Used by fall preparation tasks.
 5. Short lookup format (see FORMAT below).
"""
import gzip, json, math, os, statistics, sys
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import stream, sources
from stream import CHECKPOINTS, cached_summary, flush_log
from summarise import daily_summary, derive_daily, YEAR_COMPLETE, ndays
from sources import km, overlaps
from build_full import Grid, FLAGS, DATES, FALLBACK, REPO, log, mmdd

BUDGET = int(0.5e9)                      # Dapo: no more than 0.5 GB of downloads for these fixes
START = stream.downloaded()
NEIGHBOUR_KM, ELEV_M = 100, 300
HEAT90_YES = 0.1                         # days a year at or above 90 F (32.2 C) in the NCEI normals
RECENT = (2011, 2020)
RECENT_MIN_YEARS = 8
DATES2 = DATES[:2] + ['first_frost_prep'] + DATES[2:]
FLAG_CODE = dict(hard_freeze='hf', heavy_snow='sn', freeze_thaw='ft', ice_dam_risk='id', heavy_rain='rn', high_humidity='hu',
                 flood_prone='fl', hail_prone='ha', hurricane_prone='hc', high_wind='wi', tornado_prone='to', extreme_heat='ht',
                 drought='dr', wildfire_risk='wf', termite_zone='te', radon_zone='ra')
DATE_CODE = dict(last_frost='lf', first_frost='ff', first_frost_prep='fp', heating_season_start='hs', heating_season_end='he',
                 cooling_season_start='cs', cooling_season_end='ce', snowmelt='sm', leaf_drop='ld', humid_season_start='hm',
                 hail_season_start='hl', hurricane_season_start='hr', wildfire_season_start='wd')
CONF_CODE = dict(normal='n', low='l', fallback='f')
FORMAT = ('Each entry is one string: 16 flag characters in the order of "flags" (1 yes, 0 no, ? unknown), then 13 dates as '
          'MMDD in the order of "dates", (???? where unknown), then one confidence letter (n normal, l low, f ZIP3 fallback), then "e" if the frost '
          'dates are estimated (borrowed from a neighbour or a farther station).')


def budget_check():
    used = stream.downloaded() - START
    if used > BUDGET:
        flush_log()
        raise SystemExit(f'Stopped: these fixes have downloaded {used / 1e9:.2f} GB (limit 0.5 GB).')


def load_base():
    recs = {}
    for name in ('canada', 'us'):
        for line in (CHECKPOINTS / f'{name}.jsonl').read_text().splitlines():
            r = json.loads(line)
            recs[r['key']] = r
    return recs


def doy(md):
    return date.fromisoformat('2001-' + md).timetuple().tm_yday


def md(d):
    return (date(2001, 1, 1) + timedelta(days=int(round(d)) - 1)).strftime('%m-%d')


def shift_md(m, days):
    return mmdd(date.fromisoformat('2001-' + m) + timedelta(days=days))


# ------------------------------------------------------------------ station summaries
def recent_shift(summ):
    """Days by which the 2011-2020 median first fall frost (0 C) differs from the 1991-2020 one, same station; None if too few years."""
    if not summ or not summ.get('years'):
        return None
    Y = summ['years']
    # complete years with no fall frost count as "after 31 December" (day 400), so warm years are not dropped
    ok = [y for y, e in Y.items() if e['n']['tmin'] >= YEAR_COMPLETE * ndays(int(y))]
    full = [Y[y]['frost_fall']['0'] or 400 for y in ok]
    rec = [Y[y]['frost_fall']['0'] or 400 for y in ok if RECENT[0] <= int(y) <= RECENT[1]]
    if len(full) < 20 or len(rec) < RECENT_MIN_YEARS:
        return None
    a, b = statistics.median(full), statistics.median(rec)
    if a > 366 or b > 366:   # no regular fall frost in one of the periods
        return None
    return round(b - a)


def eccc_group_summary(s, joinable):
    """Same as the build: join stations within 3 km and 30 m, cached under the main station's ID."""
    def build():
        members = [s] + [m for m in joinable.candidates(s['lat'], s['lon'], s['elev'])
                         if m['id'] != s['id'] and m['dist_km'] <= 3.0 and abs(m['delev_m']) <= 30]
        parts, used = [], []
        for m in members:
            ser = sources.eccc_daily_series(m['id'])
            budget_check()
            if ser:
                parts.append(ser); used.append(m['id'])
        summ = daily_summary(sources.merge_series(parts)) if parts else dict(years={}, sog_doy=[None] * 366)
        summ['joined'] = used
        return summ
    return cached_summary('eccc_daily', s['id'], build)


def ghcnd_summary(sid):
    def build():
        ser = sources.ghcnd_series(sid)
        budget_check()
        return daily_summary(ser)
    return cached_summary('ghcnd', sid, build)


# ------------------------------------------------------------------ fixes
def heat_fix(recs, normals, fixes, stats):
    nst = [dict(id=k, name=r['name'], lat=r['lat'], lon=r['lon'], elev=r['elev'], g90=float(r['ann']['ANN-TMAX-AVGNDS-GRTH090']))
           for k, r in normals.items() if 'ANN-TMAX-AVGNDS-GRTH090' in r['ann']]
    grid = Grid(nst)
    for k, r in recs.items():
        if r['country'] != 'US' or r['flags']['extreme_heat'] is not None:
            continue
        p = r['point']
        c = grid.candidates(p['lat'], p['lon'], p['elev'] if p['elev'] is not None else 0)
        if not c:
            stats['heat: no normals station'] += 1
            continue
        s = c[0]
        fx = fixes[k]
        fx['values']['heat90f_days_normals'] = dict(value=s['g90'], src='ncei_normals', st=dict(id=s['id'], name=s['name'], km=s['dist_km'], dz=s['delev_m'], tier=s['tier']))
        if s['g90'] >= HEAT90_YES:
            fx['flags']['extreme_heat'] = True
            stats['heat: yes from normals'] += 1
        else:
            stats['heat: normals 0, stays unknown'] += 1


def frost_targets(recs):
    out = []
    for k, r in recs.items():
        if r['dates']['last_frost'][1] != 'fallback' and r['dates']['first_frost'][1] != 'fallback':
            continue
        share = (r['values'].get('frost_share') or {}).get('value')
        hf = r['flags']['hard_freeze']
        # missing data, a frosty place without 50% dates, or any place with a hard-freeze flag (yes or unknown)
        if share is None or share >= 50 or hf is not False:
            out.append(k)
    return sorted(out)


def frost_fix(recs, normals, eccc, fixes, stats):
    targets = frost_targets(recs)
    stats['frost: places to estimate'] = len(targets)
    real = [dict(id=k, lat=r['point']['lat'], lon=r['point']['lon'], elev=r['point']['elev'], country=r['country'])
            for k, r in recs.items() if r['dates']['last_frost'][1] == 'calculated' and r['dates']['first_frost'][1] == 'calculated']
    rgrid = defaultdict(list)
    for x in real:
        rgrid[(math.floor(x['lat']), math.floor(x['lon']))].append(x)
    # stations with real 50% frost dates: US normals (frost share >= 50 and both dates)
    us_st = [dict(id=k, name=r['name'], lat=r['lat'], lon=r['lon'], elev=r['elev'], lf=r['ann']['ANN-TMIN-PRBLST-T32FP50'].replace('/', '-'),
                  ff=r['ann']['ANN-TMIN-PRBFST-T32FP50'].replace('/', '-'))
             for k, r in normals.items() if 'ANN-TMIN-PRBLST-T32FP50' in r['ann'] and 'ANN-TMIN-PRBFST-T32FP50' in r['ann']
             and float(r['ann'].get('ANN-TMIN-PRBOCC-LSTH032', 0)) >= 50]
    ca_st = [s for s in eccc if overlaps(s['dly'], s['dly_end'])]
    joinable = Grid(ca_st)
    # for estimates, only stations whose record can reach 20 years inside 1991-2020 (others can never qualify), no try limit
    ca_long = [s for s in ca_st if min(int(s['dly_end']), 2020) - max(int(s['dly']), 1991) + 1 >= 20]

    def neighbour(p):
        best = None
        for a in range(math.floor(p['lat']) - 1, math.floor(p['lat']) + 2):
            for b in range(math.floor(p['lon']) - 3, math.floor(p['lon']) + 4):
                for x in rgrid.get((a, b), []):
                    d = km(p['lat'], p['lon'], x['lat'], x['lon'])
                    if d > NEIGHBOUR_KM:
                        continue
                    if p['elev'] is not None and x['elev'] is not None and abs(x['elev'] - p['elev']) > ELEV_M:
                        continue
                    if best is None or d < best[0]:
                        best = (d, x)
        return best

    def by_distance(p, stations):
        out = []
        for s in stations:
            if p['elev'] is not None and abs(s['elev'] - p['elev']) > ELEV_M:
                continue
            out.append((km(p['lat'], p['lon'], s['lat'], s['lon']), s))
        return sorted(out, key=lambda t: t[0])

    for k in targets:
        r = recs[k]
        p = r['point']
        fx = fixes[k]
        nb = neighbour(p)
        if nb:
            d, x = nb
            src = recs[x['id']]
            lf, ff = src['dates']['last_frost'][0], src['dates']['first_frost'][0]
            how = f"estimated: borrowed from {x['id']} ({d:.0f} km, {'elevation unknown' if p['elev'] is None or x['elev'] is None else f"{x['elev'] - p['elev']:+.0f} m"})"
            prep_from = ('postal', x['id'])
            fx['values']['frost_estimate'] = dict(method='neighbour', key=x['id'], km=round(d, 1),
                                                  dz=None if p['elev'] is None or x['elev'] is None else round(x['elev'] - p['elev'], 1))
            stats['frost: from a neighbouring postal code'] += 1
        else:
            found = None
            if r['country'] == 'US':
                for d, s in by_distance(p, us_st):
                    found = (d, s, s['lf'], s['ff'], None)
                    break
            else:
                for d, s in by_distance(p, ca_long):
                    try:
                        summ = eccc_group_summary(s, joinable)
                    except SystemExit:
                        raise
                    except Exception as e:
                        log('  station failed', s['id'], str(e)[:80])
                        continue
                    dv = derive_daily(summ)
                    sh = (dv.get('frost_share') or (None,))[0]
                    if sh is not None and sh >= 50 and dv.get('last_frost_50') and dv.get('first_frost_50'):
                        found = (d, s, dv['last_frost_50'][0], dv['first_frost_50'][0], summ)
                        break
            if not found:   # never the frost-free fallback here: the frost dates (and what follows from them) become unknown
                stats['frost: nothing found (dates unknown)'] += 1
                fx['values']['frost_estimate'] = dict(method='none found within 300 m of elevation')
                D = fx['dates']
                D['last_frost'] = (None, 'unknown: no neighbour or station with real frost dates within 300 m of elevation')
                D['first_frost'] = (None, D['last_frost'][1])
                if r['dates']['snowmelt'][1].startswith('falls back to last_frost'):
                    D['snowmelt'] = (None, 'falls back to last_frost (unknown)')
                fx['estimated'] = True
                continue
            d, s, lf, ff, summ = found
            dz = None if p['elev'] is None else s['elev'] - p['elev']
            how = f"estimated: station {s['id']} {s['name']} ({d:.0f} km, {'elevation of the place unknown' if dz is None else f'{dz:+.0f} m'})"
            prep_from = ('station', s['id'], r['country'])
            fx['values']['frost_estimate'] = dict(method='station', st=dict(id=s['id'], name=s['name'], km=round(d, 1), dz=None if dz is None else round(dz, 1)))
            stats['frost: from the nearest station (no neighbouring postal code)'] += 1
        if p['elev'] is None:
            fx['values']['frost_estimate']['note'] = 'elevation of the place unknown, so the 300 m check could not be applied'
        D = fx['dates']
        D['last_frost'] = (lf, how)
        D['first_frost'] = (ff, how)
        fx['_prep_from'] = prep_from
        if r['dates']['snowmelt'][1].startswith('falls back to last_frost'):
            D['snowmelt'] = (lf, 'falls back to last_frost (estimated)')
        ld = date.fromisoformat('2001-' + ff) + timedelta(days=21)
        D['leaf_drop'] = (mmdd(ld), 'estimated (first frost + 21 days)') if ld <= date(2001, 12, 15) else (FALLBACK['leaf_drop'], 'fallback (after 15 December cap)')
        fx['estimated'] = True


def prep_fix(recs, fixes, stats):
    """first_frost_prep for every place: earlier of the 1991-2020 and 2011-2020 first frost, same station."""
    shifts = {}

    def station_shift(country, sid):
        key = (country, sid)
        if key not in shifts:
            try:
                if country == 'CA':   # every Canadian first-frost station already has its summary; never build one here
                    sp = stream.summary_path('eccc_daily', sid)
                    summ = json.loads(sp.read_text()) if sp.exists() else None
                else:
                    summ = ghcnd_summary(sid)
            except SystemExit:
                raise
            except Exception as e:
                log('  summary failed', sid, str(e)[:80]); summ = None
            shifts[key] = recent_shift(summ)
        return shifts[key]

    def own_shift(k):
        r = recs[k]
        if r['dates']['first_frost'][1] != 'calculated':
            return None
        st = r['values']['first_frost_50']['st']['id']
        return station_shift(r['country'], st)

    # Recent change at every station that has a daily summary, so a place whose own station has too few recent years can
    # use the nearest station that has enough (same matching limits as the build). Both medians always come from one station.
    normals = sources.ncei_normals()
    est = {s['id']: s for s in sources.eccc_stations()}
    pool = []
    for kind, country, meta in (('ghcnd', 'US', normals), ('eccc_daily', 'CA', est)):
        for f in (stream.SUMMARIES / kind).glob('*.json'):
            sid = f.stem
            m = meta.get(sid)
            if not m:
                continue
            sh = station_shift(country, sid) if (country, sid) in shifts else recent_shift(json.loads(f.read_text()))
            shifts[(country, sid)] = sh
            if sh is not None:
                pool.append(dict(id=sid, name=m['name'], lat=m['lat'], lon=m['lon'], elev=m['elev'], country=country, shift=sh))
    pgrid = Grid(pool)

    def nearby_shift(k):
        p = recs[k]['point']
        c = [s for s in pgrid.candidates(p['lat'], p['lon'], p['elev'] if p['elev'] is not None else 0) if s['country'] == recs[k]['country']]
        return (c[0]['shift'], f"recent change at the nearest station with enough years, {c[0]['id']} ({c[0]['dist_km']:.0f} km)") if c else (None, None)

    for k, r in recs.items():
        fx = fixes.get(k) or {}
        ff, how = (fx.get('dates') or {}).get('first_frost') or r['dates']['first_frost']
        if ff is None:
            sh, basis = None, 'first frost unknown'
        elif how == 'fallback':
            sh, basis = None, 'first frost is the frost-free fallback'
        elif fx.get('_prep_from'):
            src = fx['_prep_from']
            if src[0] == 'postal':
                sh, basis = own_shift(src[1]), f'recent change at {src[1]}'
            else:
                sh, basis = (station_shift(src[2], src[1]) if src[2] == 'CA' else station_shift('US', src[1])), f'recent change at station {src[1]}'
        else:
            sh, basis = own_shift(k), 'recent change at the same station'
        if sh is None and ff is not None and how != 'fallback':
            sh, basis = nearby_shift(k)
            if sh is not None:
                stats['prep: change taken from the nearest station with enough years'] += 1
        if sh is not None and sh < 0:
            val, h = shift_md(ff, sh), f'earlier of two: 2011-2020 is {-sh} days earlier ({basis})'
            stats['prep: recent years earlier'] += 1
        elif sh is not None:
            val, h = ff, f'earlier of two: 1991-2020 ({basis}: {sh:+d} days)'
            stats['prep: 1991-2020 earlier or same'] += 1
        else:
            val, h = ff, ('unknown (first frost unknown)' if ff is None else ('same as first_frost (too few recent years)' if how != 'fallback' else 'same as first_frost (fallback)'))
            reason = 'first frost unknown' if ff is None else ('frost-free fallback' if how == 'fallback' else 'no station with enough recent years')
            stats[f'prep: kept first frost ({reason})'] += 1
        fixes.setdefault(k, dict(flags={}, dates={}, values={}))['dates']['first_frost_prep'] = (val, h)


# ------------------------------------------------------------------ assemble (short format)
def merged(recs, fixes):
    out = {}
    for k, r in recs.items():
        fx = fixes.get(k) or {}
        m = dict(r)
        m['flags'] = dict(r['flags'], **fx.get('flags', {}))
        m['dates'] = dict(r['dates'], **fx.get('dates', {}))
        m['values'] = dict(r['values'], **fx.get('values', {}))
        if fx.get('estimated'):
            m['estimated'] = ['last_frost', 'first_frost']
        if fx.get('flags') or fx.get('values') or fx.get('estimated'):
            m['fixes'] = 'step8b'
        out[k] = m
    return out


def conf(r):
    core = ['frost_share', 'monthly_max_c', 'freeze_thaw_days', 'dew18_days']
    missing = sum(1 for k in core if (r['values'].get(k) or {}).get('value') is None)
    far = any(((r['values'].get(k) or {}).get('st') or {}).get('tier') == 2 for k in core)
    return 'low' if missing or far else 'normal'


def encode(f, d, c, est):
    fl = ''.join('?' if f[x] is None else ('1' if f[x] else '0') for x in FLAGS)
    return fl + ''.join('????' if d[x] is None else d[x].replace('-', '') for x in DATES2) + CONF_CODE[c] + ('e' if est else '')


def decode(s):
    f = {x: (None if ch == '?' else ch == '1') for x, ch in zip(FLAGS, s[:16])}
    d = {x: (None if s[16 + 4 * i] == '?' else f'{s[16 + 4 * i:18 + 4 * i]}-{s[18 + 4 * i:20 + 4 * i]}') for i, x in enumerate(DATES2)}
    rest = s[16 + 4 * len(DATES2):]
    c = {v: k for k, v in CONF_CODE.items()}[rest[0]]
    return f, d, c, rest[1:] == 'e'


def assemble(M):
    entries, long_form = {}, {}
    for k, r in sorted(M.items()):
        f = {x: (None if r['flags'].get(x) is None else bool(r['flags'][x])) for x in FLAGS}
        d = {x: r['dates'][x][0] for x in DATES2}
        c = conf(r)
        est = bool(r.get('estimated'))
        entries[k] = encode(f, d, c, est)
        long_form[k] = (f, d, c, est)
    groups = defaultdict(list)
    for k, r in M.items():
        if r['country'] == 'US':
            groups[k[:3]].append(long_form[k])
    for z3, items in groups.items():
        f = {}
        for fl in FLAGS:
            top = Counter(x[0][fl] for x in items).most_common()
            f[fl] = None if len(top) > 1 and top[0][1] == top[1][1] else top[0][0]
        d = {}
        for dd in DATES2:
            ds = sorted(doy(x[1][dd]) for x in items if x[1][dd] is not None)
            d[dd] = md(ds[len(ds) // 2]) if ds else None
        entries[z3 + '*'] = encode(f, d, 'fallback', False)
        long_form[z3 + '*'] = (f, d, 'fallback', False)
    for k, s in entries.items():   # round trip every entry against the long form
        assert decode(s) == long_form[k], k
    out = REPO / 'data' / 'climate'
    doc = dict(version='step8b', period='1991-2020', format=FORMAT,
               flags=[FLAG_CODE[x] for x in FLAGS], flag_names=dict((FLAG_CODE[x], x) for x in FLAGS),
               dates=[DATE_CODE[x] for x in DATES2], date_names=dict((DATE_CODE[x], x) for x in DATES2), e=entries)
    (out / 'lookup.json').write_text(json.dumps(doc, separators=(',', ':')))
    with gzip.open(out / 'provenance.jsonl.gz', 'wt') as fh:
        for k, r in sorted(M.items()):
            fh.write(json.dumps(r, separators=(',', ':')) + '\n')
    return len(entries), (out / 'lookup.json').stat().st_size


def main():
    recs = load_base()
    normals = sources.ncei_normals()
    eccc = sources.eccc_stations()
    fixes = defaultdict(lambda: dict(flags={}, dates={}, values={}))
    stats = Counter()
    heat_fix(recs, normals, fixes, stats)
    frost_fix(recs, normals, eccc, fixes, stats)
    prep_fix(recs, fixes, stats)
    fixes = {k: v for k, v in fixes.items()}
    (CHECKPOINTS / 'step8_fixes.json').write_text(json.dumps(fixes, separators=(',', ':')))
    M = merged(recs, fixes)
    n, size = assemble(M)
    flush_log()
    for k, v in sorted(stats.items()):
        log(f'{k}: {v}')
    log(f'assembled {n} entries; lookup.json {size / 1e6:.2f} MB; downloaded for these fixes {(stream.downloaded() - START) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
