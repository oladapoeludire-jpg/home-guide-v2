# Worksheet spec: the buyer's Google Sheet and Excel file

Spec only; nothing is built yet. Written 2026-11-30 after the climate step was approved (0efb724). Updated the same day with two rounds of Dapo's decisions: a seasonal repeat type, after-storm tasks kept off My tasks, GeoNames place names (approved and downloaded), sourced Emergency lines including propane, and my four recommendations (approved).

The buyer gets one workbook in two formats, a Google Sheet and an Excel (.xlsx) file, with the same tabs, columns, formulas and colours in both. Anything marked **Proposed** is my default for a case the brief doesn't cover; each one is listed under [Decisions and open questions](#decisions-and-open-questions).

## How fields are marked

Each column says which field fills it, with a status tag:

| Tag | Meaning |
|---|---|
| **[v2]** | Exists in this repo today: task fields in `data/tasks/*.json`, intake keys in [intake-stage1.md](intake-stage1.md), climate fields in `data/climate/lookup.json`. |
| **[old]** | Exists only in the old project's engine (`home-guide/homeguide/engine.py`, `intake.py`, `data/systems.json`). v2 has no engine yet, so these have to be rebuilt. Names are given so the rebuild can keep them. |
| **[new]** | Doesn't exist anywhere yet. The name given is a proposal. |

"The plan" means the engine's output for one buyer: the tasks it selected, and the dates it scheduled for them after levelling and catch-ups. These are the same dates the PDF and calendar file show. The workbook never works out dates from climate anchors itself.

## Workbook-wide rules

**Formulas.** Every formula sits in its own row (no array formulas), so it works in Google Sheets and Excel 2016 or later.
- **Allowed:** IF, AND, OR, NOT, IFERROR, ISNUMBER, INT, MOD, DATE, YEAR, MONTH, DAY, TODAY, MIN, MAX, SUMPRODUCT, LEFT, MID, FIND, VALUE, COUNTIF, INDEX, MATCH, HYPERLINK.
- **SUMPRODUCT** (added 2026-12-03 for Last done): `SUMPRODUCT(MAX((range=value)*dates))` works through the whole range without array entry (no Ctrl+Shift+Enter) in Excel 2016, Excel 365, Excel for the web and Google Sheets. It stands in for MAXIFS, which Excel 2016 doesn't have.
- **Not allowed:** ARRAYFORMULA, QUERY, FILTER, SORT, UNIQUE, SPARKLINE, IFS, SWITCH, XLOOKUP, MAXIFS, MINIFS, LET, LAMBDA, IMPORTRANGE, GOOGLEFINANCE, structured table references, Google Sheets tick boxes, and TEXT with a date or number format string (format codes differ by locale).
- **Dates:** formulas always build dates with DATE() and never parse date text. Date cells use the format `mmm d, yyyy` (for example "Apr 12, 2027"). That way 03/04 can't be read as two different days.
- **Blank cells:** a reference to another tab that might be blank adds `&""`, so an empty cell shows nothing instead of 0.

**Soft guard on formula cells.**
- **Google Sheets:** a protected range on every formula column and every hidden helper column, set to "Show a warning when editing this range" (`warningOnly: true`).
- **Excel:** the cells the buyer can edit are unlocked and every other cell stays locked. Each tab is protected with no password. Protection allows selecting cells, formatting columns, sorting and using the filter.
- **Excel sorting:** Excel won't sort a protected range that has locked cells in it. The Start here tab tells Excel users to turn protection off first (Review > Unprotect Sheet, no password).

**Units.**
- **Country** comes from the shape of the postal code: a Canadian postal code (letter, digit, letter) means Canada, and a 5-digit ZIP means the US. `country` is **[new]**. The old engine used `region.currency` **[old]**, and the climate lookup keys (FSA, ZCTA or ZIP3) already show the shape **[v2]**.
- **Canada:** CAD and °C. **US:** USD and °F.
- **Currency** shows in the Service log cost column heading, "Cost (CAD)" or "Cost (USD)", with the number format `$#,##0.00`.
- **Temperatures:** no column holds one today, because no task title or field has a temperature. The rule covers any temperature the Start here text uses.

**Place names (GeoNames).** <a id="place-names-geonames"></a>The City line on Start here shows "near [place]". The place comes from the GeoNames postal code files (approved by Dapo 2026-11-30).
- **Licence:** the GeoNames postal code readme (https://download.geonames.org/export/zip/readme.txt, read 2026-11-30) says the data is under a Creative Commons Attribution 4.0 licence (CC BY 4.0), which allows commercial use. The data comes "as is", with no promise of accuracy.
- **Credit (decided):** on a credits page on the website and at the foot of the Start here tab: "Place names from [GeoNames](https://www.geonames.org), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Names have been shortened." In the sheet, the two links use HYPERLINK.
- **Downloaded 2026-11-30** to `~/home-guide-climate-raw/geonames/`, outside the repo with the other raw data. The files:

  | File | Size | SHA-256 | Rows |
  |---|---|---|---|
  | CA.zip | 37,561 bytes | 8bb994c38dd017d7850998d99f9c8191d84387f887cccc70f3696210f1748d0f | 1,657 rows covering 1,653 FSAs |
  | US.zip | 634,328 bytes | eed15db228d5765a4ebdeecc09f6bec18dad13ba15d7564bd2aab92329368699 | 41,490 rows covering 41,488 ZIPs |
  | readme.txt | 2,893 bytes | fff60148da20f4d182859d926518efa5b0f3949f3c3273a284901325f1f8f008 | licence text |

- **Coverage against the climate lookup:** 1,630 of 1,643 FSAs and 33,642 of 33,791 ZCTAs have a GeoNames name. Canada is FSA-level only, which matches the lookup.
- **Matching:** names are looked up by the buyer's own postal code, not by the climate lookup key. When GeoNames has no name (13 FSAs and 149 ZCTAs in the lookup), the City line falls back to the province or state, e.g. "in Nunavut" (decided). The province or state comes from the other GeoNames rows with the same first letter in Canada, and from the climate build's state in the US (with the territories named from a fixed list); `data/places.json` holds both (built in engine stage 1).
- **Shortening (why the credit says "shortened"):** Canadian names often list neighbourhoods or regions. Examples: "Calgary (Penbrooke Meadows / Marlborough)", "Eastern Alberta (St. Paul)", "Outer Nunavut (Iqaluit)", "Downtown Toronto (Ryerson)". 540 of the 1,657 Canadian names have brackets. **Rule (decided):**
  - Before the bracket is a city: keep the city ("near Calgary, AB").
  - Before the bracket is a region (Eastern, Central, Outer, Region and so on): use the first place in the bracket ("near St. Paul, AB").
  - Drop words like "Downtown".
  - Add the province or state code.
  - Built as `data/places.json` by `scripts/places/build_places.py` (engine stage 1), with the names the rule can't settle listed in `data/review/places-review.md` for a person to check.
  - US names are single places ("Akutan, AK") and only need the state code.

**Labels.** Plain English and sentence case, with no codes or field names visible. Each tab freezes its header rows and puts a filter on the column headings.

**Tab order (Dapo, 2026-12-03):** Start here, Service log, My tasks, My home, Emergency, Contractors. The Service log comes second because it's the only tab buyers use regularly; the header line on every tab says whether the buyer fills it in or it fills itself in.

**Layout on every tab (Dapo's review of e0a31e9).** Row 1 is a one-line header that says what the tab is for and when to use it, in bold and merged across the tab. Row 2 holds the column headings. Data starts on row 3. Rows 1 and 2 stay frozen (only row 1 on Start here, which has no column headings). The formulas below are written for row 2, as before; the writer moves each one to its row.

| Tab | Header line (row 1) |
|---|---|
| Start here | Start here. Check your home details, then see how this tracker works. This tab fills itself in. |
| Service log | Write down every job you do here, one row each. This is your home's record. Your next due dates update from it. Add a picture straight into the cell: in Google Sheets, Insert > Image > Image in cell; in Excel 365, Insert > Pictures > Place in Cell. One picture per cell. For more than one, put them in a folder for that job in Google Drive or OneDrive and paste the folder's link. |
| My tasks | Filled in for you from your plan. You don't need to type anything here except Notes. Last done, Next due and Status update by themselves when you add a row to the Service log. Please don't type over them. |
| My home | Filled in for you from your answers. When you replace something, change the year installed, and add the make, model and serial if you like. The rest updates by itself. |
| Emergency | Use this page in an emergency. Fill in where everything is now, print it, and keep it by your main water shutoff. |
| Contractors | You fill this in. Add the people you call once. Their names and numbers show up on your Emergency tab and in the Service log's Pro's name list. |

**Colours.** Status cells are coloured by conditional formatting on the status text, not by the formula. That makes both apps show the same colours. Fill colours: red `#F4C7C3`, yellow `#FCE8B2`, green `#B7E1CD`, with dark text.

---

## Tab 1: Start here

**Order (Dapo's review of e0a31e9):** the header line, then **Your home**, then **How to use your home maintenance tracker**, then the credits at the bottom in small grey text.

**How to use your home maintenance tracker** (four steps that follow the flow, Dapo 2026-12-03):
1. Check the details under Your home, above.
2. Do a job. My tasks lists every job in your plan, with when it's due.
3. Add a row to the Service log: the date, the job (pick it from the list) and who did it.
4. See what's next on My tasks. Last done, Next due and Status update by themselves.

**Good to know** (short notes under the steps): the colours; re-sorting (and Excel's Review > Unprotect Sheet, no password); changing the year installed on My home; filling in and printing the Emergency tab; adding contractors once.

**Credits** (foot of the tab, small grey text): the GeoNames credit above.

**Your home:**

| Label | Shows | Field |
|---|---|---|
| First name | e.g. "Dana" | intake "First name" (no key in the v2 spec yet; propose `first_name`) **[new]** |
| City | "near [place]", e.g. "near Calgary, AB" | `place_name` **[new]**, from GeoNames postal code data (see [Place names](#place-names-geonames)). |
| Home type | Detached, Townhouse, Condo, Mobile home | `home_type` **[v2]**. "Not sure" shows as Detached, the old default (`intake.py`) **[old]**. |
| Year built | Before 1950, 1950–79, 1980–99, 2000–14, 2015 or later, Not sure | `year_built` **[v2]** (range label, not a year) |

---

## Tab 2: Service log

The one place buyers record work, and the only tab they use regularly (Dapo, 2026-12-03). Empty at build, with 2,000 rows (rows 3 to 2002) that carry the drop-downs, the formats and unlocked cells. Every visible column is buyer-edited.

| Col | Heading | Format |
|---|---|---|
| A | Date | dates only. Date validation (after Jan 1, 2000) gives Google Sheets its date picker; in Excel it's a stop, so anything that isn't a real date is rejected. Every date shows as `mmm d, yyyy` ("Mar 6, 2027") however it was typed, so day and month can't be mixed up. |
| B | Job | drop-down that accepts only the list (a stop, with the message "Pick a job from the list, or choose 'Other repair or replacement'."), because a typed name that doesn't match never updates Last done: every job on My tasks with exactly the same names, in the same order, then "Other repair or replacement". The exact match feeds Last done (tested for all five golden plans). The list is a hidden range (column K), because Excel caps a typed-in list at 255 characters. Task titles are unique within a plan (tested). |
| C | What you found or did (optional) | text; the first row holds a grey example, "Filter was dirty, replaced it, 16x25x1", which the buyer types over |
| D | Done by | drop-down that accepts only "Me (DIY)" or "A pro" (a stop) |
| E | Pro's name | optional; a drop-down from the names on Contractors (B3:B14), with typing allowed |
| F | Cost (CAD) / Cost (USD) | `$#,##0.00`; heading from `country` **[new]** |
| G | Receipt | a picture in the cell, or a link |
| H | Photo | a picture in the cell, or a link |
| I | Notes | text |
| J | (hidden) Date as number | `J2  =IF(ISNUMBER(A2),A2,0)` (row 2 form; one per row) |
| K | (hidden) Jobs | the list for the Job drop-down |
| L | (hidden) Who did it | `L2  =IF(D2="A pro",IF(E2<>"",E2,"A pro"),D2)`, read by My tasks' Last done by |

**Pictures:** the header line says to add a picture straight into the cell (Google Sheets: Insert > Image > Image in cell; Excel 365: Insert > Pictures > Place in Cell), one per cell, and to use a Drive or OneDrive folder link for more than one. It never suggests dragging a picture onto the sheet, which floats it over the cells instead of putting it in one.

---

## Tab 3: My tasks

One row per task the plan selected, never repeated by month. Rows are sorted by **Next due** when the file is built, then by priority (highest first), then by task name.

**After-storm tasks** (`frequency: "as_needed"`, 10 tasks) are left out of this tab (decided). They live on the PDF's "After a storm" page.

### Columns

| Col | Heading | Buyer edits? | Filled by | Field |
|---|---|---|---|---|
| A | Task | no | text | `title` **[v2]** |
| B | Part of home | no | text | `category` **[v2]**, shown as its label ("Heating & cooling" and so on). The label map exists only as `data/schema.json` `categories` **[old]**. |
| C | Due month | no | text from the plan, e.g. "April", "April and October", "Monthly, October to April" | months of the plan's scheduled dates: `Task.slots` / `Task.months` **[old]**. The label is `due_month_label` **[new]**. |
| D | How often | no (locked, no drop-down) | plain words, e.g. "Every month", "Yearly, around snowmelt (mid-April)", "Every 3 years", "Once" | `how_often` **[plan 1.4.0]**, see [How often](#how-often) |
| E | Last done | no (locked) | formula: the latest Service log date for this job, blank if none | Service log columns B and J |
| F | Last done by | no (locked) | formula: "Me (DIY)", the pro's name, or "A pro", from the same Service log row as Last done | Service log column L |
| G | Next due | no | formula | uses L–AA |
| H | Status | no | formula | uses E, G and the repeat rule (AB) |
| I | Task page | no | `=HYPERLINK(url,"Open")` | `task_url` **[new]**. Hidden until task pages exist (decided); the writer shows it once `task_url` is filled in. |
| J | Notes | **yes** (the only column a buyer edits on this tab) | blank at build | — |
| K | (hidden) Task ID | no | text | `id` **[v2]** |
| L | (hidden) Plan date 1 | no | date | the plan's first upcoming date for this task: `Occurrence.date` / `Task.once_date` **[old]** |
| M | (hidden) Plan date 2 | no | date or blank | second date for twice-yearly tasks (a second `Occurrence.date` **[old]**) |
| N | (hidden) Years | no | formula | years between climate-event repeats |
| O | (hidden) Count from | no | formula | last done plus a gap, see below |
| P | (hidden) Candidate 1 | no | formula | |
| Q | (hidden) Candidate 2 | no | formula | |
| R | (hidden) Season 1 start | no | number, month and day as MMDD (e.g. 1001) | seasonal tasks only: `season_windows` **[new]**, from the climate lookup dates `heating_season_start`, `cooling_season_start`, `humid_season_start` **[v2]** |
| S | (hidden) Season 1 end | no | number, MMDD (e.g. 430) | `heating_season_end`, `cooling_season_end` **[v2]**. The humid season has no end date in the lookup; the old engine used 4 months from the start and fell back to the cooling season when there was no humid season **[old]**. |
| T | (hidden) Season 2 start | no | MMDD or blank | a second window, for a task with two seasons (hvac-filter-check: heating, plus cooling when there's central AC or a heat pump) |
| U | (hidden) Season 2 end | no | MMDD or blank | |
| V | (hidden) Seasonal count | no | formula | last done + N, for seasonal rules |
| W | (hidden) Count in season | no | formula | TRUE if U falls inside a window |
| X | (hidden) Next start 1 | no | formula | next start of window 1 after U |
| Y | (hidden) Next start 2 | no | formula | next start of window 2 after U |
| Z | (hidden) Today in season | no | formula | TRUE if today falls inside a window |
| AA | (hidden) Catch-up date | no | date or blank | `catch_up_date`; used for Next due only while Last done is blank |
| AB | (hidden) Repeat rule | no | text, see [Repeat rules](#repeat-rules) | `repeat_rule`, from `frequency`, `every_years`, `timing` **[v2]**. It was the buyer-facing column D until 2026-12-03, and hidden column AA until Last done by was added. |

Every column from K to AB is hidden. Every column except Notes (J) is locked: Excel protection with no password, and in Google Sheets a warning if someone edits a locked cell.

### How often

Column D says how often the job comes round, in plain words the engine writes (`tasks[].how_often`, plan format 1.4.0; only the engine knows which climate date a job hangs on):

- "Once", "Every month", "Every month, April to October" (seasonal monthly jobs name their season months), "Every 3 years", "Yearly" (flexible yearly jobs).
- Yearly jobs tied to a climate date: "Yearly, around snowmelt (mid-April)". Within 14 days of the climate date it says "around"; earlier, "before"; later, "after". The date in brackets is the plan date's part of the month: early (days 1–10), mid- (11–20) or late (21 on).
- Twice-yearly jobs: "Twice a year (mid-May and late October)".
- When the climate date doesn't exist for the home and a fixed date stands in, the words don't name the missing date (Miami gets "Yearly (mid-September)", never "around the start of the heating season").

### Repeat rules

The machine rule now sits in hidden column AB and has no drop-down (2026-12-03). It used to offer: `One time`, `Seasonal, every 30 days` (only on rows that have a season window), `Climate event`, `Climate event, every 2 years` up to `every 6 years`, and `Every 7 days`, `Every 30 days`, `Every 90 days`, `Every 180 days`, `Every 365 days`, `Every 730 days`, `Every 1095 days`. The formulas still read any of these, and "Every N days" for any N.

How each `frequency` value maps when the file is built:

| `frequency` (count) | Timing | Repeat rule at build |
|---|---|---|
| `once` (10) | any | One time |
| `yearly` (91) | climate anchor | Climate event |
| `yearly` (22) | flexible | Every 365 days (decided) |
| `twice_yearly` (17) | two anchors | Climate event (two plan dates in K and L) |
| `every_n_years` (10) | climate anchor | Climate event, every N years (N = `every_years`) |
| `every_n_years` (1, wh-anode-check) | flexible | Every 1095 days (N × 365) |
| `monthly` (5) | heating, cooling or humid season | Seasonal, every 30 days (decided): mini-split-filters, dehumidifier-maintain, wood-burning-ash-check, pool-water-check, hvac-filter-check (two windows) |
| `monthly` (4) | all year (`season: "year"`) | Every 30 days: garage-door-safety-test, hot-tub-filter, softener-salt, alarm-test-monthly |
| `as_needed` (10) | after an event | not listed (see above) |

Seasonal tasks count every N days inside the task's season window only. When the next count would land outside the window, Next due jumps to the start of the next window. In the off-season the row shows "Off season", with no colour and no reminder.

### Formulas (row 2; copy down)

As built, word for word (a test checks the writer against this block). The repeat rule is read from AB. Since 2026-12-03 (Last done by in F) every helper column sits one to the right of where it was; the logic is unchanged. G includes the two changes Dapo approved on 2026-12-02 (catch-up date in AA; "Check last done or repeat rule" for a Seasonal rule with no season window).

```
E2  =IF(SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A2)*'Service log'!$J$3:$J$2002))=0,"",SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A2)*'Service log'!$J$3:$J$2002)))
F2  =IF(E2="","",INDEX('Service log'!$L:$L,SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A2)*('Service log'!$J$3:$J$2002=E2)*ROW('Service log'!$B$3:$B$2002))))&"")
N2  =IF(LEFT(AB2,21)="Climate event, every ",VALUE(MID(AB2,22,FIND(" ",AB2,22)-22)),1)
O2  =IF(E2="","",E2+IF(M2="",365*N2-183,45))
P2  =IF(O2="","",IF(DATE(YEAR(O2),MONTH(L2),DAY(L2))>O2,DATE(YEAR(O2),MONTH(L2),DAY(L2)),DATE(YEAR(O2)+1,MONTH(L2),DAY(L2))))
Q2  =IF(OR(O2="",M2=""),"",IF(DATE(YEAR(O2),MONTH(M2),DAY(M2))>O2,DATE(YEAR(O2),MONTH(M2),DAY(M2)),DATE(YEAR(O2)+1,MONTH(M2),DAY(M2))))
V2  =IF(OR(E2="",LEFT(AB2,10)<>"Seasonal, "),"",E2+VALUE(MID(AB2,17,FIND(" ",AB2,17)-17)))
W2  =IF(V2="","",OR(IF(R2<=S2,AND(MONTH(V2)*100+DAY(V2)>=R2,MONTH(V2)*100+DAY(V2)<=S2),OR(MONTH(V2)*100+DAY(V2)>=R2,MONTH(V2)*100+DAY(V2)<=S2)),AND(T2<>"",IF(T2<=U2,AND(MONTH(V2)*100+DAY(V2)>=T2,MONTH(V2)*100+DAY(V2)<=U2),OR(MONTH(V2)*100+DAY(V2)>=T2,MONTH(V2)*100+DAY(V2)<=U2)))))
X2  =IF(V2="","",IF(DATE(YEAR(V2),INT(R2/100),MOD(R2,100))>V2,DATE(YEAR(V2),INT(R2/100),MOD(R2,100)),DATE(YEAR(V2)+1,INT(R2/100),MOD(R2,100))))
Y2  =IF(OR(V2="",T2=""),"",IF(DATE(YEAR(V2),INT(T2/100),MOD(T2,100))>V2,DATE(YEAR(V2),INT(T2/100),MOD(T2,100)),DATE(YEAR(V2)+1,INT(T2/100),MOD(T2,100))))
Z2  =IF(R2="","",OR(IF(R2<=S2,AND(MONTH(TODAY())*100+DAY(TODAY())>=R2,MONTH(TODAY())*100+DAY(TODAY())<=S2),OR(MONTH(TODAY())*100+DAY(TODAY())>=R2,MONTH(TODAY())*100+DAY(TODAY())<=S2)),AND(T2<>"",IF(T2<=U2,AND(MONTH(TODAY())*100+DAY(TODAY())>=T2,MONTH(TODAY())*100+DAY(TODAY())<=U2),OR(MONTH(TODAY())*100+DAY(TODAY())>=T2,MONTH(TODAY())*100+DAY(TODAY())<=U2)))))
G2  =IFERROR(IF(E2="",IF(AA2<>"",AA2,L2),IF(AB2="One time","",IF(LEFT(AB2,10)="Seasonal, ",IF(R2="","Check last done or repeat rule",IF(W2,V2,IF(Y2="",X2,MIN(X2,Y2)))),IF(LEFT(AB2,6)="Every ",E2+VALUE(MID(AB2,7,FIND(" ",AB2,7)-7)),IF(Q2="",P2,MIN(P2,Q2)))))),"Check last done or repeat rule")
H2  =IF(AND(AB2="One time",E2<>""),"Done",IF(NOT(ISNUMBER(G2)),"",IF(AND(LEFT(AB2,10)="Seasonal, ",Z2=FALSE),"Off season",IF(G2<TODAY(),"Overdue",IF(G2<=TODAY()+30,"Due soon",IF(E2<>"","Up to date","Not due yet"))))))
```

What they do:
- **Last done** is the latest date in the Service log whose Job matches this task's name (column A). Every entry stays in the Service log; Last done just picks the newest. Text in the Service log date column counts as no date (hidden column J turns it into 0), though the date check normally stops it going in.
- **Last done by** reads hidden Service log column L on the latest row for this job with that date (the last such row, if two match).
- **No last done yet:** Next due is the catch-up date (AA) if there is one, otherwise the plan's date (L).
- **One time:** once last done is filled in, Next due goes blank and Status says Done.
- **Every N days:** Next due is last done + N.
- **Seasonal, every N days:** Next due is last done + N if that date falls inside a season window. Otherwise it's the start of the next window (the earlier one, for a task with two windows). Windows can run across New Year (for example, heating season Oct 1 to Apr 30 is stored as 1001 to 430). Before any last-done date, Next due is the plan's first in-season date (L).
- **Climate event:** Next due is the next plan date (same month and day as the plan) that falls at least half a cycle after last done. That gap is 182 days for a yearly task, N × 365 − 183 days for every N years, and 45 days between the two dates of a twice-yearly task. Without the gap, "next year's date" breaks at the year end. For example, a January task done late, on December 20, would come up again in three weeks.
- **Plan dates fall on Saturdays** (from the engine), and later years keep the same month and day, so they won't always fall on a Saturday. A plan date of Feb 29 rolls to Mar 1 in other years, the same in both apps.
- **A seasonal rule on a row with no season window**, or a repeat rule the formulas can't read, shows "Check last done or repeat rule" instead of an error.

### Status colours (conditional formatting on H)

| Status | Colour | Meaning |
|---|---|---|
| Overdue | red | next due is before today |
| Due soon | yellow | next due is today or within 30 days |
| Done | green | one-time task with a last-done date |
| Up to date | green | done before, and next due is more than 30 days away |
| Off season | none | seasonal task, and today is outside its season windows. No reminder until the window opens. This check comes before Overdue, so a seasonal task missed at the end of its season stays quiet in the off-season and shows Overdue when the next season opens. |
| Not due yet | none | never done, and the plan's date is more than 30 days away. The brief's three colours don't cover this case. |

A task whose plan date is a catch-up date (the old engine's `catch_up` occurrences **[old]**) starts with that date in K, so it shows yellow or red until it's done.

---

## Tab 4: My home

One row per big system the home has. There are no cost ranges here; they stay in the PDF.

### Which rows appear

| System | Shows when | Type field |
|---|---|---|
| Roof | any home except condo (decided) | `roof_material` **[v2]** |
| Heating | `heating_type` isn't "not sure" or "other" | `heating_type` **[v2]**, `boiler_fuel` **[v2]** |
| Water heater | `water_heater_type` isn't "not sure" | `water_heater_type` **[v2]** |
| Air conditioning | `cooling_type` = central AC, or a heat pump or mini-split for cooling when heating isn't the same unit | `cooling_type` **[v2]** |
| Sump pump | `has_sump_pump` | `has_sump_pump` **[v2]** |

A heat pump or mini-split used for both heating and cooling gets one row (Heating), as in the old engine. Window units and evaporative coolers get no row (decided).

### Columns

| Col | Heading | Buyer edits? | Filled by | Field |
|---|---|---|---|---|
| A | System and type | no | text, e.g. "Heating: gas furnace" | type field above **[v2]** |
| B | Year installed | **yes** | number, see rule below | see rule |
| C | Source | no | formula | `=IF(B2=J2,K2,"From your answers")` |
| D | Age (years) | no | formula | `=IF(B2="","",YEAR(TODAY())-B2)` |
| E | Typical life | no | text, e.g. "15–30 years", "20+ years", "about 10 years" | `life_text` **[new]** (`data/systems.json`); see lifespans below |
| F | Status | no | formula | below |
| G | When to plan | no | formula, e.g. "OK until 2033 · Watch 2033–2038 · Replace after 2038"; with a single figure, "OK until 2032 · Plan to replace around 2032" ("after" for an open figure such as "20+ years"); blank with no figure | below |
| H | Make, model, serial | **yes** | blank | — |
| I | Notes | **yes** | blank, or for estimated rows "Estimated age." followed by the "find the real age" tip where there is one (e.g. "Estimated age. Check the label on the side of the outdoor unit for the manufacture date or serial number."), otherwise "Estimated age. Check the label to be sure." (one "check the label", Dapo 2026-12-03) | `tip` **[old]** |
| J | (hidden) Plan year | no | number | year from the rule below |
| K | (hidden) Plan source | no | "From your answers" or "Estimated from year built" | `plan_source` |
| L | (hidden) Life low | no | number | `life_low` **[new]** |
| M | (hidden) Life high | no | number, or blank when the source gives no upper figure | `life_high` **[new]** |

Under the table: "Replaced something? Change the year installed, and the status resets."

```
F2  =IF(L2="","No typical life on record. Ask a pro at your next service.",IF(D2="","",IF(AND(M2<>"",D2>M2),"Plan to replace",IF(D2>=L2,"Watch","OK"))))
G2  =IF(OR(B2="",L2=""),"",IF(M2="","OK until "&(B2+L2)&" · Plan to replace "&IF(ISNUMBER(SEARCH("+",E2)),"after ","around ")&(B2+L2),"OK until "&(B2+L2)&" · Watch "&(B2+L2)&"–"&(B2+M2)&" · Replace after "&(B2+M2)))
```

Status rule (Dapo's review of e0a31e9, 2026-12-03; replaces the 2026-11-30 rule): status depends on age only. Age below the low end of the typical life is "OK", from the low end to the high end is "Watch", and past the high end is "Plan to replace". An estimated age never sets Watch by itself: the old "Watch at least" floor for a system assumed to be replaced once is gone, and estimated rows keep "Estimated age. Check the label to be sure." in Notes. When the source gives no upper figure (tankless "20+ years", sump pump "about 10 years"), Watch starts at the stated number and the row never reaches Plan to replace; When to plan still gives a replace point: "Plan to replace around" the stated year for a single figure, "after" it for an open one (Dapo 2026-12-03, second round). Source reads "From your answers" once the buyer types a different year (never "You told us"). When to plan works from Year installed, so it moves when the buyer changes the year. The same rule sets the status on the PDF's What's coming page and the plan. A system with no figure on record (Life low blank) shows "No typical life on record. Ask a pro at your next service." in Status, on My home and What's coming (decided 2026-12-01); Typical life and When to plan stay blank and the cell has no fill colour.

**Colours (decided):** OK green, Watch yellow, Plan to replace red, using the same fills as My tasks.

### Year installed rule (filled at build)

- **Buyer gave an age range:** year = this year minus the middle of the range: under 5 → 2.5, 5–10 → 7.5, 10–15 → 12.5, over 15 → 17.5, rounded. These come from `AGE_MID` **[old]**. Source: "From your answers".
  - Age fields: `roof_age` **[v2]**. Heating and water heater ages are asked on screens 4 and 6, but the v2 spec doesn't name their keys. The old engine read `heating.age` and `water_heater.age` **[old]**; I propose `heating_age` and `water_heater_age` **[new]**.
- **Buyer said "not sure", or wasn't asked** (AC and sump pump have no age question): this follows PRODUCT §6.1 and the old engine.
  - Home younger than the low end of the life: assume it's original. Year = build year, the middle of the `year_built` range (`YEAR_MID` **[old]**: 1940, 1965, 1990, 2007, 2019).
  - Home older than that, or build year not sure: assume it was replaced once. Age = (low + high) ÷ 4. (Until 2026-12-03 this also set "Watch at least"; an estimate no longer sets Watch.) When there's no high figure, age = low ÷ 2 (PRODUCT §6.1: "about half the typical lifespan").
  - Source: "Estimated from year built" in both cases. That label is a little off when the build year is also unknown, but it's one of the two labels the brief gives.

### Lifespans (`data/systems.json`)

Every figure is quoted from a source read on 2026-11-30 (`data/costs/lifespan-sources.json`; comparison and decisions in `data/review/lifespans-whats-coming.md`). The old unsourced figures are no longer used.

| My home row | Type | Typical life | Source |
|---|---|---|---|
| Heating | gas/propane, oil or electric furnace | 15–30 years | US DOE (one figure for all furnace fuels) |
| Heating | boiler (any fuel) | 15–30 years | US DOE |
| Heating, or AC when it only cools | heat pump | 15–20 years | Natural Resources Canada (air-source) |
| Heating, or AC when it only cools | ductless mini-split | 12–15 years | US DOE cooling chart |
| Air conditioning | central AC | 15–20 years | US DOE; NRCan says "15 years or longer" |
| Water heater | gas or electric tank | 10–15 years | US DOE |
| Water heater | gas or electric tankless | 20+ years | US DOE ("more than 20"); ENERGY STAR (20) |
| Roof | asphalt shingle | 15–30 years | Allstate Canada |
| Roof | metal | 40–80 years | InterNACHI |
| Roof | wood shake | 30–40 years | Cedar Shake & Shingle Bureau |
| Roof | flat | 15–25 years | InterNACHI (EPDM row, shown as "flat roof") |
| Sump pump | — | about 10 years | City of Calgary; Wawanesa |

The same figures go to both countries. Canada has federal figures only for heat pumps and central AC, so the US federal figures stand for the rest (decided).

**No figure on record:** electric baseboard, in-floor (radiant) heating, wood stove, heat pump water heater, tile/slate roof. Typical life stays blank and Status says "No typical life on record. Ask a pro at your next service." When the buyer says "not sure" on age, Year installed stays blank (the estimate needs a life figure). `electric_furnace` is a new `heating_type` key; no task uses it yet.

---

## Tab 5: Emergency

One printable page: portrait, fit to one page, print area set, gridlines off. The header line at the top: "Use this page in an emergency. Fill in where everything is now, print it, and keep it by your main water shutoff." Blanks are bordered boxes to write in by hand or type in.

### Shutoffs

Every "What to do in an emergency" and "Where to look" line below comes from a page I opened and read (sources S1–S12 in the next table; S11 and S12 on 2026-12-03, the rest on 2026-11-30). The column was headed "How" until Dapo's review of e0a31e9. The lines say only what the sources say. Where no source covers something, the line gives no instructions and points the buyer to someone who can show them.

| Shutoff | Shows when | Where it is | What to do in an emergency (one line) | Where to look |
|---|---|---|---|---|
| Main water shutoff | always | blank | "Close the main valve all the way." (S4; S2 says to learn how to shut off your water). The line about a stuck valve moved to the PDF's Know your home card (Dapo 2026-12-03). | "Where the main water line comes into the house. It's not the street valve in the box at the curb, which needs a special tool." (S4) In a condo, add: "Ask your building manager." |
| Gas | `has_gas` **[new]** (any gas appliance: worked out from `heating_type`, `boiler_fuel`, `water_heater_type`, `has_gas_fireplace`, `has_gas_range` **[v2]**) and `gas_fuel` **[v2]** is natural gas or not sure | blank | "If you smell gas or hear hissing, leave right away, leaving the door open behind you if you can do it without delay. Don't use phones, switches or lights. Once you're safely away, call your gas company's emergency line or 911." (S5) | "Your main gas valve is usually near the gas meter. If the gas is ever shut off, only a qualified professional should turn it back on." (S6, S4) |
| Propane, Canada | `has_gas` and `gas_fuel` is propane or not sure, Canadian buyers | blank | "If you smell propane: put out flames and don't use electronic devices. Get everyone out, and don't go back in until experts say it's safe. If it's safe to do so, shut off the main supply valve on your propane tank. Call your propane retailer; if you can't reach them, call fire services." (S8) | "On your propane tank. Ask your propane supplier how and where to shut off the outdoor supply and your indoor appliances." (S8) |
| Propane, US | same, US buyers | blank | "If you smell propane: no flames or sparks. Put out all smoking materials and open flames, and don't operate lights, appliances or phones. Leave the area immediately and get everyone out. Turn off the main supply valve on your propane tank if it is safe to do so. From a neighbour's home, call your propane retailer; if you can't reach them, call 911 or the fire department. Don't go back until your propane retailer says it's safe." (S10; S9 agrees) | "On your propane tank. If you don't know how to shut it off, ask your propane supplier." (S9) |
| Electrical panel | always | blank | "For your safety, always shut off all the individual circuits before shutting off the main circuit. Don't touch your circuit breaker or fuse panel with wet hands or while standing on a damp floor. Don't try to shut off electricity if any water is present." (S4, S2, S3, each in the source's own words since 2026-12-03) | "Usually in the basement, garage, utility room or a utility closet. Write down where yours is." (S11, S12, S1) In a condo, add: "In a condo or apartment it may be in a hallway closet or a kitchen pantry." (S12) |
| Furnace switch | `heating_type` = gas, oil or electric furnace **[v2]**. Boilers are left out: no source covers a boiler switch. | blank | "Turn this switch off before opening the furnace, and close the access panel before turning it back on." (S7) | "On or next to the furnace, often a switch like a light switch on the wall or on the furnace side. Not sure? Ask your heating technician at the next service." (Dapo's wording; no source gives a location) |

**The gas line on purpose leaves out turning the valve.** Enbridge Gas (S5) says to leave and call once you're safely away, and not to try to deal with the leak yourself. Ready.gov (S4) and PG&E (S6) do tell people to turn the gas off at the outside valve if they can. Following Dapo's rule, the line follows the leave-and-call advice and never tells people to turn the valve. Enbridge serves Ontario, Quebec and several US states, so the same line works in both countries.

**Propane follows its sources, and they say to close the tank valve.** Unlike Enbridge's natural gas advice, both official propane sources tell people to shut off the tank:
- **Canadian Propane Association (S8):** "if it is safe to do so".
- **Railroad Commission of Texas (S9):** without that condition.

So, by the same rule as the gas line (match the source), the propane rows keep the valve step, worded as each source words it. Canada uses S8. The US uses S10, the Mississippi State Fire Marshal sheet (main source, with "if it is safe to do so"), and S9, Texas, as a second source (decided).
- **Other sources checked:** TSSA (Ontario) and Technical Safety BC have no homeowner page on propane leaks, and npga.org has none either. propane.com (the US Propane Education & Research Council) sits behind a bot check, so I didn't read or cite it.
- **The Texas source:** S9 is a state agency's homeowner pamphlet. It's the only US government source I found.

**Natural gas or propane.** The intake can't tell the two apart: screen 4 says "gas/propane furnace", and the water heater, fireplace and stove answers just say "gas". **Decided:** intake screen 13a, "Is your gas natural gas or propane?" (natural gas, propane, not sure). It only shows when the buyer chose gas heating, a gas water heater, a gas fireplace or a gas stove (see [intake-stage1.md](intake-stage1.md)). It feeds `gas_fuel` **[v2]**, and "not sure" shows both the gas and the propane row.

### Sources for the Emergency tab

S1–S10 retrieved 2026-11-30, S11 and S12 on 2026-12-03. They're in `data/emergency.json` in the house source format (`data/schema/source.schema.json`), with the row text copied word for word; a test checks the wording against this page on every run.

| # | Publisher | Page title | URL | Country | Backs |
|---|---|---|---|---|---|
| S1 | Public Safety Canada (Get Prepared) | Make an Emergency Plan - Canada.ca | https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/make-plan.html | CA | An emergency plan records where the water valve, electrical panel and gas valve are. |
| S2 | Public Safety Canada (Get Prepared) | Power outages - Get prepared - Canada.ca | https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/power-outages/how-prepare.html | CA | Learn how to shut off your water; don't touch the breaker or fuse panel with wet hands or while standing on a damp floor. |
| S3 | Public Safety Canada (Get Prepared) | Floods – Get prepared - Canada.ca | https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/floods/how-prepare.html | CA | Don't try to shut off electricity if any water is present. |
| S4 | FEMA (Ready.gov) | Safety Skills \| Ready.gov | https://www.ready.gov/safety-skills | US | The main water valve is where the line enters the house, not the street valve; close it fully and replace it if it won't close. Shut off individual circuits before the main. If you smell gas, get everyone out and call from a neighbour's home; only a qualified professional can turn gas back on. |
| S5 | Enbridge Gas | Smell Natural Gas \| Enbridge Gas | https://www.enbridgegas.com/safety/smell-gas | CA, US | Leave immediately, leaving doors and windows open if you can do so safely without delay; once safely away, call the emergency line or 911; don't use phones, switches or electronics, or turn lights or appliances on or off; don't search for the leak. |
| S6 | PG&E | Gas Safety \| PG&E | https://www.pge.com/en/outages-and-safety/safety/gas-safety.html | US | The main gas shutoff valve is normally near the gas meter. |
| S7 | Enbridge Gas | Heating With Gas \| Ontario \| Enbridge Gas | https://www.enbridgegas.com/ontario/using-natural-gas/heating-with-gas | CA | Always turn off the power switch before opening your furnace; close the access panel before switching it back on. |
| S8 | Canadian Propane Association | Wildfires Safety For Propane Users (fact sheet, PDF, 2023) | https://propane.ca/wp-content/uploads/2023/06/CPA_Wildfires-Safety-Fact-Sheet-2023.pdf | CA | "Any time you smell propane": flames out; people out, don't go back in until experts say it is safe; propane off if it is safe to do so, at the main supply valve on the tank; call your propane retailer, or fire services if you can't reach them; don't use the system until a qualified inspector checks it. Also: know how and where to shut off the outdoor propane supply and indoor appliances; ask your propane supplier. |
| S9 | Railroad Commission of Texas, Alternative Fuels Research & Education Division | Propane Safety Tips for the Home (pamphlet, PDF) | https://www.rrc.texas.gov/media/rtyfcsh0/homesafehome.pdf | US | "What to do if you smell gas": put out flames; everyone leaves without using electric switches, appliances, thermostats or telephones; close the gas shutoff valve on the propane tank or cylinder; call your propane supplier and/or fire department from a cellphone or a neighbour's phone; don't reopen the supply valve or re-enter until a technician or emergency personnel say it's safe. Also: know how to shut off the gas supply from your tank; ask your propane supplier if you don't. |
| S10 | Mississippi Insurance Department, State Fire Marshal (publisher); written by the Propane Education & Research Council (© 2005, PRC 003121) | Propane Safety Information (PDF) | https://www.mid.ms.gov/sfm/pdf/PropaneSafetyInformation.pdf | US | "If you smell gas": no flames or sparks (put out smoking materials and open flames; don't operate lights, appliances, telephones or cell phones); leave the area immediately, get everyone out; turn off the main gas supply valve on your propane tank if it is safe to do so; from a neighbour's home call your propane retailer, or 911 or the local fire department; don't return until the retailer says it's safe; get the system checked before using appliances. **Note:** an industry body (PERC) wrote the sheet, and the state fire marshal publishes it. |
| S11 | MidAmerican Energy (utility) | Electrical panel safety tips | https://midamericanenergy.com/articles/electrical-panel-safety-tips | US | Panels are typically in a home's basement, utility closet or garage. |
| S12 | Touchstone Energy Cooperatives | Understanding the Ins and Outs of Your Electrical Panel | https://www.touchstoneenergy.com/understanding-ins-and-outs-your-electrical-panel | US | Most panels are in basements, garages or utility rooms; some apartments have them in hallway closets or kitchen pantries. |

### Who to call

| Who | Number | Where to find it |
|---|---|---|
| Fire, police, ambulance | 911 (pre-filled) | — |
| Gas emergency line (with the Gas row) | blank | "On your gas bill or your gas company's website." (S5 shows the line on the gas company's site) |
| Propane supplier (with a Propane row) | blank | "Write down your propane supplier's name and number." (S9) |
| Power company | blank | "On your electricity bill." |
| Home insurer | blank, plus a blank for the policy number | "On your policy documents or your insurer's app." |
| Neighbour with a key | one row: the phone under Number, the name beside it (a grey "Neighbour's name" hint the buyer types over) | — |

Utility numbers are never filled in for the buyer.

### Trades (pulled from Contractors)

Eight rows that mirror Contractors rows 3–10 (the first eight trades): trade, name and phone. They fill themselves in, so nobody types them twice, and they are locked.

```
A  =Contractors!A3&""
B  =Contractors!B3&""
C  =Contractors!C3&""
```

All three are formula cells under the soft guard. Changes are made on the Contractors tab.

---


## Tab 6: Contractors

Header line: "The people you call. Add them once, and their names and numbers show up on your Emergency tab." Every column is buyer-edited except Last used, which fills itself in and is locked. Rows 3 to 14. Trades are filled in at build, in this order. The first eight rows feed the Emergency tab, so the most urgent trades come first.

| Trade | Shows when |
|---|---|
| Plumber | always |
| Electrician | always |
| Heating and cooling | always |
| Gas fitter | `has_gas` **[new]** |
| Roofer | not a condo |
| Condo manager or board | `home_type` = condo or townhouse (the old engine rule) |
| Septic service | `sewer` = septic **[v2]** |
| Well and pump service | `water_source` = well **[v2]** |
| Chimney sweep | `has_chimney` **[v2]** |
| Garage door | `has_garage` **[v2]** |
| (blank rows) | to make up 12 rows |

Columns: **Trade**, **Name**, **Phone** (stored as text, so leading characters stay), **Email**, **Last used** (date; formula, locked: the latest Service log date whose Pro's name is this contractor, blank if none: `E2  =IF(B2="","",IF(SUMPRODUCT(MAX(('Service log'!$E$3:$E$2002=B2)*'Service log'!$J$3:$J$2002))=0,"",SUMPRODUCT(MAX(('Service log'!$E$3:$E$2002=B2)*'Service log'!$J$3:$J$2002))))`), **Notes**.

---

## What the writer step needs from the engine (not built yet)

One input object per buyer. All of it is **[new]** as a v2 contract, even where the old engine had something similar.

- **home:** `first_name`, `place_name`, `country`, `home_type`, `year_built`, the system type and age keys above, and `has_*` flags.
- **tasks:** one entry per selected task: `id`, `title`, `category`, `frequency`, `every_years`, `priority` (after `climate_boost`), `plan_dates` (1 or 2 dates, after levelling and catch-ups), `due_month_label`, `task_url`.
- **systems:** one entry per My home row: name and type, plan year, plan source, life low and high, tip. (`watch_at_least` stays in the plan but no longer sets Watch.)
- **tasks[].how_often** (plan 1.4.0): the plain-words How often.

---

## Decisions and open questions

**Decided by Dapo (2026-11-30, two rounds):**
1. Seasonal monthly tasks get a "Seasonal, every N days" rule that counts only inside the season window, jumps to the next window's start, and gives no reminders in the off-season.
2. After-storm tasks stay off My tasks.
3. City uses GeoNames, shown as "near [place]", credited on the site's credits page and the Start here tab. Downloaded.
4. Every Emergency line is sourced. The gas line keeps Enbridge's wording with no valve step.
5. Flexible yearly tasks repeat every 365 days.
6. The task page column is hidden until task pages exist.
7. All lifespans get their own sourcing step before the writer step.
8. My home skips the roof row for condos, leaves out window units and evaporative coolers, and uses the same three colours.
9. Propane gets its own rows at launch, worded to match the sources: S8 for Canada; for the US, S10 (Mississippi State Fire Marshal, main) with S9 (Texas) second.
10. Propane rows keep the tank-valve step, as the sources say (approved). Both rows start with leaving and avoiding flames and switches.
11. Gas type screen 13a is added to the intake spec, shown only for homes with gas.
12. The Canadian name-shortening rule is approved. Where GeoNames has no name, the City line falls back to the province or state.

13. The US propane row uses the Mississippi State Fire Marshal sheet (S10) as the main source, worded as the sheet says, with Texas (S9) kept as a second source.
14. Lifespans come from `data/systems.json` (sourced 2026-11-30): asphalt roof 15–30 (Allstate Canada), flat roof 15–25 (EPDM), open-ended figures shown as the source says ("20+ years", "about 10 years"), DOE figures stand where NRCan has none.
15. Status rule for My home and What's coming: OK below the low end, Watch from the low end to the high end, Plan to replace past the high end; open-ended figures are Watch from the stated number. A system estimated as replaced once is at least Watch; an open-ended estimate uses half the stated number (approved).
16. Mini-split uses the DOE chart's 12–15 years. Systems with no figure show "No typical life on record. Ask a pro at your next service." in Status (My home and What's coming).

**Decided by Dapo (review of e0a31e9, 2026-12-03):**
17. The Service log is the one place buyers record work. My tasks Last done is a formula: the latest Service log date for that job, blank if none. Buyers can edit only Notes on My tasks.
18. "Repeat rule" is replaced by a locked "How often" column in plain words; the machine rule moves to a hidden column (AB since item 22). Every helper column is hidden.
19. Status depends on age only, everywhere (My home, What's coming, the plan). An estimated age never sets Watch by itself. Source says "From your answers", never "You told us". My home gets a When to plan column and a note under the table.
20. Emergency: the header line is Dapo's sentence, "How" is renamed "What to do in an emergency", and the electrical panel's Where to look names real places.
21. Every tab gets a one-line header. Start here: Your home first, then How to use, then the GeoNames credit in small text.

**Decided by Dapo (log follow-up, 2026-12-03):**
22. Tab order: Start here, Service log, My tasks, My home, Emergency, Contractors. Every header line says whether the buyer fills the tab in or it fills itself in.
23. Service log: dates only (picker in Google, rejected in Excel if not a date, one display format); Job list matches My tasks exactly; "What you found or did (optional)" with a grey example; Done by (Me (DIY) or A pro) and an optional Pro's name from Contractors; separate Receipt and Photo columns, pictures in the cell.
24. My tasks: new header line; a locked Last done by column; every column but Notes locked.
25. Start here: four steps that follow the flow.

**Open:** a typical life for tile or slate roofs (no figure on record until Dapo picks one).
