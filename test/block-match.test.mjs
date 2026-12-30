// Finding blocks by typing: which ones, in which order. created 2026-12-26 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { search } from "../src/block-match.ts";

const block = (row, names, picks = []) => ({ row, names, picks: picks.map((name) => ({ names: [name], row: `${row}:${name}` })) });
const ALL = [
  block("goto", ["移到x:y:"]), block("target", ["移到"], ["移到随机位置", "移到锤子"]), block("changex", ["将x坐标增加"]),
  block("move", ["移动步"]), block("ge", ["≥", "大于等于"]), block("gt", [">", "大于"]), block("fn1", [""], ["sin", "cos", "asin"]),
  block("set", ["将设为"], ["将分数设为", "将x设为"]),
];

test("nothing typed: every block once, as in the palette", () => assert.deepEqual(search(" ", ALL), ALL.map((b) => b.row)));
test("all of a name, then its beginning, then a piece, then letters apart", () => {
  assert.deepEqual(search("移到", ALL), ["target", "goto"]);
  assert.deepEqual(search("x增加", ALL), ["changex"]);
  assert.deepEqual(search("sin", ALL), ["fn1:sin", "fn1:asin"]);
  assert.deepEqual(search("大于", ALL), ["gt", "ge"]);
});
test("something in a menu is found with the block around it", () => {
  assert.deepEqual(search("锤子", ALL), ["target:移到锤子"]);
  assert.deepEqual(search("将分数设", ALL), ["set:将分数设为"]);
});
test("signs as they are typed, capitals, full-width letters, spaces", () => {
  assert.deepEqual(search(">=", ALL), ["ge"]);
  assert.deepEqual(search("＞", ALL), ["gt"]);
  assert.deepEqual(search("Ｃ O s", ALL), ["fn1:cos"]);
});
test("pinyin: whole sounds, first letters, the last one cut short; every reading; written like it comes first", () => {
  assert.deepEqual(search("yidao", ALL), ["goto", "target"]);
  assert.deepEqual(search("yd", ALL), ["goto", "target", "move", "ge"]);
  for (const typed of ["chuizi", "cz", "chz", "chuiz"]) assert.deepEqual(search(typed, ALL), ["target:移到锤子"], typed);
  assert.deepEqual(search("xzuobiao", ALL), ["changex"]);
  assert.deepEqual(search("dayu", ALL), ["ge", "gt"]);
  const more = [block("repeat", ["重复执行次", "repeat"]), block("bounce", ["碰到边缘就反弹", "if on edge bounce"]), block("if", ["如果那么", "if", "if then"]), block("mass", ["重量"])];
  assert.deepEqual(search("chongfu", more), ["repeat"]);
  assert.deepEqual(search("cf", more), ["repeat"]);
  assert.deepEqual(search("zhongl", more), ["mass"]);
  assert.deepEqual(search("Repeat", more), ["repeat"]);
  assert.deepEqual(search("if", more), ["if", "bounce"]);
  assert.deepEqual(search("bnce", more), [], "other names do not fit with letters apart");
});
test("nothing fits", () => assert.deepEqual(search("没有这块", ALL), []));
