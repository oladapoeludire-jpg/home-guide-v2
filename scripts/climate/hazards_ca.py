"""Canadian hazard data for the pilot (Step 7d). Official sources, addresses taken from pages opened.

- Hurricanes: NOAA National Hurricane Center HURDAT2 Atlantic best tracks (https://www.nhc.noaa.gov/data/),
  which cover storms reaching Atlantic Canada. The Canadian Hurricane Centre publishes forecasts, not a
  historical track file that I could find.
- Tornadoes: by province or territory from Government of Canada guidance (see TORNADO_PROVINCES below).
  Northern Tornadoes Project data is not used (CC BY-NC 4.0 licence; Dapo, Step 7e).
- Wildfires: NRCan Canadian National Fire Database (CNFDB) fire points, CWFIS WFS service listed on the CWFIS
  catalogue page "National Fire Database - Agency provided fire locations (point data)".
- Drought: AAFC Canadian Drought Monitor ImageServer (monthly maps since November 2002).
"""
import csv, io, json, math
from datetime import date
from common import fetch, km

HURDAT2 = 'https://www.nhc.noaa.gov/data/hurdat/hurdat2-1851-2025-092326.txt'
NFDB_WFS = 'https://geoserver.cwfif.nrcan.gc.ca/geoserver/ows'
CDM = 'https://agriculture.canada.ca/imagery-images/rest/services/canadian_drought_monitor/ImageServer/getSamples'


def hurricane_passes(lat, lon, radius_km=200, years=(1991, 2020), min_kt=34):
    """Distinct Atlantic storms whose centre came within radius_km while winds were >= min_kt (any status)."""
    txt = fetch(HURDAT2, cache_name='hurdat2-1851-2025-092326.txt')
    storms, cur, hit = set(), None, False
    for line in txt.splitlines():
        p = [x.strip() for x in line.split(',')]
        if p[0].startswith('AL') and len(p[0]) == 8:
            cur = p[0]
            continue
        if cur is None or len(p) < 7 or not p[0].isdigit():
            continue
        y = int(p[0][:4])
        if not (years[0] <= y <= years[1]):
            continue
        la = float(p[4][:-1]) * (1 if p[4].endswith('N') else -1)
        lo = float(p[5][:-1]) * (-1 if p[5].endswith('W') else 1)
        wind = int(p[6])
        if wind >= min_kt and km(lat, lon, la, lo) <= radius_km:
            storms.add(cur)
    return sorted(storms)


def nfdb_large_fires(lat, lon, radius_km=50, years=(1991, 2020), min_ha=200):
    dlat = radius_km / 111.0
    dlon = radius_km / (111.0 * math.cos(math.radians(lat)))
    cql = (f'year BETWEEN {years[0]} AND {years[1]} AND size_ha >= {min_ha} AND latitude BETWEEN {lat - dlat:.4f} AND {lat + dlat:.4f} '
           f'AND longitude BETWEEN {lon - dlon:.4f} AND {lon + dlon:.4f}')
    txt = fetch(NFDB_WFS, dict(service='WFS', version='1.1.0', request='GetFeature', outputFormat='csv', typeName='public:NFDB_point',
                               propertyName='year,size_ha,latitude,longitude,prescribed,src_agency', CQL_FILTER=cql),
                f'nfdb_{lat:.4f}_{lon:.4f}_{radius_km}_{min_ha}.csv')
    rows = [r for r in csv.DictReader(io.StringIO(txt)) if r.get('latitude')]
    fires = [r for r in rows if (r.get('prescribed') or '').strip().upper() not in ('Y', 'YES', 'TRUE')
             and km(lat, lon, float(r['latitude']), float(r['longitude'])) <= radius_km]
    return dict(count=len(fires), years=sorted({int(r['year']) for r in fires}), agencies=sorted({r['src_agency'] for r in fires}))


def drought_series(lat, lon, first=(2002, 11), last=(2025, 12)):
    """Monthly Canadian Drought Monitor pixel values at a point: {YYYY-MM: value or None}."""
    out = {}
    y, m = first
    while (y, m) <= last:
        nxt = (y + (m == 12), m % 12 + 1)
        t0 = int(date(y, m, 1).strftime('%s')) * 1000
        t1 = int(date(*nxt, 1).strftime('%s')) * 1000 - 1
        txt = fetch(CDM, dict(geometry=json.dumps(dict(x=lon, y=lat, spatialReference=dict(wkid=4326))), geometryType='esriGeometryPoint',
                              time=f'{t0},{t1}', returnFirstValueOnly='true', outFields='dateEnd,Name', f='json'),
                    f'cdm_{lat:.3f}_{lon:.3f}_{y}{m:02d}.json')
        d = json.loads(txt)
        s = (d.get('samples') or [{}])[0]
        v = s.get('value')
        out[f'{y}-{m:02d}'] = dict(value=None if v in (None, '', 'NoData') else v, name=(s.get('attributes') or {}).get('Name'))
        y, m = nxt
    return out


# Get Prepared (Public Safety Canada), "Tornadoes - Get prepared",
# https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/tornados/how-prepare.html
# "Tornadoes have been recorded in every province and territory in Canada but are most common in southern
# Alberta, Saskatchewan, Manitoba, Ontario, Quebec, and western New Brunswick."
# Provinces named as "most common" get the flag for the whole province (the guidance gives no line for
# "southern" or "western", so the unclear parts default to applying).
PRUID = {'10': 'NL', '11': 'PE', '12': 'NS', '13': 'NB', '24': 'QC', '35': 'ON', '46': 'MB', '47': 'SK', '48': 'AB',
         '59': 'BC', '60': 'YT', '61': 'NT', '62': 'NU'}
TORNADO_PROVINCES = {'AB', 'SK', 'MB', 'ON', 'QC', 'NB'}
