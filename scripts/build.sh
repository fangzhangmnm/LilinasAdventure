#!/usr/bin/env bash
# src/app.ts -> dist/lilinas-adventure-<hash>.mjs, and points index.html at it. created 2026-12-25 by Claude Code (from the sibling Lecture Slop)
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

mkdir -p dist
"$ESBUILD" src/app.ts --bundle --format=esm --target=es2020 --minify --legal-comments=eof --outfile=dist/tmp.mjs
HASH=$(sha256sum dist/tmp.mjs | cut -c1-12)
OUT="dist/lilinas-adventure-$HASH.mjs"
find dist -maxdepth 1 -name 'lilinas-adventure-*.mjs' -delete
mv dist/tmp.mjs "$OUT"
sed -i -E "s|src=\"\./dist/lilinas-adventure-[a-z0-9-]+\.mjs\"|src=\"./dist/lilinas-adventure-$HASH.mjs\"|" index.html
grep -q "lilinas-adventure-$HASH.mjs" index.html || { echo "[build] index.html was not updated" >&2; exit 1; }
echo "[build] $OUT ($(stat -c%s "$OUT") bytes)"
