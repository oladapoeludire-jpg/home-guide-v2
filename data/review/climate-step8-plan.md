# Step 8, Part A: full climate build plan and estimate

Plan only. Nothing beyond the current 300 MB limit has been downloaded (206.3 MB used before this step, plus 0.7 MB for the Forest Service Supplements file below). Rules are the ones settled in Steps 7 to 7e.

## Summary

- **Places to build:** 1,643 Canadian FSAs and 33,791 US ZCTAs. US ZIPs without a ZCTA use a 3-digit-ZIP fallback.
- **Expected download:** about **10 GB**, and at most about 18 GB. US hourly dew-point data is two-thirds of it.
- **Disk:** the Mac has **18 GB free**, so the build must summarise and delete the large hourly files as it goes. With that, it should peak under 3 GB of disk.
- **Time:** about 8 to 12 hours of downloading at a polite pace. It can resume from where it stopped.
- **Output:** about 5 MB for the lookup table the engine ships with, plus a provenance file of about 10 MB compressed.
- **US wildfire:** the Forest Service class table exists. It's a percentile table in a 0.7 MB "Supplements" file, so the 17 to 34 GB rasters aren't needed.

## 1. Locations

| What | Official source | Licence | Size | Notes |
|---|---|---|---|---|
| Canadian FSAs | Statistics Canada, 2021 Census Forward Sortation Area boundary (cartographic), read from StatCan's boundary REST service (layer 14 of `geo.statcan.gc.ca/.../2021/Cartographic_boundary_files/MapServer`); listed on the Open Government Portal record "2021 Census – Boundary files" | Open Government Licence – Canada | about 30 MB if the polygons are simplified while downloading (estimate; the 5 pilot FSAs were 54 KB) | 1,643 FSAs (count from the service). The point is the area centroid. Very large rural FSAs (the North and parts of the Prairies) get flagged as low confidence for the spot-checks. Population weighting would need dissemination-area data; its size isn't checked yet. |
| US ZIPs | U.S. Census Bureau, 2024 Gazetteer, ZIP Code Tabulation Areas | US government work (Census data are public domain) | 1 MB (already downloaded) | 33,791 ZCTAs, each with an internal point. |
| Point elevation | NRCan Elevation API (CDEM) and USGS Elevation Point Query Service | Government open data | about 8 MB in total (35,434 small requests) | Needed for the 150 m / 300 m station rule. |

**ZIPs without a ZCTA** (PO boxes, single buildings, new ZIPs). The proposed fallback:
1. Use the ZIP's first 3 digits (the area its mail is sorted through) and take the most common value of each flag across the ZCTAs that share those 3 digits.
2. For dates, take the median.
3. Mark the result as a fallback.
4. If no ZCTA shares the 3 digits, every flag is "unknown" (it applies) and the dates use the fallback dates.

There is no official, open ZIP-to-location list beyond the ZCTAs. The HUD/USPS ZIP crosswalk needs a login, so it isn't proposed.

## 2. Datasets for the full build

Sizes come from the files and pages checked, or are measured from the pilot's per-station averages (marked "est.").

| Dataset | Used for | How the build gets it | Download |
|---|---|---|---|
| **ECCC daily climate data** (MSC GeoMet, `climate-daily`) | Canada: frost dates, hard freeze, freeze-thaw, 30 °C days, 25 mm days, snowfall, snow depth, season dates | per station, 1991–2020. 4,148 stations have some daily data in the period; GeoMet serves only a subset. The pilot averaged 0.48 MB per station. | **about 0.7 GB** est. (about 1,500 stations tried); at most 1.45 GB |
| **ECCC hourly climate data** (`climate-hourly`, HUMIDEX field) | Canada: dew-point days, humid season | per station, May–September, 1991–2020. 1,510 stations have hourly data; the pilot averaged about 4.5 MB per station. | **about 1.4 GB** est. (about 300 stations, the nearest with 20 complete seasons); at most 6.8 GB |
| **ECCC 1981–2010 normals, days with hail** | Canada: hail | one query for all of Canada | about 1 MB |
| **NRCan Canadian National Fire Database**, fire points (CWFIS WFS) | Canada: wildfire | one filtered CSV, 1991–2020, five fields | about 20–40 MB est. |
| **AAFC Canadian Drought Monitor** (ImageServer) | Canada: drought | one multi-point request per month for all FSAs (278 months) | about 70 MB est. |
| **NOAA HURDAT2** | Canada: hurricane | already downloaded | 0 (6.8 MB done) |
| **NBC 2020 Table C-2** | Canada: wind | already saved by you | 0 |
| **Place coordinates for Table C-2** (NRCan Canadian Geographical Names Database) | matching postal codes to the 680 NBC locations | about 680 small lookups | about 1 MB |
| **NOAA NCEI U.S. Climate Normals 1991–2020**, annual/seasonal and monthly, all stations | US: frost dates, hard freeze, freeze-thaw, rain, snow, season dates, snow-depth days | two archive files (checked) | **84 MB** (54 MB + 30 MB) |
| **NOAA GHCN-Daily** (Access Data Service) | US: share of years with a 30 °C day | only where the normals can't settle it (Pacific coast, high mountains, Alaska). Snowmelt would move to the monthly snow-depth normals. | **about 0.4 GB** est.; at most 1.9 GB if every station is fetched |
| **NOAA Global Hourly (ISD)** | US: dew-point days, humid season | per station, May–September, 1991–2020. 667 US stations have long records; the pilot averaged about 11 MB per station. | **about 6.6 GB** est. |
| **FEMA National Risk Index**, tract layer (FEMA ArcGIS) | US: wind, hurricane, tornado, hail, wildfire, drought | one point query per ZCTA | about 70 MB |
| **Forest Service Wildfire Risk to Communities**, Risk to Homes (GeoPlatform image service) and the Supplements class table | US wildfire fallback | one point query per ZCTA; the class table is already downloaded (0.7 MB) | about 15 MB |
| **U.S. Drought Monitor** county statistics | US drought fallback | one request per state, which returns all its counties | about 0.4 GB est. |

**Total: about 10 GB expected; up to about 18 GB in the worst case.** US hourly data (about 6.6 GB) is the single largest item.

If 10 GB is too much, there are two cheaper options. Both change the method, so they're yours to decide:
- **US dew point from 2006–2020 only.** About 3.3 GB less, but the US would no longer use the same 30-year period as Canada.
- **US dew point from NCEI hourly normals** (about 450 stations, about 2.7 GB). Normals smooth out extremes, so the day counts would come out lower than in Canada.

I recommend the full 10 GB plan.

## 3. US wildfire: the Risk to Homes class table

- **The class table exists.** The Forest Service publishes it in `RDS-2020-0016-2_Supplements.zip` (0.73 MB, downloaded), as the file `WRC_V2_DataPercentiles.xlsx`. It gives the Risk to Potential Structures value at every percentile, for the whole country and for each state. The image service legend uses the same classes: "0", 0–40th, 40–70th, 70–90th, 90–95th and 95–100th percentile.
- **How to read the image service values.** They appear to be the risk value times 100. The service maximum is 1,301 and the table's national maximum is 13.12. This is my reading; it isn't stated in the metadata. A value of 0, which all 5 downtown pilot points returned, falls in the "0" class (no modelled risk to homes). So downtown points can be settled without the rasters.
- **Proposed rule for the full build:** wildfire_risk applies at the state's 40th percentile or above (outside the lowest class). Class "0" means no.
- **Rasters, for the record:** the national Risk to Homes zip is between 17 and 34 GB (the archive page lists sizes from 17.4 to 33.7 GB next to it), and the state zips range from about 1 MB to 27 GB. They aren't needed with the plan above.

## 4. Time and how the build resumes

- **Requests:** about 35,000 elevation lookups, 34,000 FEMA point queries and 34,000 Forest Service point queries. On top of that come about 18,000 US hourly station-years, 9,000 Canadian hourly station-years, about 3,000 Canadian daily pages, about 50 drought requests per country, and 278 Canadian drought months.
- **Time:** at about 0.3–3 seconds per request, with up to 4 at a time (polite to the agencies' servers), that's **about 8 to 12 hours**. Most of it is US hourly data.
- **Resuming:** every response is saved under a fixed name, so a rerun skips what it already has. The build also writes a checkpoint file per country, one line per finished FSA or ZIP, and restarts after the last one. Hourly files are turned into a small per-station summary and then deleted, which keeps disk use low. The download log keeps a running total and stops at whatever limit you approve.
- **Order:** Canadian daily data first, then US normals, then the point lookups (FEMA, Forest Service, elevation), then the hourly data last, so the large part can't hold up the rest.

## 5. Output and how the engine reads it

- **`data/climate/lookup.json`** (about 5 MB, about 1 MB gzipped), with one entry per key: FSA (`T2P`), ZIP (`85004`) or ZIP3 fallback (`850*`). Each entry holds:
  - the 16 flags as true, false or unknown
  - the 12 dates as month and day
  - a confidence mark (normal, low, or fallback)
  - short station codes
- **`data/climate/provenance.jsonl.gz`** (about 10 MB est.): the station, source, years and value behind every flag and date, one line per key. It stays in the repo for review and isn't shipped to buyers.
- **Engine lookup:**
  1. Take the first 3 characters for Canada, or 5 digits for the US.
  2. If a US ZIP isn't found, try the ZIP3 fallback.
  3. If that fails too, every flag is unknown (it applies) and the dates use the fallback dates.
  4. Unknown flags count as applying for safety tasks (Step 7 rule 11). This is one dictionary lookup, with no live calls.

## 6. Known weak spots to expect in Part B

- **The North** (FSAs starting with X, plus Y0 and others): very few stations within 100 km, so many unknowns and fallback dates.
- **Mountain FSAs and ZIPs:** the 300 m elevation limit will often find no station.
- **ECCC GeoMet:** it serves only a subset of daily stations, and many no longer report snowfall.
- **Canadian wildfire:** gaps in agency reporting near cities (as with Calgary and Toronto).
- **US hourly stations:** sparse in the Mountain West, so dew-point days will often come from a station 50–100 km away.

## Decision needed

Approve downloading up to about **10 GB** (with a hard stop at 12 GB), using the summarise-and-delete approach because only 18 GB of disk is free. Or pick one of the cheaper US dew-point options in section 2.
