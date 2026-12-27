// Blocks drawn as LaTeX: where the brackets go, which piece is whose, and that KaTeX can draw it. created 2026-12-26 by Claude Code
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RULES, blockTex, trust } from "../src/block-tex.ts";
import { CALCS, CONSTANTS, FN1, FN2, FN3 } from "../src/calc.ts";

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
const plain = (root) => unwrap(blockTex(root, leaf).tex, R`\htmlData`);
/** What it says without tags and letter colours; drawn by KaTeX too, and the tags must not move anything. */
function draws(root, want) {
  const { tex, blocks } = blockTex(root, leaf), bare = plain(root);
  const html = render(tex), strip = (h) => h.replace(/<span class="enclosing[^"]*" data-b="\d+">|<\/span>/g, "");
  assert.equal(strip(html), strip(render(`\\htmlData{b=0}{${bare}}`))); // one tag around it all: without any, KaTeX cuts the line where it may be broken
  assert.deepEqual([...new Set([...html.matchAll(/data-b="(\d+)"/g)].map((m) => +m[1]))].sort((x, y) => x - y), blocks.map((_, i) => i));
  assert.equal(bare.replace(/\\textcolor\{#ffffff\}\{(.)\}/gu, "$1"), want);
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
const [pow, sqrt, root, abs, floor, ceil, neg, deg, ge, le, ne] = ["power", "sqrt", "root", "abs", "floor", "ceil", "negate", "degrees", "ge", "le", "ne"].map(op);
const fn = (FN, ...x) => block(`op_fn${x.length}`, Object.fromEntries(x.map((q, i) => ["ABC"[i], q])), { FN });
const choose = (COND, A, B) => block("op_choose", { COND, A, B });
test("powers and roots: what carries an exponent is one sign or is bracketed", () => {
  draws(pow(a, 2), "{a}^{2}"); draws(pow(add(a, b), 2), "{(a + b)}^{2}"); draws(pow(-3, 2), "{(-3)}^{2}"); draws(pow(num("1/2"), a), R`{\left(\frac{1}{2}\right)}^{a}`); draws(pow(pow(a, b), c), "{({a}^{b})}^{c}"); draws(pow(a, pow(b, c)), "{a}^{{b}^{c}}"); draws(pow(a, sub(b, 1)), "{a}^{b - 1}");
  draws(pow(fn("sin", a), 2), R`{(\sin(a))}^{2}`); draws(pow(sqrt(a), 2), R`{(\sqrt{a})}^{2}`); draws(pow(abs(a), 2), R`{\lvert a\rvert }^{2}`); draws(neg(pow(a, 2)), "-{a}^{2}"); draws(pow(neg(a), 2), "{(-a)}^{2}");
  draws(mul(2, pow(3, 2)), R`2 \times {3}^{2}`); draws(mul(pow(a, 2), b), R`{a}^{2} \, b`); assert.equal(plain(mul(2, div(pow(3, 2), 2))), R`2 \, \frac{{3}^{2}}{2}`); // in a fraction the tag lifts a one-digit base's exponent by 0.03 em
  draws(sqrt(add(a, b)), R`\sqrt{a + b}`); draws(root(a, 3), R`\sqrt[{3}]{a}`); draws(root(a, v("]")), R`\sqrt[{\colorbox{#f07f2e}{\textcolor{#ffffff}{\text{]}}}}]{a}`); draws(pow(), R`{\square}^{\square}`);
});
test("signs, bars, floors, degrees, functions", () => {
  draws(neg(a), "-a"); draws(neg(neg(a)), "-(-a)"); draws(neg(-3), "-(-3)"); draws(neg(add(a, b)), "-(a + b)"); draws(neg(mul(a, b)), R`-a \, b`); draws(add(a, neg(b)), "a + (-b)"); draws(add(neg(a), b), "-a + b"); draws(neg(mod(a, 3)), R`-(a \bmod 3)`);
  draws(abs(sub(a, b)), R`\lvert a - b\rvert `); draws(floor(div(a, 2)), R`\left\lfloor \frac{a}{2}\right\rfloor `); draws(ceil(a), R`\lceil a\rceil `);
  draws(fn("sin", deg(90)), R`\sin({90}^{\circ})`); draws(deg(add(a, 1)), R`{(a + 1)}^{\circ}`); draws(pow(deg(a), 2), R`{({a}^{\circ})}^{2}`); draws(fn("fract", a), R`\operatorname{fract}(a)`); draws(fn("max", add(a, 1), b), R`\max(a + 1, b)`); draws(fn("lerp", a, b, 0.5), R`\operatorname{lerp}(\text{从:}\,a, \text{到:}\,b, \text{比例:}\,0.5)`);
  const log = op("log"), con = (FN) => block("op_constant", {}, { FN });
  draws(mul(2, con("pi")), R`2 \, \pi`); draws(pow(con("e"), neg(a)), R`{\mathrm{e}}^{-a}`); draws(log(2, add(a, 1)), R`\log_{2}(a + 1)`); draws(pow(log(b, a), 2), R`{(\log_{b}(a))}^{2}`); draws(fn("cot", a), R`\cot(a)`); draws(fn("max", a, b, c), R`\max(a, b, c)`);
  draws(ge(a, 1), R`a \ge 1`); draws(le(a, 1), R`a \le 1`); draws(and(ne(a, 1), ge(b, a)), R`a \ne 1 \land b \ge a`);
});
test("if - then - otherwise is cases; one in the last row of another goes on in the same list", () => {
  draws(choose(lt(a, 0), 0, a), R`\begin{cases} 0 & a < 0 \\ a & \text{否则} \end{cases}`);
  const three = () => choose(lt(a, 0), 0, choose(gt(a, 100), 100, a)), list = R`\begin{cases} 0 & a < 0 \\ 100 & a > 100 \\ a & \text{否则} \end{cases}`;
  draws(three(), list); draws(add(three(), 1), R`\left(${list}\right) + 1`); draws(neg(three()), R`-\left(${list}\right)`);
  draws(choose(lt(a, 0), 0, choose(gt(a, 9), 9, choose(eq(a, 5), 4, a))), R`\begin{cases} 0 & a < 0 \\ 9 & a > 9 \\ 4 & a = 5 \\ a & \text{否则} \end{cases}`);
  draws(choose(b, choose(a, 1, 2), 3), R`\begin{cases} \left(\begin{cases} 1 & a \\ 2 & \text{否则} \end{cases}\right) & b \\ 3 & \text{否则} \end{cases}`);
  draws(choose(b, 3, add(choose(a, 1, 2), 1)), R`\begin{cases} 3 & b \\ \left(\begin{cases} 1 & a \\ 2 & \text{否则} \end{cases}\right) + 1 & \text{否则} \end{cases}`);
  draws(block("op_choose"), R`\begin{cases} \square & \square \\ \square & \text{否则} \end{cases}`);
});
const big = (type, letter, FROM, TO, EACH) => ({ ...block(type, { FROM, TO, EACH }, { INDEX: letter }), extraState: { index: letter } }), sum = (...x) => big("op_sum", ...x), prod = (...x) => big("op_product", ...x);
const i = block("op_index", {}, {}); const lettered = (b) => (b.type === "op_index" ? { text: "i", fill: "#f07f2e", ink: "#ffffff" } : leaf(b));
/** Drawn by KaTeX, and what it says without tags and letter colours. */
const says = (root, want) => { const { tex } = blockTex(root, lettered); render(tex); assert.equal(unwrap(tex, R`\htmlData`).replace(/\\textcolor\{#[0-9a-f]+\}\{(.)\}/gu, "$1"), want); };
test("sums and products reach over what is multiplied, and get brackets where they would take in more", () => {
  says(sum("i", 1, 10, pow(i, 2)), R`\sum_{i = 1}^{10} {i}^{2}`); says(add(sum("i", 1, a, i), 1), R`\sum_{i = 1}^{a} i + 1`); says(sum("i", 1, a, add(i, 1)), R`\sum_{i = 1}^{a} (i + 1)`);
  says(sum("i", sub(a, 1), a, mul(2, i)), R`\sum_{i = a - 1}^{a} 2 \, i`); says(sum("i", 1, 3, neg(i)), R`\sum_{i = 1}^{3} (-i)`); says(sum("i", 1, 3, mod(i, 2)), R`\sum_{i = 1}^{3} (i \bmod 2)`);
  says(mul(2, sum("i", 1, 3, i)), R`2 \, \sum_{i = 1}^{3} i`); says(mul(sum("i", 1, 3, i), a), R`\left(\sum_{i = 1}^{3} i\right) \, a`); says(mul(mul(a, sum("i", 1, 3, i)), b), R`\left(a \, \sum_{i = 1}^{3} i\right) \, b`);
  says(pow(sum("i", 1, 3, i), 2), R`{\left(\sum_{i = 1}^{3} i\right)}^{2}`); says(mod(sum("i", 1, 3, i), 2), R`\left(\sum_{i = 1}^{3} i\right) \bmod 2`); says(div(sum("i", 1, 3, i), 2), R`\frac{\sum_{i = 1}^{3} i}{2}`);
  says(sum("i", 1, 3, sum("j", 1, 3, i)), R`\sum_{i = 1}^{3} \sum_{j = 1}^{3} i`); says(prod("k", 1, 3, i), R`\prod_{k = 1}^{3} i`); says(prod("k", 1, 3, mul(a, i)), R`\prod_{k = 1}^{3} (a \, i)`);
  says(block("op_sum", {}, { INDEX: "行 1" }), R`\sum_{\colorbox{#4c8ff0}{\textcolor{#ffffff}{\text{行 1}}} = \square}^{\square} \square`);
});
test("every block that calculates can be drawn, with every function", () => {
  for (const type of Object.keys(CALCS)) assert.ok(Object.hasOwn(RULES, type), type);
  for (const [table, n] of [[CONSTANTS, 0], [FN1, 1], [FN2, 2], [FN3, 3]]) for (const name of Object.keys(table)) render(blockTex(n ? fn(name, ...[a, b, c].slice(0, n)) : block("op_constant", {}, { FN: name }), leaf).tex);
});
test("an empty socket is an empty square; a block that was dropped in hides the number behind it", () => {
  draws(and(), R`\square \land \square`); draws(add(a), R`a + \square`);
  const x = add(1, 2); x.inputs.A.block = a; draws(x, "a + 2");
});
test("the owner's example: (clamp(x//w,0,h-1)+x%w)%3", () => {
  const [x, w, h] = ["x", "w", "h"].map((n) => () => v(n));
  draws(mod(add(block("op_fn3", { A: block("op_floor", { A: div(x(), w()) }), B: 0, C: sub(h(), 1) }, { FN: "clamp" }), mod(x(), w())), 3),
    R`\left(\operatorname{clamp}\!\left(\text{值:}\,\left\lfloor \frac{x}{w}\right\rfloor , \text{最小:}\,0, \text{最大:}\,h - 1\right) + x \bmod w\right) \bmod 3`);
});
test("what is no mathematics is a name in a box of its colour; a one-letter variable is a letter", () => {
  const box = (fill, words) => R`\colorbox{${fill}}{\textcolor{#ffffff}{\text{${words}}}}`;
  assert.equal(plain(v("λ")), R`\textcolor{#ffffff}{λ}`); assert.equal(plain(v("x")), R`\textcolor{#ffffff}{x}`);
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
  assert.equal(tex, R`\htmlData{b=0}{\htmlData{b=1}{(\htmlData{b=2}{\textcolor{#ffffff}{a}} + \htmlData{b=3}{1})} \, \htmlData{b=4}{\textcolor{#ffffff}{b}}}`);
});
test("KaTeX is trusted with that one command only", () => {
  for (const command of ["\\href", "\\url", "\\includegraphics", "\\htmlClass", "\\htmlId", "\\htmlStyle"]) assert.equal(trust({ command }), false);
});
