"""Write data/review/climate-step7c.md from data/climate/pilot.json, compared with the Step 7b pilot (commit a7aef20)."""
import glob, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from common import REPO

P = json.loads((REPO / 'data/climate/pilot.json').read_text())
OLD = json.loads(subprocess.run(['git', '-C', str(REPO), 'show', 'a7aef20:data/climate/pilot.json'], capture_output=True, text=True, check=True).stdout)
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
A('# Step 7c: Humidity, hazards and vent fix (plus NBC wind)\n')
A(f"Generated {P['generated']}. Pilot for the 10 test places. Output: `data/climate/pilot.json`. Compared with the Step 7b pilot (commit a7aef20).\n")
A('## What was applied\n')
A('1. **heating-vents-clear:** `climate_requires` removed (was `heavy_snow`). It keeps its condition `fuel_burning_heat`, so every home with fuel-burning heat gets it; snow events stay covered by heating-vents-after-snow.')
A('2. **FEMA strong-wind cut-off** accepted (Relatively Moderate or higher). Hurricane check: Miami **yes** (NRI hurricane rating Relatively Moderate) and Houston **yes** (Very High).')
A('3. **garage-floor-care** stays `safety: false`.')
A('4. **high_humidity** now uses dew point: at least 10 days a year (May to September) when the dew point reaches 18 °C (65 °F). NWS La Crosse (https://www.weather.gov/arx/heat_index) lists summer comfort levels: 55 °F or less "dry and comfortable", 55 to 65 °F "becoming sticky with muggy evenings", 65 °F or more "lots of moisture in the air, becoming oppressive". The 65 °F level is official; the 10-day count is my proposal. US dew points come from NCEI hourly data; Canadian ones are worked back from ECCC hourly humidex (ECCC reports humidex when it is 20 °C or warmer and humidex is 25 or more, which covers every hour with a dew point of 18 °C at 20 °C or warmer). Both countries count only hours at 20 °C or warmer, so the two match. humid-season-humidity-check had its `climate_requires` removed, so it shows everywhere.')
A('5. **Hazard flags**, from official sources where I could reach them (rules in pilot.json):')
A('   - US: FEMA National Risk Index census-tract risk ratings (December 2025) for hurricane, tornado, hail, wildfire and drought, with the same cut-off as wind (Relatively Moderate or higher = yes; Relatively Low, Very Low or Not Applicable = no; No Rating or Insufficient Data = unknown).')
A('   - Canada hail: ECCC 1981–2010 climate normals "Days with hail" (the only period with this element), at least 1 day a year = yes; nearest normals station within the matching limits.')
A('   - Canada hurricane, tornado, wildfire and drought: unknown. Missing: NOAA HURDAT2 tracks (6.8 MB) and the Northern Tornadoes Project and AAFC drought files would go past the 200 MB download limit (198.3 MB used); for wildfire there is still no confirmed CWFIS product for exposure near homes.')
A('6. **Canadian wind (your NBC PDF):** Table C-2 is in Volume 1 (Division B, Appendix C, PDF pages 649–677), with 1-in-10 and 1-in-50 hourly wind pressures. I read 477 of its locations (pages whose layout the reader could not line up were skipped, not guessed). Proposed cut-off: **1-in-50 hourly wind pressure of 0.55 kPa or more.** That is where NBC Part 9 (houses) first tightens a rule: Article 9.6.1.3 sets the window glass tables by pressure (below 0.55, below 0.75, below 1.00 kPa). Part 9 then requires roof uplift connectors at 0.8 kPa or more (Article 9.23.3.4) and Part 4 design at 1.2 kPa. The pilot uses each city\'s own named Table C-2 location, because the table gives names, not coordinates. Results: Halifax 0.58 yes; Calgary 0.48, Vancouver (City Hall) 0.45, Winnipeg 0.45 and Toronto (City Hall) 0.44 no. At 0.8 kPa none of the five would apply.\n')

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

A('## What changed from the Step 7 table\n')
A('| Place | Flag | Step 7 | Step 7b | Why |')
A('|---|---|---|---|---|')
for c in CITIES:
    for k in WX:
        a, b = fv(OPL, c, k), fv(PL, c, k)
        if a != b:
            if k == 'high_wind':
                why = PL[c]['flags'][k]['basis']
            elif k in ('hurricane_prone', 'tornado_prone', 'hail_prone', 'wildfire_risk', 'drought'):
                why = PL[c]['flags'][k]['basis']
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
A('- **Canadian hazards** need more downloads (about 7 MB for hurricane tracks, plus tornado and drought files of unchecked size) beyond the 200 MB limit.')
A('- **NBC table:** 477 of its locations read; the full build will need coordinates for each Table C-2 location (not in the table) to match postal codes.')
(REPO / 'data/review/climate-step7c.md').write_text('\n'.join(L) + '\n')
print('wrote climate-step7c.md')
print(hidden)
print(gaps)
