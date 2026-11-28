"""Environment and Climate Change Canada: stations, daily and hourly observations (MSC GeoMet OGC API).

Daily: https://api.weather.gc.ca/collections/climate-daily  (ECCC says this collection holds a
subset of stations, favouring operating and long-record ones).
Hourly: https://api.weather.gc.ca/collections/climate-hourly  (has a HUMIDEX field).
"""
import csv, io, json, math
from collections import defaultdict
from common import fetch, PERIOD, km

API = 'https://api.weather.gc.ca/collections'
DAILY_FIELDS = 'LOCAL_DATE,MAX_TEMPERATURE,MIN_TEMPERATURE,MEAN_TEMPERATURE,TOTAL_PRECIPITATION,TOTAL_SNOW,SNOW_ON_GROUND'


def stations():
    d = json.loads(fetch(f'{API}/climate-stations/items', dict(f='json', limit=10000,
        properties='STN_ID,CLIMATE_IDENTIFIER,STATION_NAME,PROV_STATE_TERR_CODE,LATITUDE,LONGITUDE,ELEVATION,DLY_FIRST_DATE,DLY_LAST_DATE,HLY_FIRST_DATE,HLY_LAST_DATE,HAS_NORMALS_DATA'),
        'eccc_stations.json'))
    out = []
    for f in d['features']:
        p = f['properties']
        lon, lat = f['geometry']['coordinates']
        try:
            elev = float(p['ELEVATION'])
        except (TypeError, ValueError):
            continue
        out.append(dict(id=p['CLIMATE_IDENTIFIER'], name=p['STATION_NAME'], lat=lat, lon=lon, elev=elev,
                        dly=(p['DLY_FIRST_DATE'] or '')[:4], dly_end=(p['DLY_LAST_DATE'] or '')[:4],
                        hly=(p['HLY_FIRST_DATE'] or '')[:4], hly_end=(p['HLY_LAST_DATE'] or '')[:4]))
    return out


def overlaps(first, last):
    return bool(first) and bool(last) and int(first) <= PERIOD[1] and int(last) >= PERIOD[0]


def _paged_csv(collection, params, cache_prefix):
    rows, offset = [], 0
    while True:
        q = dict(params, f='csv', limit=10000, offset=offset)
        txt = fetch(f'{API}/{collection}/items', q, f'{cache_prefix}_{offset}.csv')
        part = list(csv.DictReader(io.StringIO(txt)))
        rows += part
        if len(part) < 10000:
            return rows
        offset += 10000


def daily(climate_id):
    """{date: {tmax, tmin, tmean, precip, snow, snow_ground}} for 1991-2020."""
    rows = _paged_csv('climate-daily', dict(CLIMATE_IDENTIFIER=climate_id, properties=DAILY_FIELDS,
                      datetime=f'{PERIOD[0]}-01-01 00:00:00/{PERIOD[1]}-12-31 00:00:00'), f'eccc_daily_{climate_id}')
    num = lambda v: float(v) if v not in ('', None) else None
    out = {}
    for r in rows:
        out[r['LOCAL_DATE'][:10]] = dict(tmax=num(r['MAX_TEMPERATURE']), tmin=num(r['MIN_TEMPERATURE']), tmean=num(r['MEAN_TEMPERATURE']),
                                         precip=num(r['TOTAL_PRECIPITATION']), snow=num(r['TOTAL_SNOW']), snow_ground=num(r['SNOW_ON_GROUND']))
    return out


def hourly_humidex(climate_id, first=None, last=None):
    """{date: (hours_with_temp, max_humidex_or_None)} for May-September, 1991-2020 (only years the station reports)."""
    out = {}
    lo = max(PERIOD[0], int(first)) if first else PERIOD[0]
    hi = min(PERIOD[1], int(last)) if last else PERIOD[1]
    for y in range(lo, hi + 1):
        rows = _paged_csv('climate-hourly', dict(CLIMATE_IDENTIFIER=climate_id, properties='LOCAL_DATE,TEMP,HUMIDEX',
                          datetime=f'{y}-05-01 00:00:00/{y}-09-30 23:00:00'), f'eccc_hly_{climate_id}_{y}')
        day = defaultdict(lambda: [0, None, None])
        for r in rows:
            d = r['LOCAL_DATE'][:10]
            if r['TEMP'] not in ('', None):
                day[d][0] += 1
            if r['HUMIDEX'] not in ('', None) and r['TEMP'] not in ('', None):
                h, t = float(r['HUMIDEX']), float(r['TEMP'])
                day[d][1] = h if day[d][1] is None else max(day[d][1], h)
                td = dew_from_humidex(h, t)
                if td is not None:
                    day[d][2] = td if day[d][2] is None else max(day[d][2], td)
        out.update({d: tuple(v) for d, v in day.items()})
    return out


def dew_from_humidex(h, t):
    """Dew point back-calculated from ECCC humidex and temperature (inverse of the ECCC humidex formula).
    ECCC reports humidex only when the temperature is 20 °C or more and humidex is 25 or more, so this
    covers every hour with a dew point of 18 °C or more and a temperature of 20 °C or more."""
    e = (h - t) / 0.5555 + 10.0
    if e <= 0:
        return None
    x = 1 / 273.16 - math.log(e / 6.11) / 5417.7530
    return 1 / x - 273.15


def join_group(st, all_st):
    """Stations at the same site (replacement stations), primary first."""
    grp = [s for s in all_st if s['id'] != st['id'] and km(st['lat'], st['lon'], s['lat'], s['lon']) <= 3.0 and abs(s['elev'] - st['elev']) <= 30]
    return [st] + grp


def hail_normals(lat, lon):
    """Stations near a point with the ECCC 1981-2010 normal 'Days with hail' (annual value, NORMAL_ID 85)."""
    bbox = f'{lon - 1.4:.3f},{lat - 1.0:.3f},{lon + 1.4:.3f},{lat + 1.0:.3f}'
    d = json.loads(fetch(f'{API}/climate-normals/items', dict(f='json', limit=500, bbox=bbox, NORMAL_ID=85, MONTH=13,
                         properties='CLIMATE_IDENTIFIER,STATION_NAME,VALUE,FIRST_YEAR,LAST_YEAR'), f'eccc_hail_{lat:.3f}_{lon:.3f}.json'))
    return {f['properties']['CLIMATE_IDENTIFIER']: f['properties']['VALUE'] for f in d.get('features', []) if f['properties'].get('VALUE') is not None}
