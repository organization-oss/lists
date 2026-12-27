#!/usr/bin/env python3
"""Build the static Lists site from data/ into dist/."""
from __future__ import annotations

import argparse
import json
import shutil
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAYLISTS = ('movies', 'series', 'music', 'games', 'podcasts', 'audiobooks', 'sounds')
CONSUMABLES = ('grocery', 'pantry', 'household', 'pharmacy')


def split_row(line: str) -> list[str]:
    line = line.strip()
    if line.startswith('|'):
        line = line[1:]
    if line.endswith('|'):
        line = line[:-1]
    return [c.strip().replace('\\|', '|') for c in line.split('|')]


def parse_blocks(blocks: list) -> tuple[list[dict], str]:
    rows: list[dict] = []
    detail: list[str] = []
    for block in blocks or []:
        if not isinstance(block, dict):
            continue
        if block.get('md'):
            detail.append(str(block['md']).strip())
        raw_table = block.get('table') or []
        tables = raw_table if raw_table and isinstance(raw_table[0], list) else ([raw_table] if raw_table else [])
        for table in tables:
            lines = [str(x) for x in table if str(x).strip()]
            if len(lines) < 2:
                continue
            headers = split_row(lines[0])
            start = 1
            while start < len(lines):
                check = lines[start].replace('|', '').replace(' ', '').replace(':', '')
                if check and set(check) <= {'-'}:
                    start += 1
                else:
                    break
            for line in lines[start:]:
                cells = split_row(line)
                if not cells or not any(cells):
                    continue
                normalized = (cells + [''] * len(headers))[:len(headers)]
                rows.append({h: c for h, c in zip(headers, normalized)})
    return rows, '\n\n'.join(x for x in detail if x)


def columns_for(rows: list[dict]) -> list[str]:
    cols: list[str] = []
    for row in rows:
        for key in row:
            if key not in cols:
                cols.append(key)
    return cols


def load_playlists(data_dir: Path) -> dict:
    out = {}
    for name in PLAYLISTS:
        path = data_dir / 'playlists' / f'{name}.json'
        if not path.exists():
            continue
        raw = json.loads(path.read_text())
        if isinstance(raw, list) and raw and isinstance(raw[0], dict) and 'blocks' in raw[0]:
            rows = []
            for item in raw:
                parsed, detail = parse_blocks(item.get('blocks') or [])
                for row in parsed:
                    if detail:
                        row['_detail'] = detail
                    row['_source'] = item.get('path', '')
                    rows.append(row)
        else:
            rows = [dict(r) for r in raw if isinstance(r, dict)]
        out[name] = {'columns': columns_for(rows), 'rows': rows}
    return out


def flatten_bookmarks(node: dict, folder: str = '') -> list[dict]:
    rows = []
    title = node.get('title') or ''
    if node.get('uri'):
        rows.append({'title': title, 'url': node.get('uri', ''), 'folder': folder,
                     'date_added': node.get('dateAdded')})
    children = node.get('children')
    if isinstance(children, list):
        child_folder = folder
        if node.get('type') == 'text/x-moz-place-container' and title:
            child_folder = f'{folder}/{title}'.strip('/')
        for child in children:
            if isinstance(child, dict):
                rows.extend(flatten_bookmarks(child, child_folder))
    return rows


def load_bookmarks(data_dir: Path) -> dict:
    files = sorted((data_dir / 'bookmarks').glob('*.json'))
    rows: list[dict] = []
    for path in files:
        raw = json.loads(path.read_text())
        rows.extend(flatten_bookmarks(raw))
    return {'columns': ['title', 'folder', 'url', 'date_added'], 'rows': rows}


def load_consumables(data_dir: Path) -> dict:
    out = {}
    for name in CONSUMABLES:
        path = data_dir / 'consumables' / f'{name}.json'
        if not path.exists():
            continue
        rows = json.loads(path.read_text())
        out[name] = {'columns': columns_for(rows), 'rows': rows}
    return out


def load_tasks(data_dir: Path) -> dict:
    path = data_dir / 'tasks' / 'tasks.json'
    rows = json.loads(path.read_text()) if path.exists() else []
    return {'columns': ['title', 'recurrence', 'interval', 'priority', 'labels', 'summary', 'steps', 'done_when'],
            'rows': rows}


def build(database: Path, out: Path) -> None:
    data_dir = database / 'data'
    payload = {
        'generated_at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'playlists': load_playlists(data_dir),
        'bookmarks': load_bookmarks(data_dir),
        'consumables': load_consumables(data_dir),
        'tasks': load_tasks(data_dir),
    }
    if out.exists():
        shutil.rmtree(out)
    (out / 'data').mkdir(parents=True)
    (out / 'data' / 'lists.json').write_text(json.dumps(payload, ensure_ascii=False, indent=1) + '\n')
    front = ROOT / 'src' / 'frontend'
    for src in front.rglob('*'):
        if src.is_file():
            dest = out / src.relative_to(front)
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dest)
    print(f'built {out}: {len(payload["playlists"])} playlists, {len(payload["tasks"]["rows"])} tasks')


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--database', default=str(ROOT))
    ap.add_argument('--out', default=str(ROOT / 'dist'))
    args = ap.parse_args()
    build(Path(args.database).resolve(), Path(args.out).resolve())
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
