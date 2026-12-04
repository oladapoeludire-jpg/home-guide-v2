# Climate build (pilot)

Python 3, standard library only.

```
python3 scripts/climate/build_pilot.py    # writes data/climate/pilot.json
python3 scripts/climate/report_step7b.py  # writes data/review/climate-step7b.md (report_step7.py wrote the Step 7 report)
```

- `common.py`: settings (period 1991–2020, matching limits, completeness rules, the 10 pilot places) and the download helper.
- `points.py`: postal point (FSA centroid / ZCTA internal point) and ground elevation.
- `eccc.py`: ECCC station list, daily and hourly observations (MSC GeoMet).
- `ncei.py`: NCEI normals, GHCN-Daily and Global Hourly observations.
- `build_pilot.py`: station matching per value, flags and dates.

Raw downloads are cached in `CLIMATE_RAW` (default `~/home-guide-climate-raw`), never in the repo. Every download is logged in `download_log.json` there; the build stops downloading once the total passes 300 MB (raised in Steps 7b and 7d), so we can ask before going further.
- `fema.py`: FEMA National Risk Index census tract lookup (FEMA's ArcGIS Online service).
- `nbc.py`: reads NBC 2020 Table C-2 (wind pressures) from the PDF saved in CLIMATE_RAW; needs pypdf once to make the cached extract.
- `report_step7c.py`: writes data/review/climate-step7c.md.
- `hazards_ca.py`: Canadian hurricane (HURDAT2), tornado (province rule from Get Prepared), wildfire (CNFDB) and drought (AAFC CDM) lookups.
- `report_step7d.py`: writes data/review/climate-step7d.md.
- `us_hazards.py`: US fallbacks for FEMA "No Rating" (Wildfire Risk to Communities, U.S. Drought Monitor).
- `report_step7e.py`: writes data/review/climate-step7e.md.
- `termites_trace.py`: traces the US termite bands from the Forest Service figure (Home and Garden Bulletin 64, 2006) into `data/climate/termite_bands.json`. Run once; needs pypdf and pillow.
- `full/fix_step10.py`: Step 10 overlay (Dapo, review of c7cdd66): Canada's hurricane flag needs 5 or more Atlantic storms of any status within 200 km, 1991–2020 (was 3). Writes the `step10` lookup. Run it after `fix_step9.py` on any rebuild.
- `full/fix_step9.py`: Step 9 overlay after the Step 8 fixes: frost groups, hot-place heating rule, season borrowing, US termite flag. Writes the `step9` lookup. Run: `python3 scripts/climate/full/fix_step9.py` (or `--out DIR` to check without touching data/climate).
