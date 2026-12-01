"""Full climate build (Step 8): every Canadian FSA and every US ZCTA, rules from Steps 7 to 7e.

Run:  python3 scripts/climate/full/build_full.py [locations|canada|us|assemble|all]
Streams raw data (one station or file at a time, summarised then discarded), keeps per-station summaries
outside the repo, checkpoints every finished place, stops with a warning if the data folder passes 6 GB.
"""
import gzip, io, json, math, os, statistics, sys, threading, time, zipfile
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import stream, sources
from stream import get, keep_file, KEEP, CHECKPOINTS, PointStore, cached_summary, check_disk, flush_log, guard
from summarise import daily_summary, hourly_summary, derive_daily, derive_hourly, PERIOD
from sources import km, overlaps

REPO = Path(__file__).resolve().parents[3]
TIERS = [(50, 150), (100, 300)]
PRUID = {'10': 'NL', '11': 'PE', '12': 'NS', '13': 'NB', '24': 'QC', '35': 'ON', '46': 'MB', '47': 'SK', '48': 'AB',
         '59': 'BC', '60': 'YT', '61': 'NT', '62': 'NU'}
TORNADO_PROVINCES = {'AB', 'SK', 'MB', 'ON', 'QC', 'NB'}
RATING_YES = {'Very High', 'Relatively High', 'Relatively Moderate'}
TORNADO_YES = RATING_YES | {'Relatively Low'}
RATING_NO = {'Relatively Low', 'Very Low', 'Not Applicable'}
NBC_WIND_KPA = 0.55
FALLBACK = {'last_frost': '03-01', 'first_frost': '12-01', 'heating_season_start': '11-01', 'heating_season_end': '03-01',
            'cooling_season_start': '04-01', 'cooling_season_end': '11-01', 'leaf_drop': '12-01', 'hail_season_start': '05-01',
            'wildfire_season_start': '05-01'}
FLAGS = ['hard_freeze', 'heavy_snow', 'freeze_thaw', 'ice_dam_risk', 'heavy_rain', 'high_humidity', 'flood_prone', 'hail_prone',
         'hurricane_prone', 'high_wind', 'tornado_prone', 'extreme_heat', 'drought', 'wildfire_risk', 'termite_zone', 'radon_zone']
DATES = ['last_frost', 'first_frost', 'heating_season_start', 'heating_season_end', 'cooling_season_start', 'cooling_season_end',
         'snowmelt', 'leaf_drop', 'humid_season_start', 'hail_season_start', 'hurricane_season_start', 'wildfire_season_start']


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)


# ------------------------------------------------------------------ spatial index
class Grid:
    def __init__(self, items):
        self.cells = defaultdict(list)
        for it in items:
            self.cells[(math.floor(it['lat']), math.floor(it['lon']))].append(it)

    def candidates(self, lat, lon, elev, pred=None):
        out = []
        dlon = 2 if abs(lat) < 50 else (3 if abs(lat) < 62 else 5)
        for a in range(math.floor(lat) - 1, math.floor(lat) + 2):
            for b in range(math.floor(lon) - dlon, math.floor(lon) + dlon + 1):
                for s in self.cells.get((a, b), []):
                    if pred and not pred(s):
                        continue
                    d = km(lat, lon, s['lat'], s['lon'])
                    if d > TIERS[-1][0]:
                        continue
                    de = (s.get('elev') if s.get('elev') is not None else elev) - elev if elev is not None else 0
                    t = next((i for i, (dd, ee) in enumerate(TIERS, 1) if d <= dd and abs(de) <= ee), None)
                    if t:
                        out.append(dict(s, dist_km=round(d, 1), delev_m=round(de, 1), tier=t))
        return sorted(out, key=lambda s: (s['tier'], s['dist_km']))


def _same_point(rec, p):
    return abs(rec['point']['lat'] - p['lat']) < 1e-3 and abs(rec['point']['lon'] - p['lon']) < 1e-3


def ref(s, **extra):
    r = dict(id=s['id'], name=s.get('name'), km=s['dist_km'], dz=s['delev_m'], tier=s['tier'])
    r.update(extra)
    return r


# ------------------------------------------------------------------ locations
def overrides():
    """Population-weighted points from scripts/climate/full/pop_points.py (Dapo, Step 8 fixes)."""
    p = REPO / 'data' / 'climate' / 'points_override.json'
    return json.loads(p.read_text())['points'] if p.exists() else {}


def _apply(out, use):
    if use:
        for k, o in overrides().items():
            if k in out:
                out[k].update(lat=o['lat'], lon=o['lon'], pw=True, pw_elev=o.get('elev'))
    return out


def fsa_locations(override=True):
    p = KEEP / 'fsa_2021_cartographic.json'
    if not p.exists():
        feats, off = [], 0
        while True:
            d = json.loads(get('https://geo.statcan.gc.ca/geo_wa/rest/services/2021/Cartographic_boundary_files/MapServer/14/query',
                               dict(where='1=1', outFields='CFSAUID,PRUID', outSR=4326, maxAllowableOffset=0.001, resultOffset=off,
                                    resultRecordCount=200, f='json'), timeout=600))
            fs = d.get('features', [])
            feats += fs
            log('FSA polygons', len(feats))
            if len(fs) < 200 and not d.get('exceededTransferLimit'):
                break
            off += len(fs)
        p.write_text(json.dumps(dict(features=feats), separators=(',', ':')))
    out = {}
    for f in json.loads(p.read_text())['features']:
        a = cx = cy = 0.0
        for ring in f['geometry']['rings']:
            for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
                k = x1 * y2 - x2 * y1
                a += k; cx += (x1 + x2) * k; cy += (y1 + y2) * k
        if a == 0:
            continue
        out[f['attributes']['CFSAUID']] = dict(lat=cy / (3 * a), lon=cx / (3 * a), pruid=f['attributes']['PRUID'], area_deg2=abs(a) / 2)
    return _apply(out, override)


def zcta_locations(override=True):
    p = keep_file('2024_Gaz_zcta_national.zip', 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_zcta_national.zip')
    z = zipfile.ZipFile(p)
    out = {}
    for line in z.read(z.namelist()[0]).decode().splitlines()[1:]:
        q = line.split('\t')
        out[q[0].strip()] = dict(lat=float(q[5]), lon=float(q[6]), land_sqmi=float(q[3]))
    return _apply(out, override)


DEP3 = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples'
US_BATCH = int(os.environ.get('US_BATCH', 60))   # 500 per request failed with a gateway error; 60 tested fine
ELEV_WORKERS = int(os.environ.get('ELEV_WORKERS', 4))


def _clean(v):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return None
    return None if v < -500 else v


def elevations(points, country, workers=6):
    store = PointStore(f'elev_{country}')
    if country == 'us':
        # Step 8: batched USGS 3DEP lookups (same data as the Elevation Point Query Service), and a re-try of
        # every earlier lookup that came back empty.
        todo = [k for k in points if not points[k].get('pw') and (not store.has(k) or store.get(k) is None)]
        log(f'elevations us: {len(todo)} to fetch in batches of {US_BATCH} (includes earlier empty results)')
        batches = [todo[i:i + US_BATCH] for i in range(0, len(todo), US_BATCH)]

        def batch(keys):
            geom = json.dumps(dict(points=[[round(points[k]['lon'], 6), round(points[k]['lat'], 6)] for k in keys], spatialReference=dict(wkid=4326)))
            for attempt in range(5):
                try:
                    d = json.loads(get(DEP3, data=dict(geometry=geom, geometryType='esriGeometryMultipoint', returnFirstValueOnly='true', f='json'),
                                       timeout=600, retries=1))
                    vals = {smp.get('locationId'): _clean(smp.get('value')) for smp in d.get('samples', [])}
                    for i, k in enumerate(keys):
                        store.put(k, vals.get(i))
                    guard.ok()
                    return
                except SystemExit:
                    raise
                except Exception as e:
                    wait = 15 * 2 ** attempt   # 15, 30, 60, 120, 240 seconds
                    log(f'  elevation batch failed ({keys[0]}…), attempt {attempt + 1}: {str(e)[:60]}; waiting {wait} s')
                    time.sleep(wait)
            guard.fail(f'elevation batch {keys[0]}')

        with ThreadPoolExecutor(ELEV_WORKERS) as ex:
            for i, _ in enumerate(as_completed([ex.submit(batch, b) for b in batches])):
                if i % 25 == 0:
                    log(f'  us elevations: {min((i + 1) * US_BATCH, len(todo))}/{len(todo)}')
                    check_disk()
        empty = sum(1 for k in points if store.get(k) is None)
        log(f'elevations us done; {empty} still empty')
    else:
        todo = [k for k in points if not points[k].get('pw') and not store.has(k)]
        log(f'elevations {country}: {len(todo)} to fetch')

        def one(k):
            p = points[k]
            try:
                d = json.loads(get('https://geogratis.gc.ca/services/elevation/cdem/altitude', dict(lat=round(p['lat'], 5), lon=round(p['lon'], 5))))
                v = _clean(d.get('altitude'))
            except Exception:
                v = None
            store.put(k, v)

        with ThreadPoolExecutor(workers) as ex:
            for i, _ in enumerate(as_completed([ex.submit(one, k) for k in todo])):
                if i % 2000 == 0:
                    log(f'  {country} elevations {i}/{len(todo)}')
                    check_disk()
    for k in points:   # a moved (population-weighted) point uses the elevation looked up for it in pop_points.py
        points[k]['elev'] = points[k]['pw_elev'] if points[k].get('pw') else store.get(k)
    return points


# ------------------------------------------------------------------ derivation (Step 7e rules)
def mmdd(d):
    return d.strftime('%m-%d')


def crossing(values, threshold, direction):
    for m in range(12):
        a, b = values[m], values[(m + 1) % 12]
        if (direction == 'down' and a >= threshold > b) or (direction == 'up' and a < threshold <= b):
            frac = (a - threshold) / (a - b)
            d0 = date(2001, m + 1, 15)
            d1 = date(2001 if m < 11 else 2002, (m + 1) % 12 + 1, 15)
            return mmdd(d0 + timedelta(days=round((d1 - d0).days * frac)))
    return None


def v(V, k):
    x = V.get(k)
    return x['value'] if isinstance(x, dict) else None


def derive(V, H):
    """V: values with provenance; H: hazard flags already set. Returns flags, dates, basis."""
    F, B, D = {}, {}, {}
    hf = v(V, 'hard_freeze_share'); F['hard_freeze'] = None if hf is None else hf >= 50
    sn = v(V, 'snow10_days'); F['heavy_snow'] = None if sn is None else sn >= 0.5
    ft = v(V, 'freeze_thaw_days'); F['freeze_thaw'] = None if ft is None else ft >= 10
    hs, fz = F['heavy_snow'], F['freeze_thaw']
    F['ice_dam_risk'] = False if (hs is False or fz is False) else (None if (hs is None or fz is None) else True)
    rn = v(V, 'rain25_days'); F['heavy_rain'] = None if rn is None else rn >= 5
    dw = v(V, 'dew18_days'); F['high_humidity'] = None if dw is None else dw >= 10
    ht = v(V, 'heat30_share'); F['extreme_heat'] = None if ht is None else ht >= 10
    F['flood_prone'] = None          # decided by the buyer at intake
    F['termite_zone'] = False        # off until a source is chosen
    F['radon_zone'] = True           # applies everywhere
    F.update(H)
    # dates
    share = v(V, 'frost_share')
    regular = share is not None and share >= 50
    for k, vk in (('last_frost', 'last_frost_50'), ('first_frost', 'first_frost_50')):
        x = v(V, vk)
        D[k] = (x, 'calculated') if (regular and x) else (FALLBACK[k], 'fallback')
    mean, mx = v(V, 'monthly_mean_c'), v(V, 'monthly_max_c')
    for k, dirn in (('heating_season_start', 'down'), ('heating_season_end', 'up')):
        c = crossing(mean, 10, dirn) if mean else None
        D[k] = (c, 'calculated') if c else (FALLBACK[k], 'fallback')
    thr = 29 if (mx and min(mx) >= 15) else 20
    for k, dirn in (('cooling_season_start', 'up'), ('cooling_season_end', 'down')):
        c = crossing(mx, thr, dirn) if mx else None
        D[k] = (c, f'calculated at {thr} C') if c else (FALLBACK[k], 'fallback')
    sm = v(V, 'snowmelt')
    D['snowmelt'] = (sm, 'calculated') if sm else (D['last_frost'][0], 'falls back to last_frost')
    if D['first_frost'][1] == 'calculated':
        ld = date.fromisoformat('2001-' + D['first_frost'][0]) + timedelta(days=21)
        D['leaf_drop'] = (mmdd(ld), 'calculated') if ld <= date(2001, 12, 15) else (FALLBACK['leaf_drop'], 'fallback (after 15 December cap)')
    else:
        D['leaf_drop'] = (FALLBACK['leaf_drop'], 'fallback')
    bm = (V.get('dew18_days') or {}).get('by_month')
    start = next((m for m in range(5, 10) if bm and bm.get(str(m), bm.get(m, 0)) >= 1), None)
    D['humid_season_start'] = (f'{start:02d}-01', 'calculated') if start else (D['cooling_season_start'][0], 'falls back to cooling_season_start')
    D['hail_season_start'] = (FALLBACK['hail_season_start'], 'fallback')
    D['hurricane_season_start'] = ('06-01', 'fixed (NHC)')
    D['wildfire_season_start'] = (FALLBACK['wildfire_season_start'], 'fallback')
    return F, D


def put(V, name, s, value, src, **extra):
    if s is None or value is None:
        V[name] = dict(value=None, note='not found at the stations tried within the matching limits')
    else:
        val, yrs = value if isinstance(value, tuple) else (value, None)
        V[name] = dict(value=val, years=yrs, src=src, st=ref(s, **extra))


def pick(cands, getter, key, max_tries):
    for s in cands[:max_tries]:
        try:
            val = getter(s)
        except stream.DiskWarning:
            raise
        except SystemExit:
            raise
        except Exception as e:
            log('  station failed', s['id'], type(e).__name__, str(e)[:120])
            guard.fail(f"station {s['id']}")
            continue
        guard.ok()
        if val and val.get(key) is not None and (not isinstance(val[key], tuple) or val[key][0] is not None or key == 'snowmelt'):
            return s, val[key]
    return None, None


# ------------------------------------------------------------------ Canada
def build_canada(workers=4):
    allf = fsa_locations()
    if os.environ.get('ONLY'):
        allf = {k: v for k, v in allf.items() if k in os.environ['ONLY'].split(',')}
    fsa = elevations(allf, 'ca')
    est = sources.eccc_stations()
    by_id = {s['id']: s for s in est}
    gd = Grid([s for s in est if overlaps(s['dly'], s['dly_end'])])
    gh = Grid([s for s in est if overlaps(s['hly'], s['hly_end'])])
    joinable_d = Grid([s for s in est if overlaps(s['dly'], s['dly_end'])])
    hurdat = sources.hurdat_points()
    fires = sources.cnfdb_fires()
    fire_grid = defaultdict(list)
    for la, lo, ha in fires:
        fire_grid[(math.floor(la), math.floor(lo))].append((la, lo, ha))
    hail = sources.eccc_hail_normals()
    hail_grid = Grid([dict(id=k, name=x['name'], lat=x['lat'], lon=x['lon'], elev=(by_id.get(k) or {}).get('elev'), value=x['value']) for k, x in hail.items()])
    nbc = nbc_locations()
    nbc_grid = Grid(nbc)
    drought = canada_drought(fsa)
    ck = CHECKPOINTS / 'canada.jsonl'
    done = set()
    if ck.exists():   # a moved FSA is only done once its record has the new point
        for l in ck.read_text().splitlines():
            r = json.loads(l)
            if r['key'] in fsa and _same_point(r, fsa[r['key']]):
                done.add(r['key'])
            else:
                done.discard(r['key'])
    lock = threading.Lock()

    def group(s, grid):
        return [x for x in grid.candidates(s['lat'], s['lon'], s['elev']) if x['dist_km'] <= 3.0 and abs(x['delev_m']) <= 30]

    def daily_stats(s):
        def build():
            members = [s] + [m for m in group(s, joinable_d) if m['id'] != s['id']]
            parts, used = [], []
            for m in members:
                ser = sources.eccc_daily_series(m['id'])
                if ser:
                    parts.append(ser); used.append(m['id'])
            summ = daily_summary(sources.merge_series(parts)) if parts else dict(years={}, sog_doy=[None] * 366)
            summ['joined'] = used
            return summ
        summ = cached_summary('eccc_daily', s['id'], build)
        out = derive_daily(summ)
        out['_joined'] = summ.get('joined', [])
        return out

    def hourly_stats(s):
        def build():
            members = [s] + [m for m in group(s, gh) if m['id'] != s['id']]
            dm, used = {}, []
            for m in members:
                h = sources.eccc_hourly_days(m['id'], m['hly'], m['hly_end'])
                if h:
                    used.append(m['id'])
                for d, val in h.items():
                    if d not in dm or val[0] > dm[d][0]:
                        dm[d] = val
            summ = hourly_summary(dm)
            summ['joined'] = used
            return summ
        summ = cached_summary('eccc_hourly', s['id'], build)
        out = derive_hourly(summ)
        out['_joined'] = summ.get('joined', [])
        return out

    def one(code):
        p = fsa[code]
        V = {}
        dc = gd.candidates(p['lat'], p['lon'], p['elev'] if p['elev'] is not None else 0)
        for key in ['last_frost_50', 'first_frost_50', 'frost_share', 'hard_freeze_share', 'freeze_thaw_days', 'heat30_share',
                    'rain25_days', 'snowfall_cm', 'snow10_days', 'snowmelt', 'monthly_mean_c', 'monthly_max_c']:
            s, val = pick(dc, daily_stats, key, 30 if key in ('snowfall_cm', 'snow10_days', 'snowmelt') else 12)
            put(V, key, s, val, 'eccc_daily', joined=(daily_stats(s)['_joined'] if s else None))
        hc = gh.candidates(p['lat'], p['lon'], p['elev'] if p['elev'] is not None else 0)
        s, val = pick(hc, hourly_stats, 'dew18_days', 4)
        put(V, 'dew18_days', s, val, 'eccc_hourly', by_month=(hourly_stats(s)['dew18_by_month'] if s else None))
        # hazards
        H = {}
        prov = PRUID.get(p['pruid'])
        H['tornado_prone'] = None if prov is None else prov in TORNADO_PROVINCES
        storms = {sid for sid, la, lo in hurdat if abs(la - p['lat']) < 2.5 and km(p['lat'], p['lon'], la, lo) <= 200}
        V['hurricane_storms_200km'] = dict(value=len(storms), src='hurdat2')
        H['hurricane_prone'] = len(storms) >= 3
        big = anyf = 0
        for a in range(math.floor(p['lat']) - 1, math.floor(p['lat']) + 2):
            for b in range(math.floor(p['lon']) - 2, math.floor(p['lon']) + 3):
                for la, lo, ha in fire_grid.get((a, b), []):
                    if km(p['lat'], p['lon'], la, lo) <= 50:
                        anyf += 1
                        big += ha >= 200
        V['fires_50km'] = dict(value=big, any_size=anyf, src='cnfdb')
        H['wildfire_risk'] = True if big >= 1 else (False if anyf >= 1 else None)
        ser = [x for x in drought.get(code, []) if x is not None and x <= 4]
        if len(ser) >= 120:
            sh = round(100 * sum(1 for x in ser if x >= 1) / len(ser), 1)
            V['drought_d1_share'] = dict(value=sh, months=len(ser), src='cdm')
            H['drought'] = sh >= 10
        else:
            V['drought_d1_share'] = dict(value=None, months=len(ser), src='cdm')
            H['drought'] = None
        hcand = hail_grid.candidates(p['lat'], p['lon'], p['elev'] if p['elev'] is not None else 0)
        if hcand:
            V['hail_days'] = dict(value=hcand[0]['value'], src='eccc_normals_hail', st=ref(hcand[0]))
            H['hail_prone'] = hcand[0]['value'] >= 1
        else:
            V['hail_days'] = dict(value=None, src='eccc_normals_hail'); H['hail_prone'] = None
        ncand = nbc_grid.candidates(p['lat'], p['lon'], p['elev'] if p['elev'] is not None else 0)
        if ncand:
            V['nbc_wind_q50'] = dict(value=ncand[0]['q50'], src='nbc2020', st=ref(ncand[0]))
            H['high_wind'] = ncand[0]['q50'] >= NBC_WIND_KPA
        else:
            V['nbc_wind_q50'] = dict(value=None, src='nbc2020'); H['high_wind'] = None
        F, D = derive(V, H)
        rec = dict(key=code, country='CA', province=prov, point=dict(lat=round(p['lat'], 4), lon=round(p['lon'], 4), elev=p['elev'],
                                                                    src='population-weighted (StatCan 2021 GAF)' if p.get('pw') else 'FSA area centroid'),
                   flags=F, dates=D, values=V)
        with lock:
            with ck.open('a') as f:
                f.write(json.dumps(rec, separators=(',', ':')) + '\n')
        return code

    todo = [c for c in sorted(fsa) if c not in done]
    if os.environ.get('ONLY'):
        todo = [c for c in todo if c in os.environ['ONLY'].split(',')]
    log(f'Canada: {len(todo)} FSAs to build ({len(done)} already done)')
    with ThreadPoolExecutor(workers) as ex:
        futs = [ex.submit(one, c) for c in todo]
        for i, f in enumerate(as_completed(futs)):
            f.result()
            if i % 50 == 0:
                flush_log(); check_disk(force=True)
                log(f'  Canada {i + 1}/{len(todo)}  downloaded {stream.downloaded() / 1e9:.2f} GB')


def nbc_locations():
    import nbc_reader
    rows = nbc_reader.load()
    store = PointStore('nbc_geo')
    out = []
    for k, r in rows.items():
        if not store.has(k):
            q = r['name'].split('(')[0].strip()
            try:
                d = json.loads(get('https://geogratis.gc.ca/services/geoname/en/geonames.json', dict(q=q, province=r['pruid'])))
                items = [x for x in d.get('items', []) if x.get('name', '').lower() == q.lower()] or d.get('items', [])
                hit = items[0] if items else None
                store.put(k, [hit['latitude'], hit['longitude']] if hit else None)
            except Exception:
                store.put(k, None)
        g = store.get(k)
        if g:
            out.append(dict(id=k, name=r['name'], lat=g[0], lon=g[1], elev=r['elev_m'], q50=r['wind_q50'], q10=r['wind_q10']))
    return out


def canada_drought(fsa):
    store = PointStore('cdm_months')
    codes = sorted(fsa)
    pts = [(fsa[c]['lat'], fsa[c]['lon']) for c in codes]
    # the cache is positional: a set with moved points (or a subset) gets its own key so it never reuses other points' values
    import hashlib
    tag = f'{len(codes)}' if not any(fsa[c].get('pw') for c in codes) and not os.environ.get('ONLY') else \
        f"{len(codes)}-{hashlib.md5(json.dumps([[round(a, 4), round(b, 4)] for a, b in pts]).encode()).hexdigest()[:8]}"
    y, m = 2002, 11
    while (y, m) <= (2025, 12):
        key = f'{tag}:{y}-{m:02d}'
        if not store.has(key):
            try:
                store.put(key, sources.cdm_month(pts, y, m))
            except Exception as e:
                log('  drought month failed', key, str(e)[:100])
        y, m = (y + (m == 12), m % 12 + 1)
    out = defaultdict(list)
    for key, vals in sorted(store.data.items()):
        if key.startswith(f'{tag}:') and vals and len(vals) == len(codes):
            for c, x in zip(codes, vals):
                out[c].append(x)
    return out


# ------------------------------------------------------------------ US
def build_us(workers=5):
    allz = zcta_locations()
    if os.environ.get('ONLY'):
        allz = {k: v for k, v in allz.items() if k in os.environ['ONLY'].split(',')}
    z = elevations(allz, 'us')
    normals = sources.ncei_normals()
    nst = [dict(id=k, **{kk: vv for kk, vv in r.items() if kk in ('lat', 'lon', 'elev', 'name')}) for k, r in normals.items()]
    gn = Grid(nst)
    isd = [s for s in sources.isd_stations() if s['end'] >= PERIOD[1] - 5 and s['begin'] <= PERIOD[0] + 5]
    gi = Grid(isd)
    isd_all = sources.isd_stations()
    pct = sources.wrc_percentiles()
    sources.nri_check_fields()
    nri_store, wrc_store = PointStore('nri'), PointStore('wrc')
    usdm_store = PointStore('usdm_counties')
    ck = CHECKPOINTS / 'us.jsonl'
    done = set()
    if ck.exists():   # a ZIP only counts as done if its record has NRI values (Step 8 fix); later records replace earlier ones
        for l in ck.read_text().splitlines():
            r = json.loads(l)
            if 'nri' in r['values'] and r['key'] in z and _same_point(r, z[r['key']]):
                done.add(r['key'])
            else:
                done.discard(r['key'])
    lock = threading.Lock()

    def ghcnd_stats(s):
        summ = cached_summary('ghcnd', s['id'], lambda: daily_summary(sources.ghcnd_series(s['id'])))
        return derive_daily(summ)

    def isd_stats(s):
        def build():
            ids = [x for x in isd_all if x['wban'] == s['wban'] and s['wban'] != '99999'] or [s]
            dm = {}
            for x in ids:
                if x['end'] < PERIOD[0] or x['begin'] > PERIOD[1]:
                    continue
                for d, val in sources.isd_days(x['id']).items():
                    if d not in dm or val[0] > dm[d][0]:
                        dm[d] = val
            return hourly_summary(dm)
        return derive_hourly(cached_summary('isd', s['wban'] if s['wban'] != '99999' else s['id'], build))

    def norm(s):
        a = normals[s['id']]['ann']
        f = lambda k: a.get(k)
        out = {}
        if f('ANN-TMIN-PRBLST-T32FP50'): out['last_frost_50'] = (f('ANN-TMIN-PRBLST-T32FP50').replace('/', '-'), None)
        if f('ANN-TMIN-PRBFST-T32FP50'): out['first_frost_50'] = (f('ANN-TMIN-PRBFST-T32FP50').replace('/', '-'), None)
        for k, fld in (('frost_share', 'ANN-TMIN-PRBOCC-LSTH032'), ('hard_freeze_share', 'ANN-TMIN-PRBOCC-LSTH028'), ('rain25_days', 'ANN-PRCP-AVGNDS-GE100HI'),
                       ('snow10_days', 'ANN-SNOW-AVGNDS-GE040TI')):
            if f(fld) is not None: out[k] = (float(f(fld)), None)
        if f('ANN-SNOW-NORMAL') is not None: out['snowfall_cm'] = (round(float(f('ANN-SNOW-NORMAL')) * 2.54, 1), None)
        if f('ANN-TMIN-AVGNDS-LSTH032') is not None and f('ANN-TMAX-AVGNDS-LSTH032') is not None:
            out['freeze_thaw_days'] = (round(float(f('ANN-TMIN-AVGNDS-LSTH032')) - float(f('ANN-TMAX-AVGNDS-LSTH032')), 1), None)
        r = normals[s['id']]
        if r.get('mly_tmax_f'):
            out['monthly_max_c'] = ([round((x - 32) * 5 / 9, 2) for x in r['mly_tmax_f']], None)
            out['monthly_mean_c'] = ([round((x - 32) * 5 / 9, 2) for x in r['mly_tavg_f']], None)
        return out

    def state_counties(st):
        if not usdm_store.has(st):
            try:
                usdm_store.put(st, sources.usdm_state(st))
            except Exception as e:
                log('  USDM failed', st, str(e)[:100]); return {}
        return usdm_store.get(st) or {}

    def one(code):
        p = z[code]
        V = {}
        el = p['elev'] if p['elev'] is not None else 0
        nc = gn.candidates(p['lat'], p['lon'], el)
        for key in ['last_frost_50', 'first_frost_50', 'frost_share', 'hard_freeze_share', 'rain25_days', 'snowfall_cm', 'snow10_days',
                    'freeze_thaw_days', 'monthly_mean_c', 'monthly_max_c']:
            s, val = pick(nc, norm, key, 15)
            put(V, key, s, val, 'ncei_normals')
        prim = (V.get('frost_share') or {}).get('st')
        if prim:   # full daily summary for the matched normals station (Dapo: every matched station)
            try:
                ghcnd_stats(next(c for c in nc if c['id'] == prim['id']))
            except Exception as e:
                log('  ghcnd failed', prim['id'], str(e)[:80])
        # Cut 1 (Dapo, option A): snowmelt only from the ZIP's main station; 30 C share from it plus up to 2 more.
        main = [c for c in nc if prim and c['id'] == prim['id']]
        ordered = main + [c for c in nc if not main or c['id'] != main[0]['id']]
        s, val = pick(ordered, ghcnd_stats, 'heat30_share', 3)
        put(V, 'heat30_share', s, val, 'ghcnd')
        s, val = pick(main or nc[:1], ghcnd_stats, 'snowmelt', 1)
        put(V, 'snowmelt', s, val, 'ghcnd')
        ic = gi.candidates(p['lat'], p['lon'], el)
        s, val = pick(ic, isd_stats, 'dew18_days', 3)
        put(V, 'dew18_days', s, val, 'isd', by_month=(isd_stats(s)['dew18_by_month'] if s else None))
        # hazards
        H = {}
        pk = code + '@pw' if p.get('pw') else code   # moved points get their own NRI and WRC lookups
        if not nri_store.has(pk):
            try:
                nri_store.put(pk, sources.nri_point(p['lat'], p['lon']))
                guard.ok()
            except SystemExit:
                raise
            except Exception as e:
                log('  NRI failed', code, str(e)[:80])
                guard.fail(f'NRI {code}')
        t = nri_store.get(pk)
        if not wrc_store.has(pk):
            try:
                wrc_store.put(pk, sources.wrc_point(p['lat'], p['lon']))
                guard.ok()
            except SystemExit:
                raise
            except Exception as e:
                log('  WRC failed', code, str(e)[:80])
                guard.fail(f'WRC {code}')
        w = wrc_store.get(pk)
        if t:
            V['nri'] = dict(value={k: t.get(k) for k in t}, src='fema_nri')
            for flag, fld, yes in (('high_wind', 'SWND_RISKR', RATING_YES), ('hurricane_prone', 'HRCN_RISKR', RATING_YES), ('tornado_prone', 'TRND_RISKR', TORNADO_YES),
                                   ('hail_prone', 'HAIL_RISKR', RATING_YES), ('wildfire_risk', 'WFIR_RISKR', RATING_YES), ('drought', 'DRGT_RISKR', RATING_YES)):
                r = t.get(fld)
                no = (RATING_NO - yes) | ({'No Rating'} if flag == 'hurricane_prone' else set())   # Dapo: hurricane No Rating = no (inland)
                H[flag] = True if r in yes else (False if r in no else None)
            if H['wildfire_risk'] is None and w is not None:
                state = (t.get('STATE') or '').replace(' ', '')
                p40 = (pct.get(state) or pct.get('CONUS') or {}).get(0.4)
                V['wrc_rps'] = dict(value=w, state_p40=p40, src='wrc')
                H['wildfire_risk'] = False if w == 0 else (None if p40 is None else (w / 100.0) >= p40)
            if H['drought'] is None:
                st = t.get('STATEABBRV')
                cty = state_counties(st).get(t['TRACTFIPS'][:5]) if st else None
                if cty and cty['weeks']:
                    sh = round(100 * cty['ge']['D1']['50'] / cty['weeks'], 1)
                    V['usdm_d1_share'] = dict(value=sh, weeks=cty['weeks'], county=t['TRACTFIPS'][:5], src='usdm')
                    H['drought'] = sh >= 10
        else:
            for flag in ('high_wind', 'hurricane_prone', 'tornado_prone', 'hail_prone', 'wildfire_risk', 'drought'):
                H[flag] = None
        F, D = derive(V, H)
        rec = dict(key=code, country='US', state=(t or {}).get('STATEABBRV'), point=dict(lat=round(p['lat'], 4), lon=round(p['lon'], 4), elev=p['elev'],
                   src='population-weighted (Census 2020 block-group centres)' if p.get('pw') else 'Census Gazetteer internal point'),
                   flags=F, dates=D, values=V)
        with lock:
            with ck.open('a') as f:
                f.write(json.dumps(rec, separators=(',', ':')) + '\n')
        return code

    todo = [c for c in sorted(z) if c not in done]
    if os.environ.get('ONLY'):
        todo = [c for c in todo if c in os.environ['ONLY'].split(',')]
    log(f'US: {len(todo)} ZCTAs to build ({len(done)} already done)')
    with ThreadPoolExecutor(workers) as ex:
        futs = [ex.submit(one, c) for c in todo]
        for i, f in enumerate(as_completed(futs)):
            f.result()
            if i % 200 == 0:
                flush_log(); check_disk(force=True)
                log(f'  US {i + 1}/{len(todo)}  downloaded {stream.downloaded() / 1e9:.2f} GB')


# ------------------------------------------------------------------ assemble
def assemble():
    recs = {}
    for name in ('canada', 'us'):
        p = CHECKPOINTS / f'{name}.jsonl'
        if p.exists():
            for line in p.read_text().splitlines():
                r = json.loads(line)
                recs[r['key']] = r
    lookup, prov = {}, []

    def conf(r):
        core = ['frost_share', 'monthly_max_c', 'freeze_thaw_days', 'dew18_days']
        missing = sum(1 for k in core if (r['values'].get(k) or {}).get('value') is None)
        far = any(((r['values'].get(k) or {}).get('st') or {}).get('tier') == 2 for k in core)
        return 'low' if missing or far else 'normal'

    for k, r in sorted(recs.items()):
        lookup[k] = dict(f={f: (None if r['flags'].get(f) is None else int(bool(r['flags'][f]))) for f in FLAGS},
                         d={d: r['dates'][d][0] for d in DATES}, c=conf(r))
        prov.append(r)
    # ZIP3 fallback
    groups = defaultdict(list)
    for k, r in recs.items():
        if r['country'] == 'US':
            groups[k[:3]].append(lookup[k])
    for z3, items in groups.items():
        f = {}
        for fl in FLAGS:
            c = Counter(x['f'][fl] for x in items)
            top = c.most_common()
            f[fl] = None if len(top) > 1 and top[0][1] == top[1][1] else top[0][0]
        d = {}
        for dd in DATES:
            doys = sorted(date.fromisoformat('2001-' + x['d'][dd]).timetuple().tm_yday for x in items)
            d[dd] = (date(2001, 1, 1) + timedelta(days=doys[len(doys) // 2] - 1)).strftime('%m-%d')
        lookup[z3 + '*'] = dict(f=f, d=d, c='fallback')
    out = REPO / 'data' / 'climate'
    (out / 'lookup.json').write_text(json.dumps(dict(version='step8', period='1991-2020', flags=FLAGS, dates=DATES, entries=lookup), separators=(',', ':')))
    with gzip.open(out / 'provenance.jsonl.gz', 'wt') as f:
        for r in prov:
            f.write(json.dumps(r, separators=(',', ':')) + '\n')
    log('assembled', len(lookup), 'entries')


if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    try:
        if what == 'us-elevations':
            elevations(zcta_locations(), 'us')
        if what in ('canada', 'all'):
            build_canada()
        if what in ('us', 'all'):
            build_us()
        if what in ('assemble', 'all'):
            assemble()
            import fix_step8   # Step 8 fixes overlay and the short lookup format (replaces what assemble() just wrote)
            fix_step8.main()
            import fix_step9   # Step 9 overlay: frost groups, hot-place heating, season borrowing, termites (replaces it again)
            fix_step9.main([])
    finally:
        flush_log()
        log(f'downloaded this build: {stream.downloaded() / 1e9:.2f} GB; data folder {stream.disk_used() / 1e9:.2f} GB')
