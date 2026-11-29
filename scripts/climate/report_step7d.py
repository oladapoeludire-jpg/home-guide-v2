"""Write data/review/climate-step7d.md from data/climate/pilot.json, compared with the Step 7c pilot (commit 43aec54)."""
import glob, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from common import REPO

P = json.loads((REPO / 'data/climate/pilot.json').read_text())
OLD = json.loads(subprocess.run(['git', '-C', str(REPO), 'show', '43aec54:data/climate/pilot.json'], capture_output=True, text=True, check=True).stdout)
TASKS = [t for f in sorted(glob.glob(str(REPO / 'data/tasks/*.json'))) for t in json.load(open(f))['tasks']]
PL, OPL = P['places'], OLD['places']
CITIES = list(PL)
WX = ['hard_freeze', 'heavy_snow', 'freeze_thaw', 'ice_dam_risk', 'heavy_rain', 'high_humidity', 'extreme_heat', 'high_wind', 'hurricane_prone', 'tornado_prone', 'hail_prone', 'wildfire_risk', 'drought']
DATES = ['last_frost', 'first_frost', 'heating_season_start', 'heating_season_end', 'cooling_season_start', 'cooling_season_end',
         'snowmelt', 'leaf_drop', 'humid_season_start', 'hail_season_start', 'hurricane_season_start', 'wildfire_season_start']
MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
METRIC = {'hard_freeze': 'hard_freeze_share', 'heavy_snow': 'snow10_days', 'freeze_thaw': 'freeze_thaw_days', 'heavy_rain': 'rain25_days',
          'high_humidity': 'dew18_days', 'extreme_heat': 'heat30_share'}


def md(v):
    m, d = v.split('-')
    return f'{MON[int(m)-1]} {int(d)}'


def fv(pl, c, k):
    v = pl[c]['flags'][k]['value']
    return 'unknown' if v == 'unknown' else ('yes' if v else 'no')


def val(c, k):
    return (PL[c]['values'].get(k) or {}).get('value')


def visible(reqs, flags):
    res = []
    for term in reqs:
        vals = [flags[f] for f in term.split('|')]
        res.append('shown' if any(v is True for v in vals) else ('unknown' if any(v == 'unknown' for v in vals) else 'hidden'))
    return 'hidden' if 'hidden' in res else ('shown (unknown)' if 'unknown' in res else 'shown')


L = []
A = L.append
A('# Step 7d: Canadian hazards and tornado cut-off\n')
A(f"Generated {P['generated']}. Pilot for the 10 test places. Output: `data/climate/pilot.json`. Compared with the Step 7c pilot (commit 43aec54). Downloads so far: {P['downloaded_mb']} MB of the 300 MB limit.\n")
A('## What was applied\n')
A('1. **Canadian hazards** (proposed cut-offs, applied to the 5 Canadian places):')
A('   - **Hurricane:** NOAA National Hurricane Center HURDAT2 Atlantic best tracks (the official Atlantic record; it covers storms reaching Canada; the Canadian Hurricane Centre publishes forecasts, not a historical track file that I could find). Rule: at least 3 storms with winds of 34 knots (tropical-storm force) or more, at any stage including post-tropical, whose centre passed within 200 km in 1991–2020. The 34-knot level is the tropical-storm wind threshold; 200 km and "3 in 30 years" are my proposal.')
A('   - **Tornado:** Northern Tornadoes Project (Western University, with ECCC) event summaries, which start in 2017. Rule: at least 1 tornado over land within 50 km. **Licence warning:** the NTP layer is CC BY-NC 4.0 (non-commercial). Using it in a paid guide needs NTP\'s permission; the older ECCC 1980–2009 database is, by NTP\'s account, out of date.')
A('   - **Wildfire:** NRCan Canadian National Fire Database (fire points, Open Government Licence per its metadata). Rule: at least 1 wildfire of 200 ha or more (the size NRCan uses for its large-fire set) within 50 km in 1991–2020; prescribed burns excluded. The database depends on what each agency reported.')
A('   - **Drought:** AAFC Canadian Drought Monitor (monthly since November 2002). Rule: D1 (moderate) drought or worse in at least 10% of analysed months. AAFC describes D1 as an event that occurs every 5–10 years. The service gives class numbers without a value table; I read -1 as none, 0–4 as D0–D4 and 5 as "not analysed", which matches the legend order and the 2021 Prairie drought (Calgary reached D3 in July 2021).')
A('2. **US tornado cut-off** lowered to FEMA NRI "Relatively Low" or higher. Change in the 10 places: **Miami** goes from no to yes (rating Relatively Low). Houston, Denver and Minneapolis were already yes; Phoenix (Very Low) stays no.')
A('3. **NBC wind cut-off** (0.55 kPa, 1-in-50) and 4. **dew-point rule** (10 days at 18 °C / 65 °F) are accepted; no change in values.\n')
A('## 5. Proposal: FEMA "No Rating" for wildfire and drought (not applied)\n')
A('All 5 US ZIP points sit in downtown census tracts that FEMA rates "No Rating" for wildfire and drought, so both flags are unknown there (and count as applying for safety tasks). I could not find FEMA\'s definition of "No Rating" on a page I could open, so I do not want to read it as "no risk".\n')
A('- **Wildfire:** when the tract says "No Rating" (or "Insufficient Data"), fall back to the USDA Forest Service Wildfire Risk to Communities "Risk to Homes" data (official, much finer than a tract), using the cut-off you choose for it. Reason: wildfire-defensible-space is a safety task, so a blank rating should not decide it, and Risk to Homes is the US source Step 6 already named for this flag. Until that is built, keep "unknown" (shown).')
A('- **Drought:** when the tract says "No Rating", use the U.S. Drought Monitor county history with the same rule as Canada (D1 or worse in at least 10% of weeks since 2000). Reason: it puts both countries on the same kind of measure, and drought only boosts tasks or gates drought-care (not a safety task), so a wrong default costs little.')
A('- **Everything else** ("Not Applicable") stays "no", as now.\n')

A('## Flags\n')
A('| Place | ' + ' | '.join(WX) + ' |')
A('|---|' + '---|' * len(WX))
for c in CITIES:
    A(f'| {c} | ' + ' | '.join(fv(PL, c, k) for k in WX) + ' |')
A('\nAll places: radon_zone yes, termite_zone no, flood_prone decided at intake.\n')

A('## Dates\n')
A('"*" = fallback (reason in pilot.json).\n')
A('| Place | ' + ' | '.join(d.replace('_season', '').replace('_', ' ') for d in DATES) + ' |')
A('|---|' + '---|' * len(DATES))
for c in CITIES:
    A(f'| {c} | ' + ' | '.join(md(PL[c]['dates'][d]['date']) + ('' if PL[c]['dates'][d]['how'].startswith(('calculated', 'fixed')) else '*') for d in DATES) + ' |')
A('')
lf = [(c, PL[c]['dates']['leaf_drop']['how']) for c in CITIES if 'cap' in PL[c]['dates']['leaf_drop']['how']]
A('**Leaf drop capped:** ' + ('; '.join(f'{c}: {h}' for c, h in lf) if lf else 'none') + '.\n')

A('## Values behind the flags\n')
A('| Place | ≤ −2 °C (% yrs) | 10 cm snow days | freeze-thaw days | 25 mm days | dew point 18 °C days | 30 °C (% yrs) | wind (NRI rating / NBC 1-in-50) |')
A('|---|---|---|---|---|---|---|---|')
for c in CITIES:
    nri = (PL[c]['values'].get('nri_tract') or {}).get('value') or {}
    cells = [str(val(c, METRIC[k])) if val(c, METRIC[k]) is not None else 'unknown' for k in ['hard_freeze', 'heavy_snow', 'freeze_thaw', 'heavy_rain', 'high_humidity', 'extreme_heat']]
    q = (PL[c]['values'].get('nbc_wind_q50') or {}).get('value')
    A(f"| {c} | " + ' | '.join(cells) + f" | {nri.get('SWND_RISKR') or (f'NBC q50 {q} kPa' if q is not None else 'unknown')} |")
A('')
A('Stations for each value are in pilot.json. Stations that changed since Step 7:\n')
for c in CITIES:
    new = []
    for k, v in PL[c]['values'].items():
        st = (v or {}).get('station')
        ost = ((OPL[c]['values'].get(k) or {}).get('station') or {})
        if st and st.get('id') != ost.get('id'):
            new.append(f"{k}: {st['name']} ({st['id']}, {st['dist_km']} km, {st['delev_m']:+} m)")
    if new:
        A(f'- **{c}**: ' + '; '.join(new))
A('')

A('## What changed from the Step 7c table\n')
A('| Place | Flag | Step 7c | Step 7d | Why |')
A('|---|---|---|---|---|')
for c in CITIES:
    for k in WX:
        a, b = fv(OPL, c, k), fv(PL, c, k)
        if a != b:
            if k == 'high_wind':
                why = PL[c]['flags'][k]['basis']
            elif k in ('hurricane_prone', 'tornado_prone', 'hail_prone', 'wildfire_risk', 'drought'):
                why = PL[c]['flags'][k]['basis'] + (' (cut-off lowered to Relatively Low)' if k == 'tornado_prone' and PL[c]['country'] == 'US' else '')
            elif k == 'high_humidity':
                why = f"dew point measure: {val(c, 'dew18_days')} days at 18 °C or more"
            elif a == 'unknown':
                why = 'value now found'
            elif k == 'ice_dam_risk':
                why = 'follows heavy_snow and freeze_thaw'
            else:
                why = 'new cut-off (3b)'
            A(f'| {c} | {k} | {a} | {b} | {why} |')
A('')

A('## Safety tasks each place still hides\n')
A('Unknown counts as applying. Only tasks with `climate_requires` can be hidden.\n')
gated = sorted([t for t in TASKS if t.get('safety') and t.get('climate_requires')], key=lambda t: t['id'])
A('| Task | requires | ' + ' | '.join(CITIES) + ' |')
A('|---|---|' + '---|' * len(CITIES))
hidden = {c: [] for c in CITIES}
for t in gated:
    row = []
    for c in CITIES:
        v = visible(t['climate_requires'], {k: x['value'] for k, x in PL[c]['flags'].items()})
        row.append(v)
        if v == 'hidden':
            hidden[c].append(t['id'])
    A(f"| {t['id']} | {' and '.join(t['climate_requires'])} | " + ' | '.join(row) + ' |')
A('')
for c in CITIES:
    A(f"- **{c}**: {', '.join(hidden[c]) or 'none'}")
A('')

A('## Still open\n')
gaps = [(c, k) for c in CITIES for k in WX if fv(PL, c, k) == 'unknown']
A('- **Unknown flags left:** ' + ('; '.join(f'{c} {k}' for c, k in gaps) if gaps else 'none') + '. Each counts as applying for safety tasks.')
A('- **NTP licence:** the Canadian tornado result uses non-commercial data; needs NTP\'s permission before launch.')
A('- **Canadian Hurricane Centre:** no historical track product found; HURDAT2 used instead.')
(REPO / 'data/review/climate-step7d.md').write_text('\n'.join(L) + '\n')
print('wrote climate-step7d.md')
print(hidden)
print(gaps)
