# Writers 2 and 3: the calendar file and the Sheet

Buyers see the Sheet as their **home maintenance tracker** (Dapo's review of 8b8fa29, 2026-12-04; it was "home maintenance log" before). The workbook's title is "Home maintenance tracker", the Start here heading is "How to use your home maintenance tracker", and the file is `home-maintenance-tracker.xlsx`. The tab stays "Service log". "Sheet" stays below as this writer's working name.

This is the plan for the calendar writer and the Sheet writer. It was written on 2026-12-02, after Dapo approved the PDF and asked for these two writers. Both writers read only the plan (`@homeguide/plan`, 1.4.0 since 2026-12-03), as the PDF writer does. They never import the core package and never read `data/`.

- **Code:** `packages/writers/src/ics/` (calendar) and `packages/writers/src/sheet/` (Excel).
- **Samples:** `npm run calendar-sheet-samples` writes `samples/calendar/<home>.ics` and `samples/log/<home>-home-maintenance-tracker.xlsx`.
- **Tests:** `packages/writers/test/ics.test.ts` and `sheet.test.ts`.

## 1. Calendar file (.ics)

### What goes in

- **One event series per plan date.** Most tasks have one series. A twice-yearly task has two plan dates, so it gets two series, each repeating yearly.
- **After a storm items:** the writer doesn't read `after_storm` at all, so there are no events for them.
- **All-day events** on the plan's Saturday. `DTSTART;VALUE=DATE` is the plan date and `DTEND` is the next day.
- **Title:** the task name.
- **Description**, using the same wording as the PDF:
  - the short steps, numbered;
  - "Time: 30–60 min · Who: DIY";
  - "Safety: a safety job. Do it first." for safety tasks;
  - "Watch how: <link>" once `task_url` exists. Today it's null everywhere, so the line is left out.
- **Reminder:** one alarm per event, at 9 am three days before (`TRIGGER:-P2DT15H` on an all-day event). The text is "<task> is coming up in 3 days." It doesn't name a weekday, because repeats drift off Saturday (see Saturdays below).

### Repeat rules

Each rule is written so that the first date is always an occurrence of its own rule. Google and Apple can disagree when it isn't.

| Plan repeat rule | Calendar rule |
|---|---|
| One time | A single event, with no repeat. |
| Climate event | `FREQ=YEARLY`: the same month and day every year. |
| Climate event, every N years | `FREQ=YEARLY;INTERVAL=N` |
| Every 365 days, Every 730 days, Every 1095 days | `FREQ=YEARLY`, or `FREQ=YEARLY;INTERVAL=2` or `3`. The date stays on the same month and day, so it doesn't drift after a leap day (Dapo 2026-12-03). The Sheet still counts 365 days from Last done. |
| Every N days (any other N) | `FREQ=DAILY;INTERVAL=N` |
| Seasonal, every 30 days | `FREQ=MONTHLY;BYMONTH=…`: the same day each month, only in the months where that day falls inside a season window. |

How the seasonal rule works, using Calgary's filter check:
- The windows are Sep 22 to May 17 and Jun 17 to Sep 4. The first date is Mar 6, so the series falls on the 6th.
- Jun 6 and Sep 6 fall outside both windows, so June and September are left out. That gives `BYMONTH=1,2,3,4,5,7,8,10,11,12`.
- A test expands every seasonal series in the five test homes for three years and checks that each date is inside a window.
- "Monthly on the same day" stands in for "every 30 days". A calendar can't restart a 30-day count at the start of a season, and a monthly date stays on the same day, which is easier to follow.

### Catch-ups

A task the plan marks as a catch-up gets two things:
- A one-time event on the catch-up date, with "Catch-up: this is past its usual date. Do it soon." at the top of its description.
- Its yearly series, which starts at the task's usual plan date.

Calgary has no catch-ups. Miami has three, and they're tested.

### Saturdays

Plan dates fall on a Saturday, but later years keep the same month and day, as the Sheet does. So repeats drift off Saturday: a Saturday in 2027 is a Sunday in 2028. I left out "nth Saturday" rules on purpose, so the calendar, PDF and Sheet always agree on the date.

### File details

- `VERSION:2.0` and `CALSCALE:GREGORIAN`.
- `X-WR-CALNAME: <first name>'s home plan`.
- Lines end in CRLF and are folded at 75 bytes, never splitting a character.
- Commas, semicolons and backslashes are escaped.
- Each event has a stable `UID` (`<task id>-<n>@<plan id>.davesaysfixit`) and a fixed `DTSTAMP` taken from the plan's `as_of` date. That way the same plan always gives the same file, and re-importing it updates events instead of duplicating them.
- No time zone is needed, because every event is all-day.

### Testing the import

- **Every run:** the file is parsed with ical.js (MPL-2.0, a dev dependency only). The tests check the event count, the rules, the seasonal months, that there are no after-storm events, folding, and that the same plan gives the same file.
- **Real imports:** these must not land in Dapo's real calendars. About 80 repeating series would sync to every device. The import goes into a new, empty test calendar in each app:
  - **Google:** Settings > Add calendar > Create new calendar ("Home plan test"), then Import into that calendar.
  - **Apple:** File > New Calendar, then File > Import into it.
  - Delete the test calendar afterwards.
- **Google drops reminders from imported files.** Google Calendar ignores alarms in an imported .ics and uses the calendar's own default notifications instead. Apple Calendar keeps them. The buyer instructions should say: "In Google Calendar, set a default notification on the calendar."

## 2. Sheet: one workbook, two formats

### Excel (.xlsx), made per buyer

The Excel file is built with exceljs (MIT, free). It follows `docs/worksheet-spec.md`:

- **Six tabs** in order: Start here, Service log, My tasks, My home, Emergency, Contractors (since 2026-12-03; the Service log is second because it is the only tab buyers use regularly).
- **Formulas** are the spec's formulas word for word, one per row. Calculated values are written into the file too, so it opens showing numbers even before a recalculation. Excel is also told to recalculate on open, so TODAY() is always current.
- **Status colours** come from conditional formatting rules, for example `$H2="Overdue"` on My tasks and `$F2="Watch"` on My home. They use the spec's fills, red #F4C7C3, yellow #FCE8B2 and green #B7E1CD, with dark text.
- **Drop-downs** show a warning but still allow other entries:
  - **Service log Job**: a hidden range on the Service log (column K) with every task in the plan, named exactly as on My tasks and in the same order, then "Other repair or replacement". A test checks the match for all five golden plans. My tasks has no drop-down: How often (D) is locked, and the repeat rule is in hidden column AB.
  - **Service log Done by**: "Me (DIY)" or "A pro". **Pro's name**: the names on Contractors, with typing allowed (no error shown).
  - **Service log Date** is the one hard stop: a date after Jan 1, 2000, or nothing. Google Sheets shows its date picker on it; Excel rejects anything that isn't a real date.
  - (Until 2026-12-03: a Repeat rule list on My tasks, and a Service log System list from the My home names.)
- **Soft guard:** the buyer's cells are unlocked and every tab is protected with no password. Protection still allows selecting, formatting columns, sorting and the filter.
- **Every tab:** a one-line header in row 1, column headings in row 2 (both frozen), data from row 3, and a filter.
- **Columns:** hidden helper columns K–AB on My tasks, J–M on My home, J–L on the Service log. Column I (Task page) on My tasks stays hidden until `task_url` exists.
- **Emergency tab:** prints on one portrait page, with a print area and no gridlines.
- **Dates** are formatted `mmm d, yyyy`. Phone numbers are stored as text.
- **Sort:** Next due, then priority (highest first), then task name, the same way the PDF sorts.

### One proposed change to the spec: catch-up dates

The spec puts a catch-up date in K (plan date 1). The yearly formulas then repeat on the catch-up's month and day for good. For example, Miami's flood prep is usually Feb 5, has a catch-up on Mar 6, and would come back every Mar 6.

**Proposed, and built this way pending Dapo's OK:**
- K holds the usual plan date.
- A new hidden helper, Z (Catch-up date), holds the catch-up date.
- One change to F2: when Last done is blank, Next due is Z if there is one, otherwise K.

```
F2  =IFERROR(IF(E2="",IF(Z2<>"",Z2,K2),IF(D2="One time","",…the rest as the spec…)),"Check last done or repeat rule")
```

Status, colours and everything else are unchanged.

**A second small change to F2, found by the Google check (§4):** a Seasonal rule on a row with no season window gave a date instead of the spec's "Check last done or repeat rule". F2 now checks for a window first: `IF(LEFT(D2,10)="Seasonal, ",IF(Q2="","Check last done or repeat rule",IF(V2,…)))`. The exact F2 is `TASK_FORMULAS.F` in `src/sheet/index.ts`, and a test pins both changes against the spec's F2.

### Google Sheet: how each buyer gets their own copy

Buyers only ever get a "make a copy" link. Nothing is shared to their email.

**Option A (recommended): a per-buyer Sheet in our own Drive, with a copy link.**
1. The server uploads that buyer's .xlsx to a "Buyer sheets" folder in our Drive (Dapo's Google account to start), converting it to a Google Sheet. This uses the Drive and Sheets APIs, which are free.
2. A short fix-up step, through the Sheets API (`batchUpdate`), adds back what conversion loses (see the test results below):
   - warning-only protected ranges on the formula and helper columns;
   - the Emergency print settings.
3. The file is set to "anyone with the link can view", and the buyer gets `https://docs.google.com/spreadsheets/d/<id>/copy`. Opening it shows Google's "Make a copy" page, and the copy belongs to the buyer.
4. A daily job deletes our file after 30 days. The buyer's copy is theirs and stays.

What option A depends on (checked against Google's pages on 2026-12-02; anything not settled there is marked "to confirm at setup"):
- **Sign-in:** an OAuth client on Dapo's account, asking only for the `drive.file` scope, which covers files the app made.
  - [Google's Drive scopes page](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) lists `drive.file` as non-sensitive.
  - [The OAuth verification help](https://support.google.com/cloud/answer/9110914?hl=en) says an app that uses only non-sensitive scopes doesn't have to complete app verification. Branding verification is lighter and only needed to show our name and logo on the consent screen.
  - There is no paid security assessment.
  - **To confirm at setup:** whether the Sheets API `batchUpdate` (the protection fix-up) works on these files under `drive.file` alone, without the sensitive `spreadsheets` scope. Google says `drive.file` covers files the app created, but I haven't tried it with our own client.
- **Refresh tokens:** [Google's OAuth docs](https://developers.google.com/identity/protocols/oauth2) say an external app in "Testing" status gets refresh tokens that expire in 7 days. So the app must be switched to "In production" before launch. With only non-sensitive scopes, that's a settings change.
- **Service accounts:** [Google's Drive API docs](https://developers.google.com/workspace/drive/api/guides/about-shareddrives) say service accounts have no storage quota and must upload into a shared drive. Shared drives come with Google Workspace (paid), and a personal Gmail account can't create them (**to confirm at setup**). So we use Dapo's own account through OAuth.
- **Privacy:** while it exists, our file has the buyer's first name and city, readable by anyone who has the link. The link is long and random, and the file is deleted after 30 days.

**Option B (fallback, no server work): the buyer imports the .xlsx.** The buyer gets the Excel file and opens it from their own Google Drive (Drive > New > File upload, then Open with Google Sheets). It costs nothing and our Drive is never involved. The cost is lost polish: whatever conversion drops (below) stays lost, and it's three steps for the buyer instead of one click.

Nothing in either option is paid.

## 3. Checking that the formulas match

- **Not in the tests:** a JavaScript copy of the formulas. A copy I write from the same formulas would only agree with itself.
- **Expected values** come from the spec's own examples:
  - the January task done late, on Dec 20;
  - Feb 29;
  - a window crossing New Year;
  - two windows;
  - off-season;
  - typed text in Last done.
- **Google:** the real formula strings are evaluated in a private scratch Sheet in Dapo's Drive and read back. A scenario tab fills Last done relative to today, so every status appears.
- **Excel:** no Excel is installed here (Numbers is, but Numbers isn't Excel). The tests read the .xlsx back and check:
  - every formula string matches the spec;
  - the validation, conditional formats, protection flags, hidden columns, freeze panes, filters and print setup are all there.
- **The last check is Dapo's:** opening the file in Excel itself. Free Excel for the web works for this.

## 4. Log review (Dapo's review of e0a31e9, 2026-12-03)

- **The Service log is the one place buyers record work.** Last done on My tasks is `SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A3)*'Service log'!$H$3:$H$2002))`, blank when 0. Hidden Service log column H is `IF(ISNUMBER(A3),A3,0)`, so text typed in the date column can't break it. Functions: SUMPRODUCT, MAX, IF, ISNUMBER, all in Excel 2016, 365, the web and Google Sheets, with no array entry. MAXIFS (not in Excel 2016) was avoided.
- **2,000 Service log rows** (3 to 2002) carry the Job drop-down, the date check, the formats and unlocked cells.
- **Notes is the only column a buyer edits on My tasks.**
- **My home:** Source "From your answers" or "Estimated from year built"; status by age only; a When to plan column; the "Replaced something?" note under the table.
- **Formula check:** `formula-check.ts` now writes Service log rows instead of Last done, including Dapo's test (a filter check logged twice, and the mower service in May and October over two years), and checks Last done as well as Next due and Status. My home scenarios cover the exact boundary years and When to plan.

## 4b. Log follow-up (Dapo, 2026-12-03)

Column letters in §4 and earlier are as they were then; since this change every My tasks column from F on is one to the right (F2 in §3 is now G2, Z is AA, K is L).

- **Tab order:** Start here, Service log, My tasks, My home, Emergency, Contractors. Every header line says whether the buyer fills the tab in or it fills itself in.
- **Service log columns:** A Date, B Job, C What you found or did (optional, with a grey example in the first row), D Done by, E Pro's name, F Cost (currency), G Receipt, H Photo, I Notes. Hidden: J date as a number, K jobs list, L who did it (`IF(D2="A pro",IF(E2<>"",E2,"A pro"),D2)`).
- **Pictures:** the header line says Insert > Image > Image in cell (Google) or Insert > Pictures > Place in Cell (Excel 365), one per cell, or a Drive/OneDrive folder link. It never suggests dragging, which floats the picture over the cells.
- **My tasks:** Last done (E) reads `'Service log'!$J`; the new Last done by (F) is `INDEX('Service log'!$L:$L, the row of the latest matching entry)`. Functions: SUMPRODUCT, MAX, IF, ISNUMBER, INDEX, ROW, all in Excel 2016. Every column except Notes (J) is locked: Excel protection with no password; in Google, warning-only protected ranges.
- **Start here:** four steps that follow the flow (check Your home, do a job, add a row to the Service log, see what's next on My tasks), then a short "Good to know".
- **Google date test** (test copy, 2026-12-03): "2027-04-03" typed, "April 3 2027" typed, and a date picked from the calendar all show "Apr 3, 2027" and update Last done, Last done by, Next due and Status. Google keeps the date check as a strict date rule, so it rejects text and offers the picker. The error text is shown by Google as help text, so it reads "Enter a date, for example Apr 3, 2027 or 2027-04-03."
- **Not checked here:** Excel desktop (no Excel on this Mac). Excel normally accepts both typed forms as dates; that is for Dapo's check.

## 4c. Last log fixes (Dapo, 2026-12-03, second round)

- **Service log:** Job and Done by are now stops: only what's on the list goes in ("Pick a job from the list, or choose 'Other repair or replacement'."). Google turns these into strict list rules.
- **Contractors:** Last used is a locked formula, the latest Service log date whose Pro's name is that contractor (`CONTRACTOR_FORMULAS.E`).
- **Emergency:** Trades fill themselves in from Contractors and are locked; the neighbour is one row (phone under Number, name beside it); the furnace switch "Where to look" is Dapo's wording; the panel line is now in its sources' own words (Ready.gov, Canada.ca power outages and floods).
- **How often** (engine 0.7.1): a climate event shows its own date, not the job's ("Yearly, before hail season (starts May 1)", "Yearly, after snowmelt (mid-April)"); within a week of the event is "around", otherwise "before" or "after". A job with two seasons reads "Every month while the heat or AC is in use", so no label joins two date ranges.
- **My home:** a single figure (sump pump, "about 10 years") shows "OK until 2032 · Plan to replace around 2032"; an open figure ("20+ years") says "after". An estimated row with a tip says "Estimated age." and the tip, so "check the label" appears once.
- **Google test copy** (2026-12-04): Contractors Last used, the Emergency trade row and My tasks Last done and Last done by all updated from one Service log row; My home shows the new When to plan and AC note.

## 5. What was built and checked (2026-12-02)

**Calendar.** `samples/calendar/calgary-house.ics` has 88 events for Calgary's 81 tasks. Twice-yearly tasks have two series each, and nothing comes from After a storm.
- **Tests:** 8 tests run on all five test homes.
- **Parser:** every file parses in ical.js.
- **Seasonal:** every seasonal series stays in season over three years (9 seasonal tasks across the five homes).
- **Repeats and catch-ups:** repeats keep their intervals, and Miami's 3 catch-ups each get a one-time event plus their yearly series.
- **File:** the same plan gives the same file, and lines are folded within 75 bytes.
- **Not done yet:** a real import into Google Calendar and Apple Calendar. It needs throwaway calendars in Dapo's accounts (steps in §1), so it's left for Dapo.

**Excel file.** `samples/log/calgary-house-home-maintenance-tracker.xlsx`. The tests read the file back and check:
- the six tabs in order;
- the formulas, compared word for word with this repo's copy of the spec;
- frozen headers and filters on every tab;
- protection with no password, allowing select, format columns, sort and filter;
- warning-only drop-downs from ranges, with Seasonal only on rows that have a window;
- the three fills on the status rules;
- the hidden helpers and date formats;
- the Emergency print setup (portrait, one page, print area, no gridlines);
- the Service log currency heading and 50 rows (2,000 since 2026-12-03);
- the Contractors trades;
- the GeoNames HYPERLINKs.

An exceljs bug was worked around. Setting drop-downs cell by cell wrote overlapping ranges (D3:D81 and D10:D81), so drop-downs are now added by range, and a test checks for overlaps.

**Formulas in Google Sheets: 25 of 25 scenarios match.**
- **How:** `npm run formula-check` writes `samples/log/formula-check.xlsx`, with 18 My tasks rows and 7 My home rows built from the spec's own examples. The expected values are in `formula-check.expected.json`, worked out by hand from the spec's wording.
- **Run:** I uploaded it to Dapo's Drive as a private Google Sheet, read the values back on 2026-12-02, then trashed it.
- **What matched:** every Next due, Status and My home Status. That covers:
  - the Dec 20 January task;
  - Feb 29 rolling to Mar 1;
  - a window across New Year;
  - Calgary's two windows;
  - off-season;
  - typed text;
  - catch-ups;
  - every N days and every N years;
  - twice a year;
  - one time;
  - all three My home statuses, including the replaced-once floor and how it drops away.
- **One spec claim was wrong, found by this run.** A row with a "Seasonal" rule but no season window gave a date (Nov 30) and "Overdue", where the spec says "Check last done or repeat rule". DATE(year, 0, 0) is a valid date in both apps, so nothing errors. Fixed with a second small change to F2 (`IF(Q2="","Check last done or repeat rule",…)`), checked again in Google, and flagged to Dapo.

**What Google keeps and drops when it converts the .xlsx** (checked through the Sheets API on the converted file):
- **Kept:**
  - the formulas and their results;
  - date formats;
  - the three status rules with the exact fills and dark text;
  - drop-downs as range lists, warning only;
  - filters, frozen headers and hidden columns;
  - Emergency gridlines off.
- **Changed:** each drop-down's warning text becomes help text that shows when the cell is selected. So the messages are written to read well either way, for example "Pick a repeat rule from the list, or type your own, like Every 45 days."
- **Dropped: sheet protection.** `src/sheet/google.ts` rebuilds it as one warning-only protected range per tab, leaving out exactly the cells the .xlsx unlocks. I applied it to the Calgary Sheet through the API, and it took.
  - **Copies:** a Drive copy of a protected test Sheet kept both warning-only ranges. That was a copy by the owner. A copy by another account is expected to behave the same, but that hasn't been tested yet.
- **Not checkable through the API:** print settings. Google asks for them when you print, so the Emergency tab's "fit to one page" has to be picked in the print dialog. The Start here line can say so.

**Excel itself.** Neither Excel nor LibreOffice is installed here. Everything above is checked from the file's XML, and Google computes the same formulas. Opening the file in real Excel is the remaining check; free Excel for the web works for it.
