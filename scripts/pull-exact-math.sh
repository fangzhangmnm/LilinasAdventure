#!/usr/bin/env bash
# The math functions that give the same bits on every machine live in the sibling CatsUp; this copies them byte for byte,
# under one line of its own (CatsUp's type settings are a little looser).
# Do not edit src/exact-math/exact.ts here: change it in CatsUp, then run this again. test/formula.test.mjs checks the hash.
# created 2026-12-26 by Claude Code
set -euo pipefail
cd "$(dirname "$0")/.."
FROM="../20260627 CatsUp"
SRC="$FROM/src/utilities/exact-math/exact.ts"
{ echo '// @ts-nocheck -- copied by scripts/pull-exact-math.sh, do not edit'; cat "$SRC"; } > src/exact-math/exact.ts
sha256sum "$SRC" | cut -d' ' -f1 > src/exact-math/SHA256
echo "from CatsUp $(git -C "$FROM" log -1 --format=%h -- src/utilities/exact-math/exact.ts)"
