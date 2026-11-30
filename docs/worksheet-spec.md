# Worksheet spec: the buyer's Google Sheet and Excel file

Spec only; nothing is built yet. Written 2026-11-30 after the climate step was approved (0efb724). Updated the same day with Dapo's decisions: a seasonal repeat type, after-storm tasks kept off My tasks, GeoNames place names (licence checked, not yet used), and sourced Emergency lines.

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
- **Allowed:** IF, AND, OR, NOT, IFERROR, ISNUMBER, INT, MOD, DATE, YEAR, MONTH, DAY, TODAY, MIN, MAX, LEFT, MID, FIND, VALUE, COUNTIF, INDEX, MATCH, HYPERLINK.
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

**Place names (GeoNames).** <a id="place-names-geonames"></a>The City line on Start here shows "near [place]". The place comes from the GeoNames postal code files.
- **Licence:** the GeoNames postal code readme (https://download.geonames.org/export/zip/readme.txt, read 2026-11-30) says the data is under a Creative Commons Attribution 4.0 licence (CC BY 4.0). CC BY 4.0 allows commercial use.
- **Credit needed:** credit GeoNames. The readme says a link to www.geonames.org is enough. CC BY 4.0 also asks for a link to the licence and a note if the data was changed. Proposed credit, at the foot of Start here and in the PDF: "Place names from GeoNames (www.geonames.org), CC BY 4.0, shortened for display."
- **What it covers:** the main file has only the first three characters of Canadian postal codes (the FSA), which matches the climate lookup. Full Canadian codes are in a separate file, which we don't need. US rows are 5-digit ZIPs.
- **Matching:** names are looked up by the buyer's own postal code, not by the climate lookup key. When there's no match, the City line shows the postal code's first part instead (**Proposed**).
- The data comes "as is", with no promise of accuracy. **Not downloaded or used yet**, as Dapo asked.

**Labels.** Plain English and sentence case, with no codes or field names visible. Each tab freezes its header row and puts a filter on it.

**Colours.** Status cells are coloured by conditional formatting on the status text, not by the formula. That makes both apps show the same colours. Fill colours: red `#F4C7C3`, yellow `#FCE8B2`, green `#B7E1CD`, with dark text.

---

## Tab 1: Start here

**How to use this sheet** (short, fixed text):
1. My tasks lists every task in your plan once. When you finish one, type the date in **Last done**. The next date and the colour update by themselves.
2. Red is overdue, yellow is due within 30 days, green is done.
3. You can change **Last done**, **Repeat rule** and **Notes**. The other columns are worked out for you.
4. To re-sort, use the filter button on the **Next due** heading. In Excel, first choose Review > Unprotect Sheet (no password).
5. Fill in the Emergency tab and print it. Keep it near your main water shutoff or on the fridge.
6. Add your contractors once. Their names and numbers show up on the Emergency tab.

**Your home:**

| Label | Shows | Field |
|---|---|---|
| First name | e.g. "Dana" | intake "First name" (no key in the v2 spec yet; propose `first_name`) **[new]** |
| City | "near [place]", e.g. "near Calgary, AB" | `place_name` **[new]**, from GeoNames postal code data (see [Place names](#place-names-geonames)). Not downloaded or used yet. |
| Home type | Detached, Townhouse, Condo, Mobile home | `home_type` **[v2]**. "Not sure" shows as Detached, the old default (`intake.py`) **[old]**. |
| Year built | Before 1950, 1950–79, 1980–99, 2000–14, 2015 or later, Not sure | `year_built` **[v2]** (range label, not a year) |

---

## Tab 2: My tasks

One row per task the plan selected, never repeated by month. Rows are sorted by **Next due** when the file is built, then by priority (highest first), then by task name.

**After-storm tasks** (`frequency: "as_needed"`, 10 tasks) are left out of this tab (decided). They live on the PDF's "After a storm" page.

### Columns

| Col | Heading | Buyer edits? | Filled by | Field |
|---|---|---|---|---|
| A | Task | no | text | `title` **[v2]** |
| B | Part of home | no | text | `category` **[v2]**, shown as its label ("Heating & cooling" and so on). The label map exists only as `data/schema.json` `categories` **[old]**. |
| C | Due month | no | text from the plan, e.g. "April", "April and October", "Monthly, October to April" | months of the plan's scheduled dates: `Task.slots` / `Task.months` **[old]**. The label is `due_month_label` **[new]**. |
| D | Repeat rule | **yes** (drop-down, warning only) | text, see [Repeat rules](#repeat-rules) | from `frequency`, `every_years`, `timing` **[v2]** |
| E | Last done | **yes** (date, warning only) | blank at build | — |
| F | Next due | no | formula | uses K–Y |
| G | Status | no | formula | uses D, E, F |
| H | Task page | no | `=HYPERLINK(url,"Open")` | `task_url` **[new]**. No task pages exist yet. |
| I | Notes | **yes** | blank at build | — |
| J | (hidden) Task ID | no | text | `id` **[v2]** |
| K | (hidden) Plan date 1 | no | date | the plan's first upcoming date for this task: `Occurrence.date` / `Task.once_date` **[old]** |
| L | (hidden) Plan date 2 | no | date or blank | second date for twice-yearly tasks (a second `Occurrence.date` **[old]**) |
| M | (hidden) Years | no | formula | years between climate-event repeats |
| N | (hidden) Count from | no | formula | last done plus a gap, see below |
| O | (hidden) Candidate 1 | no | formula | |
| P | (hidden) Candidate 2 | no | formula | |
| Q | (hidden) Season 1 start | no | number, month and day as MMDD (e.g. 1001) | seasonal tasks only: `season_windows` **[new]**, from the climate lookup dates `heating_season_start`, `cooling_season_start`, `humid_season_start` **[v2]** |
| R | (hidden) Season 1 end | no | number, MMDD (e.g. 430) | `heating_season_end`, `cooling_season_end` **[v2]**. The humid season has no end date in the lookup; the old engine used 4 months from the start and fell back to the cooling season when there was no humid season **[old]**. |
| S | (hidden) Season 2 start | no | MMDD or blank | a second window, for a task with two seasons (hvac-filter-check: heating, plus cooling when there's central AC or a heat pump) |
| T | (hidden) Season 2 end | no | MMDD or blank | |
| U | (hidden) Seasonal count | no | formula | last done + N, for seasonal rules |
| V | (hidden) Count in season | no | formula | TRUE if U falls inside a window |
| W | (hidden) Next start 1 | no | formula | next start of window 1 after U |
| X | (hidden) Next start 2 | no | formula | next start of window 2 after U |
| Y | (hidden) Today in season | no | formula | TRUE if today falls inside a window |

### Repeat rules

The drop-down offers: `One time`, `Seasonal, every 30 days` (only on rows that have a season window), `Climate event`, `Climate event, every 2 years` up to `every 6 years`, and `Every 7 days`, `Every 30 days`, `Every 90 days`, `Every 180 days`, `Every 365 days`, `Every 730 days`, `Every 1095 days`. Because it only warns, a buyer can also type their own, like "Every 45 days".

How each `frequency` value maps when the file is built:

| `frequency` (count) | Timing | Repeat rule at build |
|---|---|---|
| `once` (10) | any | One time |
| `yearly` (91) | climate anchor | Climate event |
| `yearly` (22) | flexible | **Proposed:** Every 365 days |
| `twice_yearly` (17) | two anchors | Climate event (two plan dates in K and L) |
| `every_n_years` (10) | climate anchor | Climate event, every N years (N = `every_years`) |
| `every_n_years` (1, wh-anode-check) | flexible | Every 1095 days (N × 365) |
| `monthly` (5) | heating, cooling or humid season | Seasonal, every 30 days (decided): mini-split-filters, dehumidifier-maintain, wood-burning-ash-check, pool-water-check, hvac-filter-check (two windows) |
| `monthly` (4) | all year (`season: "year"`) | Every 30 days: garage-door-safety-test, hot-tub-filter, softener-salt, alarm-test-monthly |
| `as_needed` (10) | after an event | not listed (see above) |

Seasonal tasks count every N days inside the task's season window only. When the next count would land outside the window, Next due jumps to the start of the next window. In the off-season the row shows "Off season", with no colour and no reminder.

### Formulas (row 2; copy down)

```
M2  =IF(LEFT(D2,21)="Climate event, every ",VALUE(MID(D2,22,FIND(" ",D2,22)-22)),1)
N2  =IF(E2="","",E2+IF(L2="",365*M2-183,45))
O2  =IF(N2="","",IF(DATE(YEAR(N2),MONTH(K2),DAY(K2))>N2,DATE(YEAR(N2),MONTH(K2),DAY(K2)),DATE(YEAR(N2)+1,MONTH(K2),DAY(K2))))
P2  =IF(OR(N2="",L2=""),"",IF(DATE(YEAR(N2),MONTH(L2),DAY(L2))>N2,DATE(YEAR(N2),MONTH(L2),DAY(L2)),DATE(YEAR(N2)+1,MONTH(L2),DAY(L2))))
U2  =IF(OR(E2="",LEFT(D2,10)<>"Seasonal, "),"",E2+VALUE(MID(D2,17,FIND(" ",D2,17)-17)))
V2  =IF(U2="","",OR(IF(Q2<=R2,AND(MONTH(U2)*100+DAY(U2)>=Q2,MONTH(U2)*100+DAY(U2)<=R2),OR(MONTH(U2)*100+DAY(U2)>=Q2,MONTH(U2)*100+DAY(U2)<=R2)),AND(S2<>"",IF(S2<=T2,AND(MONTH(U2)*100+DAY(U2)>=S2,MONTH(U2)*100+DAY(U2)<=T2),OR(MONTH(U2)*100+DAY(U2)>=S2,MONTH(U2)*100+DAY(U2)<=T2)))))
W2  =IF(U2="","",IF(DATE(YEAR(U2),INT(Q2/100),MOD(Q2,100))>U2,DATE(YEAR(U2),INT(Q2/100),MOD(Q2,100)),DATE(YEAR(U2)+1,INT(Q2/100),MOD(Q2,100))))
X2  =IF(OR(U2="",S2=""),"",IF(DATE(YEAR(U2),INT(S2/100),MOD(S2,100))>U2,DATE(YEAR(U2),INT(S2/100),MOD(S2,100)),DATE(YEAR(U2)+1,INT(S2/100),MOD(S2,100))))
Y2  =IF(Q2="","",OR(IF(Q2<=R2,AND(MONTH(TODAY())*100+DAY(TODAY())>=Q2,MONTH(TODAY())*100+DAY(TODAY())<=R2),OR(MONTH(TODAY())*100+DAY(TODAY())>=Q2,MONTH(TODAY())*100+DAY(TODAY())<=R2)),AND(S2<>"",IF(S2<=T2,AND(MONTH(TODAY())*100+DAY(TODAY())>=S2,MONTH(TODAY())*100+DAY(TODAY())<=T2),OR(MONTH(TODAY())*100+DAY(TODAY())>=S2,MONTH(TODAY())*100+DAY(TODAY())<=T2)))))
F2  =IFERROR(IF(E2="",K2,IF(D2="One time","",IF(LEFT(D2,10)="Seasonal, ",IF(V2,U2,IF(X2="",W2,MIN(W2,X2))),IF(LEFT(D2,6)="Every ",E2+VALUE(MID(D2,7,FIND(" ",D2,7)-7)),IF(P2="",O2,MIN(O2,P2)))))),"Check last done or repeat rule")
G2  =IF(AND(D2="One time",E2<>""),"Done",IF(NOT(ISNUMBER(F2)),"",IF(AND(LEFT(D2,10)="Seasonal, ",Y2=FALSE),"Off season",IF(F2<TODAY(),"Overdue",IF(F2<=TODAY()+30,"Due soon",IF(E2<>"","Up to date","Not due yet"))))))
```


What they do:
- **No last done yet:** Next due is the plan's date (K).
- **One time:** once last done is filled in, Next due goes blank and Status says Done.
- **Every N days:** Next due is last done + N.
- **Seasonal, every N days:** Next due is last done + N if that date falls inside a season window. Otherwise it's the start of the next window (the earlier one, for a task with two windows). Windows can run across New Year (for example, heating season Oct 1 to Apr 30 is stored as 1001 to 430). Before any last-done date, Next due is the plan's first in-season date (K).
- **Climate event:** Next due is the next plan date (same month and day as the plan) that falls at least half a cycle after last done. That gap is 182 days for a yearly task, N × 365 − 183 days for every N years, and 45 days between the two dates of a twice-yearly task. Without the gap, "next year's date" breaks at the year end. For example, a January task done late, on December 20, would come up again in three weeks.
- **Plan dates fall on Saturdays** (from the engine), and later years keep the same month and day, so they won't always fall on a Saturday. A plan date of Feb 29 rolls to Mar 1 in other years, the same in both apps.
- **Typed text** in Last done that isn't a date, or a seasonal rule on a row with no season window, shows "Check last done or repeat rule" instead of an error.

### Status colours (conditional formatting on G)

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

## Tab 3: My home

One row per big system the home has. There are no cost ranges here; they stay in the PDF.

### Which rows appear

| System | Shows when | Type field |
|---|---|---|
| Roof | any home except condo (**Proposed**: condo owners rarely own the roof) | `roof_material` **[v2]** |
| Heating | `heating_type` isn't "not sure" or "other" | `heating_type` **[v2]**, `boiler_fuel` **[v2]** |
| Water heater | `water_heater_type` isn't "not sure" | `water_heater_type` **[v2]** |
| Air conditioning | `cooling_type` = central AC, or a heat pump or mini-split for cooling when heating isn't the same unit | `cooling_type` **[v2]** |
| Sump pump | `has_sump_pump` | `has_sump_pump` **[v2]** |

A heat pump or mini-split used for both heating and cooling gets one row (Heating), as in the old engine. Window units and evaporative coolers get no row (**Proposed**).

### Columns

| Col | Heading | Buyer edits? | Filled by | Field |
|---|---|---|---|---|
| A | System and type | no | text, e.g. "Heating: gas furnace" | type field above **[v2]** |
| B | Year installed | **yes** | number, see rule below | see rule |
| C | Source | no | formula | `=IF(B2=I2,J2,"You told us")` |
| D | Age (years) | no | formula | `=IF(B2="","",YEAR(TODAY())-B2)` |
| E | Typical life | no | text, e.g. "15–20 years" | `life` **[old]** (`systems.json`); see gaps |
| F | Status | no | formula | below |
| G | Make, model, serial | **yes** | blank | — |
| H | Notes | **yes** | blank, or the "find the real age" tip for estimated rows | `tip` **[old]** |
| I | (hidden) Plan year | no | number | year from the rule below |
| J | (hidden) Plan source | no | "You told us" or "Estimated from year built" | |
| K | (hidden) Life low | no | number | `life[0]` **[old]** |
| L | (hidden) Watch at least | no | "Yes" or blank | set when the rule assumes the system was replaced once **[old]** |

```
F2  =IF(OR(D2="",K2=""),"",IF(D2>=K2,"Plan to replace",IF(OR(D2>=0.6*K2,AND(B2=I2,L2="Yes")),"Watch","OK")))
```

That is the old engine's rule (`build_systems`): age at or past the low end of the life means "Plan to replace", at least 60% of it means "Watch", and a system assumed to have been replaced is at least Watch. The Watch floor drops away once the buyer types a different year, and Source then switches to "You told us".

**Proposed colours:** OK green, Watch yellow, Plan to replace red, using the same fills as My tasks.

### Year installed rule (filled at build)

- **Buyer gave an age range:** year = this year minus the middle of the range: under 5 → 2.5, 5–10 → 7.5, 10–15 → 12.5, over 15 → 17.5, rounded. These come from `AGE_MID` **[old]**. Source: "You told us".
  - Age fields: `roof_age` **[v2]**. Heating and water heater ages are asked on screens 4 and 6, but the v2 spec doesn't name their keys. The old engine read `heating.age` and `water_heater.age` **[old]**; I propose `heating_age` and `water_heater_age` **[new]**.
- **Buyer said "not sure", or wasn't asked** (AC and sump pump have no age question): this follows PRODUCT §6.1 and the old engine.
  - Home younger than the low end of the life: assume it's original. Year = build year, the middle of the `year_built` range (`YEAR_MID` **[old]**: 1940, 1965, 1990, 2007, 2019).
  - Home older than that, or build year not sure: assume it was replaced once. Age = (low + high) ÷ 4, and "Watch at least" = Yes.
  - Source: "Estimated from year built" in both cases. That label is a little off when the build year is also unknown, but it's one of the two labels the brief gives.

### Lifespan gaps

v2 has no systems file. The old `systems.json` (unsourced) and PRODUCT §6.1 cover gas furnace, oil furnace, boiler, heat pump/mini-split, central AC, gas and electric tank water heaters, tankless water heater (§6.1 only) and the five roof types (§6.1; `systems.json` has asphalt only). There's no figure anywhere for electric furnace, electric baseboard, in-floor heating, wood stove, heat pump water heater or sump pump. A v2 `data/systems.json` **[new]** with verified sources is needed before the writer step. Until a system has a figure, Typical life and Status stay blank.

---

## Tab 4: Emergency

One printable page: portrait, fit to one page, print area set, gridlines off. Blanks are bordered boxes to write in by hand or type in.

### Shutoffs

Every "How" and "Where to look" line below comes from a page I opened and read on 2026-11-30 (sources S1–S7 in the next table). The lines say only what the sources say. Where no source covers something, the line gives no instructions and points the buyer to someone who can show them.

| Shutoff | Shows when | Where it is | How (one line) | Where to look |
|---|---|---|---|---|
| Main water shutoff | always | blank | "Close the main valve all the way. If it's stuck or won't close fully, have it replaced." (S4; S2 says to learn how to shut off your water) | "Where the main water line comes into the house. It's not the street valve in the box at the curb, which needs a special tool." (S4) In a condo, add: "Ask your building manager." |
| Gas | the home has natural gas: a gas furnace, gas boiler, gas water heater, gas fireplace or gas stove. That's `has_gas` **[new]**, worked out from `heating_type`, `boiler_fuel`, `water_heater_type`, `has_gas_fireplace` and `has_gas_range` **[v2]**. | blank | "If you smell gas or hear hissing, leave right away, leaving the door open behind you if you can do it without delay. Don't use phones, switches or lights. Once you're safely away, call your gas company's emergency line or 911." (S5) | "Your main gas valve is usually near the gas meter. If the gas is ever shut off, only a qualified professional should turn it back on." (S6, S4) |
| Electrical panel | always | blank | "To cut all power, switch off each breaker first, then the main one. Never touch the panel with wet hands, on a damp floor, or if there's any water nearby." (S4, S2, S3) | "Write down where it is as part of your emergency plan." (S1) |
| Furnace switch | `heating_type` = gas, oil or electric furnace **[v2]**. Boilers are left out: no source covers a boiler switch. | blank | "Turn this switch off before opening the furnace, and close the access panel before turning it back on." (S7) | "Ask your heating technician to show you at the next service." (no source gives a location) |

**The gas line on purpose leaves out turning the valve.** Enbridge Gas (S5) says to leave and call once you're safely away, and not to try to deal with the leak yourself. Ready.gov (S4) and PG&E (S6) do tell people to turn the gas off at the outside valve if they can. Following Dapo's rule, the line follows the leave-and-call advice and never tells people to turn the valve. Enbridge serves Ontario, Quebec and several US states, so the same line works in both countries.

**Propane** isn't covered. S5 is about natural gas, and the intake lumps "gas/propane furnace" together. Until a propane source is found, the Gas row shows only for natural gas appliances, and propane homes get no gas row (open item below).

### Sources for the Emergency tab

All retrieved 2026-11-30. When the writer step is built, each one goes into the house source format (`data/schema/source.schema.json`).

| # | Publisher | Page title | URL | Country | Backs |
|---|---|---|---|---|---|
| S1 | Public Safety Canada (Get Prepared) | Make an Emergency Plan - Canada.ca | https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/make-plan.html | CA | An emergency plan records where the water valve, electrical panel and gas valve are. |
| S2 | Public Safety Canada (Get Prepared) | Power outages - Get prepared - Canada.ca | https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/power-outages/how-prepare.html | CA | Learn how to shut off your water; don't touch the breaker or fuse panel with wet hands or while standing on a damp floor. |
| S3 | Public Safety Canada (Get Prepared) | Floods – Get prepared - Canada.ca | https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/floods/how-prepare.html | CA | Don't try to shut off electricity if any water is present. |
| S4 | FEMA (Ready.gov) | Safety Skills \| Ready.gov | https://www.ready.gov/safety-skills | US | The main water valve is where the line enters the house, not the street valve; close it fully and replace it if it won't close. Shut off individual circuits before the main. If you smell gas, get everyone out and call from a neighbour's home; only a qualified professional can turn gas back on. |
| S5 | Enbridge Gas | Smell Natural Gas \| Enbridge Gas | https://www.enbridgegas.com/safety/smell-gas | CA, US | Leave immediately, leaving doors and windows open if you can do so safely without delay; once safely away, call the emergency line or 911; don't use phones, switches or electronics, or turn lights or appliances on or off; don't search for the leak. |
| S6 | PG&E | Gas Safety \| PG&E | https://www.pge.com/en/outages-and-safety/safety/gas-safety.html | US | The main gas shutoff valve is normally near the gas meter. |
| S7 | Enbridge Gas | Heating With Gas \| Ontario \| Enbridge Gas | https://www.enbridgegas.com/ontario/using-natural-gas/heating-with-gas | CA | Always turn off the power switch before opening your furnace; close the access panel before switching it back on. |

### Who to call

| Who | Number | Where to find it |
|---|---|---|
| Fire, police, ambulance | 911 (pre-filled) | — |
| Gas emergency line (only with `has_gas`) | blank | "On your gas bill or your gas company's website." (S5 shows the line on the gas company's site) |
| Power company | blank | "On your electricity bill." |
| Home insurer | blank, plus a blank for the policy number | "On your policy documents or your insurer's app." |
| Neighbour with a key | blank for the name, blank for the phone | — |

Utility numbers are never filled in for the buyer.

### Trades (pulled from Contractors)

Eight rows that mirror Contractors rows 2–9: trade, name and phone.

```
A  =Contractors!A2&""
B  =Contractors!B2&""
C  =Contractors!C2&""
```

All three are formula cells under the soft guard. Changes are made on the Contractors tab.

---

## Tab 5: Service log

Empty at build, with 50 formatted rows. Every column is buyer-edited.

| Heading | Format |
|---|---|
| Date | date, `mmm d, yyyy` |
| System | drop-down, warning only: the names in My home column A, plus "Other" (a list from a range, which works in both apps) |
| What was done | text |
| Who did it | text |
| Cost (CAD) / Cost (USD) | `$#,##0.00`; heading from `country` **[new]** |
| Receipt or photo link | text or link |

---

## Tab 6: Contractors

Every column is buyer-edited. Trades are filled in at build, in this order. The first eight rows feed the Emergency tab, so the most urgent trades come first.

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

Columns: **Trade**, **Name**, **Phone** (stored as text, so leading characters stay), **Email**, **Last used** (date), **Notes**.

---

## What the writer step needs from the engine (not built yet)

One input object per buyer. All of it is **[new]** as a v2 contract, even where the old engine had something similar.

- **home:** `first_name`, `place_name`, `country`, `home_type`, `year_built`, the system type and age keys above, and `has_*` flags.
- **tasks:** one entry per selected task: `id`, `title`, `category`, `frequency`, `every_years`, `priority` (after `climate_boost`), `plan_dates` (1 or 2 dates, after levelling and catch-ups), `due_month_label`, `task_url`.
- **systems:** one entry per My home row: name and type, plan year, plan source, life low and high, watch at least, tip.

---

## Decisions and open questions

**Decided by Dapo (2026-11-30):**
1. Seasonal monthly tasks get a "Seasonal, every N days" rule that counts only inside the season window, jumps to the next window's start, and gives no reminders in the off-season. Done in Tab 2.
2. After-storm tasks stay off My tasks. Done.
3. City uses GeoNames, shown as "near [place]". The licence is checked (CC BY 4.0, commercial use allowed, credit and a link to geonames.org). **Waiting for Dapo's go-ahead before downloading or using it.**
4. Every Emergency "How" line is sourced (S1–S7). The gas line follows the leave-and-call advice and never tells people to turn the valve. Done in Tab 4.

**My recommendation on the other four (Dapo to decide):**
5. **Flexible yearly tasks:** use "Every 365 days" from last done. The engine only picks their month to spread the load, so there's no climate date to keep.
6. **Task page links:** keep column H in the layout but hidden until task pages exist. The writer shows it once `task_url` is filled in.
7. **Lifespans:** research all of them, including the existing unsourced ones, as their own sourced step before the writer step. Typical life and Status stay blank until then.
8. **My home extras:** yes to all three. Skip the roof row for condos, skip window units and evaporative coolers, and use the same red, yellow and green as My tasks.

**New open item:**
9. **Propane:** no source yet for a propane leak or tank shutoff, so propane homes get no gas row. I recommend adding a propane source (a propane supplier's or provincial or state safety page) in the same sourcing pass as item 7.
