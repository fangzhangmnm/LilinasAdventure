#!/usr/bin/env bash
# License lock: this repo stays MITNC-1.0 as a historical memorial, whatever its sibling repos move to. created 2026-12-25 by Claude Code
# Only the owner changes LICENSE or this file: by hand, or through Lilina. No AI does, asked or not.
# Runs in scripts/build.sh and before every deploy. Arguments: repo checkouts to look at (default: this one); a missing checkout is skipped.
set -euo pipefail
WANT="62dd4b274d655380cb3e0a4aa63f1280221a1fca96c95c97576328db2df8493c"
[ $# -gt 0 ] || set -- "$(cd "$(dirname "$0")/.." && pwd)"
for tree in "$@"; do
  [ -f "$tree/index.html" ] || continue
  GOT=$(sha256sum "$tree/LICENSE" 2>/dev/null | cut -c1-64 || true)
  [ "$GOT" = "$WANT" ] || { echo "[license-lock] $tree/LICENSE is not the locked MITNC-1.0 text. Only the owner may change it." >&2; exit 1; }
done
echo "[license-lock] MITNC-1.0"
