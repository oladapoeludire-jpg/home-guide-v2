"""Write data/review/climate-step7b.md from data/climate/pilot.json, compared with the Step 7 pilot (commit b7bcc4b)."""
import glob, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from common import REPO

P = json.loads((REPO / 'data/climate/pilot.json').read_text())
OLD = json.loads(subprocess.run(['git', '-C', str(REPO), 'show', 'b7bcc4b:data/climate/pilot.json'], capture_output=True, text=True, check=True).stdout)
TASKS = [t for f in sorted(glob.glob(str(REPO / 'data/tasks/*.json'))) for t in json.load(open(f))['tasks']]
PL, OPL = P['places'], OLD['places']
CITIES = list(PL)
WX = ['hard_freeze', 'heavy_snow', 'freeze_thaw', 'ice_dam_risk', 'heavy_rain', 'high_humidity', 'extreme_heat', 'high_wind']
DATES = ['last_frost', 'first_frost', 'heating_season_start', 'heating_season_end', 'cooling_season_start', 'cooling_season_end',
         'snowmelt', 'leaf_drop', 'humid_season_start', 'hail_season_start', 'hurricane_season_start', 'wildfire_season_start']
MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
METRIC = {'hard_freeze': 'hard_freeze_share', 'heavy_snow': 'snow10_days', 'freeze_thaw': 'freeze_thaw_days', 'heavy_rain': 'rain25_days',
          'high_humidity': 'humidex30_days', 'extreme_heat': 'heat30_share'}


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
A('# Step 7b: Apply cut-offs and fill gaps\n')
A(f"Generated {P['generated']}. Pilot for the 10 test places. Output: `data/climate/pilot.json`. Compared with the Step 7 pilot (commit b7bcc4b).\n")
A('## What was applied\n')
A(f"1. **Downloads:** cap raised to 200 MB. Total downloaded for the climate work so far: {P['downloaded_mb']} MB (raw files outside the repo). Added: US humidex, more Canadian snowfall candidates (up to 30 stations) and more GHCN-Daily candidates (up to 15).")
A('2. **FEMA National Risk Index:** read from FEMA\'s own ArcGIS Online organisation (the one behind fema.maps.arcgis.com, linked from FEMA\'s Geospatial Resource Center page https://gis-fema.hub.arcgis.com/pages/indices-and-tools). Layer `National_Risk_Index_Census_Tracts`, version "December 2025". US high_wind now uses its strong-wind risk rating for the census tract at the ZIP point. The cut-off "Relatively Moderate or higher" is my choice and needs your review.')
A('3. **3b cut-offs applied:** heavy_snow = a 10 cm (4 in) snowfall at least every two years on average (≥ 0.5 days a year); freeze_thaw ≥ 10 days a year; extreme_heat = a 30 °C (86 °F) day in at least 1 year in 10; high_humidity ≥ 5 humidex-30 days a year. The carbon monoxide line moved from garage-floor-care to garage-door-tuneup (twice a year, every home with an attached garage), with its 5 sources.')
A('4. **Leaf drop:** capped at 15 December. Where first frost + 21 days lands later, the fallback 1 December is used (listed below).')
A('5. Rebuilt the pilot table and the hidden-tasks list (below).\n')

A('### Task changes\n')
A('- **garage-door-tuneup:** new how step "Never run a car or fuel-powered equipment inside the garage, even with the door open." and short line "Never run engines in the garage, even with the door open." Sources moved: Health Canada, Government of Ontario, CDC, CPSC, EPA (now pointing at how[4] and how_short[2]).')
A('- **garage-floor-care:** that line removed; short line now "Fill cracks and check the floor drain." It has no safety content left, so I set `safety` to false and it now has no verified sources (the 5 were all about carbon monoxide). Say if you\'d rather keep it marked safety.\n')

A('## Flags\n')
A('| Place | ' + ' | '.join(WX) + ' |')
A('|---|' + '---|' * len(WX))
for c in CITIES:
    A(f'| {c} | ' + ' | '.join(fv(PL, c, k) for k in WX) + ' |')
A('\nAll places: radon_zone yes, termite_zone no, flood_prone decided at intake; hail, hurricane, tornado, drought and wildfire unknown (no cut-offs decided). FEMA NRI ratings for those hazards are recorded in pilot.json for the US places, for later.\n')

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
A('| Place | ≤ −2 °C (% yrs) | 10 cm snow days | freeze-thaw days | 25 mm days | humidex-30 days | 30 °C (% yrs) | NRI strong wind |')
A('|---|---|---|---|---|---|---|---|')
for c in CITIES:
    nri = (PL[c]['values'].get('nri_tract') or {}).get('value') or {}
    cells = [str(val(c, METRIC[k])) if val(c, METRIC[k]) is not None else 'unknown' for k in ['hard_freeze', 'heavy_snow', 'freeze_thaw', 'heavy_rain', 'high_humidity', 'extreme_heat']]
    A(f"| {c} | " + ' | '.join(cells) + f" | {nri.get('SWND_RISKR', 'n/a (Canada)')} |")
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
            elif a == 'unknown':
                why = 'value now found (more downloads, more stations tried)'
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
A('\ngarage-floor-care is no longer a safety task, so it is not in this list.\n')

A('## Still open\n')
gaps = [(c, k) for c in CITIES for k in WX if fv(PL, c, k) == 'unknown']
A('- **Unknown flags left:** ' + ('; '.join(f'{c} {k}' for c, k in gaps) if gaps else 'none') + '.')
A('- **NBC wind loads (Canada):** still blocked (publications.gc.ca archive notice). high_wind is unknown in the 5 Canadian places; it only boosts tasks.')
A('- **high_wind cut-off (US):** "Relatively Moderate or higher" on FEMA NRI strong wind is my proposal.')
(REPO / 'data/review/climate-step7b.md').write_text('\n'.join(L) + '\n')
print('wrote climate-step7b.md')
print(hidden)
print(gaps)
