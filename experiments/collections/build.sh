#!/usr/bin/env bash
# GPT-6（小版本、变体未知）· Codex · 2026-12-30 美东
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p tmp
tools/esbuild/esbuild experiments/collections/editor.mjs --bundle --platform=browser --format=iife --target=es2023 --minify --keep-names --legal-comments=inline --outfile=tmp/collections.js
node --input-type=module - <<'JS'
import {readFileSync,writeFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
const page=read("experiments/collections/index.template.html").replace("/* BUNDLE */",()=>read("tmp/collections.js").replace(/<\/script/gi,"<\\/script"));
writeFileSync("tmp/lilina-collections.html",page);
JS
echo "tmp/lilina-collections.html"
