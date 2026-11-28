# Climate build (pilot)

Python 3, standard library only.

```
python3 scripts/climate/build_pilot.py    # writes data/climate/pilot.json
python3 scripts/climate/report_pilot.py   # writes data/review/climate-step7.md
```

- `common.py`: settings (period 1991–2020, matching limits, completeness rules, the 10 pilot places) and the download helper.
- `points.py`: postal point (FSA centroid / ZCTA internal point) and ground elevation.
- `eccc.py`: ECCC station list, daily and hourly observations (MSC GeoMet).
- `ncei.py`: NCEI normals, GHCN-Daily and Global Hourly observations.
- `build_pilot.py`: station matching per value, flags and dates.

Raw downloads are cached in `CLIMATE_RAW` (default `~/home-guide-climate-raw`), never in the repo. Every download is logged in `download_log.json` there; the build stops downloading once the total passes 100 MB, so we can ask before going further.
