# Data schemas

## Task sources

Each task in `data/tasks/` has two source fields:

- `sources`: verified, structured entries only. Each one is a web page that was opened and read, and that backs a specific claim in the task. Every entry must match [`source.schema.json`](source.schema.json). An empty array means the task has no verified source yet.
- `legacy_sources` (only where the old guide had something): the name-only `{org, title}` references carried over from the old task list. They have no URL and were never checked. They are kept for reference until each one is replaced by a verified entry, then removed.

Nothing goes into `sources` unless it has been verified. Never construct or guess a URL, and never cite an archived copy as the source.

### Source fields

Required:

| field | meaning |
|---|---|
| `publisher` | Organization that publishes the page, e.g. "Health Canada". |
| `title` | Page title exactly as the page shows it. |
| `url` | The address that was opened and read (https). |
| `country` | Where the guidance applies: `["CA"]`, `["US"]` or `["CA", "US"]`. |
| `retrieved` | Date the page was first opened and read, `YYYY-MM-DD`. |
| `supports` | The claims this page backs. Each item has `claim` (the claim in plain words, as the task now states it) and `fields` (the task fields holding it, e.g. `why`, `how[2]`, `how_short[1]`). |

Optional:

| field | meaning |
|---|---|
| `tier` | `government`, `standards_body` or `manufacturer`, in that order of preference. |
| `level` | For government sources: `federal`, `provincial`, `state` or `municipal`. City governments and US state agencies are accepted as official public bodies. |
| `audience` | `consumer`, `worker` or `general`. `worker` marks workplace guidance used for a homeowner task. |
| `paraphrase` | One or two sentences in our own words. Never a long quote. |
| `last_checked` | Date the link was last confirmed to load with real content. |
| `link_status` | `ok`, `redirect` or `dead`, from the last link check. |
| `archive_url` | Archived copy, for reference only. Never shown as the source. |
| `note` | Anything a reviewer should know, such as a conflict between sources. |

### Example

```json
{
  "publisher": "Health Canada",
  "title": "Carbon monoxide: Preventing exposure",
  "url": "https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html",
  "country": ["CA"],
  "retrieved": "2026-11-27",
  "supports": [
    {
      "claim": "Never run a car or fuel-powered equipment inside the garage, even with the door open.",
      "fields": ["how[2]", "how_short[1]"]
    }
  ],
  "tier": "government",
  "level": "federal",
  "audience": "consumer",
  "paraphrase": "Don't idle vehicles in the garage even with the garage door open.",
  "last_checked": "2026-11-28",
  "link_status": "ok"
}
```

### Checking

Run:

```
node scripts/validate.mjs
```

It checks every entry in `sources` against the schema, confirms each `supports` field exists in the task, flags any `link_status` other than `ok`, checks that `legacy_sources` entries are plain `{org, title}` objects, and lists tasks with zero verified sources (safety tasks first). It exits with an error only when a source fails validation.

When task text changes, update the `claim` and `fields` in that task's sources so they still point at the right step.
