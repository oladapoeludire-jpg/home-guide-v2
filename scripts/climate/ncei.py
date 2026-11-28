"""NOAA NCEI: U.S. Climate Normals 1991-2020 (by station), GHCN-Daily and Global Hourly (ISD) observations.

Normals: https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/access/<station>.csv and
         https://www.ncei.noaa.gov/data/normals-monthly/1991-2020/access/<station>.csv
Station list: https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/doc/inventory_30yr.txt
Daily and hourly observations: NCEI Access Data Service, https://www.ncei.noaa.gov/access/services/data/v1
Hourly station list: https://www.ncei.noaa.gov/pub/data/noaa/isd-history.csv
"""
import csv, io, math
from collections import defaultdict
from common import fetch, PERIOD

ANN = 'https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/access/'
MLY = 'https://www.ncei.noaa.gov/data/normals-monthly/1991-2020/access/'
ADS = 'https://www.ncei.noaa.gov/access/services/data/v1'
MISSING = {'', '-9999', '-9999.0', '-7777', '-7777.0', '-8888', '-8888.0', '-6666', '-6666.0', '-5555', '-5555.0'}


def normals_stations():
    out = []
    for line in fetch('https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/doc/inventory_30yr.txt', cache_name='ncei_inventory_30yr.txt').splitlines():
        p = line.split()
        if len(p) < 5 or not p[0].startswith('US'):
            continue
        out.append(dict(id=p[0], lat=float(p[1]), lon=float(p[2]), elev=float(p[3]), name=' '.join(p[5:])[:40]))
    return out


def _one_row(url, sid, kind):
    txt = fetch(url + sid + '.csv', cache_name=f'ncei_{kind}_{sid}.csv')
    if not txt.startswith('"STATION"') and not txt.startswith('STATION'):
        return None
    rows = list(csv.DictReader(io.StringIO(txt)))
    return rows


def annual(sid):
    rows = _one_row(ANN, sid, 'ann')
    if not rows:
        return {}
    return {k: v.strip() for k, v in rows[0].items() if v is not None and v.strip() not in MISSING}


def monthly(sid):
    rows = _one_row(MLY, sid, 'mly')
    if not rows:
        return {}
    out = defaultdict(dict)
    for r in rows:
        m = int(r['DATE'][:2]) if '-' not in r['DATE'] else int(r['DATE'].split('-')[0])
        for k, v in r.items():
            if v is not None and v.strip() not in MISSING:
                out[k][m] = v.strip()
    return out


def ghcnd(sid, types='TMAX,TMIN,SNWD'):
    txt = fetch(ADS, dict(dataset='daily-summaries', stations=sid, dataTypes=types, startDate=f'{PERIOD[0]}-01-01',
                          endDate=f'{PERIOD[1]}-12-31', units='metric', format='csv'), f'ncei_ghcnd_{sid}.csv')
    out = {}
    for r in csv.DictReader(io.StringIO(txt)):
        out[r['DATE']] = {k: (float(r[k]) if r.get(k) not in (None, '') else None) for k in types.split(',')}
    return out


def isd_stations():
    out = []
    for r in csv.DictReader(io.StringIO(fetch('https://www.ncei.noaa.gov/pub/data/noaa/isd-history.csv', cache_name='isd-history.csv'))):
        if r['CTRY'] != 'US' or not r['LAT'] or not r['ELEV(M)']:
            continue
        try:
            lat, lon, elev = float(r['LAT']), float(r['LON']), float(r['ELEV(M)'])
        except ValueError:
            continue
        if lat == 0 or elev < -400:
            continue
        out.append(dict(id=r['USAF'] + r['WBAN'], wban=r['WBAN'], name=r['STATION NAME'], lat=lat, lon=lon, elev=elev,
                        begin=int(r['BEGIN'][:4]), end=int(r['END'][:4])))
    return out


def humidex(t, td):
    """Environment Canada humidex formula."""
    e = 6.11 * math.exp(5417.7530 * ((1 / 273.16) - (1 / (273.15 + td))))
    return t + 0.5555 * (e - 10.0)


def isd_humidex(isd_id):
    """{date: (hours_with_temp, max_humidex, max_dew_point_at_20C_or_warmer)} for May-September 1991-2020 from Global Hourly."""
    out = {}
    for y in range(PERIOD[0], PERIOD[1] + 1):
        txt = fetch(ADS, dict(dataset='global-hourly', stations=isd_id, startDate=f'{y}-05-01', endDate=f'{y}-09-30',
                              dataTypes='TMP,DEW', format='csv'), f'ncei_isd_{isd_id}_{y}.csv')
        hours = defaultdict(dict)
        for r in csv.DictReader(io.StringIO(txt)):
            try:
                t, tq = r['TMP'].split(','); dw, dq = r['DEW'].split(',')
            except (KeyError, ValueError):
                continue
            if t.strip() in ('+9999', '9999') or dw.strip() in ('+9999', '9999') or tq not in '0145' or dq not in '0145':
                continue
            d, h = r['DATE'][:10], r['DATE'][11:13]
            tc, tdc = int(t) / 10.0, int(dw) / 10.0
            hours[d][h] = (humidex(tc, tdc), tdc if tc >= 20 else None)
        for d, hv in hours.items():
            tds = [x[1] for x in hv.values() if x[1] is not None]
            out[d] = (len(hv), max(x[0] for x in hv.values()), max(tds) if tds else None)
    return out
