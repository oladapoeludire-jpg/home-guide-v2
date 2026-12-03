# Plan format changelog

Versions follow three numbers (docs/architecture.md, Block 3):
- **Major:** a breaking change (a field renamed, removed or changed in meaning). Every writer has to change.
- **Minor:** a new optional field. Old writers keep working.
- **Patch:** wording in the schema's descriptions only.

## 1.4.0 (2026-12-03, review of e0a31e9)

Minor in practice: no plans are stored yet, so the one changed value doesn't break anything in use.
- `tasks[].how_often` (new, required): how often the job comes round, in plain words, for the log's How often column. A climate date that doesn't exist where the home is (a fixed date stood in) is never named.
- `systems[].plan_source`: "You told us" becomes "From your answers" (Dapo: never "You told us").
- `systems[].status` depends on age only: OK below the low end of typical life, Watch from the low end to the high end, Plan to replace past the high end. `watch_at_least` stays and still marks an age estimated by the half-life rule, but no longer sets Watch.

## 1.3.0 (2026-12-02, PDF review round 2)

Minor: old writers keep working (they ignore the new fields). The new fields are required in 1.3.0 plans; the PDF writer still reads a 1.2.0 plan (no If something goes wrong steps, no card steps).
- `emergency.if_this_happens` (new): the If something goes wrong steps, each with a title, steps and sources. Gas and propane steps are the shown Gas or Propane row's `how`, word for word (the propane row's opening "If you smell propane:" becomes the title).
- `checklist.items[]` gain `steps`, `who` and `blank` (the label of a write-in line, or null): the PDF's Know your home jobs.

## 1.2.0 (2026-12-02, PDF writer)

Minor: old writers keep working.
- `checklist` (new, optional): the First 90 days (owned less than a year) or Catch-up checklist, with each item's minutes, note, safety mark and sources.

## 1.1.0 (2026-12-01, engine stage 2)

Minor: old writers keep working.
- `tasks[].catch_up_date` (new, optional): the Saturday a missed task is caught up on. `plan_dates` keep the usual climate dates, so the workbook's repeat formulas stay on them.
- `home.answers` values may be null: a derived key that depends on a "not sure" answer.
- `after_storm[].event` also takes `freeze_warning` and `after_freeze` (freezes-some-years places).

## 1.0.0 (2026-12-01)

First version, from docs/architecture.md and the worksheet spec's "What the writer step needs from the engine".
- `meta`: plan, engine, data, lookup and answers versions, and `as_of` (the engine's "today").
- `home`: first name, postal code and lookup key, country, province or state, place name ("near …" or "in …"), home type, year built, and every answer after defaults.
- `units`: currency and its Service log heading, temperature unit, date format.
- `climate`: the climate box (flags that apply, unknown flags, dates, confidence, frost group, estimated mark).
- `tasks`, `after_storm`: resolved task text with dates, repeat rule and season windows.
- `systems`: My home and What's coming rows.
- `emergency`: shutoffs, who to call, contractor trades.
- `credits`: lines every writer must print (GeoNames, Forest Service).
