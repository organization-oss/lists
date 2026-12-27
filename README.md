# lists

Public curated lists and everyday lookup pages: playlists, bookmarks,
consumables, routine tasks, and the public backlog.

## Layout

| Path | Holds |
| --- | --- |
| `data/playlists/` | movies, series, music, games, podcasts, audiobooks, sounds |
| `data/bookmarks/` | browser bookmark export |
| `data/consumables/` | grocery, pantry, household, pharmacy |
| `data/tasks/` | recurring task definitions |
| `scripts/build.py` | normalizes data and builds `dist/` |
| `src/frontend/` | static app: pages, table workbench, filters, column chooser |
| `docs/` | data and page notes |

## Pages

- `#/playlists` and `#/playlists/{movies,series,music,games,podcasts,audiobooks,sounds}`
- `#/bookmarks`
- `#/consumables` — supermarket checklist view
- `#/tasks` — recurring routines by cadence
- `#/issues` — public lists GitHub issues

## Build

```bash
python3 scripts/build.py --database . --out dist
bash infra/scripts/ci.sh
```
