# Home Maintenance Guide v2

A personalized home maintenance guide for Dave Says Fix It customers in Canada and the US. A buyer answers a short form, and the engine turns their answers and postal-code climate into a dated plan, delivered as a PDF, a calendar file, a spreadsheet and monthly emails.

This is a fresh build. The only thing carried over from the old guide project is its data. See CLAUDE.md for the product and working rules.

## Folder layout

```
data/
  raw/            Read-only originals from the old project (never edit)
    old-tasks/      Old task list, one JSON file per category
    old-reference/  climate_flags.json and conditions.json (vocabulary the tasks use)
    old-review/     Earlier task review (CSV and Excel)
    MANIFEST.txt    sha256 and size of every raw file
  tasks/          Working copy of the task list; fixes go here
scripts/
  inventory.mjs   Throwaway check: counts, fields, duplicate ids (node scripts/inventory.mjs)
CLAUDE.md         Project brief and working rules
```
