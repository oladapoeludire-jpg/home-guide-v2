# Worksheet spec: the buyer's Google Sheet and Excel file

Spec only; nothing is built yet. Written 2026-11-30 after the climate step was approved (0efb724).

The buyer gets one workbook in two formats, a Google Sheet and an Excel (.xlsx) file, with the same tabs, columns, formulas and colours in both. Anything marked **Proposed** is my default for a case the brief doesn't cover; each one is listed under [Questions for Dapo](#questions-for-dapo).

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
- **Allowed:** IF, AND, OR, NOT, IFERROR, ISNUMBER, DATE, YEAR, MONTH, DAY, TODAY, MIN, MAX, LEFT, MID, FIND, VALUE, COUNTIF, INDEX, MATCH, HYPERLINK.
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
| City | e.g. "Calgary, AB" | `place_name` **[new]**. The climate lookup has no place names. Needs a source (see questions). |
| Home type | Detached, Townhouse, Condo, Mobile home | `home_type` **[v2]**. "Not sure" shows as Detached, the old default (`intake.py`) **[old]**. |
| Year built | Before 1950, 1950–79, 1980–99, 2000–14, 2015 or later, Not sure | `year_built` **[v2]** (range label, not a year) |

---

## Tab 2: My tasks

One row per task the plan selected, never repeated by month. Rows are sorted by **Next due** when the file is built, then by priority (highest first), then by task name.

**After-storm tasks** (`frequency: "as_needed"`, 10 tasks) have no due date. **Proposed:** leave them out of this tab. They stay on the PDF's "After a storm" page.

### Columns

| Col | Heading | Buyer edits? | Filled by | Field |
|---|---|---|---|---|
| A | Task | no | text | `title` **[v2]** |
| B | Part of home | no | text | `category` **[v2]**, shown as its label ("Heating & cooling" and so on). The label map exists only as `data/schema.json` `categories` **[old]**. |
| C | Due month | no | text from the plan, e.g. "April", "April and October", "Monthly, October to April" | months of the plan's scheduled dates: `Task.slots` / `Task.months` **[old]**. The label is `due_month_label` **[new]**. |
| D | Repeat rule | **yes** (drop-down, warning only) | text, see [Repeat rules](#repeat-rules) | from `frequency`, `every_years`, `timing` **[v2]** |
| E | Last done | **yes** (date, warning only) | blank at build | — |
| F | Next due | no | formula | uses K–P |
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

### Repeat rules

The drop-down offers: `One time`, `Climate event`, `Climate event, every 2 years` up to `every 6 years`, and `Every 7 days`, `Every 30 days`, `Every 90 days`, `Every 180 days`, `Every 365 days`, `Every 730 days`, `Every 1095 days`. Because it only warns, a buyer can also type their own, like "Every 45 days".

How each `frequency` value maps when the file is built:

| `frequency` (count) | Timing | Repeat rule at build |
|---|---|---|
| `once` (10) | any | One time |
| `yearly` (91) | climate anchor | Climate event |
| `yearly` (22) | flexible | **Proposed:** Every 365 days |
| `twice_yearly` (17) | two anchors | Climate event (two plan dates in K and L) |
| `every_n_years` (10) | climate anchor | Climate event, every N years (N = `every_years`) |
| `every_n_years` (1, wh-anode-check) | flexible | Every 1095 days (N × 365) |
| `monthly` (9) | a season or all year | **Proposed:** Every 30 days |
| `as_needed` (10) | after an event | not listed (see above) |

Monthly tasks are mostly seasonal (for example, heating season only). "Every 30 days" keeps counting through the off-season, and the Due month column shows the season. This is a question for Dapo.

### Formulas (row 2; copy down)

```
M2  =IF(LEFT(D2,21)="Climate event, every ",VALUE(MID(D2,22,FIND(" ",D2,22)-22)),1)
N2  =IF(E2="","",E2+IF(L2="",365*M2-183,45))
O2  =IF(N2="","",IF(DATE(YEAR(N2),MONTH(K2),DAY(K2))>N2,DATE(YEAR(N2),MONTH(K2),DAY(K2)),DATE(YEAR(N2)+1,MONTH(K2),DAY(K2))))
P2  =IF(OR(N2="",L2=""),"",IF(DATE(YEAR(N2),MONTH(L2),DAY(L2))>N2,DATE(YEAR(N2),MONTH(L2),DAY(L2)),DATE(YEAR(N2)+1,MONTH(L2),DAY(L2))))
F2  =IFERROR(IF(E2="",K2,IF(D2="One time","",IF(LEFT(D2,6)="Every ",E2+VALUE(MID(D2,7,FIND(" ",D2,7)-7)),IF(P2="",O2,MIN(O2,P2))))),"Check last done")
G2  =IF(AND(D2="One time",E2<>""),"Done",IF(NOT(ISNUMBER(F2)),"",IF(F2<TODAY(),"Overdue",IF(F2<=TODAY()+30,"Due soon",IF(E2<>"","Up to date","Not due yet")))))
```


What they do:
- **No last done yet:** Next due is the plan's date (K).
- **One time:** once last done is filled in, Next due goes blank and Status says Done.
- **Every N days:** Next due is last done + N.
- **Climate event:** Next due is the next plan date (same month and day as the plan) that falls at least half a cycle after last done. That gap is 182 days for a yearly task, N × 365 − 183 days for every N years, and 45 days between the two dates of a twice-yearly task. Without the gap, "next year's date" breaks at the year end. For example, a January task done late, on December 20, would come up again in three weeks.
- **Plan dates fall on Saturdays** (from the engine), and later years keep the same month and day, so they won't always fall on a Saturday. A plan date of Feb 29 rolls to Mar 1 in other years, the same in both apps.
- **Typed text** in Last done that isn't a date shows "Check last done" instead of an error.

### Status colours (conditional formatting on G)

| Status | Colour | Meaning |
|---|---|---|
| Overdue | red | next due is before today |
| Due soon | yellow | next due is today or within 30 days |
| Done | green | one-time task with a last-done date |
| Up to date | green | done before, and next due is more than 30 days away |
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

| Shutoff | Shows when | Where it is | How (one line) | Where to look |
|---|---|---|---|---|
| Main water shutoff | always | blank | *draft* "Turn the handle clockwise until it stops. A lever turns a quarter turn so it sits across the pipe." | "Where the water pipe comes in, often on a basement or front wall. In a condo, ask the building manager." |
| Gas shutoff | the home has gas: a gas furnace, gas boiler, gas water heater, gas fireplace or gas stove. That's `has_gas` **[new]**, worked out from `heating_type`, `boiler_fuel`, `water_heater_type`, `has_gas_fireplace` and `has_gas_range` **[v2]**. | blank | *draft* "If you smell gas, don't touch the valve or any switches. Get everyone out and call from outside." | "At the gas meter, on the pipe going into it." |
| Electrical panel | always | blank | *draft* "To cut all power, switch the main breaker (usually the largest, at the top) to off. Only do it if the floor is dry." | "Often in the basement, garage, laundry room or a hall closet." |
| Furnace or boiler switch | `heating_type` = gas, oil or electric furnace, or boiler **[v2]** (the old engine's `has_forced_air` plus boiler) | blank | *draft* "A light-style switch on or near the unit. Switch it off before changing the filter or opening the unit." | "On the furnace, or on the wall at the top of the basement stairs." |

The "How" lines are safety claims, and this repo only ships verified ones. They're placeholders until each line has a verified source in the house format (`data/schema/source.schema.json`). The `shutoffs-test` task has no sources yet either.

### Who to call

| Who | Number | Where to find it |
|---|---|---|
| Fire, police, ambulance | 911 (pre-filled) | — |
| Gas emergency line (only with `has_gas`) | blank | "On your gas bill or your gas company's website." |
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

## Questions for Dapo

1. **Monthly tasks** (9, mostly seasonal): "Every 30 days" ignores the season (proposed). The other option is to jump to the next season's start, which needs the season dates in hidden columns.
2. **After-storm tasks** (10): leave them off My tasks (proposed), or list them with no due date?
3. **Flexible yearly tasks** (22): "Every 365 days" from last done (proposed), or "Climate event" using the month the engine picked?
4. **Task page links:** no task pages exist yet. Hide column H until they do?
5. **City:** v2 has no place names for postal codes or ZIPs. Options: a public FSA/ZIP place-name list (needs a source), or show the postal code instead.
6. **Lifespans:** electric furnace, baseboard, in-floor, wood stove, heat pump water heater and sump pump have no figure, and the existing ones were never sourced. Research them as a separate step?
7. **My home extras:** skip the roof row for condos, skip window units and evaporative coolers, and use the same red, yellow and green on My home status (all proposed)?
8. **Emergency "How" lines:** OK to source these the same way as the safety tasks before the writer step? Should propane homes get a propane-tank line instead of the gas-meter one?
