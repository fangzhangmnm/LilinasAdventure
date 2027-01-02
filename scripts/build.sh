#!/usr/bin/env bash
# src/game-thread.ts -> build/game.txt, the thread the game runs in, which goes into both of the others as a text (runtime.ts). src/app.ts -> dist/lilinas-adventure-<hash>.mjs, and points index.html at it; src/player.ts -> dist/player.mjs, which goes along as one of its files (own-files.js). created 2026-12-25 by Claude Code (from the sibling Lecture Slop)
# Edit src/ -> bash scripts/build.sh -> commit -> push main (= /dev/). The bundle name must match the pattern in service-worker.js.
set -euo pipefail
cd "$(dirname "$0")/.."

ESBUILD_VER="0.24.0"
ESBUILD="./tools/esbuild/esbuild"
if [ ! -x "$ESBUILD" ]; then
  mkdir -p tools/esbuild
  SIB="../20260516 WebXiaoHeiWu/tools/esbuild/esbuild"
  if [ -x "$SIB" ] && "$SIB" --version 2>/dev/null | grep -q "^$ESBUILD_VER"; then
    cp "$SIB" "$ESBUILD"
  else
    case "$(uname -s)-$(uname -m)" in
      Linux-x86_64) plat="linux-x64" ;; Linux-aarch64) plat="linux-arm64" ;; Darwin-arm64) plat="darwin-arm64" ;; Darwin-x86_64) plat="darwin-x64" ;;
      *) echo "[build] unknown platform; put esbuild $ESBUILD_VER at $ESBUILD by hand" >&2; exit 1 ;;
    esac
    TMP=$(mktemp -d)
    curl -fsSL "https://registry.npmjs.org/@esbuild/${plat}/-/${plat}-${ESBUILD_VER}.tgz" | tar -xz -C "$TMP"
    mv "$TMP/package/bin/esbuild" "$ESBUILD"; rm -rf "$TMP"
  fi
  chmod +x "$ESBUILD"
fi

bash scripts/license-lock.sh
./node_modules/.bin/tsc --noEmit -p tsconfig.json
python3 tools/inline-sprites.py --check

mkdir -p dist build
# src/exact-math is after fdlibm, which asks for this to stay with it
SUN="/* exact-math, after fdlibm: Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved. Developed at SunPro, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is freely granted, provided that this notice is preserved. */"
bundle() { "$ESBUILD" "$1" --define:LILINA_BUILT=true --bundle --format="${3:-esm}" --charset="${4:-ascii}" --target=es2020 --minify --legal-comments=eof --banner:js="$SUN" --log-level=warning --outfile="$2"; }
# game.txt is embedded as a string. Keep both copies of the player's words in UTF-8:
# single-file.ts unpacks the module with TextDecoder, just as the browser reads it.
bundle src/game-thread.ts build/game.txt iife utf8
bundle src/player.ts dist/player.mjs esm utf8
node scripts/block-packs.mjs
bundle src/app.ts dist/tmp.mjs
HASH=$(cat dist/tmp.mjs dist/block-packs.js | sha256sum | cut -c1-12)
OUT="dist/lilinas-adventure-$HASH.mjs"
find dist -maxdepth 1 -name 'lilinas-adventure-*.mjs' -delete
mv dist/tmp.mjs "$OUT"
sed -i -E "s|src=\"\./dist/lilinas-adventure-[a-z0-9-]+\.mjs\"|src=\"./dist/lilinas-adventure-$HASH.mjs\"|" index.html
grep -q "lilinas-adventure-$HASH.mjs" index.html || { echo "[build] index.html was not updated" >&2; exit 1; }
echo "[build] $OUT ($(stat -c%s "$OUT") bytes)"
