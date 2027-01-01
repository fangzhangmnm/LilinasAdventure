// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// Run from the repo with the same local esbuild as scripts/build.sh. Keep the bundled VM out of Git.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = name => readFileSync(root + name, "utf8");
const notice = read("scripts/build.sh").match(/^SUN="(.+)"$/m)[1];
const bundle = execFileSync(root + "tools/esbuild/esbuild", [
  "experiments/bindings-2/panel.mjs", "--bundle", "--format=iife", "--target=es2022", "--charset=utf8",
  "--minify", "--legal-comments=eof", "--banner:js=" + notice,
], { cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
const file = root + "tmp/bindings-2/谁还在读金币.html";
mkdirSync(root + "tmp/bindings-2", { recursive: true });
const template = read("experiments/bindings-2/panel.template.html");
writeFileSync(file, template.replace("<!--bundle-->", () =>
  `<!--\n${read("LICENSE")}\n-->\n<script>window.LILINA_LANGUAGE="zh";\n${bundle.replace(/<\/script/gi, "<\\/script")}</script>`));
console.log(file);
