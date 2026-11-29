"""Per-station summaries at the levels in data/climate/SUMMARY-COVERAGE.md, and values derived from them."""
import statistics
from collections import defaultdict
from datetime import date

PERIOD = (1991, 2020)
YEARS = list(range(PERIOD[0], PERIOD[1] + 1))
TMIN_LE = [0, -1, -2, -5, -10, -20, -30]
FT_LE = [0, -1, -2]
TMAX_GE = [20, 25, 27, 29, 30, 32, 35, 38]
PRCP_GE = [1, 5, 10, 25, 50, 75, 100]
RAIN_GE = [10, 25, 50]
SNOW_GE = [1, 2, 5, 10, 15, 25, 50]
SOG_GE = [1, 5, 10, 25, 50]
FROST_AT = [0, -2, -5]
DEW_GE = [14, 16, 18, 20, 22]
HX_GE = [25, 30, 35, 40]
YEAR_COMPLETE = 0.90
MIN_YEARS = 20


def ndays(y):
    return 366 if (y % 4 == 0 and (y % 100 or y % 400 == 0)) else 365


def daily_summary(series):
    """series: {YYYY-MM-DD: {tmax, tmin, precip, rain, snow, sog}} (None where missing)."""
    years = {}
    doy_sum = [0.0] * 366
    doy_n = [0] * 366
    by_year = defaultdict(list)
    for d, v in series.items():
        y = int(d[:4])
        if PERIOD[0] <= y <= PERIOD[1]:
            by_year[y].append((d, v))
    for y, rows in by_year.items():
        n = dict(tmin=0, tmax=0, both=0, prcp=0, rain=0, snow=0, sog=0)
        c = dict(tmin_le={str(k): 0 for k in TMIN_LE}, tmax_le0=0, ft={str(k): 0 for k in FT_LE},
                 tmax_ge={str(k): 0 for k in TMAX_GE}, prcp_ge={str(k): 0 for k in PRCP_GE},
                 rain_ge={str(k): 0 for k in RAIN_GE}, snow_ge={str(k): 0 for k in SNOW_GE}, sog_ge={str(k): 0 for k in SOG_GE})
        tot = dict(prcp=0.0, rain=0.0, snow=0.0)
        spring = {str(k): None for k in FROST_AT}
        fall = {str(k): None for k in FROST_AT}
        mon = defaultdict(lambda: [0.0, 0.0, 0])
        for d, v in sorted(rows):
            tx, tn = v.get('tmax'), v.get('tmin')
            doy = date.fromisoformat(d).timetuple().tm_yday
            if tn is not None:
                n['tmin'] += 1
                for k in TMIN_LE:
                    if tn <= k:
                        c['tmin_le'][str(k)] += 1
                for k in FROST_AT:
                    if tn <= k:
                        if d[5:] <= '07-31':
                            spring[str(k)] = doy
                        elif fall[str(k)] is None:
                            fall[str(k)] = doy
            if tx is not None:
                n['tmax'] += 1
                if tx <= 0:
                    c['tmax_le0'] += 1
                for k in TMAX_GE:
                    if tx >= k:
                        c['tmax_ge'][str(k)] += 1
            if tx is not None and tn is not None:
                n['both'] += 1
                for k in FT_LE:
                    if tx > 0 and tn <= k:
                        c['ft'][str(k)] += 1
                m = mon[int(d[5:7])]
                m[0] += tx; m[1] += tn; m[2] += 1
            for key, levels, cname in (('precip', PRCP_GE, 'prcp_ge'), ('rain', RAIN_GE, 'rain_ge'), ('snow', SNOW_GE, 'snow_ge'), ('sog', SOG_GE, 'sog_ge')):
                val = v.get(key)
                if val is None:
                    continue
                nk = {'precip': 'prcp'}.get(key, key)
                n[nk] += 1
                for k in levels:
                    if val >= k:
                        c[cname][str(k)] += 1
                if key in ('precip', 'rain', 'snow'):
                    tot[nk] += val
                if key == 'sog' and doy <= 366:
                    doy_sum[doy - 1] += val; doy_n[doy - 1] += 1
        years[str(y)] = dict(n=n, c=c, tot={k: round(v, 1) for k, v in tot.items()}, frost_spring=spring, frost_fall=fall,
                             mon={str(m): [round(a / k, 2), round(b / k, 2), k] for m, (a, b, k) in mon.items() if k})
    return dict(years=years, sog_doy=[round(doy_sum[i] / doy_n[i], 2) if doy_n[i] else None for i in range(366)])


def hourly_summary(daymap):
    """daymap: {YYYY-MM-DD: (hours_with_temp, max_humidex or None, max_dew_point at >= 20 C or None)}, May-September."""
    years = defaultdict(lambda: defaultdict(lambda: dict(valid=0, dew={str(k): 0 for k in DEW_GE}, hx={str(k): 0 for k in HX_GE})))
    for d, (hours, hx, td) in daymap.items():
        y, m = int(d[:4]), int(d[5:7])
        if not (PERIOD[0] <= y <= PERIOD[1]) or not (5 <= m <= 9) or hours < 20:
            continue
        e = years[str(y)][str(m)]
        e['valid'] += 1
        for k in DEW_GE:
            if td is not None and td >= k:
                e['dew'][str(k)] += 1
        for k in HX_GE:
            if hx is not None and hx >= k:
                e['hx'][str(k)] += 1
    return dict(years={y: dict(ms) for y, ms in years.items()})


# ------------------------------------------------------------------ derived values (Step 7e rules)
def _valid_years(s, field):
    return [y for y, e in s['years'].items() if e['n'][field] >= YEAR_COMPLETE * ndays(int(y))]


def _doy_md(doy):
    from datetime import timedelta
    return (date(2001, 1, 1) + timedelta(days=int(round(doy)) - 1)).strftime('%m-%d')


def derive_daily(s):
    """Values the flags and dates use, each with the number of years behind it (None if under 20 years)."""
    out = {}
    if not s or not s.get('years'):
        return out
    Y = s['years']
    yt = _valid_years(s, 'tmin')
    if len(yt) >= MIN_YEARS:
        out['frost_share'] = (round(100 * sum(1 for y in yt if Y[y]['c']['tmin_le']['0'] > 0) / len(yt), 1), len(yt))
        out['hard_freeze_share'] = (round(100 * sum(1 for y in yt if Y[y]['c']['tmin_le']['-2'] > 0) / len(yt), 1), len(yt))
        sp = [Y[y]['frost_spring']['0'] for y in yt if Y[y]['frost_spring']['0']]
        fa = [Y[y]['frost_fall']['0'] for y in yt if Y[y]['frost_fall']['0']]
        if sp:
            out['last_frost_50'] = (_doy_md(statistics.median(sp)), len(sp))
        if fa:
            out['first_frost_50'] = (_doy_md(statistics.median(fa)), len(fa))
    yb = _valid_years(s, 'both')
    if len(yb) >= MIN_YEARS:
        out['freeze_thaw_days'] = (round(statistics.mean(Y[y]['c']['ft']['0'] for y in yb), 1), len(yb))
        mx, mn = [], []
        for m in range(1, 13):
            vals = [Y[y]['mon'][str(m)] for y in yb if str(m) in Y[y]['mon'] and Y[y]['mon'][str(m)][2] >= 20]
            if len(vals) < MIN_YEARS:
                mx = None
                break
            mx.append(round(statistics.mean(v[0] for v in vals), 2))
            mn.append(round(statistics.mean((v[0] + v[1]) / 2 for v in vals), 2))
        if mx:
            out['monthly_max_c'] = (mx, len(yb))
            out['monthly_mean_c'] = (mn, len(yb))
    yx = _valid_years(s, 'tmax')
    if len(yx) >= MIN_YEARS:
        out['heat30_share'] = (round(100 * sum(1 for y in yx if Y[y]['c']['tmax_ge']['30'] > 0) / len(yx), 1), len(yx))
        out['heat30_days'] = (round(statistics.mean(Y[y]['c']['tmax_ge']['30'] for y in yx), 1), len(yx))
    yp = _valid_years(s, 'prcp')
    if len(yp) >= MIN_YEARS:
        out['rain25_days'] = (round(statistics.mean(Y[y]['c']['prcp_ge']['25'] for y in yp), 1), len(yp))
    ys = _valid_years(s, 'snow')
    if len(ys) >= MIN_YEARS:
        out['snowfall_cm'] = (round(statistics.mean(Y[y]['tot']['snow'] for y in ys), 1), len(ys))
        out['snow10_days'] = (round(statistics.mean(Y[y]['c']['snow_ge']['10'] for y in ys), 2), len(ys))
    yg = _valid_years(s, 'sog')
    if len(yg) >= MIN_YEARS:
        doy = s['sog_doy']
        peak = max([doy[i] or 0 for i in list(range(0, 90)) + list(range(334, 365))] or [0])
        melt = None
        if peak >= 1:
            above = [k for k in range(1, 182) if statistics.mean([(doy[j - 1] or 0) for j in range(k, min(k + 7, 182))]) >= 1]
            if above:
                melt = _doy_md(max(above) + 1)
        out['snowmelt'] = (melt, len(yg))
    return out


def derive_hourly(s):
    if not s or not s.get('years'):
        return {}
    good = [y for y, ms in s['years'].items() if sum(e['valid'] for e in ms.values()) >= YEAR_COMPLETE * 153]
    if len(good) < MIN_YEARS:
        return {}
    Y = s['years']
    dew = round(statistics.mean(sum(e['dew']['18'] for e in Y[y].values()) for y in good), 1)
    hx = round(statistics.mean(sum(e['hx']['30'] for e in Y[y].values()) for y in good), 1)
    dew_month = {m: round(statistics.mean(Y[y].get(str(m), {'dew': {'18': 0}})['dew']['18'] for y in good), 2) for m in range(5, 10)}
    return dict(dew18_days=(dew, len(good)), humidex30_days=(hx, len(good)), dew18_by_month=dew_month)
