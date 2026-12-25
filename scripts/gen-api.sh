#!/usr/bin/env bash
# api/ = the signatures of src/ as .d.ts, for reading. Generated, do not edit. created 2026-12-25 by Claude Code
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf api
npx tsc -p tsconfig.json --declaration --emitDeclarationOnly --noEmit false --outDir api
