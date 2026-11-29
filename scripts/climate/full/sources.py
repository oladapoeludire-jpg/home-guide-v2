"""Data fetchers for the full build. Each station fetcher returns a summary and keeps no raw data."""
import csv, io, json, math, tarfile, zipfile
from collections import defaultdict
from datetime import date

import stream
from stream import get, keep_file, KEEP
from summarise import daily_summary, hourly_summary, PERIOD

GEOMET = 'https://api.weather.gc.ca/collections'
ADS = 'https://www.ncei.noaa.gov/access/services/data/v1'


def km(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(a))


# ------------------------------------------------------------------ station lists (kept whole)
def eccc_stations():
    p = keep_file('eccc_stations.json', f'{GEOMET}/climate-stations/items', dict(f='json', limit=10000,
        properties='STN_ID,CLIMATE_IDENTIFIER,STATION_NAME,PROV_STATE_TERR_CODE,LATITUDE,LONGITUDE,ELEVATION,DLY_FIRST_DATE,DLY_LAST_DATE,HLY_FIRST_DATE,HLY_LAST_DATE,HAS_NORMALS_DATA'))
    out = []
    for f in json.loads(p.read_text())['features']:
        pr = f['properties']
        try:
            elev = float(pr['ELEVATION'])
        except (TypeError, ValueError):
            continue
        lon, lat = f['geometry']['coordinates']
        out.append(dict(id=pr['CLIMATE_IDENTIFIER'], name=pr['STATION_NAME'], lat=lat, lon=lon, elev=elev,
                        dly=(pr['DLY_FIRST_DATE'] or '')[:4], dly_end=(pr['DLY_LAST_DATE'] or '')[:4],
                        hly=(pr['HLY_FIRST_DATE'] or '')[:4], hly_end=(pr['HLY_LAST_DATE'] or '')[:4]))
    return out


def overlaps(a, b):
    return bool(a) and bool(b) and int(a) <= PERIOD[1] and int(b) >= PERIOD[0]


def isd_stations():
    p = keep_file('isd-history.csv', 'https://www.ncei.noaa.gov/pub/data/noaa/isd-history.csv')
    out = []
    for r in csv.DictReader(io.StringIO(p.read_text())):
        if not r['LAT'] or not r['ELEV(M)'] or r['CTRY'] not in ('US', 'RQ', 'AQ', 'GQ', 'VQ'):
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


def ncei_normals():
    """Extract the fields the build uses from the two NCEI normals archives (kept whole)."""
    cache = KEEP / 'ncei_normals_extract.json'
    if cache.exists():
        return json.loads(cache.read_text())
    ann = keep_file('ncei_normals_annualseasonal.tar.gz',
                    'https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/archive/us-climate-normals_1991-2020_v1.0.1_annualseasonal_multivariate_by-station_c20230404.tar.gz')
    mly = keep_file('ncei_normals_monthly.tar.gz',
                    'https://www.ncei.noaa.gov/data/normals-monthly/1991-2020/archive/us-climate-normals_1991-2020_v1.0.1_monthly_multivariate_by-station_c20230404.tar.gz')
    MISSING = {'', '-9999', '-9999.0', '-7777', '-7777.0', '-8888', '-8888.0', '-6666', '-6666.0', '-5555', '-5555.0'}
    want_ann = ['ANN-TMIN-PRBLST-T32FP50', 'ANN-TMIN-PRBFST-T32FP50', 'ANN-TMIN-PRBOCC-LSTH032', 'ANN-TMIN-PRBOCC-LSTH028',
                'ANN-TMIN-AVGNDS-LSTH032', 'ANN-TMAX-AVGNDS-LSTH032', 'ANN-PRCP-AVGNDS-GE100HI', 'ANN-SNOW-NORMAL',
                'ANN-SNOW-AVGNDS-GE040TI', 'ANN-TMAX-AVGNDS-GRTH090', 'ANN-PRCP-NORMAL']
    out = {}
    with tarfile.open(ann) as t:
        for m in t:
            if not m.isfile() or not m.name.endswith('.csv'):
                continue
            rows = list(csv.DictReader(io.TextIOWrapper(t.extractfile(m), encoding='utf-8', errors='replace')))
            if not rows:
                continue
            r = rows[0]
            sid = r['STATION'].strip()
            try:
                rec = dict(lat=float(r['LATITUDE']), lon=float(r['LONGITUDE']), elev=float(r['ELEVATION']), name=r['NAME'].strip())
            except (ValueError, KeyError):
                continue
            rec['ann'] = {k: r[k].strip() for k in want_ann if k in r and r[k] is not None and r[k].strip() not in MISSING}
            out[sid] = rec
    with tarfile.open(mly) as t:
        for m in t:
            if not m.isfile() or not m.name.endswith('.csv'):
                continue
            rows = list(csv.DictReader(io.TextIOWrapper(t.extractfile(m), encoding='utf-8', errors='replace')))
            if not rows:
                continue
            sid = rows[0]['STATION'].strip()
            if sid not in out:
                continue
            tmax, tavg = {}, {}
            for r in rows:
                try:
                    mo = int(r['month']) if r.get('month') else int(r['DATE'][:2])
                except (ValueError, KeyError):
                    continue
                for k, dst in (('MLY-TMAX-NORMAL', tmax), ('MLY-TAVG-NORMAL', tavg)):
                    v = (r.get(k) or '').strip()
                    if v and v not in MISSING:
                        dst[mo] = float(v)
            if len(tmax) == 12 and len(tavg) == 12:
                out[sid]['mly_tmax_f'] = [tmax[i] for i in range(1, 13)]
                out[sid]['mly_tavg_f'] = [tavg[i] for i in range(1, 13)]
    cache.write_text(json.dumps(out, separators=(',', ':')))
    return out


# ------------------------------------------------------------------ Canada: ECCC daily and hourly (streamed)
def _geomet_csv(collection, params, old_prefix):
    rows, offset = [], 0
    while True:
        txt = get(f'{GEOMET}/{collection}/items', dict(params, f='csv', limit=10000, offset=offset), old_cache_name=f'{old_prefix}_{offset}.csv')
        part = list(csv.DictReader(io.StringIO(txt)))
        rows += part
        if len(part) < 10000:
            return rows
        offset += 10000


def eccc_daily_series(cid):
    rows = _geomet_csv('climate-daily', dict(CLIMATE_IDENTIFIER=cid, datetime=f'{PERIOD[0]}-01-01 00:00:00/{PERIOD[1]}-12-31 00:00:00',
                       properties='LOCAL_DATE,MAX_TEMPERATURE,MIN_TEMPERATURE,MEAN_TEMPERATURE,TOTAL_PRECIPITATION,TOTAL_RAIN,TOTAL_SNOW,SNOW_ON_GROUND'),
                       f'eccc_daily_{cid}')
    num = lambda v: float(v) if v not in ('', None) else None
    return {r['LOCAL_DATE'][:10]: dict(tmax=num(r.get('MAX_TEMPERATURE')), tmin=num(r.get('MIN_TEMPERATURE')), precip=num(r.get('TOTAL_PRECIPITATION')),
                                       rain=num(r.get('TOTAL_RAIN')), snow=num(r.get('TOTAL_SNOW')), sog=num(r.get('SNOW_ON_GROUND'))) for r in rows}


def merge_series(parts):
    series = {}
    for part in parts:
        for d, v in part.items():
            if d not in series:
                series[d] = dict(v)
            else:
                for k, x in v.items():
                    if series[d].get(k) is None and x is not None:
                        series[d][k] = x
    return series


def dew_from_humidex(h, t):
    e = (h - t) / 0.5555 + 10.0
    if e <= 0:
        return None
    return 1 / (1 / 273.16 - math.log(e / 6.11) / 5417.7530) - 273.15


def eccc_hourly_days(cid, first, last):
    out = {}
    lo, hi = max(PERIOD[0], int(first)), min(PERIOD[1], int(last))
    for y in range(lo, hi + 1):
        rows = _geomet_csv('climate-hourly', dict(CLIMATE_IDENTIFIER=cid, properties='LOCAL_DATE,TEMP,HUMIDEX',
                           datetime=f'{y}-05-01 00:00:00/{y}-09-30 23:00:00'), f'eccc_hly_{cid}_{y}')
        day = defaultdict(lambda: [0, None, None])
        for r in rows:
            d = r['LOCAL_DATE'][:10]
            if r.get('TEMP') not in ('', None):
                day[d][0] += 1
            if r.get('HUMIDEX') not in ('', None) and r.get('TEMP') not in ('', None):
                h, t = float(r['HUMIDEX']), float(r['TEMP'])
                day[d][1] = h if day[d][1] is None else max(day[d][1], h)
                td = dew_from_humidex(h, t)
                if td is not None:
                    day[d][2] = td if day[d][2] is None else max(day[d][2], td)
        for d, v in day.items():
            out[d] = tuple(v)
    return out


# ------------------------------------------------------------------ US: GHCN-Daily and Global Hourly (streamed)
def ghcnd_series(sid):
    txt = get(ADS, dict(dataset='daily-summaries', stations=sid, dataTypes='TMAX,TMIN,PRCP,SNOW,SNWD', startDate=f'{PERIOD[0]}-01-01',
                        endDate=f'{PERIOD[1]}-12-31', units='metric', format='csv'), old_cache_name=None)
    out = {}
    for r in csv.DictReader(io.StringIO(txt)):
        f = lambda k: float(r[k]) if r.get(k) not in (None, '') else None
        sn = f('SNOW')
        sd = f('SNWD')
        out[r['DATE']] = dict(tmax=f('TMAX'), tmin=f('TMIN'), precip=f('PRCP'), rain=None, snow=(sn / 10 if sn is not None else None),
                              sog=(sd / 10 if sd is not None else None))
    return out


def humidex(t, td):
    return t + 0.5555 * (6.11 * math.exp(5417.7530 * ((1 / 273.16) - (1 / (273.15 + td)))) - 10.0)


def isd_days(isd_id):
    out = {}
    for y in range(PERIOD[0], PERIOD[1] + 1):
        txt = get(ADS, dict(dataset='global-hourly', stations=isd_id, startDate=f'{y}-05-01', endDate=f'{y}-09-30', dataTypes='TMP,DEW', format='csv'),
                  old_cache_name=f'ncei_isd_{isd_id}_{y}.csv')
        hours = defaultdict(dict)
        for r in csv.DictReader(io.StringIO(txt)):
            try:
                t, tq = r['TMP'].split(','); dw, dq = r['DEW'].split(',')
            except (KeyError, ValueError):
                continue
            if t.strip() in ('+9999', '9999') or dw.strip() in ('+9999', '9999') or tq not in '0145' or dq not in '0145':
                continue
            tc, tdc = int(t) / 10.0, int(dw) / 10.0
            hours[r['DATE'][:10]][r['DATE'][11:13]] = (humidex(tc, tdc), tdc if tc >= 20 else None)
        for d, hv in hours.items():
            tds = [x[1] for x in hv.values() if x[1] is not None]
            out[d] = (len(hv), max(x[0] for x in hv.values()), max(tds) if tds else None)
    return out


# ------------------------------------------------------------------ hazards
HURDAT2 = 'https://www.nhc.noaa.gov/data/hurdat/hurdat2-1851-2025-092326.txt'


def hurdat_points():
    p = keep_file('hurdat2-1851-2025-092326.txt', HURDAT2)
    pts, cur = [], None
    for line in p.read_text().splitlines():
        q = [x.strip() for x in line.split(',')]
        if q[0].startswith('AL') and len(q[0]) == 8:
            cur = q[0]
            continue
        if cur is None or len(q) < 7 or not q[0].isdigit():
            continue
        y = int(q[0][:4])
        if PERIOD[0] <= y <= PERIOD[1] and int(q[6]) >= 34:
            la = float(q[4][:-1]) * (1 if q[4].endswith('N') else -1)
            lo = float(q[5][:-1]) * (-1 if q[5].endswith('W') else 1)
            pts.append((cur, la, lo))
    return pts


def cnfdb_fires():
    p = KEEP / 'cnfdb_1991_2020.csv'
    if not p.exists():
        txt = get('https://geoserver.cwfif.nrcan.gc.ca/geoserver/ows', dict(service='WFS', version='1.1.0', request='GetFeature', outputFormat='csv',
                  typeName='public:NFDB_point', propertyName='year,size_ha,latitude,longitude,prescribed,src_agency',
                  CQL_FILTER=f'year BETWEEN {PERIOD[0]} AND {PERIOD[1]}'), timeout=900)
        p.write_text(txt)
    out = []
    for r in csv.DictReader(io.StringIO(p.read_text())):
        try:
            if (r.get('prescribed') or '').strip().upper() in ('Y', 'YES', 'TRUE'):
                continue
            out.append((float(r['latitude']), float(r['longitude']), float(r['size_ha'] or 0)))
        except (ValueError, TypeError):
            continue
    return out


def eccc_hail_normals():
    p = KEEP / 'eccc_hail_normals.json'
    if not p.exists():
        p.write_text(get(f'{GEOMET}/climate-normals/items', dict(f='json', limit=10000, NORMAL_ID=85, MONTH=13,
                         properties='CLIMATE_IDENTIFIER,STATION_NAME,VALUE')))
    out = {}
    for f in json.loads(p.read_text()).get('features', []):
        pr = f['properties']
        if pr.get('VALUE') is not None and f.get('geometry'):
            lon, lat = f['geometry']['coordinates'][:2]
            out[pr['CLIMATE_IDENTIFIER']] = dict(value=pr['VALUE'], lat=lat, lon=lon, name=pr['STATION_NAME'])
    return out


CDM = 'https://agriculture.canada.ca/imagery-images/rest/services/canadian_drought_monitor/ImageServer/getSamples'


def cdm_month(points, y, m):
    """Drought class at each point for one month (POST multipoint)."""
    nxt = (y + (m == 12), m % 12 + 1)
    t0 = int(date(y, m, 1).strftime('%s')) * 1000
    t1 = int(date(*nxt, 1).strftime('%s')) * 1000 - 1
    geom = json.dumps(dict(points=[[round(lo, 4), round(la, 4)] for la, lo in points], spatialReference=dict(wkid=4326)))
    txt = get(CDM, data=dict(geometry=geom, geometryType='esriGeometryMultipoint', time=f'{t0},{t1}', returnFirstValueOnly='true', f='json'))
    d = json.loads(txt)
    vals = [None] * len(points)
    for s in d.get('samples', []):
        v = s.get('value')
        try:
            vals[s['locationId']] = int(v)
        except (TypeError, ValueError, KeyError, IndexError):
            pass
    return vals


NRI = 'https://services.arcgis.com/XG15cJAlne2vxtgt/ArcGIS/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0/query'
NRI_FIELDS = ('TRACTFIPS,STATE,STATEABBRV,NRI_VER,SWND_RISKR,SWND_RISKS,HRCN_RISKR,HRCN_RISKS,TRND_RISKR,TRND_RISKS,HAIL_RISKR,HAIL_RISKS,'
              'WFIR_RISKR,WFIR_RISKS,DRGT_RISKR,DRGT_RISKS,IFLD_RISKR,CFLD_RISKR,HWAV_RISKR,CWAV_RISKR,WNTW_RISKR')


def nri_check_fields():
    """Fail early if any requested NRI field is not in the layer (Step 8 fix: RFLD_RISKR does not exist; inland flooding is IFLD)."""
    d = json.loads(get(NRI.rsplit('/query', 1)[0], dict(f='json')))
    names = {f['name'] for f in d.get('fields', [])}
    missing = [f for f in NRI_FIELDS.split(',') if f not in names]
    if missing:
        raise SystemExit(f'NRI fields not in the layer: {missing}')


def nri_point(lat, lon):
    d = json.loads(get(NRI, dict(geometry=f'{lon},{lat}', geometryType='esriGeometryPoint', inSR=4326, spatialRel='esriSpatialRelIntersects',
                                 outFields=NRI_FIELDS, returnGeometry='false', f='json')))
    if d.get('error'):
        raise RuntimeError(str(d['error']))
    return d['features'][0]['attributes'] if d.get('features') else None


WRC = 'https://imagery.geoplatform.gov/iipp/rest/services/Fire_Aviation/USFS_EDW_RMRS_WRC_RiskToPotentialStructures/ImageServer/identify'


def wrc_point(lat, lon):
    d = json.loads(get(WRC, dict(geometry=json.dumps(dict(x=lon, y=lat, spatialReference=dict(wkid=4326))), geometryType='esriGeometryPoint',
                                 returnGeometry='false', returnCatalogItems='false', f='json')))
    try:
        return int(float(d.get('value')))
    except (TypeError, ValueError):
        return None


def wrc_percentiles():
    p = keep_file('RDS-2020-0016-2_Supplements.zip', 'https://www.fs.usda.gov/rds/archive/products/RDS-2020-0016-2/RDS-2020-0016-2_Supplements.zip')
    import re
    z = zipfile.ZipFile(p)
    x = zipfile.ZipFile(io.BytesIO(z.read('Supplements/WRC_V2_DataPercentiles.xlsx')))
    ss = [re.sub(r'<[^>]+>', '', m) for m in re.findall(r'<si>(.*?)</si>', x.read('xl/sharedStrings.xml').decode(), re.S)]
    sh = x.read('xl/worksheets/sheet1.xml').decode()
    rows = re.findall(r'<row[^>]*>(.*?)</row>', sh, re.S)

    def cells(r):
        o = {}
        for ref, t, v in re.findall(r'<c r="([A-Z]+)\d+"([^>]*)>(?:<f>.*?</f>)?<v>([^<]*)</v>', r):
            o[ref] = ss[int(v)] if 't="s"' in t else v
        return o
    hdr = cells(rows[0])
    table = {}
    for r in rows[1:]:
        c = cells(r)
        pct = float(c[[k for k, v in hdr.items() if v == 'Percentile'][0]])
        for col, name in hdr.items():
            if name.startswith('RPS_') and col in c:
                table.setdefault(name[4:], {})[round(pct, 2)] = float(c[col])
    return table


USDM = 'https://usdmdataservices.unl.edu/api/CountyStatistics/GetDroughtSeverityStatisticsByAreaPercent'


def usdm_state(st):
    """Per county: weeks, and weeks with at least 10/25/50/75% of the county at D0..D4 or worse (2000-2025)."""
    txt = get(USDM, dict(aoi=st, startdate='1/1/2000', enddate='12/31/2025', statisticsType=1), timeout=600)
    out = defaultdict(lambda: dict(weeks=0, ge={d: {str(p): 0 for p in (10, 25, 50, 75)} for d in ('D0', 'D1', 'D2', 'D3', 'D4')}))
    for r in csv.DictReader(io.StringIO(txt)):
        c = out[r['FIPS']]
        c['weeks'] += 1
        for dcls in ('D0', 'D1', 'D2', 'D3', 'D4'):
            v = float(r.get(dcls) or 0)
            for p in (10, 25, 50, 75):
                if v >= p:
                    c['ge'][dcls][str(p)] += 1
    return dict(out)
