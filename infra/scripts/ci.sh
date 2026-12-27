#!/usr/bin/env bash
set -euo pipefail
ROOT="${CI_PROJECT_DIR:-$(git rev-parse --show-toplevel)}"
cd "$ROOT"
"$ROOT/infra/scripts/ci/validate-repo.sh" --root "$ROOT"
"$ROOT/infra/scripts/ci/check-size.sh" --root "$ROOT"
python3 -m unittest discover -s tests -p 'test_*.py'
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
python3 scripts/build.py --database "$ROOT" --out "$tmp/dist"
test -s "$tmp/dist/index.html"
test -s "$tmp/dist/data/lists.json"
