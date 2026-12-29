// What to run for what has changed, before it is pushed: the quick tier, and the parts of test/smoke.mjs that look after the files that changed
// (test/parts-map.json). The rules are in ai-docs/20261226-test-tiers.md; this is so that nobody has to pick by hand, or runs everything to be sure.
//   npm run test:changed                  the quick tier, and which parts the table names for these files, each with the file it is for
//   npm run test:changed -- board find    the quick tier and these parts: the ones of the table that the change is really about
//   npm run test:changed -- --all         the quick tier and every part the table names (the table is coarse: this is often more than is needed)
//   npm run test:changed -- --dry         only says what it would run
//   npm run test:changed -- --since=<commit>   what changed since then. Without it: what origin/main does not have, with what is not committed
// It ends with the one line to write down: what was run, what was not. All of test/smoke.mjs is never run from here: nobody waits for that.
// What to start in the background after pushing is said as well.
// created 2026-12-29 by Claude Code
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)), map = JSON.parse(readFileSync(new URL("parts-map.json", import.meta.url), "utf8"));
const args = process.argv.slice(2), dry = args.includes("--dry"), all = args.includes("--all"), since = args.find((a) => a.startsWith("--since="))?.slice(8) ?? "origin/main";
const picked = args.filter((a) => !a.startsWith("-")), odd = args.filter((a) => a.startsWith("-") && a !== "--dry" && a !== "--all" && !a.startsWith("--since="));
if (odd.length) { console.error(`不认识的参数：${odd.join(" ")}`); process.exit(2); }

const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
/** Every build writes the name of the bundle into index.html: that alone is no change to the page. */
const onlyBundleName = (f) => f === "index.html" && git("diff", "-U0", since, "--", f).join("").split("\n").filter((l) => /^[+-](?![+-])/.test(l)).every((l) => /dist\/lilinas-adventure-[0-9a-f]+\.mjs/.test(l));
const changed = [...new Set([...git("diff", "--name-only", "-z", since), ...git("ls-files", "--others", "--exclude-standard", "-z")])].filter((f) => !onlyBundleName(f)).sort();
export const under = (list, f) => list.some((p) => (p.endsWith("/") ? f.startsWith(p) : f === p));

/** part → the files it is run for. */
const parts = new Map(), unknown = [], code = [];
const want = (part, why) => { if (!parts.has(part)) parts.set(part, []); parts.get(part).push(why); };
for (const f of changed) {
  if (under(map.generated, f)) continue;
  code.push(f);
  if (Object.hasOwn(map.files, f)) for (const p of map.files[f]) want(p, f);
  else if (!under(map.noBrowser, f) && !under(map.publicLayer, f)) unknown.push(f);
}
if (unknown.length) { console.error(`这几个文件没有登记，在 test/parts-map.json 里给它们各写一行（没有界面测试管的写进 noBrowser）：\n  ${unknown.join("\n  ")}`); process.exit(2); }
if (!code.length) { console.log(`从 ${since} 以来只改了文档和生成的文件（${changed.length} 个）：不跑测试。`); process.exit(0); }

const first = code.filter((f) => under(map.redlineFirst, f));
for (const f of first) for (const p of map.redline) want(p, `${f}（存档和文件格式：红线在推之前跑完）`);
/** Red already, and written down: not run, and said. */
const knownRed = [...parts.keys()].filter((p) => map.ledger[p]?.state === "known-red").sort();
for (const p of knownRed) parts.delete(p);
const lines = parts.delete("lines"), named = [...parts.keys()].sort();
const stray = picked.filter((p) => !named.includes(p) && !(p === "lines" && lines));
/** What is run after the quick tier: what was picked, everything the table names, or nothing. */
const chosen = [...new Set([...(first.length ? map.redline : []), ...(all ? named : picked.filter((p) => p !== "lines"))])].sort(), withLines = lines && (all || picked.includes("lines")), left = named.filter((p) => !chosen.includes(p));
const whole = code.filter((f) => under(map.publicLayer, f)), touchesApp = code.some((f) => f.startsWith("src/") || under(map.publicLayer, f) || Object.hasOwn(map.files, f));

console.log(`从 ${since} 以来改了 ${code.length} 个要测的文件。`);
console.log("  快档（每次都跑）：bash scripts/build.sh（带类型检查）、npm test");
if (named.length) console.log(`  对照表按文件点到的界面测试，共 ${named.length} 段。表是粗的，挑这次真的动到的那几段跑：npm run test:changed -- 段名 段名`);
for (const p of named) console.log(`    ${chosen.includes(p) ? "跑" : "　"} ${p}：${[...new Set(parts.get(p))].join("、")}`);
if (lines) console.log(`    ${withLines ? "跑" : "　"} lines（积木接在右边的那一份，约两分钟）：改到了画法或者排行`);
if (stray.length) console.log(`  点了名、表里这次没提到的，照跑：${stray.join(" ")}`);
const after = [...(touchesApp && !first.length ? ["npm run redline"] : []), ...(whole.length ? [`npm run smoke（改到公共层：${whole.join("、")}）`] : [])];
console.log(after.length ? `推完开发版以后放后台，不等：${after.join("；")}` : "推完以后没有要补跑的。");
for (const p of named) if (map.ledger[p]) console.log(`  底账，${p} 有时会红：${map.ledger[p].note}`);
for (const p of knownRed) console.log(`  不跑 ${p}，底账里它已知是红的：${map.ledger[p].note}`);
if (dry) process.exit(0);

const run = (what, command, ...a) => {
  console.log(`\n— ${what} —`);
  const r = spawnSync(command, a, { cwd: root, stdio: "inherit" });
  if (r.status !== 0) { console.error(`\n红：${what}。只重跑红的那一段，修好再跑这条命令。`); process.exit(r.status ?? 1); }
};
run("构建", "bash", "scripts/build.sh");
run("单元测试", "npm", "test", "--silent");
if (chosen.length) run(`界面测试 ${chosen.join(" ")}`, "node", "test/smoke.mjs", "--jobs=4", ...chosen);
if (withLines) run("积木接在右边", "node", "test/lines.mjs");
const head = git("rev-parse", "--short", "HEAD")[0].trim(), dirty = git("status", "--porcelain", "-z").length > 0;
console.log(`\n收工写这一行：跑了快档${chosen.length ? `、点名 ${chosen.join(" ")}` : ""}${withLines ? "、积木接在右边" : ""}，都过了，在 ${head}${dirty ? " 加没提交的改动上" : ""}。${left.length ? `表里提到、没跑的：${left.join(" ")}。` : ""}没跑整跑${knownRed.length ? `，没跑已知是红的 ${knownRed.join(" ")}` : ""}${after.length ? `；推完以后后台跑 ${after.join("；")}` : ""}。`);
