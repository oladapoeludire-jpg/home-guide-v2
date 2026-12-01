# Climate Step 9: frost groups, hot-place heating, season borrowing and termites

Built 2026-12-01 from Dapo's approval of 9f009d1. **The new step hasn't been run on the real lookup yet.** Every count below comes from a check run that wrote to a scratch folder. `data/climate/lookup.json` in the repo is still the Step 8b version until Dapo runs the command at the end.

## What was built

- **`scripts/climate/termites_trace.py`** (run once, by me). Traces the Forest Service termite figure into our own grid, `data/climate/termite_bands.json` (0.1-degree cells over the lower 48).
  - The figure image stays outside the repo.
  - The fit uses 18 state-corner control points. It's off by 1.4 px at the median and 3.3 px at most, about 8 km and 19 km (the figure is about 5.8 km per pixel).
  - Coastlines: the figure's blurred coast edge looked like the pale Region III colour. The trace clears the 3 px nearest the sea and fills them with the band inland, so Galveston, Corpus Christi, the Mississippi delta, the Outer Banks and Nantucket aren't wrongly marked Region III.
  - It needs pypdf and pillow once. The climate build itself stays standard library only.
- **`scripts/climate/full/fix_step9.py`**: the new overlay step, run after the Step 8 fixes.
  - It reads the build checkpoints, `step8_fixes.json` and the termite grid, and never edits them.
  - It downloads nothing and takes about 5 seconds.
  - Run twice, it gave byte-identical files.
  - `--out DIR` writes to another folder for checking.
- **`build_full.py`**: one line added to the assemble step, calling `fix_step9` after `fix_step8`. Nothing else in the build changed.
- **New lookup format, `version: step9`:**
  - A frost group letter after the confidence letter: r (freezes most years), s (some years), n (never), ? (unknown).
  - A new date value `----`, meaning "doesn't happen here" (no frost, or no heating season). It's different from `????` (unknown).
  - Every entry is round-trip checked.

## What changed (check run against today's Step 8b lookup)

Only these fields changed: no other flag, date or confidence letter moved.

| Field | Entries changed | Why |
|---|---|---|
| termite_zone | 26,671 | US flag now from the Forest Service bands (it was "no" everywhere) |
| last_frost, first_frost, first_frost_prep | about 1,370 | no frost dates (`----`) in never and some-years places, including ZIP3 fallbacks |
| snowmelt, leaf_drop | about 1,360 | these only fell back to the frost dates there |
| heating season start and end | about 3,700 | hot-place rule and borrowed monthly normals |
| cooling season, humid season | about 158 | borrowed monthly normals |

### Frost groups (ZCTAs and FSAs)

| Group | Places |
|---|---|
| Freezes most years | 34,121 |
| Freezes some years | 873 |
| Never freezes | 439 |
| Unknown | 1 (81612, Aspen area; already unknown) |

### Heating season

| Result | Places |
|---|---|
| Hot-place rule: an 18 °C heating season from local normals | 2,937 |
| Hot-place rule: mean 18 °C or more all year, no heating season | 498 |
| Hot-place rule: mean between 10 and 18 °C all year, no heating season dates | 70 |
| No monthly normals: borrowed from a place within 100 km and 300 m, then the usual rules (10 °C rule for 151 of them) | 172 |
| **Still on the 1 Nov to 1 Mar backup:** no monthly normals within 100 km and 300 m | 93 |
| **Still on the backup:** mean below 10 °C all year (Alaska) | 10 |

The 18 °C count differs from the 2,917 in the earlier report because some borrowed places now fall under the hot-place rule too.

### Termites (US ZCTAs)

| Band | Places | Flag |
|---|---|---|
| Region I Very Heavy | 7,881 | yes |
| Region II Moderate to Heavy | 17,976 | yes |
| Region III Slight to Moderate | 5,893 | no |
| Region IV None to Slight | 1,892 | no |
| Not on the figure (Puerto Rico and territories) | 149 | unknown, so the tasks show (decided) |

- Hawaii is Region I and Alaska Region IV (insets on the figure).
- **1,287 places are within 25 km of a higher band** and took it. 535 of them went from "no" to "yes" because of that rule.
- **778 points sit just outside the drawn coastline** (islands, barrier islands, harbour points) and took the nearest drawn band.
- All 2,065 are listed in [climate-step9-termite-edges.csv](climate-step9-termite-edges.csv) for spot checks.

## Sample places (check run)

Dates are month-day. "none" means no such date here.

| Place | Key | Freezes | Last / first frost | Heating season | Cooling season | Termites |
|---|---|---|---|---|---|---|
| Miami FL | 33133 | never | none | none | 05-20 to 10-16 | yes |
| Key West FL | 33040 | never | none | none | 04-30 to 10-22 | yes |
| Orlando FL | 32801 | some years | none | 12-12 to 02-16 | 04-21 to 10-16 | yes |
| Phoenix AZ | 85004 | some years | none | 11-17 to 03-07 | 04-10 to 10-27 | yes |
| Houston TX | 77002 | most years | 02-02 / 12-25 | 11-09 to 03-19 | 05-08 to 10-06 | yes |
| Los Angeles CA | 90012 | never | none | 11-08 to 04-25 | 04-01 to 11-01 | yes |
| San Francisco CA | 94103 | never | none | none | 08-16 to 10-24 | yes |
| Honolulu HI | 96813 | never | none | none | 04-01 to 11-01 | yes |
| San Juan PR | 00901 | never | none | none | 03-21 to 12-03 | unknown |
| Atlanta GA | 30303 | most years | 03-24 / 11-08 | 11-26 to 02-25 | 03-23 to 11-03 | yes |
| Chicago IL | 60601 | most years | 04-10 / 11-05 | 10-26 to 04-22 | 05-22 to 09-28 | yes |
| Seattle WA | 98101 | most years | 03-13 / 11-17 | 10-31 to 04-04 | 05-25 to 09-25 | no |
| Bismarck ND | 58501 | most years | 05-14 / 09-30 | 10-05 to 05-04 | 05-18 to 09-25 | no |
| Portland ME | 04101 | most years | 04-26 / 10-15 | 10-16 to 05-01 | 05-28 to 09-23 | no |
| Fairbanks AK | 99709 | most years | 05-24 / 09-01 | 08-26 to 05-22 | 06-06 to 08-01 | no |
| Calgary AB | T2E | most years | 05-19 / 09-21 | 09-22 to 05-17 | 06-17 to 09-04 | no |
| Toronto ON | M5V | most years | 04-14 / 11-03 | 10-17 to 05-03 | 06-02 to 09-18 | no |
| rural Ontario | K0L | most years | 05-29 / 09-15 | 09-30 to 05-11 | 05-24 to 09-18 | no |

## Still open (not changed by this step)

1. **Cold all year (10 places, Alaska):** the monthly mean is below 10 °C every month, so heating never stops. They keep the 1 November to 1 March backup, which is wrong. One option is a heating season all year, with heating-tied tasks on a fixed date. Your call.
2. **No monthly normals within 100 km and 300 m (93 places):** they keep the backup heating and cooling seasons. They could borrow from farther away, as the Step 8 frost estimates did (nearest station beyond 100 km, same 300 m check).
3. **Cooling backups (about 650 places with data)** keep 1 April to 1 November:
   - 414 hot places whose maximum never reaches 29 °C (Los Angeles, Honolulu);
   - 178 places that never reach 20 °C (no real cooling season);
   - 62 places at 29 °C or more all year.

   Decision 7 asked for the hot-place rule for cooling too, but no fix was proposed for these, so they're unchanged.
4. **5 Texas places** with real frost dates that happen to be 1 March / 1 December (78070, 78132, 78133, 78623, 78676) are unchanged. They still need a second look.

## To make it real

Dapo runs the command in the thread reply. It rewrites `data/climate/lookup.json` and `provenance.jsonl.gz` in about 5 seconds, with no downloads. The new files are then checked against these numbers and committed in the next step.
