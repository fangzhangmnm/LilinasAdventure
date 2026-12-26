// Blocks drawn as LaTeX: where the brackets go, which piece is whose, and that KaTeX can draw it. created 2026-12-26 by Claude Code
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RULES, blockTex, call, enclose, trust } from "../src/block-tex.ts";

const R = String.raw;
const module = { exports: {} };
new Function("module", "exports", readFileSync(new URL("../vendor/katex/katex.min.js", import.meta.url), "utf8"))(module, module.exports);
const render = (tex) => { const { warn } = console; console.warn = () => {}; try { return module.exports.renderToString(tex, { displayMode: true, output: "html", throwOnError: true, strict: "ignore", trust }); } finally { console.warn = warn; } };

let made = 0;
const block = (type, inputs = {}, fields = {}) => ({ type, id: `,={}%#${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, typeof v === "object" ? { block: v } : { shadow: typeof v === "number" ? num(v) : text(v) }])) });
const num = (NUM) => block("la_number", {}, { NUM }), text = (TEXT) => block("la_text", {}, { TEXT });
const v = (name) => block("data_get", {}, { VAR: { id: name } });
const op = (name) => (A, B) => block(`op_${name}`, { ...(A === undefined ? {} : { A }), ...(B === undefined ? {} : { B }) });
const [add, sub, mul, div, mod, round, gt, lt, eq, and, or, not] = ["add", "subtract", "multiply", "divide", "mod", "round", "gt", "lt", "equals", "and", "or", "not"].map(op);
const a = v("a"), b = v("b"), c = v("c"), d = v("d");
const leaf = (x) => ({ text: x.type === "data_get" ? x.fields.VAR.id : x.type === "la_text" ? x.fields.TEXT : "x 坐标", fill: x.type === "data_get" ? "#f07f2e" : "#4c8ff0", ink: "#ffffff" });

/** Takes \name{...}{ and its closing brace away, keeping what is inside. */
function unwrap(tex, name) {
  for (let i; (i = tex.indexOf(`${name}{`)) >= 0; ) {
    const open = tex.indexOf("}{", i) + 2;
    let end = open;
    for (let deep = 1; deep; end++) { if (tex[end] === "\\") end++; else if (tex[end] === "{") deep++; else if (tex[end] === "}") deep--; }
    tex = tex.slice(0, i) + tex.slice(open, end - 1) + tex.slice(end);
  }
  return tex;
}
const plain = (root, rules) => unwrap(blockTex(root, leaf, rules).tex, R`\htmlData`);
/** What it says without tags and letter colours; drawn by KaTeX too, and the tags must not move anything. */
function draws(root, want, rules) {
  const { tex, blocks } = blockTex(root, leaf, rules), bare = plain(root, rules);
  const html = render(tex), strip = (h) => h.replace(/<span class="enclosing[^"]*" data-b="\d+">|<\/span>/g, "");
  assert.equal(strip(html), strip(render(`\\htmlData{b=0}{${bare}}`))); // one tag around it all: without any, KaTeX cuts the line where it may be broken
  assert.deepEqual([...html.matchAll(/data-b="(\d+)"/g)].map((m) => +m[1]).sort((x, y) => x - y), blocks.map((_, i) => i));
  assert.equal(bare.replace(/\\textcolor\{#f07f2e\}\{(.)\}/gu, "$1"), want);
}

test("brackets come from the nesting, and only where they are needed", () => {
  draws(add(add(a, b), c), "a + b + c"); draws(add(a, add(b, c)), "a + b + c"); draws(add(a, sub(b, c)), "a + b - c");
  draws(sub(sub(a, b), c), "a - b - c"); draws(sub(a, sub(b, c)), "a - (b - c)"); draws(sub(a, add(b, c)), "a - (b + c)"); draws(sub(a, mul(b, c)), R`a - b \, c`);
  draws(mul(add(a, b), c), R`(a + b) \, c`); draws(mul(a, add(b, c)), R`a \, (b + c)`); draws(add(mul(a, b), c), R`a \, b + c`); draws(mul(a, mul(b, c)), R`a \, b \, c`);
  draws(div(sub(mul(add(a, b), c), d), 2), R`\frac{(a + b) \, c - d}{2}`);
  draws(round(add(a, b)), R`\operatorname{round}(a + b)`);
  draws(mul(sub(a, div(b, c)), d), R`\left(a - \frac{b}{c}\right) \, d`);
  draws(round(div(a, 2)), R`\operatorname{round}\!\left(\frac{a}{2}\right)`);
});
test("dividing: the line holds both sides together, whichever side they are on", () => {
  draws(div(a, div(b, c)), R`\frac{a}{\frac{b}{c}}`); draws(div(div(a, b), c), R`\frac{\frac{a}{b}}{c}`); draws(div(a, mul(b, c)), R`\frac{a}{b \, c}`); draws(mul(div(a, b), c), R`\frac{a}{b} \, c`);
});
test("the remainder holds tighter than a sum; next to a product it is bracketed", () => {
  draws(add(a, mod(b, 3)), R`a + b \bmod 3`); draws(sub(a, mod(b, 3)), R`a - b \bmod 3`); draws(mod(add(a, b), 3), R`(a + b) \bmod 3`);
  draws(mod(mul(a, b), 3), R`(a \, b) \bmod 3`); draws(mul(a, mod(b, 3)), R`a \, (b \bmod 3)`); draws(mod(mod(a, b), c), R`(a \bmod b) \bmod c`); draws(mod(a, mod(b, c)), R`a \bmod (b \bmod c)`);
});
test("numbers", () => {
  draws(mul(a, 2), R`a \times 2`); draws(mul(2, a), R`2 \, a`); draws(mul(2, 3), R`2 \times 3`); draws(mul(a, mul(2, b)), R`a \times 2 \, b`);
  draws(mul(2, num("1/2")), R`2 \times \frac{1}{2}`); draws(mul(a, num("1/2")), R`a \, \frac{1}{2}`); draws(mul(2, div(1, 2)), R`2 \times \frac{1}{2}`); draws(mul(2, div(a, 2)), R`2 \, \frac{a}{2}`);
  draws(add(a, -3), "a + (-3)"); draws(add(-3, a), "-3 + a"); draws(sub(a, -3), "a - (-3)"); draws(mul(a, -3), R`a \, (-3)`); draws(mul(-3, a), R`-3 \, a`); draws(mod(-3, 5), R`(-3) \bmod 5`); draws(div(-3, a), R`\frac{-3}{a}`);
  draws(add(a, add(-3, b)), "a + (-3 + b)"); draws(mul(a, mul(-3, b)), R`a \, (-3 \, b)`); draws(lt(a, -3), "a < -3");
  draws(num("-1/10"), R`-\frac{1}{10}`); draws(num(1e21), R`1 \times 10^{21}`); draws(mod(a, 1e-7), R`a \bmod (1 \times 10^{-7})`); draws(num("Infinity"), R`\infty`); draws(num(0.5), "0.5");
});
test("comparing, and, or, not", () => {
  draws(gt(add(a, 1), " 50 "), "a + 1 > 50"); draws(eq(a, "7/7"), R`a = \frac{7}{7}`); draws(eq(lt(a, b), c), "(a < b) = c"); draws(add(lt(a, b), 1), "(a < b) + 1");
  draws(or(and(lt(a, b), lt(b, c)), eq(c, 0)), R`a < b \land b < c \lor c = 0`); draws(and(or(gt(a, 1), gt(b, 1)), gt(c, 1)), R`(a > 1 \lor b > 1) \land c > 1`);
  draws(not(lt(a, b)), R`\lnot (a < b)`); draws(and(not(gt(a, 1)), gt(b, 1)), R`\lnot (a > 1) \land b > 1`); draws(eq(not(a), b), R`(\lnot a) = b`);
});
test("an empty socket is an empty square; a block that was dropped in hides the number behind it", () => {
  draws(and(), R`\square \land \square`); draws(add(a), R`a + \square`);
  const x = add(1, 2); x.inputs.A.block = a; draws(x, "a + 2");
});
test("the owner's example: (clamp(x//w,0,h-1)+x%w)%3", () => {
  // these two blocks come with knife 3; here they also show that a new kind is one more line
  const rules = { ...RULES, floor: (put) => enclose(R`\lfloor `, [put("A")], R`\rfloor `), clamp: (put) => call(R`\operatorname{clamp}`, ["A", "B", "C"].map((i) => put(i))) };
  const [x, w, h] = ["x", "w", "h"].map((n) => () => v(n));
  draws(mod(add(block("clamp", { A: block("floor", { A: div(x(), w()) }), B: 0, C: sub(h(), 1) }), mod(x(), w())), 3),
    R`\left(\operatorname{clamp}\!\left(\left\lfloor \frac{x}{w}\right\rfloor , 0, h - 1\right) + x \bmod w\right) \bmod 3`, rules);
});
test("what is no mathematics is a name in a box of its colour; a one-letter variable is a letter", () => {
  const box = (fill, words) => R`\colorbox{${fill}}{\textcolor{#ffffff}{\text{${words}}}}`;
  assert.equal(plain(v("λ")), R`\textcolor{#f07f2e}{λ}`); assert.equal(plain(v("x")), R`\textcolor{#f07f2e}{x}`);
  draws(v("速度"), box("#f07f2e", "速度")); draws(v("é"), box("#f07f2e", "é")); draws(v("3"), box("#f07f2e", "3")); draws(v(""), box("#f07f2e", "~"));
  draws(block("motion_x"), box("#4c8ff0", "x 坐标")); draws(eq(block("motion_x"), "x"), `${box("#4c8ff0", "x 坐标")} = ${box("#4c8ff0", "x")}`);
  const random = block("op_random", { A: add(1, 2), B: 3 }); assert.equal(blockTex(random, leaf).blocks.length, 1);
  assert.equal(plain(block("constructor")), box("#4c8ff0", "x 坐标"));
});
test("no name can break the formula", () => {
  for (const s of [R`\frac{`, "}{", "$x$", "%", "a_b^c~#&", "a--b ``c''", "e\u0301\u0324", "\u0301", "\u0007", "\ud800", "👨‍👩‍👧", "两\n行", "·∑ℋ"]) render(blockTex(v(s), leaf).tex);
  for (let from = 1; from < 0x10000; from += 64) render(blockTex(v(`a${String.fromCharCode(...Array.from({ length: 64 }, (_, i) => from + i))}`), leaf).tex);
  for (let i = 0x370; i < 0x400; i++) render(blockTex(v(String.fromCharCode(i)), leaf).tex);
});
test("every piece leads back to its block", () => {
  const inner = add(a, 1), root = mul(inner, b), { tex, blocks } = blockTex(root, leaf);
  assert.deepEqual(blocks.map((x) => x.id), [root.id, inner.id, a.id, inner.inputs.B.shadow.id, b.id]);
  assert.equal(tex, R`\htmlData{b=0}{\htmlData{b=1}{(\htmlData{b=2}{\textcolor{#f07f2e}{a}} + \htmlData{b=3}{1})} \, \htmlData{b=4}{\textcolor{#f07f2e}{b}}}`);
});
test("KaTeX is trusted with that one command only", () => {
  for (const command of ["\\href", "\\url", "\\includegraphics", "\\htmlClass", "\\htmlId", "\\htmlStyle"]) assert.equal(trust({ command }), false);
});
