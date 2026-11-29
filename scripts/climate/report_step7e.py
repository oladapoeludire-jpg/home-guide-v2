"""Write data/review/climate-step7e.md from data/climate/pilot.json, compared with the Step 7d pilot (commit 994d07e)."""
import glob, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from common import REPO

P = json.loads((REPO / 'data/climate/pilot.json').read_text())
OLD = json.loads(subprocess.run(['git', '-C', str(REPO), 'show', '994d07e:data/climate/pilot.json'], capture_output=True, text=True, check=True).stdout)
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
A('# Step 7e: Province tornado rule, wildfire fix, US fallbacks\n')
A(f"Generated {P['generated']}. Pilot for the 10 test places. Output: `data/climate/pilot.json`. Compared with the Step 7d pilot (commit 994d07e). Downloads so far: {P['downloaded_mb']} MB of the 300 MB limit.\n")
A('## What was applied\n')
A('1. **Tornado (Canada), by province or territory.** Northern Tornadoes Project data removed from the build (non-commercial licence). Source: Get Prepared (Public Safety Canada), "Tornadoes – Get prepared" (https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/tornados/how-prepare.html), which says tornadoes have been recorded in every province and territory but are most common in southern Alberta, Saskatchewan, Manitoba, Ontario, Quebec and western New Brunswick. The Public Safety Canada tornado page from search results now returns "page not found", and no ECCC page on where tornadoes occur came up in search, so Get Prepared is the one source.')
A('   - **Flag applies (whole province):** Alberta, Saskatchewan, Manitoba, Ontario, Quebec, New Brunswick. The page names "southern" and "western" parts but draws no line, so the unclear northern and eastern parts default to applying.')
A('   - **Flag does not apply:** British Columbia, Nova Scotia, Prince Edward Island, Newfoundland and Labrador, Yukon, Northwest Territories, Nunavut. The page is clear that tornadoes are recorded there but not common.')
A('   - **Change in the 5 places:** Calgary yes (AB), Toronto yes (ON), Winnipeg yes (MB): no change. **Halifax and Vancouver change from yes to no.**')
A('2. **Wildfire (Canada).** A lower size limit does not help: NRCan\'s fire database has no wildfire of any size within 50 km of Calgary or Toronto in 1991–2020, so the gap is in agency reporting near those cities, not fire size. New rule: yes if a wildfire of 200 ha or more was recorded within 50 km; no if only smaller fires were recorded; **unknown (so the task shows) if no fire of any size was recorded**. Calgary and Toronto become unknown, so wildfire-defensible-space shows there. No change in the other 8 places from this rule.')
A('3. **Hurricane cut-off** accepted (Toronto stays yes).')
A('4. **US fallbacks for FEMA "No Rating":**')
A('   - **Drought:** U.S. Drought Monitor county statistics (weekly, 2000–2025). A week counts if D1 or worse covers at least half the county; the flag applies at 10% of weeks or more (the Canadian rule). Result: Phoenix 61%, Denver 30%, Minneapolis 23%, Houston 19%, Miami 14%, so all 5 are yes.')
A('   - **Wildfire:** Forest Service Wildfire Risk to Communities, Risk to Homes, read from the federal GeoPlatform image service listed on data.gov. The Forest Service\'s own server returned "forbidden". The image service holds reclassed values and publishes no class table. At all 5 downtown ZIP points it returns class 0, so I could not tell "no risk" from "not mapped". I kept those as **unknown** (task shows), matching your rule that unclear means the flag applies. A class of 1 or more would count as yes. The full build needs the class table, or the Forest Service rasters themselves (large state files), to settle downtown points.')
A('5. **AAFC drought mapping** accepted and recorded (pilot.json source note and `scripts/climate/hazards_ca.py`). How it was worked out: the Canadian Drought Monitor image service returns class numbers but no value table. Its legend lists, in order, D0 Abnormally dry, D1 Moderate, D2 Severe, D3 Extreme, D4 Exceptional and "Drought not analyzed". Sampled values ran from -1 to 5. Reading them as -1 = none, 0 to 4 = D0 to D4 and 5 = not analysed matches the legend order. It also matches known events: Calgary went 0, 1, 2, 3 from April to July 2021, peaking at D3 in July in the 2021 Prairie drought. Months marked 5, or with no value, are left out of the share.\n')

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

A('## What changed from the Step 7d table\n')
A('| Place | Flag | Step 7d | Step 7e | Why |')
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
A('- **US wildfire downtown:** needs the Wildfire Risk to Communities class table or rasters to resolve class 0.')
A('- **Canadian wildfire near Calgary and Toronto:** no agency fire records within 50 km; another source (provincial grass-fire records or NRCan land cover) would be needed to say yes or no.')
(REPO / 'data/review/climate-step7e.md').write_text('\n'.join(L) + '\n')
print('wrote climate-step7e.md')
print(hidden)
print(gaps)
