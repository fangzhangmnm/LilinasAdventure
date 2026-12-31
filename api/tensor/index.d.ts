export { type AxisAt, type Cut, type Shape, ShapeError } from "./layout.ts";
export type { Complex, Nested, Real, Scalar, Tensor, Value } from "./tensor.ts";
export { at, complex, concat, copied, flat, fromFlat, fromParts, full, generated, identity, im, isComplex, isEqual, isSame, largest, nested, permute, re, replaced, reshape, revived, rows, scattered, shapeOf, slice, stack, stretch, tabulate, transpose } from "./tensor.ts";
export { type Axes, abs, add, arg, conj, cos, cosh, div, exp, isApprox, log, map, max, mean, min, mul, neg, norm, normalize, pow, reduce, sin, sinh, sqrt, sub, sum, tan, tanh } from "./elementwise.ts";
export { type Leg, type Term, contract, cross, cross2, dot, dotu, kron, matmul, outer, trace } from "./contract.ts";
export { type Eigen, type Order, type Singular, byLargest, eigen, sortedBy, svd } from "./spectrum.ts";
export { adjoint, condition, det, diagonal, expm, inverse, solve, solveBoth } from "./linalg.ts";
