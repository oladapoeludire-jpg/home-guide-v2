"""Population-weighted points for FSAs and ZCTAs whose current point is far from where people live (Dapo, Step 8 fixes).

Run:  python3 scripts/climate/full/pop_points.py
Writes data/climate/points_override.json, which build_full.py reads when it locates places.

Sources:
- Canada: Statistics Canada 2021 Geographic Attribute File (2021_92-151_X.zip, saved by Dapo in ~/home-guide-climate-raw):
  dissemination block populations, summed to dissemination areas, at each DA's population-weighted representative point.
  DAs are placed in FSAs by point-in-polygon against the 2021 cartographic FSA boundaries the build already uses.
- US: Census Bureau 2020 centres of population by block group (CenPop2020_Mean_BG.txt), placed in ZCTAs by
  point-in-polygon against the 2020 ZCTA boundaries from TIGERweb (Census2020 layer 84), simplified to about 1 km.

The population-weighted point of an area is the populated point (DA or block group centre) with the smallest
population-weighted distance to everyone else in the area, so it always lands where people live, even when the
communities are far apart. A place moves to it only if that point is more than 50 km from the current point, or
differs from it by more than 150 m of elevation (the build's first matching limits, so smaller shifts would not change
which stations match). Elevations are looked up only where the new point is at least 5 km away.
"""
import csv, io, json, math, os, sys, zipfile
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import stream
from stream import get, keep_file, KEEP, ROOT, flush_log
from sources import km
from build_full import fsa_locations, zcta_locations, REPO, log, DEP3, _clean

TASK_LIMIT = int(19.425e9)   # download log total at which this task's 0.5 GB (including Dapo's 9.8 MB file) is used up
MOVE_KM, MOVE_DZ, ELEV_CHECK_KM = 50, 150, 5
OUT = REPO / 'data' / 'climate' / 'points_override.json'


def budget():
    if stream.downloaded() > TASK_LIMIT:
        flush_log()
        raise SystemExit(f'Stopped: download limit for this task reached ({stream.downloaded() / 1e9:.3f} GB in the log).')


# ------------------------------------------------------------------ geometry
def in_rings(x, y, rings):
    inside = False
    for ring in rings:
        n = len(ring)
        j = n - 1
        for i in range(n):
            xi, yi = ring[i]; xj, yj = ring[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
                inside = not inside
            j = i
    return inside


class PolyIndex:
    def __init__(self, polys):   # polys: {key: rings}
        self.cells = defaultdict(list)
        self.polys = polys
        for k, rings in polys.items():
            xs = [p[0] for r in rings for p in r]; ys = [p[1] for r in rings for p in r]
            bb = (min(xs), min(ys), max(xs), max(ys))
            for a in range(math.floor(bb[1]), math.floor(bb[3]) + 1):
                for b in range(math.floor(bb[0]), math.floor(bb[2]) + 1):
                    self.cells[(a, b)].append((k, bb))

    def find(self, lat, lon):
        for k, bb in self.cells.get((math.floor(lat), math.floor(lon)), []):
            if bb[0] <= lon <= bb[2] and bb[1] <= lat <= bb[3] and in_rings(lon, lat, self.polys[k]):
                return k
        return None


def medoid(pts):
    """pts: [(lat, lon, pop)]. The point with the smallest population-weighted distance to all the others."""
    pts = [p for p in pts if p[2] > 0]
    if not pts:
        return None
    if len(pts) > 1500:   # very dense areas: thin to the 1500 most populous points as candidates
        cand = sorted(pts, key=lambda p: -p[2])[:1500]
    else:
        cand = pts
    best = None
    for c in cand:
        cos = math.cos(math.radians(c[0]))
        s = sum(p[2] * math.hypot(p[0] - c[0], (p[1] - c[1]) * cos) for p in pts)
        if best is None or s < best[0]:
            best = (s, c)
    return best[1]


# ------------------------------------------------------------------ Canada
def canada():
    gaf = ROOT / '2021_92-151_X.zip'
    z = zipfile.ZipFile(gaf)
    name = next(n for n in z.namelist() if n.lower().endswith('.csv'))
    da = {}
    with z.open(name) as fh:
        for r in csv.DictReader(io.TextIOWrapper(fh, encoding='latin-1')):
            k = r['DAUID_ADIDU']
            if k not in da:
                da[k] = [float(r['DARPLAT_ADLAT']), float(r['DARPLONG_ADLONG']), 0]
            try:
                da[k][2] += int(r['DBPOP2021_IDPOP2021'] or 0)
            except ValueError:
                pass
    log(f'GAF: {len(da)} dissemination areas, population {sum(v[2] for v in da.values()):,}')
    polys = {f['attributes']['CFSAUID']: f['geometry']['rings'] for f in json.loads((KEEP / 'fsa_2021_cartographic.json').read_text())['features']}
    idx = PolyIndex(polys)
    by = defaultdict(list)
    unplaced = 0
    for lat, lon, pop in da.values():
        k = idx.find(lat, lon)
        if k:
            by[k].append((lat, lon, pop))
        else:
            unplaced += pop
    log(f'Canada: population not inside any FSA polygon (simplified edges, water): {unplaced:,}')
    return by, fsa_locations(override=False), unplaced


# ------------------------------------------------------------------ US
def us():
    bg = keep_file('CenPop2020_Mean_BG.txt', 'https://www2.census.gov/geo/docs/reference/cenpop2020/blkgrp/CenPop2020_Mean_BG.txt')
    budget()
    rows = list(csv.DictReader(io.StringIO(bg.read_bytes().decode('utf-8-sig'))))
    pts = [(float(r['LATITUDE']), float(r['LONGITUDE']), int(r['POPULATION'])) for r in rows]
    log(f'block groups: {len(pts)}, population {sum(p[2] for p in pts):,}')
    pp = KEEP / 'zcta_2020_polygons.json'
    if not pp.exists():
        layer = 'https://tigerweb.geo.census.gov/arcgis/rest/services/Census2020/tigerWMS_Census2020/MapServer/84/query'
        ids = json.loads(get(layer, dict(where='1=1', returnIdsOnly='true', f='json')))['objectIds']
        ids.sort()
        feats = {}
        for i in range(0, len(ids), 500):
            chunk = ids[i:i + 500]
            d = json.loads(get(layer, data=dict(objectIds=','.join(map(str, chunk)), outFields='ZCTA5', outSR=4326, maxAllowableOffset=0.01,
                                               geometryPrecision=4, returnGeometry='true', f='json'), timeout=600))
            for f in d.get('features', []):
                if f.get('geometry'):
                    feats[f['attributes']['ZCTA5']] = f['geometry']['rings']
            budget()
            if i % 5000 == 0:
                log(f'  ZCTA polygons {len(feats)} / {len(ids)}; log {stream.downloaded() / 1e9:.3f} GB')
        pp.write_text(json.dumps(feats, separators=(',', ':')))
    polys = json.loads(pp.read_text())
    idx = PolyIndex(polys)
    by = defaultdict(list)
    unplaced = 0
    for lat, lon, pop in pts:
        k = idx.find(lat, lon)
        if k:
            by[k].append((lat, lon, pop))
        else:
            unplaced += pop
    log(f'US: population not inside any ZCTA polygon (simplified edges, areas outside ZCTAs): {unplaced:,}')
    return by, zcta_locations(override=False), unplaced


# ------------------------------------------------------------------ elevations for candidate points
def elev_ca(points):
    store = stream.PointStore('pw_elev_ca')   # resumable: keyed by place and point
    out = {}
    for k, (lat, lon) in points.items():
        sk = f'{k}@{lat:.5f},{lon:.5f}'
        if store.has(sk):
            out[k] = store.get(sk); continue
        try:
            d = json.loads(get('https://geogratis.gc.ca/services/elevation/cdem/altitude', dict(lat=round(lat, 5), lon=round(lon, 5))))
            out[k] = _clean(d.get('altitude'))
        except Exception:
            out[k] = None
        store.put(sk, out[k])
        budget()
    return out


def elev_us(points):
    store = stream.PointStore('pw_elev_us')   # resumable: keyed by place and point
    out = {}
    sk = {k: f'{k}@{points[k][0]:.5f},{points[k][1]:.5f}' for k in points}
    for k in points:
        if store.has(sk[k]):
            out[k] = store.get(sk[k])
    keys = sorted(k for k in points if k not in out)
    for i in range(0, len(keys), 60):
        ks = keys[i:i + 60]
        geom = json.dumps(dict(points=[[round(points[k][1], 6), round(points[k][0], 6)] for k in ks], spatialReference=dict(wkid=4326)))
        try:
            d = json.loads(get(DEP3, data=dict(geometry=geom, geometryType='esriGeometryMultipoint', returnFirstValueOnly='true', f='json'), timeout=600))
            vals = {s.get('locationId'): _clean(s.get('value')) for s in d.get('samples', [])}
        except Exception as e:
            log('  elevation batch failed', ks[0], str(e)[:80]); vals = {}
        for j, k in enumerate(ks):
            out[k] = vals.get(j)
            if vals:
                store.put(sk[k], out[k])
        budget()
        if i % 1200 == 0:
            log(f'  US elevations {i}/{len(keys)}')
    return out


def decide(country, by, locs, elev_fn, elev_store):
    cur_elev = stream.PointStore(elev_store)
    cands, rows = {}, {}
    for k, loc in locs.items():
        m = medoid(by.get(k, []))
        if not m:
            continue
        d = km(loc['lat'], loc['lon'], m[0], m[1])
        rows[k] = dict(lat=m[0], lon=m[1], km=round(d, 1), pop=sum(p[2] for p in by[k]), npts=len(by[k]))
        if d >= ELEV_CHECK_KM:
            cands[k] = (m[0], m[1])
    log(f'{country}: {len(rows)} places with population points; {len(cands)} have a population-weighted point at least {ELEV_CHECK_KM} km away')
    ev = elev_fn(cands)
    moved = {}
    for k, (lat, lon) in cands.items():
        r = rows[k]
        z0, z1 = cur_elev.get(k), ev.get(k)
        dz = None if z0 is None or z1 is None else z1 - z0
        if r['km'] > MOVE_KM or (dz is not None and abs(dz) > MOVE_DZ) or (z0 is None and z1 is not None):
            moved[k] = dict(lat=round(lat, 5), lon=round(lon, 5), elev=z1, old=dict(lat=round(locs[k]['lat'], 4), lon=round(locs[k]['lon'], 4), elev=z0),
                            km=r['km'], dz=None if dz is None else round(dz), pop=r['pop'],
                            reason='distance' if r['km'] > MOVE_KM else ('elevation' if dz is not None else 'no elevation at the old point'),
                            src='statcan_gaf_2021' if country == 'CA' else 'census_cenpop2020_bg')
    return moved


def main():
    out = dict(rule=f'move to the population-weighted point if it is more than {MOVE_KM} km away or more than {MOVE_DZ} m higher or lower', points={})
    by, locs, un_ca = canada()
    out['points'].update(decide('CA', by, locs, elev_ca, 'elev_ca'))
    by, locs, un_us = us()
    out['points'].update(decide('US', by, locs, elev_us, 'elev_us'))
    out['unplaced_population'] = dict(CA=un_ca, US=un_us)
    OUT.write_text(json.dumps(out, indent=1, sort_keys=True))
    flush_log()
    n_ca = sum(1 for k in out['points'] if not k.isdigit()); n_us = len(out['points']) - n_ca
    log(f'points to move: {n_ca} FSAs, {n_us} ZCTAs; download log {stream.downloaded() / 1e9:.3f} GB (task limit {TASK_LIMIT / 1e9:.3f})')


if __name__ == '__main__':
    main()
