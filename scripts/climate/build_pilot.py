"""Build the pilot climate table for the 10 test places -> data/climate/pilot.json.

Run:  python3 scripts/climate/build_pilot.py
Raw data are cached outside the repo (see common.py). Rules come from Dapo's Step 6/7 decisions.
"""
import json, statistics, sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from common import PLACES, PERIOD, TIERS, YEAR_COMPLETE, MIN_YEARS, REPO, km, tier_of, downloaded_total
import points, eccc, ncei, fema, nbc, hazards_ca, us_hazards

YEARS = list(range(PERIOD[0], PERIOD[1] + 1))
DEW_C = 18.0  # 65 °F: NWS La Crosse 'lots of moisture in the air, becoming oppressive'
DEW_DAYS = 10
MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

# ---------------------------------------------------------------- rules (Dapo's decisions)
RULES = {
    'hard_freeze': 'A daily minimum of −2 °C (28 °F) or colder in at least half of years (Step 7 decision 2).',
    'heavy_snow': 'At least one snowfall of 10 cm (4 in) or more every two years on average (0.5 days a year or more) (Step 7b; was 100 cm a year).',
    'freeze_thaw': 'At least 10 days a year with maximum above 0 °C (32 °F) and minimum 0 °C (32 °F) or lower (Step 7b; was 60).',
    'ice_dam_risk': 'heavy_snow and freeze_thaw both apply (locked definition).',
    'heavy_rain': 'At least 5 days a year with 25 mm (US: 1.00 in = 25.4 mm) or more of precipitation.',
    'high_humidity': 'At least 10 days a year (May to September) when the dew point reaches 18 °C (65 °F), the level NWS La Crosse describes as "lots of moisture in the air, becoming oppressive" (Step 7c; was humidex).',
    'extreme_heat': 'A day of 30 °C (86 °F) or more in at least 1 year in 10 (Step 7b; was 10 days a year).',
    'high_wind': 'Official maps (Step 7 decision 4). US: FEMA National Risk Index strong-wind risk rating of Relatively Moderate or higher for the census tract (cut-off proposed in Step 7b, for review). Canada: NBC 2020 Table C-2 1-in-50 hourly wind pressure of 0.55 kPa or more, the level at which NBC Part 9 (Article 9.6.1.3) moves house window glass to a stricter table (Step 7c proposal).',
    'radon_zone': 'Applies everywhere (Step 7 decision 9).',
    'termite_zone': 'Off everywhere until a source is chosen (Step 7 decision 10).',
    'flood_prone': 'Decided by the buyer at intake; the flood task shows unless they answer no (Step 7 decision 8).',
    'hail_prone': 'US: FEMA NRI hail risk rating Relatively Moderate or higher. Canada: ECCC 1981–2010 normals, at least 1 day a year with hail (Step 7c proposal).',
    'hurricane_prone': 'US: FEMA NRI hurricane risk rating Relatively Moderate or higher (Not Applicable = no). Canada: at least 3 Atlantic storms with winds of 34 knots (tropical-storm force) or more, at any stage including post-tropical, passing within 200 km in 1991–2020 (NOAA HURDAT2) (Step 7d proposal).',
    'tornado_prone': 'US: FEMA NRI tornado risk rating Relatively Low or higher (Step 7d). Canada: by province or territory: applies in AB, SK, MB, ON, QC and NB, the provinces Get Prepared (Public Safety Canada) names as where tornadoes are most common (Step 7e).',
    'drought': 'US: FEMA NRI drought risk rating Relatively Moderate or higher; where FEMA gives No Rating, U.S. Drought Monitor: D1 or worse over at least half the county in at least 10% of weeks since 2000 (Step 7e). Canada: Canadian Drought Monitor shows D1 (moderate) drought or worse in at least 10% of months since November 2002 (Step 7d proposal).',
    'wildfire_risk': 'US: FEMA NRI wildfire risk rating Relatively Moderate or higher. Where FEMA gives No Rating: Forest Service Wildfire Risk to Communities Risk to Homes class 1 or more at the ZIP point = yes; class 0 (meaning not published) = unknown (Step 7e). Canada: at least 1 wildfire of 200 ha or more within 50 km in 1991–2020 (CNFDB); if no wildfire of any size is recorded within 50 km, unknown (a reporting gap) (Step 7e).',
}
DATE_RULES = {
    'last_frost': '50% date of the last spring minimum of 0 °C (32 °F) or lower; only where frost happens in at least half of years. Fallback 1 March.',
    'first_frost': '50% date of the first fall minimum of 0 °C (32 °F) or lower; same gate. Fallback 1 December.',
    'heating_season_start': 'Normal daily mean falls below 10 °C (50 °F), interpolated between mid-month values. Fallback 1 November.',
    'heating_season_end': 'Normal daily mean rises back to 10 °C (50 °F). Fallback 1 March.',
    'cooling_season_start': 'Normal daily maximum reaches 20 °C (68 °F); in hot places (every month\'s normal maximum is 15 °C / 59 °F or more) it must reach 29 °C (84 °F) instead (Step 7 decision 6). Fallback 1 April.',
    'cooling_season_end': 'Normal daily maximum falls back below the same threshold. Fallback 1 November.',
    'snowmelt': 'Average snow depth on the ground drops below 1 cm (10 mm) in spring. Falls back to last_frost (as the task data already say).',
    'leaf_drop': '21 days after first_frost (old project rule; no official dataset), capped at 15 December: if the rule lands later, the fallback 1 December is used (Step 7b).',
    'humid_season_start': 'First month averaging at least 1 day with a dew point of 18 °C (65 °F) or more. Falls back to cooling_season_start.',
    'hail_season_start': 'No data built yet; fallback 1 May.',
    'hurricane_season_start': 'Atlantic hurricane season start, 1 June (NOAA National Hurricane Center).',
    'wildfire_season_start': 'No data built yet; fallback 1 May.',
}
WIND_YES = {'Very High', 'Relatively High', 'Relatively Moderate'}
WIND_NO = {'Relatively Low', 'Very Low'}
HAZ_NO = WIND_NO | {'Not Applicable'}
TORNADO_YES = WIND_YES | {'Relatively Low'}  # Step 7d: US tornado cut-off lowered to Relatively Low or higher  # NRI: hazard not applicable to the area
CA_MISSING = {
    'hurricane_prone': 'not built: NOAA HURDAT2 (Atlantic tracks, 6.8 MB) would go past the 200 MB download limit',
    'tornado_prone': 'not built: Northern Tornadoes Project 1980–2023 data not downloaded (size not checked; download limit)',
    'wildfire_risk': 'not built: no confirmed CWFIS product for wildfire exposure near homes (Step 6 gap)',
    'drought': 'not built: AAFC Canadian Drought Monitor monthly maps since 2002 not downloaded (download limit)',
}
NBC_WIND_KPA = 0.55  # NBC 2020 Div. B Art. 9.6.1.3: house window glass tables step up at a 1-in-50 HWP of 0.55 kPa
# Pilot: each place uses its own named Table C-2 location (the table gives names, not coordinates).
NBC_LOCATION = {'Calgary': 'Calgary', 'Halifax': 'Halifax', 'Toronto': 'Toronto (City Hall)', 'Vancouver': 'Vancouver (City Hall)', 'Winnipeg': 'Winnipeg'}
FALLBACK = {'last_frost': '03-01', 'first_frost': '12-01', 'heating_season_start': '11-01', 'heating_season_end': '03-01',
            'cooling_season_start': '04-01', 'cooling_season_end': '11-01', 'leaf_drop': '12-01', 'hail_season_start': '05-01',
            'wildfire_season_start': '05-01'}

SRC = {
    'eccc_daily': 'ECCC daily climate observations, MSC GeoMet climate-daily (https://api.weather.gc.ca/collections/climate-daily), 1991–2020, computed in scripts/climate',
    'eccc_hourly': 'ECCC hourly climate observations (HUMIDEX field), MSC GeoMet climate-hourly (https://api.weather.gc.ca/collections/climate-hourly), May–Sep 1991–2020',
    'ncei_ann': 'NOAA NCEI U.S. Climate Normals 1991–2020, annual/seasonal by station (https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/access/)',
    'ncei_mly': 'NOAA NCEI U.S. Climate Normals 1991–2020, monthly by station (https://www.ncei.noaa.gov/data/normals-monthly/1991-2020/access/)',
    'ghcnd': 'NOAA NCEI GHCN-Daily via the Access Data Service (dataset=daily-summaries), 1991–2020, computed in scripts/climate',
    'eccc_normals': 'ECCC Canadian Climate Normals 1981–2010, "Days with hail" (MSC GeoMet climate-normals, https://api.weather.gc.ca/collections/climate-normals); 1981–2010 is the only period with this element',
    'nbc': 'National Building Code of Canada 2020, Division B, Appendix C, Table C-2, hourly wind pressure 1/50 (NR24-28-2020-eng.pdf, saved by Dapo)',
    'hurdat2': 'NOAA National Hurricane Center, Atlantic hurricane database HURDAT2 1851–2025 (https://www.nhc.noaa.gov/data/)',
    'getprepared': 'Get Prepared (Public Safety Canada), Tornadoes - Get prepared (https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/tornados/how-prepare.html)',
    'wrc': 'USDA Forest Service Wildfire Risk to Communities, Risk to Potential Structures (Risk to Homes) image service on the federal GeoPlatform (https://imagery.geoplatform.gov/iipp/rest/services/Fire_Aviation/USFS_EDW_RMRS_WRC_RiskToPotentialStructures/ImageServer), class value at the point',
    'usdm': 'U.S. Drought Monitor county statistics web service (https://usdmdataservices.unl.edu/api/CountyStatistics/GetDroughtSeverityStatisticsByAreaPercent), weekly 2000–2025',
    'nfdb': 'NRCan Canadian National Fire Database fire points, CWFIS WFS public:NFDB_point (listed on the CWFIS catalogue)',
    'cdm': 'AAFC Canadian Drought Monitor ImageServer (https://agriculture.canada.ca/imagery-images/rest/services/canadian_drought_monitor/ImageServer); pixel values read as -1 none, 0 D0 ... 4 D4, 5 not analysed (inferred from the legend order and known drought months; no value table published)',
    'fema_nri': 'FEMA National Risk Index, census tract layer on FEMA\'s ArcGIS Online organisation (https://services.arcgis.com/XG15cJAlne2vxtgt/ArcGIS/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0)',
    'isd': 'NOAA NCEI Global Hourly (ISD) via the Access Data Service (dataset=global-hourly), TMP and DEW, May–Sep 1991–2020; humidex by the ECCC formula',
}


def mmdd(d):
    return d.strftime('%m-%d')


def doy_to_mmdd(doy):
    return mmdd(date(2001, 1, 1) + timedelta(days=int(round(doy)) - 1))


def crossing(values, threshold, direction):
    for m in range(12):
        a, b = values[m], values[(m + 1) % 12]
        if (direction == 'down' and a >= threshold > b) or (direction == 'up' and a < threshold <= b):
            frac = (a - threshold) / (a - b)
            d0 = date(2001, m + 1, 15)
            d1 = date(2001 if m < 11 else 2002, (m + 1) % 12 + 1, 15)
            return mmdd(d0 + timedelta(days=round((d1 - d0).days * frac)))
    return None


def f2c(f):
    return (float(f) - 32) * 5 / 9


# ---------------------------------------------------------------- per-series statistics (daily dict -> values)
def year_days(y):
    return 366 if (y % 4 == 0 and (y % 100 or y % 400 == 0)) else 365


def valid_years(series, keys):
    cnt = defaultdict(int)
    for d, v in series.items():
        if all(v.get(k) is not None for k in keys):
            cnt[int(d[:4])] += 1
    return [y for y in YEARS if cnt[y] >= YEAR_COMPLETE * year_days(y)]


def by_year(series, years, keys):
    out = defaultdict(list)
    ys = set(years)
    for d, v in series.items():
        y = int(d[:4])
        if y in ys and all(v.get(k) is not None for k in keys):
            out[y].append((d, v))
    return out


def stats_daily(series, country):
    """Every value we need from a daily series (Canada: ECCC; US: GHCN-Daily for some)."""
    res = {}
    yt = valid_years(series, ['tmin'])
    if len(yt) >= MIN_YEARS:
        g = by_year(series, yt, ['tmin'])
        last, first, occ, hard = [], [], 0, 0
        for y, rows in g.items():
            spring = [d for d, v in rows if d[5:] <= '07-31' and v['tmin'] <= 0]
            fall = [d for d, v in rows if d[5:] >= '08-01' and v['tmin'] <= 0]
            if spring or fall:
                occ += 1
            if spring:
                last.append(date.fromisoformat(max(spring)).timetuple().tm_yday)
            if fall:
                first.append(date.fromisoformat(min(fall)).timetuple().tm_yday)
            if any(v['tmin'] <= -2 for d, v in rows):
                hard += 1
        res['frost_share'] = (round(100 * occ / len(g), 1), len(g))
        res['hard_freeze_share'] = (round(100 * hard / len(g), 1), len(g))
        if last:
            res['last_frost_50'] = (doy_to_mmdd(statistics.median(last)), len(last))
        if first:
            res['first_frost_50'] = (doy_to_mmdd(statistics.median(first)), len(first))
    ytt = valid_years(series, ['tmax', 'tmin'])
    if len(ytt) >= MIN_YEARS:
        g = by_year(series, ytt, ['tmax', 'tmin'])
        res['freeze_thaw_days'] = (round(statistics.mean(sum(1 for d, v in rows if v['tmax'] > 0 and v['tmin'] <= 0) for rows in g.values()), 1), len(g))
        mt = defaultdict(list); mx = defaultdict(list)
        for rows in g.values():
            for d, v in rows:
                mt[int(d[5:7])].append((v['tmax'] + v['tmin']) / 2); mx[int(d[5:7])].append(v['tmax'])
        res['monthly_mean_c'] = ([round(statistics.mean(mt[m]), 2) for m in range(1, 13)], len(g))
        res['monthly_max_c'] = ([round(statistics.mean(mx[m]), 2) for m in range(1, 13)], len(g))
    yx = valid_years(series, ['tmax'])
    if len(yx) >= MIN_YEARS:
        g = by_year(series, yx, ['tmax'])
        res['heat30_days'] = (round(statistics.mean(sum(1 for d, v in rows if v['tmax'] >= 30) for rows in g.values()), 1), len(g))
        res['heat30_share'] = (round(100 * sum(1 for rows in g.values() if any(v['tmax'] >= 30 for d, v in rows)) / len(g), 1), len(g))
    yp = valid_years(series, ['precip'])
    if len(yp) >= MIN_YEARS:
        g = by_year(series, yp, ['precip'])
        res['rain25_days'] = (round(statistics.mean(sum(1 for d, v in rows if v['precip'] >= 25) for rows in g.values()), 1), len(g))
    ys = valid_years(series, ['snow'])
    if len(ys) >= MIN_YEARS:
        g = by_year(series, ys, ['snow'])
        res['snowfall_cm'] = (round(statistics.mean(sum(v['snow'] for d, v in rows) for rows in g.values()), 1), len(g))
        res['snow10_days'] = (round(statistics.mean(sum(1 for d, v in rows if v['snow'] >= 10) for rows in g.values()), 2), len(g))
    yg = valid_years(series, ['snow_ground'])
    if len(yg) >= MIN_YEARS:
        g = by_year(series, yg, ['snow_ground'])
        doy = defaultdict(list)
        for rows in g.values():
            for d, v in rows:
                doy[date.fromisoformat(d).timetuple().tm_yday].append(v['snow_ground'])
        mean = {k: statistics.mean(v) for k, v in doy.items() if k <= 365}
        winter_peak = max((mean.get(k, 0) for k in list(range(1, 91)) + list(range(335, 366))), default=0)
        melt = None
        if winter_peak >= 1:
            above = [k for k in range(1, 182) if statistics.mean([mean.get(j, 0) for j in range(k, min(k + 7, 182))]) >= 1]
            if above:
                melt = doy_to_mmdd(max(above) + 1)
        res['snowmelt'] = (melt, len(g))
    return res


def humidex_stats(daymap):
    """daymap: {date: (hours, max_humidex, max_dew_point)} -> (humidex-30 days/yr, years, by month,
    dew-point-18 days/yr, dew by month)."""
    per_year = defaultdict(lambda: [0, 0, defaultdict(int), 0, defaultdict(int)])
    for d, v in daymap.items():
        hours, hmax = v[0], v[1]
        tdmax = v[2] if len(v) > 2 else None
        y, m = int(d[:4]), int(d[5:7])
        if hours >= 20:
            per_year[y][0] += 1
            if hmax is not None and hmax >= 30:
                per_year[y][1] += 1; per_year[y][2][m] += 1
            if tdmax is not None and tdmax >= DEW_C:
                per_year[y][3] += 1; per_year[y][4][m] += 1
    good = [y for y in YEARS if per_year[y][0] >= YEAR_COMPLETE * 153]
    if len(good) < MIN_YEARS:
        return None
    by_month = {m: round(statistics.mean(per_year[y][2][m] for y in good), 2) for m in range(5, 10)}
    dew_month = {m: round(statistics.mean(per_year[y][4][m] for y in good), 2) for m in range(5, 10)}
    return (round(statistics.mean(per_year[y][1] for y in good), 1), len(good), by_month,
            round(statistics.mean(per_year[y][3] for y in good), 1), dew_month)


# ---------------------------------------------------------------- matching
def candidates(pt, stations, first_key=None, last_key=None):
    out = []
    for s in stations:
        if first_key and not eccc.overlaps(s.get(first_key), s.get(last_key)):
            continue
        d = km(pt['lat'], pt['lon'], s['lat'], s['lon'])
        if d > TIERS[-1][0]:
            continue
        t = tier_of(d, s['elev'] - pt['elev_m'])
        if t:
            out.append(dict(s, dist_km=round(d, 1), delev_m=round(s['elev'] - pt['elev_m'], 1), tier=t))
    return sorted(out, key=lambda s: (s['tier'], s['dist_km']))


def station_ref(s, extra=None):
    r = dict(id=s['id'], name=s.get('name'), dist_km=s['dist_km'], elev_m=s['elev'], delev_m=s['delev_m'],
             tier=f"within {TIERS[s['tier']-1][0]} km and {TIERS[s['tier']-1][1]} m")
    if extra:
        r.update(extra)
    return r


def pick(cands, getter, key, max_tries=12):
    """First candidate (nearest within the tightest tier) whose series has a valid value for key."""
    for s in cands[:max_tries]:
        val = getter(s)
        if val and val.get(key) is not None:
            return s, val[key]
    return None, None


def build():
    pts = points.all_points()
    est = eccc.stations()
    ns = ncei.normals_stations()
    isd = ncei.isd_stations()
    cache = {}

    def ca_daily_stats(s):
        k = ('cad', s['id'])
        if k not in cache:
            grp = eccc.join_group(s, est)
            series = {}
            used = []
            for g in grp:
                if not eccc.overlaps(g['dly'], g['dly_end']):
                    continue
                d = eccc.daily(g['id'])
                if d:
                    used.append(g['id'])
                for day, v in d.items():
                    if day not in series:
                        series[day] = v
                    else:
                        for kk, vv in v.items():
                            if series[day].get(kk) is None and vv is not None:
                                series[day][kk] = vv
            st = stats_daily(series, 'CA') if series else {}
            st['_joined'] = used
            cache[k] = st
        return cache[k]

    def ca_humidex(s):
        k = ('cah', s['id'])
        if k not in cache:
            dm = {}
            used = []
            for g in eccc.join_group(s, est):
                if not eccc.overlaps(g['hly'], g['hly_end']):
                    continue
                h = eccc.hourly_humidex(g['id'], g['hly'], g['hly_end'])
                if h:
                    used.append(g['id'])
                for d, v in h.items():
                    if d not in dm or v[0] > dm[d][0]:
                        dm[d] = v
            r = humidex_stats(dm)
            cache[k] = {'humidex': r, '_joined': used} if r else {'_joined': used}
        return cache[k]

    def us_ann(s):
        k = ('usa', s['id'])
        if k not in cache:
            cache[k] = ncei.annual(s['id'])
        return cache[k]

    def us_mly(s):
        k = ('usm', s['id'])
        if k not in cache:
            m = ncei.monthly(s['id'])
            out = {}
            if len(m.get('MLY-TAVG-NORMAL', {})) == 12 and len(m.get('MLY-TMAX-NORMAL', {})) == 12:
                out['monthly_mean_c'] = [round(f2c(m['MLY-TAVG-NORMAL'][i]), 2) for i in range(1, 13)]
                out['monthly_max_c'] = [round(f2c(m['MLY-TMAX-NORMAL'][i]), 2) for i in range(1, 13)]
            cache[k] = out
        return cache[k]

    def us_ghcnd(s):
        k = ('usg', s['id'])
        if k not in cache:
            raw = ncei.ghcnd(s['id'])
            series = {d: dict(tmax=v['TMAX'], tmin=v['TMIN'], snow_ground=(v['SNWD'] / 10 if v['SNWD'] is not None else None)) for d, v in raw.items()}
            cache[k] = stats_daily(series, 'US') if series else {}
        return cache[k]

    def us_isd(s):
        k = ('usi', s['id'])
        if k not in cache:
            ids = [x for x in isd if x['wban'] == s['wban'] and s['wban'] != '99999'] or [s]
            dm = {}
            for x in ids:
                if x['end'] < PERIOD[0] or x['begin'] > PERIOD[1]:
                    continue
                for d, v in ncei.isd_humidex(x['id']).items():
                    if d not in dm or v[0] > dm[d][0]:
                        dm[d] = v
            r = humidex_stats(dm)
            cache[k] = {'humidex': r} if r else {}
        return cache[k]

    out = {}
    for p in PLACES:
        pt = pts[p['place']]
        rec = dict(place=p['place'], country=p['country'], postal=p['postal'], point=pt, values={}, flags={}, dates={}, stations={})
        V = rec['values']

        def put(name, src_key, station, value, extra=None):
            if station is None:
                V[name] = dict(value=None, note='not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 30 for ECCC snow values, 15 for GHCN-Daily)')
                return
            V[name] = dict(value=value[0] if isinstance(value, tuple) else value,
                           years=value[1] if isinstance(value, tuple) and len(value) > 1 else None,
                           source=SRC[src_key], station=station_ref(station, extra))

        if p['country'] == 'CA':
            dc = candidates(pt, est, 'dly', 'dly_end')
            hail = eccc.hail_normals(pt['lat'], pt['lon'])
            hs_c = [c for c in candidates(pt, est) if c['id'] in hail]
            if hs_c:
                put('hail_days', 'eccc_normals', hs_c[0], hail[hs_c[0]['id']])
            else:
                V['hail_days'] = dict(value=None, note='no ECCC normals station with hail days within the matching limits')
            for key in ['last_frost_50', 'first_frost_50', 'frost_share', 'hard_freeze_share', 'freeze_thaw_days', 'heat30_days',
                        'rain25_days', 'snowfall_cm', 'snowmelt', 'monthly_mean_c', 'monthly_max_c', 'heat30_share', 'snow10_days']:
                s, v = pick(dc, ca_daily_stats, key, max_tries=30 if key in ('snowfall_cm', 'snow10_days', 'snowmelt') else 12)
                put(key, 'eccc_daily', s, v, dict(joined_climate_ids=ca_daily_stats(s)['_joined']) if s else None)
        else:
            nc = candidates(pt, ns)
            ann_map = {'last_frost_50': 'ANN-TMIN-PRBLST-T32FP50', 'first_frost_50': 'ANN-TMIN-PRBFST-T32FP50',
                       'frost_share': 'ANN-TMIN-PRBOCC-LSTH032', 'hard_freeze_share': 'ANN-TMIN-PRBOCC-LSTH028',
                       'rain25_days': 'ANN-PRCP-AVGNDS-GE100HI', 'snowfall_cm': 'ANN-SNOW-NORMAL', 'snow10_days': 'ANN-SNOW-AVGNDS-GE040TI'}
            for key, field in ann_map.items():
                s, v = pick(nc, us_ann, field)
                if key in ('last_frost_50', 'first_frost_50') and v:
                    v = v.replace('/', '-')
                if key == 'snowfall_cm' and v is not None:
                    v = round(float(v) * 2.54, 1)
                if key in ('frost_share', 'hard_freeze_share', 'rain25_days', 'snow10_days') and v is not None:
                    v = float(v)
                put(key, 'ncei_ann', s, v, dict(field=field) if s else None)
            s, v1 = pick(nc, us_ann, 'ANN-TMIN-AVGNDS-LSTH032')
            v2 = us_ann(s).get('ANN-TMAX-AVGNDS-LSTH032') if s else None
            put('freeze_thaw_days', 'ncei_ann', s if v2 is not None else None, round(float(v1) - float(v2), 1) if v2 is not None else None,
                dict(field='ANN-TMIN-AVGNDS-LSTH032 minus ANN-TMAX-AVGNDS-LSTH032') if s else None)
            for key in ['monthly_mean_c', 'monthly_max_c']:
                s, v = pick(nc, us_mly, key)
                put(key, 'ncei_mly', s, v, dict(field='MLY-TAVG-NORMAL' if 'mean' in key else 'MLY-TMAX-NORMAL') if s else None)
            for key in ['heat30_days', 'snowmelt', 'heat30_share']:
                s, v = pick(nc, us_ghcnd, key, max_tries=15)
                put(key, 'ghcnd', s, v)
        out[p['place']] = rec
        print(p['place'], 'daily done', f'{downloaded_total()/1e6:.1f} MB downloaded so far', flush=True)

    # Second pass: humidex from hourly data (the largest downloads), stopping cleanly at the cap.
    capped = False
    for p in PLACES:
        rec = out[p['place']]; pt = rec['point']
        def put_h(src_key, s, v, extra):
            if s is None:
                rec['values']['humidex30_days'] = dict(value=None, note='no station within the matching limits has 20 complete seasons of hourly data')
            else:
                rec['values']['humidex30_days'] = dict(value=v[0], years=v[1], source=SRC[src_key], station=station_ref(s, extra))
                rec['values']['dew18_days'] = dict(value=v[3], years=v[1], source=SRC[src_key] + ('; dew point back-calculated from humidex' if src_key == 'eccc_hourly' else ''),
                                                   station=station_ref(s, dict(extra or {}, by_month=v[4])))
        if capped:
            rec['values']['humidex30_days'] = dict(value=None, note='not downloaded: the download cap was reached')
        else:
            try:
                if p['country'] == 'CA':
                    hc = candidates(pt, est, 'hly', 'hly_end')
                    s, v = pick(hc, ca_humidex, 'humidex', max_tries=4)
                    put_h('eccc_hourly', s, v, dict(joined_climate_ids=ca_humidex(s)['_joined'], by_month=v[2]) if s else None)
                else:
                    ic = [c for c in candidates(pt, isd) if c['end'] >= PERIOD[1] - 5 and c['begin'] <= PERIOD[0] + 5]
                    s, v = pick(ic, us_isd, 'humidex', max_tries=3)
                    put_h('isd', s, v, dict(by_month=v[2]) if s else None)
            except SystemExit as e:
                capped = True
                rec['values']['humidex30_days'] = dict(value=None, note='not downloaded: the download cap was reached')
                print(e, flush=True)
        derive(rec)
        print(p['place'], 'humidex done', f'{downloaded_total()/1e6:.1f} MB downloaded so far', flush=True)
    return out


def val(rec, k):
    return (rec['values'].get(k) or {}).get('value')


def derive(rec):
    F, D = rec['flags'], rec['dates']

    def flag(name, applies, basis):
        F[name] = dict(value=('unknown' if applies is None else bool(applies)), rule=RULES[name], basis=basis)

    hf = val(rec, 'hard_freeze_share')
    flag('hard_freeze', None if hf is None else hf >= 50, 'hard_freeze_share')
    sn = val(rec, 'snow10_days')
    hs = None if sn is None else sn >= 0.5
    flag('heavy_snow', hs, 'snow10_days')
    ft = val(rec, 'freeze_thaw_days')
    fz = None if ft is None else ft >= 10
    flag('freeze_thaw', fz, 'freeze_thaw_days')
    ice = False if (hs is False or fz is False) else (None if (hs is None or fz is None) else True)
    flag('ice_dam_risk', ice, 'heavy_snow and freeze_thaw')
    rn = val(rec, 'rain25_days')
    flag('heavy_rain', None if rn is None else rn >= 5, 'rain25_days')
    dw = val(rec, 'dew18_days')
    flag('high_humidity', None if dw is None else dw >= DEW_DAYS, 'dew18_days')
    ht = val(rec, 'heat30_share')
    flag('extreme_heat', None if ht is None else ht >= 10, 'heat30_share')
    if rec['country'] == 'US':
        t = fema.tract_at(rec['point']['lat'], rec['point']['lon'])
        if t:
            rec['values']['nri_tract'] = dict(value=t, source=SRC['fema_nri'])
            r = t.get('SWND_RISKR')
            hw = True if r in WIND_YES else (False if r in WIND_NO else None)
            flag('high_wind', hw, f"FEMA NRI strong wind rating '{r}' for tract {t['TRACTFIPS']} ({t['NRI_VER']})")
        else:
            flag('high_wind', None, 'FEMA NRI tract not found')
    else:
        rows = nbc.load()
        loc = NBC_LOCATION.get(rec['place'])
        if rows and loc in rows:
            q = rows[loc]['wind_q50']
            rec['values']['nbc_wind_q50'] = dict(value=q, source=SRC['nbc'], location=loc, page=rows[loc]['page'])
            flag('high_wind', q >= NBC_WIND_KPA, f"NBC 2020 Table C-2, {loc}: 1-in-50 hourly wind pressure {q} kPa")
        else:
            flag('high_wind', None, 'NBC Table C-2 location not read')
    flag('radon_zone', True, 'decision')
    flag('termite_zone', False, 'decision')
    flag('flood_prone', None, 'intake question; shows unless the buyer says no')
    nri = (rec['values'].get('nri_tract') or {}).get('value')
    for k, field in [('hurricane_prone', 'HRCN_RISKR'), ('tornado_prone', 'TRND_RISKR'), ('hail_prone', 'HAIL_RISKR'),
                     ('wildfire_risk', 'WFIR_RISKR'), ('drought', 'DRGT_RISKR')]:
        if rec['country'] == 'US':
            if nri:
                r = nri.get(field)
                yes = TORNADO_YES if k == 'tornado_prone' else WIND_YES
                v = True if r in yes else (False if r in HAZ_NO - yes else None)
                basis = f"FEMA NRI {field} '{r}' for tract {nri['TRACTFIPS']} ({nri['NRI_VER']})"
                if v is None and k == 'wildfire_risk':
                    c = us_hazards.wrc_rps_class(rec['point']['lat'], rec['point']['lon'])
                    rec['values']['wrc_rps_class'] = dict(value=c, source=SRC['wrc'])
                    v = True if (c is not None and c >= 1) else None
                    basis += (f"; fallback (Step 7e): Wildfire Risk to Communities Risk to Homes class {c} at the ZIP point"
                              + (' (class 0 is not explained in the service, so it is treated as unknown)' if c == 0 else ''))
                if v is None and k == 'drought':
                    sh = us_hazards.usdm_county_share(nri['TRACTFIPS'][:5])
                    rec['values']['usdm_d1_share'] = dict(value=sh['share'] if sh else None, weeks=sh['weeks'] if sh else None, county=nri['TRACTFIPS'][:5], source=SRC['usdm'])
                    v = None if not sh else sh['share'] >= 10
                    basis += (f"; fallback (Step 7e): U.S. Drought Monitor, D1 or worse over at least half the county in {sh['share']}% of {sh['weeks']} weeks, 2000–2025" if sh else '; USDM fallback failed')
                flag(k, v, basis)
            else:
                flag(k, None, 'FEMA NRI tract not found')
        elif k == 'hail_prone':
            hd = val(rec, 'hail_days')
            flag(k, None if hd is None else hd >= 1, 'ECCC 1981–2010 normals, days with hail')
        else:
            lat, lon = rec['point']['lat'], rec['point']['lon']
            V = rec['values']
            if k == 'hurricane_prone':
                st = hazards_ca.hurricane_passes(lat, lon)
                V['hurricane_storms_200km'] = dict(value=len(st), storms=st, source=SRC['hurdat2'])
                flag(k, len(st) >= 3, f'{len(st)} Atlantic storms with winds of 34 knots or more passed within 200 km, 1991–2020')
            elif k == 'tornado_prone':
                prov = hazards_ca.PRUID.get(rec['point'].get('pruid'))
                V['province'] = dict(value=prov, source='Statistics Canada 2021 FSA boundary (PRUID)')
                flag(k, None if prov is None else prov in hazards_ca.TORNADO_PROVINCES,
                     f"province {prov}: " + ('named by Get Prepared as a province where tornadoes are most common' if prov in hazards_ca.TORNADO_PROVINCES
                                              else 'tornadoes recorded but not named as most common by Get Prepared'))
            elif k == 'wildfire_risk':
                f = hazards_ca.nfdb_large_fires(lat, lon)
                anyf = hazards_ca.nfdb_large_fires(lat, lon, min_ha=0)
                V['large_fires_50km'] = dict(value=f['count'], years=f['years'], agencies=f['agencies'], any_size=anyf['count'], source=SRC['nfdb'])
                if f['count'] >= 1:
                    flag(k, True, f"{f['count']} wildfires of 200 ha or more within 50 km, 1991–2020")
                elif anyf['count'] >= 1:
                    flag(k, False, f"{anyf['count']} smaller wildfires recorded within 50 km, none of 200 ha or more, 1991–2020")
                else:
                    flag(k, None, 'no wildfire of any size recorded within 50 km in 1991–2020: treated as a gap in agency reporting, not as no risk (Step 7e)')
            elif k == 'drought':
                ser = hazards_ca.drought_series(lat, lon)
                vals = [int(x['value']) for x in ser.values() if x['value'] is not None and int(x['value']) <= 4]  # 5 = drought not analysed
                if len(vals) < 120:
                    flag(k, None, 'too few Canadian Drought Monitor months returned')
                else:
                    share = round(100 * sum(1 for x in vals if x >= 1) / len(vals), 1)
                    V['drought_d1_share'] = dict(value=share, months=len(vals), d0_or_worse=round(100 * sum(1 for x in vals if x >= 0) / len(vals), 1), source=SRC['cdm'])
                    flag(k, share >= 10, f'D1 (moderate) drought or worse in {share}% of {len(vals)} months, Nov 2002 to Dec 2025')

    def setd(name, v, how):
        D[name] = dict(date=v, how=how, rule=DATE_RULES[name])

    share = val(rec, 'frost_share')
    regular = share is not None and share >= 50
    for k, vk in [('last_frost', 'last_frost_50'), ('first_frost', 'first_frost_50')]:
        v = val(rec, vk)
        if regular and v:
            setd(k, v, 'calculated')
        else:
            setd(k, FALLBACK[k], 'fallback (frost in fewer than half of years)' if share is not None else 'fallback (no data)')
    mean, mx = val(rec, 'monthly_mean_c'), val(rec, 'monthly_max_c')
    if mean:
        for k, dirn in [('heating_season_start', 'down'), ('heating_season_end', 'up')]:
            c = crossing(mean, 10, dirn)
            setd(k, c or FALLBACK[k], 'calculated' if c else 'fallback (mean never below 10 °C)')
    hot = mx is not None and min(mx) >= 15
    thr = 29 if hot else 20
    rec['cooling_threshold_c'] = thr
    if mx:
        for k, dirn in [('cooling_season_start', 'up'), ('cooling_season_end', 'down')]:
            c = crossing(mx, thr, dirn)
            setd(k, c or FALLBACK[k], f'calculated at {thr} °C' if c else f'fallback (max never crosses {thr} °C)')
        rec['cooling_before'] = dict(start=crossing(mx, 20, 'up'), end=crossing(mx, 20, 'down'))
    sm = val(rec, 'snowmelt')
    setd('snowmelt', sm or D['last_frost']['date'], 'calculated' if sm else 'falls back to last_frost (no lasting snow cover)')
    if D['first_frost']['how'] == 'calculated':
        ff = date.fromisoformat('2001-' + D['first_frost']['date'])
        ld = ff + timedelta(days=21)
        if ld > date(2001, 12, 15):
            setd('leaf_drop', FALLBACK['leaf_drop'], f'fallback (rule gave {ld.strftime("%b %d") if ld.year == 2001 else ld.strftime("%b %d") + " the next year"}, after the 15 December cap)')
        else:
            setd('leaf_drop', mmdd(ld), 'calculated')
    else:
        setd('leaf_drop', FALLBACK['leaf_drop'], 'fallback (no regular frost)')
    hv = rec['values'].get('dew18_days', {})
    bm = (hv.get('station') or {}).get('by_month') if hv.get('value') is not None else None
    start = next((m for m in range(5, 10) if bm and bm.get(m, bm.get(str(m), 0)) >= 1), None)
    if start:
        setd('humid_season_start', f'{start:02d}-01', 'calculated')
    else:
        setd('humid_season_start', D['cooling_season_start']['date'], 'falls back to cooling_season_start')
    setd('hail_season_start', FALLBACK['hail_season_start'], 'fallback (not built)')
    setd('hurricane_season_start', '06-01', 'fixed (NHC)')
    setd('wildfire_season_start', FALLBACK['wildfire_season_start'], 'fallback (not built)')


if __name__ == '__main__':
    res = build()
    out = dict(step=7, generated=date.today().isoformat(), period=f'{PERIOD[0]}–{PERIOD[1]}',
               matching=dict(tiers_km_m=TIERS, year_complete=YEAR_COMPLETE, min_years=MIN_YEARS, join='stations within 3 km and 30 m are joined into one series'),
               rules=RULES, date_rules=DATE_RULES, sources=SRC, downloaded_mb=round(downloaded_total() / 1e6, 1), places=res)
    path = REPO / 'data' / 'climate' / 'pilot.json'
    path.write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n')
    print('wrote', path)
