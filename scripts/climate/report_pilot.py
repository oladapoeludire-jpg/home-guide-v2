"""Write data/review/climate-step7.md from data/climate/pilot.json, the Step 6 report and the task files."""
import glob, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from common import REPO

P = json.loads((REPO / 'data/climate/pilot.json').read_text())
S6 = json.loads((REPO / 'data/review/climate-step6.json').read_text())['ten_places']
TASKS = [t for f in sorted(glob.glob(str(REPO / 'data/tasks/*.json'))) for t in json.load(open(f))['tasks']]
PL = P['places']
CITIES = list(PL)
WX = ['hard_freeze', 'heavy_snow', 'freeze_thaw', 'ice_dam_risk', 'heavy_rain', 'high_humidity', 'extreme_heat', 'high_wind']
OTHER = ['flood_prone', 'radon_zone', 'termite_zone', 'hail_prone', 'hurricane_prone', 'tornado_prone', 'drought', 'wildfire_risk']
DATES = ['last_frost', 'first_frost', 'heating_season_start', 'heating_season_end', 'cooling_season_start', 'cooling_season_end',
         'snowmelt', 'leaf_drop', 'humid_season_start', 'hail_season_start', 'hurricane_season_start', 'wildfire_season_start']
MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
AFTER_EVENT_CHANGED = {'heating-vents-after-snow': ['heavy_snow'], 'pipe-freeze-warning': ['hard_freeze'], 'after-heavy-snow-roof': ['heavy_snow'],
                       'wind-warning-actions': ['high_wind|hurricane_prone|tornado_prone'], 'after-flood': ['flood_prone|heavy_rain'],
                       'wildfire-smoke-actions': ['wildfire_risk']}


def md(v):
    if not v:
        return '—'
    m, d = v.split('-')
    return f'{MON[int(m)-1]} {int(d)}'


def fv(city, k):
    v = PL[city]['flags'][k]['value']
    return 'unknown' if v == 'unknown' else ('yes' if v else 'no')


def val(city, k):
    return (PL[city]['values'].get(k) or {}).get('value')


def visible(city, reqs, flags):
    """shown / hidden / shown (unknown) for a task's climate_requires, unknown counts as applying."""
    res = []
    for term in reqs:
        vals = [flags[f] for f in term.split('|')]
        if any(v is True for v in vals):
            res.append('shown')
        elif any(v == 'unknown' for v in vals):
            res.append('unknown')
        else:
            res.append('hidden')
    if 'hidden' in res:
        return 'hidden'
    return 'shown (unknown)' if 'unknown' in res else 'shown'


L = []
A = L.append
A('# Step 7: Climate decisions and pilot table\n')
A(f"Generated {P['generated']}. Pilot for the 10 test places only. Output: `data/climate/pilot.json` (every date, every flag, the station and source behind each value). "
  'Scripts: `scripts/climate/`. Raw downloads are kept outside the repo.\n')

A('## Decisions applied\n')
A('1. **Canada from ECCC daily data, 1991–2020.** Frost dates, hard-freeze share, freeze-thaw days, 30 °C days, 25 mm days, snowfall and snow depth are calculated from ECCC daily observations; humidex days from ECCC hourly observations. US values come from NCEI 1991–2020 normals, with GHCN-Daily for 30 °C days and snow depth and NCEI hourly data for humidex. Method below.')
A('2. **hard_freeze:** −2 °C (28 °F) or colder in at least half of years.')
A('3a. **After-event safety tasks:** `climate_requires` removed from these six tasks (they fire on a weather alert, so they stay in every guide):\n')
for k, v in AFTER_EVENT_CHANGED.items():
    A(f'   - {k}: was `{v[0]}`, now none')
A('\n   No extreme-heat after-event task exists; extreme-heat-prep is a seasonal task (timed before the cooling season), so it is in 3b instead. well-test-after-flood and outage-generator-safety are after-event safety tasks that already had no `climate_requires`.')
A('3b. Proposals only: see below.')
A('4. **high_wind:** switched to official maps, but neither could be read from this computer (see Blocked). high_wind is "unknown" in all 10 places; it now only boosts tasks, so nothing is hidden.')
A('5. **Fallback dates** applied: last frost 1 March, first frost 1 December, heating 1 November to 1 March, cooling 1 April to 1 November, leaf drop 1 December, hail and wildfire seasons 1 May.')
A('6. **Cooling season:** a hot place is one where every month\'s normal maximum is 15 °C (59 °F) or more. There the season starts when the normal maximum reaches 29 °C (84 °F) and ends when it falls back below it; elsewhere the threshold stays 20 °C (68 °F). Before and after below.')
A('7. **Station matching:** nearest station within 50 km and 150 m of elevation, widening to 100 km and 300 m. Each value is matched on its own, so a missing value comes from the nearest station that has it; the station is recorded per value.')
A('8. **Flooding:** flood question added to the Stage 1 intake spec (`docs/intake-stage1.md`, screen 7b). `flood_prone` shows as "unknown" here because the buyer\'s answer decides it.')
A('9. **radon_zone:** applies everywhere. 10. **termite_zone:** off everywhere. 11. **Unknown:** counts as applying for any flag a safety task depends on (used in the hidden-tasks table).\n')

A('## Pilot table: flags\n')
A('| Place | ' + ' | '.join(WX) + ' |')
A('|---|' + '---|' * len(WX))
for c in CITIES:
    A(f'| {c} | ' + ' | '.join(fv(c, k) for k in WX) + ' |')
A('\nIn all 10 places: radon_zone yes, termite_zone no, flood_prone decided at intake; hail_prone, hurricane_prone, tornado_prone, drought and wildfire_risk unknown (not built in the pilot; no cut-offs decided yet).\n')

A('## Pilot table: dates\n')
A('"*" = fallback date or fallback anchor (see `pilot.json` for the reason).\n')
A('| Place | ' + ' | '.join(d.replace('_season', '').replace('_', ' ') for d in DATES) + ' |')
A('|---|' + '---|' * len(DATES))
for c in CITIES:
    row = []
    for d in DATES:
        x = PL[c]['dates'][d]
        row.append(md(x['date']) + ('' if x['how'].startswith('calculated') or x['how'].startswith('fixed') else '*'))
    A(f'| {c} | ' + ' | '.join(row) + ' |')
A('')

A('## Values and stations\n')
KEYS = [('hard_freeze_share', '% of years ≤ −2 °C'), ('frost_share', '% of years with frost'), ('snowfall_cm', 'snowfall cm/yr'),
        ('snow10_days', 'days ≥ 10 cm snow'), ('freeze_thaw_days', 'freeze-thaw days'), ('rain25_days', 'days ≥ 25 mm'),
        ('humidex30_days', 'days humidex ≥ 30'), ('heat30_days', 'days ≥ 30 °C'), ('heat30_share', '% of years with a 30 °C day')]
for c in CITIES:
    r = PL[c]
    A(f"**{c}** ({r['postal']}; point {r['point']['lat']:.3f}, {r['point']['lon']:.3f}, {r['point']['elev_m']} m)")
    seen = {}
    for k, label in KEYS:
        v = r['values'].get(k) or {}
        st = v.get('station')
        if st:
            sid = st['id']
            seen.setdefault(sid, st)
            A(f"- {label}: {v['value']}" + (f" ({v['years']} years)" if v.get('years') else '') + f" — {st['name']} ({sid})")
        else:
            A(f"- {label}: unknown — {v.get('note', 'not available')}")
    A('- Stations: ' + '; '.join(f"{s['name']} ({i}), {s['dist_km']} km, {s['delev_m']:+} m" + (f", joined with {', '.join(s['joined_climate_ids'][1:])}" if len(s.get('joined_climate_ids') or []) > 1 else '') for i, s in seen.items()))
    A('')

A('## What changed from the Step 6 table, and why\n')
A('| Place | Flag | Step 6 | Step 7 | Why |')
A('|---|---|---|---|---|')
s6map = {'yes': True, 'no': False}
for c in CITIES:
    for k in WX:
        a = S6[c][k]['applies']
        a = 'unknown' if a is None else ('yes' if a else 'no')
        b = fv(c, k)
        if a != b:
            why = []
            if k == 'high_wind':
                why.append('switched to official maps (decision 4), which could not be read here')
            elif b == 'unknown':
                v = (PL[c]['values'].get({'heavy_snow': 'snowfall_cm', 'ice_dam_risk': 'snowfall_cm', 'high_humidity': 'humidex30_days', 'extreme_heat': 'heat30_days'}.get(k, k)) or {})
                why.append(v.get('note', 'value not available'))
            elif a == 'unknown':
                why.append('filled from the nearest station that has the value (decision 7)')
            else:
                why.append('new station (downtown postal point instead of the airport) and 1991–2020 daily data' if c in ('Toronto', 'Halifax', 'Vancouver', 'Winnipeg', 'Calgary')
                           else 'new station nearer the ZIP point')
            A(f'| {c} | {k} | {a} | {b} | {"; ".join(why)} |')
A('')
A('Main reasons overall: (1) each place now uses a downtown postal prefix or ZIP point and the nearest station within the limits, not the airport; for example Toronto now uses the downtown TORONTO station (58 freeze-thaw days, below the 60-day line) instead of Pearson (84); (2) Canada moved from 1981–2010 normals to 1991–2020 daily data; (3) high_wind moved to official maps; (4) some values were not found at the stations tried within the limits, which Step 6 did not test.\n')

A('### Cooling season, before and after (decision 6)\n')
A('| Place | Hot place? | Before (20 °C) | After |')
A('|---|---|---|---|')
for c in CITIES:
    r = PL[c]
    b = r.get('cooling_before', {})
    bs = f"{md(b.get('start')) if b.get('start') else '1 Apr (fallback)'} to {md(b.get('end')) if b.get('end') else '1 Nov (fallback)'}"
    a = f"{md(r['dates']['cooling_season_start']['date'])} to {md(r['dates']['cooling_season_end']['date'])}"
    A(f"| {c} | {'yes (29 °C)' if r.get('cooling_threshold_c') == 29 else 'no (20 °C)'} | {bs} | {a} |")
A('\nNo official start threshold exists; 29 °C is my proposal (a hot-season level well above the 20 °C rule) and is now applied as you asked.\n')

# ---- 3b proposals
PROP = [
    dict(task='heating-vents-clear', flag='heavy_snow', current='≥ 100 cm snowfall a year',
         proposed='At least one snowfall of 10 cm (4 in) or more every two years on average (≥ 0.5 days a year).',
         basis='NWS Charleston, WV issues a Winter Storm Warning at 4–6 in of snow (the lower end, 4 in ≈ 10 cm, is enough to block a low side-wall vent). ECCC no longer publishes numeric snowfall criteria.',
         metric='snow10_days', test=lambda v: v >= 0.5),
    dict(task='garage-floor-care', flag='freeze_thaw (with heavy_snow)', current='≥ 60 freeze-thaw days a year',
         proposed='At least 10 freeze-thaw days a year. Also worth considering: move its carbon-monoxide line ("never run an engine in a closed garage") into a task every home with an attached garage gets, since that hazard has nothing to do with climate.',
         basis='No official freeze-thaw threshold found. 10 days keeps the salt-and-crack task wherever freezing nights happen regularly.', metric='freeze_thaw_days', test=lambda v: v >= 10),
    dict(task='extreme-heat-prep', flag='extreme_heat', current='≥ 10 days a year at 30 °C',
         proposed='A day of 30 °C (86 °F) or more in at least 1 year in 10.',
         basis='Heat warning criteria are set region by region in both countries, so there is no single official number to use. Heat illness can happen in any place that sees a hot spell at all, including places that rarely do (the 2021 heat in British Columbia).',
         metric='heat30_share', test=lambda v: v >= 10),
    dict(task='humid-season-humidity-check', flag='high_humidity (OR heavy_rain)', current='≥ 20 days a year with humidex 30+',
         proposed='At least 5 days a year with humidex 30 or more.',
         basis='ECCC\'s humidex scale starts "some discomfort" at 30. Indoor moisture problems are not limited to the most humid places; 5 days keeps the check wherever humid spells happen every summer.',
         metric='humidex30_days', test=lambda v: v >= 5),
    dict(task='hurricane-season-prep', flag='hurricane_prone', current='no cut-off yet (unknown, so shown)',
         proposed='Applies where the centre of any Atlantic tropical storm, hurricane or post-tropical storm passed within 200 km in 1991–2020 (NOAA HURDAT2 tracks, which cover Atlantic Canada too).',
         basis='No official "hurricane-prone" area that I opened; US building codes define hurricane-prone regions, but I have not opened them. Not calculated in the pilot.', metric=None),
    dict(task='tornado-shelter-plan', flag='tornado_prone', current='no cut-off yet (unknown, so shown)',
         proposed='Applies where at least one tornado was recorded within 50 km in 1991–2020 (NOAA SPC reports; Northern Tornadoes Project data in Canada).',
         basis='No official threshold found. Not calculated in the pilot.', metric=None),
    dict(task='wildfire-defensible-space', flag='wildfire_risk', current='no cut-off yet (unknown, so shown)',
         proposed='US: any Wildfire Risk to Communities "Risk to Homes" class above the lowest. Canada: a CWFIS wildland-urban interface or fire-weather measure, once a product is confirmed.',
         basis='Not calculated in the pilot.', metric=None),
    dict(task='flood-season-prep', flag='flood_prone', current='intake question (decision 8)', proposed='No cut-off needed: the buyer\'s answer decides; "not sure" counts as yes.',
         basis='Decision 8.', metric=None),
]
A('## 3b. Proposed lower cut-offs for safety tasks still gated by climate (report only, not applied)\n')
for p in PROP:
    A(f"**{p['task']}** (flag: {p['flag']})  ")
    A(f"Current: {p['current']}. Proposed: {p['proposed']}  ")
    A(f"Basis: {p['basis']}")
    if p['metric']:
        res = []
        for c in CITIES:
            v = val(c, p['metric'])
            res.append(f"{c} {'unknown' if v is None else ('yes' if p['test'](v) else 'no')} ({'—' if v is None else v})")
        A('Result in the 10 places: ' + '; '.join(res))
    A('')

# ---- still hidden
A('## Safety tasks each place still hides (current cut-offs, after 3a)\n')
A('Unknown counts as applying (decision 11). Only tasks with `climate_requires` can be hidden.\n')
gated = [t for t in TASKS if t.get('safety') and t.get('climate_requires')]
A('| Task | requires | ' + ' | '.join(CITIES) + ' |')
A('|---|---|' + '---|' * len(CITIES))
hidden_by_city = {c: [] for c in CITIES}
for t in sorted(gated, key=lambda t: t['id']):
    row = []
    for c in CITIES:
        flags = {k: v['value'] for k, v in PL[c]['flags'].items()}
        v = visible(c, t['climate_requires'], flags)
        row.append(v)
        if v == 'hidden':
            hidden_by_city[c].append(t['id'])
    A(f"| {t['id']} | {' and '.join(t['climate_requires'])} | " + ' | '.join(row) + ' |')
A('')
for c in CITIES:
    A(f"- **{c}**: {', '.join(hidden_by_city[c]) if hidden_by_city[c] else 'none'}")
A('')
A('With the 3b proposals applied, the hidden list would shrink to: ' + '; '.join(
    f"{c}: " + (', '.join(x for x in hidden_by_city[c] if not any(p['task'] == x and p['metric'] and val(c, p['metric']) is not None and p['test'](val(c, p['metric'])) for p in PROP)) or 'none')
    for c in CITIES) + '. (garage-floor-care also passes in a place if heavy_snow applies.)\n')

A('## Method\n')
A('- **Postal point:** Canada, area centroid of the 2021 Census FSA polygon (Statistics Canada boundary service); US, ZCTA internal point (Census 2024 Gazetteer). The full build should population-weight the FSA point.')
A('- **Point elevation:** NRCan Elevation API (CDEM) in Canada, USGS Elevation Point Query Service in the US.')
A('- **Candidate stations:** Canada, ECCC climate stations (station list from MSC GeoMet) with daily data overlapping 1991–2020; for humidex, stations with hourly data. US, NCEI 1991–2020 normals stations (normals and GHCN-Daily) and Global Hourly stations (humidex). Stations within 3 km and 30 m of each other are joined into one series (replacement stations at the same site), the chosen station first.')
A('- **Completeness:** a year counts for a value if at least 90% of its days have data (for humidex, 90% of May–September days with at least 20 hourly readings); a value needs at least 20 such years in 1991–2020, otherwise the next station is tried.')
A('- **Canadian calculations (daily data):** frost dates are the median of each year\'s last spring and first fall day with a minimum of 0 °C or lower; frost share and hard-freeze share are the percentage of years with at least one day ≤ 0 °C and ≤ −2 °C; freeze-thaw days have max > 0 °C and min ≤ 0 °C; snowmelt is the spring day the average snow depth drops below 1 cm; monthly means use (max + min) / 2.')
A('- **US calculations:** NCEI normals fields ANN-TMIN-PRBLST-T32FP50, ANN-TMIN-PRBFST-T32FP50, ANN-TMIN-PRBOCC-LSTH032, ANN-TMIN-PRBOCC-LSTH028, ANN-TMIN-AVGNDS-LSTH032 minus ANN-TMAX-AVGNDS-LSTH032, ANN-PRCP-AVGNDS-GE100HI, ANN-SNOW-NORMAL, ANN-SNOW-AVGNDS-GE040TI, MLY-TAVG-NORMAL, MLY-TMAX-NORMAL; GHCN-Daily for days ≥ 30 °C and snow depth; humidex from Global Hourly temperature and dew point with the ECCC humidex formula.')
A('- **Season dates:** monthly means placed mid-month and interpolated, as in Step 6.')
A('- **Difference to note:** NCEI frost dates are NCEI\'s 50% probability dates; the Canadian ones are medians of yearly dates. These should be close but are not the same method.\n')

A('## Blocked or incomplete\n')
A(f"- **Download cap:** the build stopped downloading at {P['downloaded_mb']} MB (it checks the total before each file, so the last file took it past 100 MB). Humidex for the 5 US places was not downloaded, and snowfall, snow depth and Houston\'s 30 °C days were not found within the first stations tried. Finishing needs about 60–70 MB more (US hourly data is about 11 MB a place).")
A('- **NBC wind loads (Canada):** the free NBC 2020 PDF on publications.gc.ca sits behind an "archived" notice that a script can\'t pass, and the NRC pages show a security check. I did not try to get around either.')
A("- **FEMA National Risk Index (US):** hazards.fema.gov resets the connection from this computer (also in the in-app browser), and the data.gov record links only to that site.")
A('- **Snowfall in Canada:** many ECCC stations served by GeoMet stopped reporting daily snowfall, so Halifax, Toronto and Winnipeg have no station within the limits with 20 complete years among those tried. heavy_snow and ice_dam_risk are unknown there (shown for safety).')
A('- **Not built:** hail, hurricane, tornado, drought and wildfire flags (no cut-offs decided).')
A('- **Odd result to review:** Houston\'s leaf_drop lands on 15 January (first frost 25 December + 21 days). The old-project rule may need a cap for warm places.\n')
(REPO / 'data/review/climate-step7.md').write_text('\n'.join(L) + '\n')
print('wrote climate-step7.md', len(L), 'lines')
print({c: hidden_by_city[c] for c in CITIES})
