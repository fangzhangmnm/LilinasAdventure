// 给 08b-matfun.py 用：算出这边的答案。created 2026-12-31 by Claude Code
import { readFileSync, writeFileSync } from "node:fs";
const T = await import("../../src/tensor/index.ts");
const cases = JSON.parse(readFileSync(process.argv[2], "utf8"));
const out = cases.map((c) => {
  const n = c.n, mk = (x, y) => (y.every((v) => v === 0) && !c.complex ? T.fromFlat([n, n], x) : T.fromParts([n, n], x, y));
  const a = mk(c.re, c.im); let r;
  const t = performance.now();
  r = c.f === "pow" ? T.powm(a, c.p) : c.f === "of" ? T.powerOf(c.p, a) : T[c.f](a);
  return { re: T.flat(T.re(r)), im: T.flat(T.im(r)), complex: T.isComplex(r), ms: performance.now() - t };
});
writeFileSync(process.argv[3], JSON.stringify(out, (_, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v)));
const zs = JSON.parse(readFileSync(process.argv[4], "utf8"));
const C = await import("../../src/tensor/complex.ts");
writeFileSync(process.argv[5], JSON.stringify(Object.fromEntries(["asin", "acos", "atan", "asinh", "acosh", "atanh", "log10"].map((f) => [f, zs.map(([x, y]) => C[f](x, y))]))));
