"""Representative point and ground elevation for each pilot postal prefix / ZIP.

Canada: centroid of the 2021 Census forward sortation area polygon (Statistics Canada boundary
service). Pilot uses the plain area centroid; the full build should population-weight it.
US: internal point of the ZIP Code Tabulation Area (Census 2024 Gazetteer).
Elevation: NRCan Elevation API (CDEM) in Canada; USGS Elevation Point Query Service in the US.
"""
import io, json, zipfile
from common import fetch, PLACES

FSA_LAYER = 'https://geo.statcan.gc.ca/geo_wa/rest/services/2021/Cartographic_boundary_files/MapServer/14/query'
ZCTA_ZIP = 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_zcta_national.zip'
NRCAN_ALT = 'https://geogratis.gc.ca/services/elevation/cdem/altitude'
USGS_EPQS = 'https://epqs.nationalmap.gov/v1/json'


def ring_centroid(ring):
    a = cx = cy = 0.0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        f = x1 * y2 - x2 * y1
        a += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f
    a *= 0.5
    return (cx / (6 * a), cy / (6 * a), abs(a)) if a else (ring[0][0], ring[0][1], 0)


def fsa_points(codes):
    where = "CFSAUID IN (%s)" % ','.join("'%s'" % c for c in codes)
    d = json.loads(fetch(FSA_LAYER, dict(where=where, outFields='CFSAUID,PRUID', outSR=4326, f='json'), 'fsa_pilot.json'))
    out = {}
    for f in d['features']:
        parts = [ring_centroid(r) for r in f['geometry']['rings']]
        tot = sum(p[2] for p in parts)
        out[f['attributes']['CFSAUID']] = dict(lon=sum(p[0] * p[2] for p in parts) / tot, lat=sum(p[1] * p[2] for p in parts) / tot,
                                              pruid=f['attributes']['PRUID'],
                                              method='area centroid of the 2021 Census FSA polygon (cartographic boundary file)')
    return out


def zcta_points(zips):
    z = zipfile.ZipFile(io.BytesIO(fetch(ZCTA_ZIP, cache_name='2024_Gaz_zcta_national.zip', binary=True)))
    txt = z.read(z.namelist()[0]).decode()
    out = {}
    for line in txt.splitlines()[1:]:
        p = line.split('\t')
        if p[0].strip() in zips:
            out[p[0].strip()] = dict(lat=float(p[5]), lon=float(p[6]), method='internal point of the ZCTA (Census 2024 Gazetteer)')
    return out


def elevation(country, lat, lon):
    if country == 'CA':
        d = json.loads(fetch(NRCAN_ALT, dict(lat=round(lat, 5), lon=round(lon, 5)), f'alt_ca_{lat:.4f}_{lon:.4f}.json'))
        return round(float(d['altitude']), 1), 'NRCan Elevation API (CDEM)'
    d = json.loads(fetch(USGS_EPQS, dict(x=round(lon, 6), y=round(lat, 6), wkid=4326, units='Meters'), f'alt_us_{lat:.4f}_{lon:.4f}.json'))
    return round(float(d['value']), 1), 'USGS Elevation Point Query Service (3DEP)'


def all_points():
    ca = fsa_points([p['postal'] for p in PLACES if p['country'] == 'CA'])
    us = zcta_points({p['postal'] for p in PLACES if p['country'] == 'US'})
    pts = {}
    for p in PLACES:
        pt = dict((ca if p['country'] == 'CA' else us)[p['postal']])
        pt['elev_m'], pt['elev_source'] = elevation(p['country'], pt['lat'], pt['lon'])
        pts[p['place']] = pt
    return pts


if __name__ == '__main__':
    print(json.dumps(all_points(), indent=1))
