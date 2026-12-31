#!/usr/bin/env bash
# GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p tmp
tools/esbuild/esbuild experiments/barrage/page.mjs --bundle --platform=browser --target=es2023 --format=iife --minify --legal-comments=inline --outfile=tmp/barrage.js
node --input-type=module - <<'JS'
import {readFileSync,writeFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
writeFileSync("tmp/莉莉娜·弹幕实验.html", read("experiments/barrage/index.html").replace("/* BUNDLE */",()=>read("tmp/barrage.js").replace(/<\/script/gi,"<\\/script")));
JS
