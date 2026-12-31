// The tensors (src/tensor): the examples of the drawing ai-docs/golden/05, known answers, and random cases against the plain definition written out.
// created 2026-12-30 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "../src/tensor/index.ts";
const { complex, nested, rows, shapeOf } = T;

const i = complex(0, 1), X = nested([[0, 1], [1, 0]]), Y = nested([[0, complex(0, -1)], [i, 0]]), Z = nested([[1, 0], [0, -1]]), I = T.identity(2);
const same = (a, b, what) => assert.ok(T.isEqual(a, b), `${what ?? ""} ${JSON.stringify(rows(a))} is not ${JSON.stringify(rows(b))}`);
const near = (a, b, off = 1e-13) => assert.ok(T.isApprox(a, b, off), `${JSON.stringify(rows(a))} is not near ${JSON.stringify(rows(b))}`);
const wrong = (f, ...lengths) => assert.throws(f, (e) => { assert.ok(e instanceof T.ShapeError, String(e)); if (lengths.length) assert.deepEqual(e.axes.map((a) => [a.operand, a.axis, a.length]), lengths); return true; });
/** The same on every run. */
let seed = 1;
const random = () => { seed = (seed * 48271) % 2147483647; return (seed / 2147483647) * 4 - 2; };
const some = (shape, isComplex) => T.tabulate(shape, () => (isComplex ? complex(random(), random()) : random()));
const plus = (a, b) => T.add(a, b), times = (a, b) => T.mul(a, b);

test("a solution and the inverse at once: to the last bit what each is alone", () => {
  let seed = 7; const draw = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 - 0.5; }, bits = (x) => [T.shapeOf(x), ...[...T.flat(x)].map((v) => (typeof v === "number" ? [v] : [v.re, v.im]))];
  for (const n of [2, 3, 4, 5, 9]) for (const [ca, cb] of [[false, false], [true, false], [false, true]]) for (const shape of [[n], [n, 1], [n, 3]]) {
    const some = (at, c) => { const count = at.reduce((p, q) => p * q, 1), row = () => Array.from({ length: count }, draw); return c ? T.fromParts(at, row(), row()) : T.fromFlat(at, row()); };
    const a = some([n, n], ca), b = some(shape, cb), [x, inverted] = T.solveBoth(a, b); assert.deepEqual(bits(x), bits(T.solve(a, b))); assert.deepEqual(bits(inverted), bits(T.inverse(a)));
  }
  const ones = () => T.fromFlat([4, 4], Array(16).fill(1)); assert.ok(T.solveBoth(ones(), T.fromFlat([4], [1, 2, 3, 4])).every((q) => T.flat(q).every(Number.isNaN)));
  assert.throws(() => T.solveBoth(ones(), T.fromFlat([3], [1, 2, 3])), /do not go together/);
});
test("nothing is left of a tensor without axes but a number", () => {
  const a = nested([[1, 2, 3], [4, 5, 6]]);
  assert.equal(T.at(a, [1, 2]), 6);
  assert.equal(T.sum(a), 21);
  assert.equal(T.contract([{ value: nested([1, 2]), legs: ["i"] }, { value: nested([3, 4]), legs: ["i"] }], []), 11);
  assert.equal(T.add(1, 2), 3);
  assert.equal(nested(7), 7);
  assert.deepEqual([shapeOf(1), shapeOf(nested([1])), shapeOf(nested([[1]]))], [[], [1], [1, 1]]);
  assert.equal(T.isEqual(1, nested([1])), false);
  assert.deepEqual([T.at(Y, [1, 0]).re, T.at(Y, [1, 0]).im], [0, 1]);
  assert.equal(T.isEqual(T.at(Z, [0, 0]), complex(1, 0)), true);
});
test("real and complex together", () => {
  same(T.add(I, Y), nested([[1, complex(0, -1)], [i, 1]]));
  same(I, nested([[1, 0], [0, 1]])); assert.equal(T.isComplex(I), false);
  same(T.matmul(Y, Y), I); same(T.matmul(X, Y), T.mul(i, Z)); same(T.sub(T.matmul(X, Y), T.matmul(Y, X)), T.mul(complex(0, 2), Z));
  same(T.adjoint(Y), Y); same(T.transpose(Y), T.neg(Y)); assert.equal(T.isEqual(T.trace(Y), 0), true);
  // It goes by the kind of value, not by what stands in it.
  assert.ok(Number.isNaN(T.sqrt(-1))); same(T.sqrt(complex(-1, 0)), i); assert.equal(T.isComplex(T.sub(i, i)), true);
  same(T.sum(nested([i, 1])), complex(1, 1));
  assert.equal(T.isEqual(T.mul(Infinity, complex(1, 0)).re, Infinity), true);
});
test("functions of complex numbers", () => {
  for (const z of [complex(0.3, 0.7), complex(-1.2, 0.4), complex(2, -3), complex(-0.5, -0.1)]) {
    near(T.mul(T.sqrt(z), T.sqrt(z)), z); near(T.exp(T.log(z)), z); near(T.mul(T.div(1, z), z), complex(1, 0));
    near(T.exp(z), T.add(T.cosh(z), T.sinh(z))); near(T.exp(T.mul(i, z)), T.add(T.cos(z), T.mul(i, T.sin(z))));
    near(T.tan(z), T.div(T.sin(z), T.cos(z))); near(T.tanh(z), T.div(T.sinh(z), T.cosh(z)));
    near(T.pow(z, 3), T.mul(z, T.mul(z, z))); near(T.pow(z, -2), T.div(1, T.mul(z, z))); near(T.pow(z, 0.5), T.sqrt(z));
    near(z, T.mul(T.abs(z), T.exp(T.mul(i, T.arg(z)))));
  }
  same(T.pow(i, 2), -1); same(T.pow(complex(0, 0), 0), 1); same(T.tanh(complex(500, 1)), complex(1, 0));
  near(T.pow(i, i), complex(Math.exp(-Math.PI / 2), 0));
});
// ---- how complex numbers lie: re and im next to each other, as ComplexF64 in Julia ----------------------------------------
const rowMajor = (shape) => shape.map((_, d) => shape.slice(d + 1).reduce((n, k) => n * k, 1));
/** The numbers as they lie in memory, after making sure that they lie like that. */
function pairs(z) {
  assert.ok(T.isComplex(z)); assert.equal(z.re.data, z.im.data); assert.equal(z.im.offset - z.re.offset, 1);
  for (const part of [z.re, z.im]) z.re.shape.forEach((n, d) => { if (n > 1) assert.equal(part.strides[d], 2 * rowMajor(z.re.shape)[d]); });
  return [...z.re.data];
}
test("a new complex tensor lies as in Julia, however it was made", () => {
  const z = T.complex, split = () => z(T.nested([1, 3]), T.nested([2, 4])), v = T.fromFlat([2], [z(1, 2), z(3, 4)]), m = T.tabulate([2, 3], (i, j) => z(i, j)), sq = T.nested([[z(2, 1), 1], [0, z(1, -1)]]);
  assert.deepEqual(pairs(v), [1, 2, 3, 4]);
  assert.deepEqual(pairs(T.add(v, 1)), [2, 2, 4, 4]); assert.deepEqual(pairs(T.add(split(), split())), [2, 4, 6, 8], "out of two that lie apart as well");
  assert.deepEqual(pairs(T.mul(v, v)), [-3, 4, -7, 24]); assert.deepEqual(pairs(T.mul(v, 2)), [2, 4, 6, 8]); assert.deepEqual(pairs(T.conj(v)), [1, -2, 3, -4]); assert.deepEqual(pairs(T.neg(v)), [-1, -2, -3, -4]);
  assert.deepEqual(pairs(T.matmul(T.identity(2), T.reshape(v, [2, 1]))), [1, 2, 3, 4]); assert.deepEqual(pairs(T.matmul(sq, sq)), [3, 4, 3, 0, 0, 0, 0, -2]);
  assert.deepEqual(pairs(T.concat([v, T.nested([5])], 0)), [1, 2, 3, 4, 5, 0]); assert.deepEqual(pairs(T.replaced(v, [1], 7)), [1, 2, 7, 0]); assert.deepEqual(pairs(T.replaced(T.nested([1, 2]), [0], z(0, 1))), [0, 1, 2, 0]);
  assert.deepEqual(pairs(T.scattered([3], z(0, 1), [[[1], 5]])), [0, 1, 5, 0, 0, 1]); assert.deepEqual(pairs(T.fromParts([2], [1, 3], [2, 4])), [1, 2, 3, 4]);
  assert.deepEqual(pairs(T.sum(m, 0)), [1, 0, 1, 2, 1, 4]); assert.equal(pairs(T.mean(m, 1)).length, 4); assert.equal(pairs(T.reshape(T.transpose(m), [6])).length, 12);
  for (const made of [T.div(m, z(0, 2)), T.div(m, 2), T.exp(m), T.pow(m, 2), T.outer(v, v), T.kron(sq, sq), T.inverse(sq), T.solve(sq, T.nested([1, 2])), T.expm(sq), T.normalize(m), T.stack([v, v], 0), T.adjoint(T.add(m, 0)) && T.add(T.adjoint(m), 0)]) pairs(made);
  // the parts, and every other look, are in the same memory, and other shapes need no copy
  const t = T.slice(T.transpose(m), [{ from: 1, count: 2 }, null]); for (const look of [t, T.reshape(m, [3, 2]), T.stretch(m, [4, 2, 3])]) assert.ok(T.re(look).data === m.re.data && T.im(look).data === m.re.data);
  const sent = T.revived(structuredClone(m)); assert.deepEqual(pairs(sent), pairs(m)); assert.ok(T.isEqual(sent, m));
});
test("how they lie changes nothing: against two that lie apart", () => {
  const z = T.complex, rnd = (k) => ((k * 7919) % 23) - 11, cells = [...Array(6).keys()], xs = cells.map(rnd), ys = cells.map((k) => rnd(k + 40));
  const near = T.fromParts([2, 3], xs, ys), apart = z(T.fromFlat([2, 3], xs), T.fromFlat([2, 3], ys)); assert.notEqual(apart.re.data, apart.im.data);
  const looks = [(x) => x, (x) => T.slice(T.transpose(x), [{ from: 1, count: 2 }, null]), (x) => T.slice(x, [1, { from: 2, count: 2, step: -1 }])];
  for (const f of [...looks, ...looks.flatMap((l) => [(x) => T.conj(l(x)), (x) => T.mul(l(x), l(x)), (x) => T.sum(l(x), 0), (x) => T.exp(l(x)), (x) => T.reshape(l(x), [T.flat(l(x)).length])]), (x) => T.matmul(x, T.adjoint(x)), (x) => T.matmul(T.transpose(x), x)]) assert.ok(T.isSame(f(near), f(apart)));
  assert.deepEqual([T.flat(near).map(T.re), T.flat(near).map(T.im)], [xs, ys]);
  const v = T.fromFlat([2], [z(1, 2), z(3, 4)]), Y = T.nested([[0, z(0, -1)], [z(0, 1), 0]]);
  assert.equal(T.re(T.dot(v, v)), 30); assert.ok(T.isEqual(T.matmul(Y, Y), T.identity(2))); assert.ok(T.isComplex(T.matmul(Y, Y)), "it stays complex, though every im is 0"); assert.deepEqual(pairs(T.matmul(Y, Y)), [1, 0, 0, 0, 0, 0, 1, 0]);
});

test("a view is a value: what it was taken from and it never change each other", () => {
  const a = nested([[1, 2, 3], [4, 5, 6]]), t = T.transpose(a);
  assert.deepEqual(rows(t), [[1, 4], [2, 5], [3, 6]]);
  const b = T.replaced(a, [0, { from: 1, count: 2 }], 9);
  assert.deepEqual([rows(a), rows(b), rows(t)], [[[1, 2, 3], [4, 5, 6]], [[1, 9, 9], [4, 5, 6]], [[1, 4], [2, 5], [3, 6]]]);
  same(T.replaced(a, [0, 0], i), nested([[i, 2, 3], [4, 5, 6]])); assert.equal(T.isComplex(a), false);
  assert.throws(() => { "use strict"; a.shape[0] = 5; }); assert.throws(() => { "use strict"; a.shape = []; });
});
test("parts, other shapes, put together", () => {
  const a = T.tabulate([2, 3, 4], (z, y, x) => 100 * z + 10 * y + x);
  assert.deepEqual(rows(T.slice(a, [1, null, 2])), [102, 112, 122]);
  assert.deepEqual(rows(T.slice(a, [1, { from: 2, count: 1 }, { from: 3, count: 2, step: -2 }])), [[123, 121]]);
  assert.deepEqual(shapeOf(T.slice(a, [{ from: 9, count: 0 }])), [0, 3, 4]);
  assert.equal(T.at(T.permute(a, [2, 0, 1]), [3, 1, 2]), 123);
  assert.deepEqual(rows(T.reshape(T.transpose(nested([[1, 2, 3], [4, 5, 6]])), [2, 3])), [[1, 4, 2], [5, 3, 6]]);
  const parts = [0, 1, 2].map((y) => T.slice(a, [null, y]));
  same(T.stack(parts, 1), a); same(T.concat([T.slice(a, [null, { from: 0, count: 1 }]), T.slice(a, [null, { from: 1, count: 2 }])], 1), a);
  assert.deepEqual(rows(T.concat([nested([1]), nested([i])], 0)).map((x) => [x.re, x.im]), [[1, 0], [0, 1]]);
  assert.deepEqual(rows(T.full([2, 2], 7)), [[7, 7], [7, 7]]); same(T.fromFlat([2, 3, 4], T.flat(a)), a);
});
test("stretching, and adding up along axes", () => {
  const a = nested([[1, 2, 3], [4, 5, 6]]);
  assert.deepEqual(rows(T.add(a, nested([10, 20, 30]))), [[11, 22, 33], [14, 25, 36]]);
  assert.deepEqual(rows(T.mul(a, nested([[1], [2]]))), [[1, 2, 3], [8, 10, 12]]);
  assert.deepEqual([rows(T.sum(a, 0)), rows(T.mean(a, 1)), T.max(a), rows(T.min(a, 0)), T.mean(a)], [[5, 7, 9], [2, 5], 6, [1, 2, 3], 3.5]);
  assert.deepEqual(rows(T.sum(T.tabulate([2, 3, 4], (z, y, x) => 100 * z + 10 * y + x), [0, 2])), [412, 492, 572]);
  assert.deepEqual(rows(T.map((x, y, z) => x * y + z, a, 2, nested([1, 0, 1]))), [[3, 4, 7], [9, 10, 13]]);
  assert.deepEqual(rows(T.add(T.full([0, 3], 1), a.shape.length)), []); assert.equal(T.sum(T.full([0], 1)), 0);
});
test("a network is the plain sum over all its legs", () => {
  const plain = (terms, answer, long) => {
    const legs = [...new Set(terms.flatMap((t) => t.legs))], others = legs.filter((l) => !answer.includes(l));
    return T.tabulate(answer.map((l) => long[l]), (...out) => {
      let all = complex(0, 0);
      T.tabulate(others.map((l) => long[l]), (...rest) => {
        const at = (l) => (answer.includes(l) ? out[answer.indexOf(l)] : rest[others.indexOf(l)]);
        const x = terms.map((t) => T.at(t.value, t.legs.map(at))).reduce(times, 1);
        all = plus(all, x); return 0;
      });
      return all;
    });
  };
  const long = { a: 2, b: 3, c: 4, d: 2, e: 3 };
  const cases = [["ab bc", "ac"], ["ab bc", "ca"], ["ab bc cd", "da"], ["abc abd", "abcd"], ["ab ab", ""], ["ab ab", "ab"], ["a b", "ba"], ["ad da", "d"], ["aab b", "a"], ["ab bc bd", "acd"], ["abc", "b"], ["abc bce ed da", ""], ["ab c", "a"], ["ab ab ab", "b"], ["aa", ""], ["ab  ", "ba"]];
  for (const [left, right] of cases) for (const mixed of [false, true]) {
    const terms = left.split(" ").map((legs, k) => ({ value: some([...legs].map((l) => long[l]), mixed && k % 2 === 0), legs: [...legs] }));
    if (mixed) near(T.contract(terms, [...right]), plain(terms, [...right], long)); else near(T.contract(terms, [...right]), T.re(plain(terms, [...right], long)));
  }
  assert.equal(T.contract([], []), 1);
  const one = { value: nested([1, 2, 3]), legs: ["i"] }; assert.equal(T.contract([one, one], []), 14);
});
test("a long chain is put together two at a time", () => {
  // Over all legs at once this would be 2 to the 59th terms.
  const m = nested([[1, 1], [1, 0]]), chain = Array.from({ length: 60 }, (_, k) => ({ value: m, legs: [k, k + 1] }));
  assert.deepEqual(rows(T.contract(chain, [0, 60])), [[2504730781961, 1548008755920], [1548008755920, 956722026041]]);
});
test("products of matrices and vectors", () => {
  const a = nested([[1, 2, 3], [4, 5, 6]]), v = nested([1, 0, -1]);
  assert.deepEqual([rows(T.matmul(a, v)), rows(T.matmul(nested([1, 1]), a)), T.matmul(v, v), rows(T.matmul(a, T.transpose(a)))], [[-2, -2], [5, 7, 9], 2, [[14, 32], [32, 77]]]);
  // So many samples, a weight, something added and a curve: [batch, in] @ [in, out] + [out].
  assert.deepEqual(shapeOf(T.tanh(T.add(T.matmul(some([5, 3]), some([3, 4])), some([4])))), [5, 4]);
  const p = some([5, 1, 2, 3], true), q = some([4, 3, 2]), r = T.matmul(p, q);
  assert.deepEqual(shapeOf(r), [5, 4, 2, 2]); near(T.slice(r, [3, 2]), T.matmul(T.slice(p, [3, 0]), T.slice(q, [2])));
  assert.deepEqual(rows(T.outer(nested([1, 2]), nested([3, 4]))), [[3, 4], [6, 8]]);
  same(T.kron(Z, X), nested([[0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, -1], [0, 0, -1, 0]])); same(T.matmul(T.kron(X, Y), T.kron(Y, X)), T.kron(Z, Z));
  assert.equal(T.isEqual(T.dotu(nested([i, 1]), nested([i, 1])), 0), true); same(T.dot(nested([i, 1]), nested([i, 1])), 2); same(T.dot(nested([i, 0]), nested([1, 0])), complex(0, -1)); // the left one
  assert.deepEqual(rows(T.trace(T.stack([a, a, a].map((x) => T.slice(x, [null, { from: 0, count: 2 }])), 0))), [6, 6, 6]);
});
test("vectors in space", () => {
  const [x, y, z] = rows(T.identity(3)).map(nested);
  same(T.cross(x, y), z); same(T.cross(y, z), x); same(T.cross(z, x), y); same(T.cross(y, x), T.neg(z));
  assert.deepEqual(rows(T.cross(nested([1, 2, 3]), nested([4, 5, 6]))), [-3, 6, -3]);
  const [a, b, c] = [some([3]), some([3]), some([3])];
  near(T.cross(a, T.cross(b, c)), T.sub(T.mul(b, T.dot(a, c)), T.mul(c, T.dot(a, b)))); near(T.dot(a, T.cross(b, c)), T.det(T.stack([a, b, c], 0)));
  assert.ok(Math.abs(T.dot(a, T.cross(a, b))) < 1e-14);
  // Every normal of a picture against one light, at once.
  const normals = T.normalize(some([4, 5, 3])), light = T.normalize(nested([1, 2, 3])), lit = T.dot(normals, light);
  assert.deepEqual([shapeOf(lit), shapeOf(T.cross(normals, light))], [[4, 5], [4, 5, 3]]); near(T.norm(normals, 2), T.full([4, 5], 1));
  near(T.slice(T.cross(normals, light), [2, 3]), T.cross(T.slice(normals, [2, 3]), light)); near(T.at(lit, [2, 3]), T.dot(T.slice(normals, [2, 3]), light));
  assert.equal(T.norm(nested([1, 2, 2])), 3); assert.ok(rows(T.normalize(nested([0, 0]))).every(Number.isNaN));
  same(T.cross(nested([i, 0, 0]), y), T.mul(i, z));
});
test("vectors in the plane: which side it is on", () => {
  const ahead = nested([0, 1]);
  assert.deepEqual([T.cross2(ahead, nested([-1, 0])), T.cross2(ahead, nested([1, 0])), T.cross2(ahead, nested([0, 5])), T.cross2(nested([3, 0]), nested([1, 2]))], [1, -1, 0, 6]);
  assert.deepEqual(rows(T.cross2(ahead, nested([[-2, 1], [3, 1], [0, 1]]))), [2, -3, 0]); // one looks, the others stand around it
  const [a, b] = [some([4, 2], true), some([4, 2])], raised = (v) => T.concat([v, T.full([4, 1], 0)], 1);
  near(T.cross2(a, b), T.slice(T.cross(raised(a), raised(b)), [null, 2])); near(T.cross2(T.slice(a, [0]), T.slice(b, [0])), T.det(T.stack([T.slice(a, [0]), T.slice(b, [0])], 0)));
  wrong(() => T.cross2(ahead, T.full([3], 1)), [1, 0, 3]);
});
test("determinants, inverses, equations", () => {
  assert.deepEqual([T.det(nested([[1, 2], [3, 4]])), T.det(nested([[1, 2, 3], [4, 5, 6], [7, 8, 9]])), T.det(nested([[5]])), T.det(nested([[2, 0, 1], [1, 3, 2], [1, 1, 1]]))], [-2, 0, 5, 0]);
  same(T.det(Y), -1); same(T.det(nested([[i, 0, 0], [0, 1, 0], [0, 0, 1]])), i);
  for (const n of [1, 2, 3, 4, 7]) for (const c of [false, true]) {
    const a = some([n, n], c), b = some([n, n], c), v = some([n]);
    near(T.matmul(a, T.inverse(a)), c ? T.mul(complex(1, 0), T.identity(n)) : T.identity(n), 1e-11); near(T.matmul(a, T.solve(a, v)), c ? T.mul(complex(1, 0), v) : v, 1e-11);
    near(T.det(T.matmul(a, b)), T.mul(T.det(a), T.det(b)), 1e-11);
  }
  const many = some([3, 1, 4, 4]), right = some([2, 4, 2]), x = T.solve(many, right);
  assert.deepEqual(shapeOf(x), [3, 2, 4, 2]); same(T.slice(x, [1, 1]), T.solve(T.slice(many, [1, 0]), T.slice(right, [1]))); same(T.at(T.det(many), [2, 0]), T.det(T.slice(many, [2, 0])));
  for (const a of [[[1, 2], [2, 4]], [[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 1, 0]]]) assert.ok(T.flat(T.inverse(nested(a))).every(Number.isNaN));
  // Only the one that has none.
  const pair = T.inverse(T.stack([I, T.full([2, 2], 1)], 0)); same(T.slice(pair, [0]), I); assert.ok(T.flat(T.slice(pair, [1])).every(Number.isNaN));
  same(T.solve(nested([[0, 1], [1, 0]]), nested([3, 4])), nested([4, 3]));
});
test("up to three rows, what is nearly nothing is still right", () => {
  const n = 2 ** 27, hard = nested([[n, n - 1], [n + 1, n]]);
  assert.equal(T.det(hard), 1); same(T.inverse(hard), nested([[n, 1 - n], [-1 - n, n]])); same(T.solve(hard, nested([1, 0])), nested([n, -1 - n]));
  assert.equal(T.det(nested([[2 ** 53, 2 ** 53 - 1], [2 ** 53 - 1, 2 ** 53 - 2]])), -1); assert.equal(T.det(nested([[1e8, 1e8 + 1, 0], [1e8 - 1, 1e8, 0], [5, 7, 3]])), 3);
  same(T.inverse(nested([[1e200, 0], [0, 1e-200]])), nested([[1e-200, 0], [0, 1e200]])); assert.equal(T.det(nested([[1e200, 0], [0, 1e-200]])), 1); near(T.inverse(nested([[4e-200, 7e-200], [2e-200, 6e-200]])), nested([[6e199, -7e199], [-2e199, 4e199]]));
  assert.ok(T.condition(hard, T.inverse(hard)) > 2 ** 52); assert.equal(T.condition(I, I), 1);
  same(T.kron(nested([1, 2]), nested([3, 4])), nested([3, 4, 6, 8])); wrong(() => T.kron(nested([1, 2]), I));
});
test("eigenvalues and eigenvectors: what the matrix does to each is to make it longer", () => {
  for (const [m, isComplex] of [[X, false], [Y, true], [Z, false]]) { const { values, vectors } = T.eigen(m); assert.deepEqual(T.flat(values), [-1, 1]); assert.equal(T.isComplex(values), false); assert.equal(T.isComplex(vectors), isComplex); }
  assert.deepEqual(T.flat(T.eigen(nested([[2, 1], [0, 1]])).values), [1, 2], "from the smallest, as Julia has them; NumPy leaves them as they come");
  { const { values } = T.eigen(nested([[0, -1], [1, 0]])); assert.deepEqual(T.flat(values), [complex(0, -1), i], "the real part first, then the imaginary one"); }
  for (let k = 0; k < 60; k++) {
    const n = 1 + (k % 7), isComplex = k % 2 === 1, kind = k % 3, a = some([n, n], isComplex), m = kind === 0 ? a : kind === 1 ? plus(a, T.adjoint(a)) : T.tabulate([n, n], (r, c) => (r > c ? 0 : Math.round(random())));
    const { values, vectors } = T.eigen(m), size = T.norm(m) || 1, all = T.flat(values).map((z) => (typeof z === "number" ? complex(z, 0) : z));
    assert.ok(T.norm(T.sub(T.matmul(m, vectors), T.matmul(vectors, T.diagonal(values)))) <= 1e-13 * size, `${JSON.stringify(rows(m))}`);
    for (let c = 0; c < n; c++) near(T.norm(T.slice(vectors, [null, c])), 1);
    all.forEach((z, c) => c && assert.ok(all[c - 1].re < z.re || (all[c - 1].re === z.re && all[c - 1].im <= z.im)));
    if (kind === 1) { assert.equal(T.isComplex(values), false); near(T.matmul(T.adjoint(vectors), vectors), T.identity(n)); }
    if (!isComplex) for (const z of all) assert.ok(all.some((w) => w.re === z.re && w.im === -z.im), "of a real matrix they come in exact pairs");
  }
  { const { values, vectors } = T.eigen(T.stack([X, Z], 0)); assert.deepEqual([shapeOf(values), shapeOf(vectors)], [[2, 2], [2, 2, 2]]); same(T.slice(vectors, [0, null, null]), T.eigen(X).vectors); }
  assert.ok(T.flat(T.eigen(nested([[NaN, 1], [1, 2]])).values).every(Number.isNaN)); wrong(() => T.eigen(nested([[1, 2, 3], [4, 5, 6]])));
});
test("singular values: the matrix again out of the three, and small ones that are right", () => {
  for (let k = 0; k < 60; k++) {
    const m = 1 + (k % 5), n = 1 + (k % 7), few = Math.min(m, n), a = k % 4 === 3 ? T.matmul(some([m, 1], true), some([1, n], true)) : some([m, n], k % 2 === 1), { values, left, right } = T.svd(a), all = T.flat(values);
    assert.deepEqual([shapeOf(values), shapeOf(left), shapeOf(right)], [[few], [m, few], [n, few]]);
    assert.ok(T.norm(T.sub(a, T.matmul(T.matmul(left, T.diagonal(values)), T.adjoint(right)))) <= 1e-13 * T.norm(a));
    near(T.matmul(T.adjoint(left), left), T.identity(few)); near(T.matmul(T.adjoint(right), right), T.identity(few));
    all.forEach((v, c) => assert.ok(v >= 0 && (!c || v <= all[c - 1]), "from the largest"));
  }
  const n = 2 ** 27; assert.deepEqual(T.flat(T.svd(nested([[n, n - 1], [n + 1, n]])).values), [2 * n, 1 / (2 * n)]);
  assert.equal(T.at(T.svd(nested([[1, 2], [2, 4]])).values, [1]), 0, "no inverse, so nothing at all"); assert.deepEqual(T.flat(T.svd(nested([[0, 0], [0, 0]])).values), [0, 0]);
  near(T.at(T.svd(nested([[1, 1], [1e-20, -1e-20]])).values, [1]), Math.SQRT2 * 1e-20, 1e-15);
});
test("the exponential of a matrix that is large only beside the diagonal", () => {
  for (const t of [2 ** 30, 2 ** 60, 1e100]) { same(T.expm(nested([[1, t], [0, 1]])), nested([[Math.E, Math.E * t], [0, Math.E]])); same(T.expm(nested([[1, 0], [t, 1]])), nested([[Math.E, 0], [Math.E * t, Math.E]])); }
  same(T.expm(nested([[0, 2 ** 60], [0, 0]])), nested([[1, 2 ** 60], [0, 1]]));
  near(T.expm(nested([[1, 1e300], [0, -1]])), nested([[Math.E, Math.sinh(1) * 1e300], [0, 1 / Math.E]]), 1e-15);
  near(T.expm(nested([[1, 1e6, 0], [0, 2, 1e6], [0, 0, 3]])), T.transpose(T.expm(nested([[1, 0, 0], [1e6, 2, 0], [0, 1e6, 3]]))), 1e-15);
  const z = T.expm(nested([[complex(0, 1), 1e9], [0, complex(0, -1)]])); near(T.at(z, [0, 1]), Math.sin(1) * 1e9, 1e-15);
});
test("the two exponentials", () => {
  const nothing = T.full([2, 2], 0);
  same(T.exp(nothing), T.full([2, 2], 1)); same(T.expm(nothing), I);
  near(T.expm(nested([[0, 1], [0, 0]])), nested([[1, 1], [0, 1]])); // cannot be diagonalized
  for (const t of [0.1, 1, 3, 50]) {
    near(T.expm(nested([[0, -t], [t, 0]])), nested([[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]]), 1e-12);
    const u = T.expm(T.mul(complex(0, -t), Y)); near(u, T.sub(T.mul(Math.cos(t), I), T.mul(complex(0, Math.sin(t)), Y)), 1e-12); near(T.matmul(u, T.adjoint(u)), T.mul(complex(1, 0), I), 1e-12);
  }
  near(T.expm(nested([[1, 0], [0, -20]])), nested([[Math.E, 0], [0, Math.exp(-20)]]), 1e-12);
  const a = some([4, 4], true); near(T.det(T.expm(a)), T.exp(T.trace(a)), 1e-11);
  // One more or fewer beside it changes nothing.
  const two = T.stack([nested([[1, 2], [3, 4]]), nested([[100, 0], [0, 1]])], 0); same(T.slice(T.expm(two), [0]), T.expm(nested([[1, 2], [3, 4]])));
});
test("shapes that do not fit: which axes", () => {
  const a = T.full([2, 3], 1);
  wrong(() => T.add(a, T.full([4], 1)), [0, 1, 3], [1, 0, 4]); wrong(() => T.matmul(a, T.full([4, 2], 1)), [0, 1, 3], [1, 0, 4]);
  wrong(() => T.matmul(T.full([5, 2, 3], 1), T.full([6, 3, 2], 1)), [0, 0, 5], [1, 0, 6]); wrong(() => T.cross(T.full([3], 1), T.full([7, 2], 1)), [1, 1, 2]);
  wrong(() => T.contract([{ value: a, legs: ["i", "j"] }, { value: a, legs: ["j", "k"] }], []), [0, 1, 3], [1, 0, 2]); wrong(() => T.det(a), [0, 0, 2], [0, 1, 3]);
  wrong(() => T.solve(I, T.full([3], 1)), [0, 0, 2], [1, 0, 3]); wrong(() => T.at(a, [0, 3]), [0, 1, 3]); wrong(() => T.stack([a, T.full([2, 4], 1)], 0));
  for (const f of [() => T.at(a, [0]), () => T.at(a, [0, -1]), () => T.at(a, [0, 0.5]), () => T.reshape(a, [4]), () => T.permute(a, [0, 0]), () => T.fromFlat([2], [1]), () => nested([[1], [1, 2]]), () => nested([[1], 2]), () => nested([1, [2]]), () => T.sum(a, 2), () => T.matmul(2, a), () => T.normalize(3), () => T.full([-1], 0), () => T.contract([{ value: 1, legs: [] }], ["i"])]) wrong(f);
});
test("a world in cells: the next one is reckoned from the last, which is still there", () => {
  const n = 6, glider = T.tabulate([n, n], (r, c) => (["0,1", "1,2", "2,0", "2,1", "2,2"].includes(`${r},${c}`) ? 1 : 0));
  const shifted = (w, axis, by) => { const part = (from, count) => T.slice(w, axis ? [null, { from, count }] : [{ from, count }]); return by > 0 ? T.concat([part(n - by, by), part(0, n - by)], axis) : T.concat([part(-by, n + by), part(0, -by)], axis); };
  const next = (w) => { const row = [-1, 0, 1].map((d) => shifted(w, 0, d)).reduce(T.add), all = [-1, 0, 1].map((d) => shifted(row, 1, d)).reduce(T.add); return T.map((round, alive) => Number(round === 3 || (round === 4 && alive === 1)), all, w); };
  let world = glider;
  for (let k = 0; k < 4; k++) world = next(world);
  same(world, shifted(shifted(glider, 0, 1), 1, 1)); assert.equal(T.sum(glider), 5);
});

test("length and direction survive extreme scales, including independent slices and complex components", () => {
  const v = nested([[3e200, 4e200], [3e-200, 4e-200]]);
  const [big, tiny] = rows(T.norm(v, 1));
  assert.ok(Math.abs(big / 5e200 - 1) < 1e-15 && Math.abs(tiny / 5e-200 - 1) < 1e-15);
  near(T.normalize(v), nested([[0.6, 0.8], [0.6, 0.8]]));
  const z = nested([complex(3e-200, -4e-200), 0]);
  near(T.normalize(z), nested([complex(0.6, -0.8), 0]));
  near(T.normalize(nested([Number.MAX_VALUE, Number.MAX_VALUE])), nested([Math.SQRT1_2, Math.SQRT1_2]));
  assert.equal(T.norm(T.full([2, 0], 0)), 0);
  assert.equal(T.isApprox(1e-200, 2e-200), false);
});
