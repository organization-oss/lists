# Data

Source data lives under `data/`:

- `playlists/*.json` — direct arrays for movies, series, podcasts; Markdown-table
  blocks for music, games, audiobooks, sounds. The build normalizes the Markdown
  tables into row objects and keeps the source Markdown as `_detail`.
- `bookmarks/*.json` — browser bookmark export, flattened to title, folder, URL,
  and date added.
- `consumables/*.json` — grocery, pantry, household, pharmacy item lists.
- `tasks/tasks.json` — public recurring routine definitions.
- `taxonomy.json`, `schema/` — playlist taxonomy and schemas.

`scripts/build.py` writes `dist/data/lists.json` and copies `src/frontend/` into
`dist/`. The site is static; runtime data comes only from `data/lists.json` and
the public GitHub issues endpoint for the issues page.

Private media/records, private wiki issues, and credentials never belong here.
