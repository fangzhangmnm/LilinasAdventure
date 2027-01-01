// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// node experiments/bindings-3/check.mjs   加 --write 更新离线页内的实测数据。
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { STARTER_ART } from "../../src/starter-art.ts";
import { filters, friends } from "./vm.mjs";
import { instruments, lists, balances } from "./shadow.mjs";

const vm = {
  same: filters(2, { custom: true }),
  reversed: filters(2, { custom: true, reverse: true }),
  one: filters(1), two: filters(2), swapped: filters(2, { replaceX: true }),
  friends: friends(),
};
const trial = { instruments: instruments(), lists: lists(), balances: balances() };
assert.deepEqual(trial.instruments.warm, vm.two.warm);
assert.deepEqual(trial.instruments.after, vm.two.after);
console.log("现行 VM · 两次调用、反序、两台 1 Hz、两台改 2 Hz、只换 X 及名单");
console.dir(vm, { depth: null });
console.log("影子试案 · 低通、名单与金币");
console.dir(trial, { depth: null });

const art = name => STARTER_ART.find(a => a.name === name).costumes[0].image;
const data = JSON.stringify({ vm, trial, lilina: art("莉莉娜"), slime: art("史莱姆") });
const page = new URL("影子.html", import.meta.url);
const html = readFileSync(page, "utf8");
const slot = /(<script type="application\/json" id="results">)(.*?)(<\/script>)/;
assert.match(html, slot);
const updated = html.replace(slot, (_, start, old, end) => start + data + end);
if (process.argv.includes("--write")) writeFileSync(page, updated);
else assert.ok(updated === html, "离线页里的结果有变化，核对后加 --write 更新");
console.log("通过 · 影子.html 与两组实验一致");
