// Where the elements of a tensor lie: shape, strides and offset, counted in elements. Whole numbers only: nothing in here knows what an element is, so exact
// fractions could lie the same way. An index counts steps from the start, so the first is 0, as in the drawing (ai-docs/golden/05); with which number a
// block starts counting is not decided here.
// created 2026-12-30 by Claude Code

/** How long each axis is. No axes, []: a plain number. */
export type Shape = readonly number[];
export interface Layout { readonly shape: Shape; readonly strides: readonly number[]; readonly offset: number }

/** One axis of one of the tensors that were handed in, both counted from 0. */
export interface AxisAt { readonly operand: number; readonly axis: number; readonly length: number }
/** The shapes do not go with what was asked. `axes` are the ones that do not fit, so that whoever shows it can point at them. */
export class ShapeError extends Error {
  readonly axes: readonly AxisAt[];
  constructor(message: string, axes: readonly AxisAt[] = []) { super(message); this.name = "ShapeError"; this.axes = axes; }
}

export const sizeOf = (shape: Shape): number => shape.reduce((n, length) => n * length, 1);
/** The last axis lies closest together, as in NumPy and C. */
export function rowMajor(shape: Shape): number[] {
  const strides = new Array<number>(shape.length);
  for (let d = shape.length - 1, step = 1; d >= 0; step *= shape[d]!, d--) strides[d] = step;
  return strides;
}
export function checkShape(shape: Shape): void {
  if (!shape.every((n) => Number.isSafeInteger(n) && n >= 0)) throw new ShapeError(`[${shape}] is not a shape: every length is a whole number from 0 on`);
}
export function checkAxis(axis: number, rank: number): void {
  if (!Number.isInteger(axis) || axis < 0 || axis >= rank) throw new ShapeError(`There is no axis ${axis}: there are ${rank}, counted from 0`);
}

/** In order and equally far apart: read on from the offset, every so many, and there is every element. How many that is; null: they do not lie like that. 1: without a gap; 2: half of a complex one (`pair` in tensor.ts). */
export function spacing({ shape, strides }: Layout): number | null {
  const packed = rowMajor(shape), d = shape.findIndex((length) => length !== 1);
  if (d < 0 || sizeOf(shape) === 0) return 1;
  const step = strides[d]! / packed[d]!;
  return step >= 1 && shape.every((length, k) => length === 1 || strides[k] === step * packed[k]!) ? step : null;
}

// ---- another look at the same elements ----------------------------------------------------------------

/** What to keep of one axis. A number: only that index, and the axis is gone. from, count, step: so many of them, every step-th (below 0: backwards), and the
    axis stays, even with one left on it. null: all of it. */
export type Cut = number | { readonly from: number; readonly count: number; readonly step?: number } | null;
/** Axes that no cut is given for stay whole. */
export function cut(layout: Layout, cuts: readonly Cut[]): Layout {
  if (cuts.length > layout.shape.length) throw new ShapeError(`${cuts.length} cuts for ${layout.shape.length} axes`);
  const shape: number[] = [], strides: number[] = [];
  let offset = layout.offset;
  layout.shape.forEach((length, axis) => {
    const c = cuts[axis] ?? null, stride = layout.strides[axis]!;
    const inside = (i: number): void => { if (!Number.isInteger(i) || i < 0 || i >= length) throw new ShapeError(`There is no index ${i} on axis ${axis}: its length is ${length}, counted from 0`, [{ operand: 0, axis, length }]); };
    if (c === null) { shape.push(length); strides.push(stride); return; }
    if (typeof c === "number") { inside(c); offset += c * stride; return; }
    const { from, count, step = 1 } = c;
    checkShape([count]);
    if (count > 0) { inside(from); inside(from + (count - 1) * step); offset += from * stride; }
    shape.push(count); strides.push(stride * step);
  });
  return { shape, strides, offset };
}
/** Axis d of what comes out is axis order[d] of what goes in. */
export function permuted({ shape, strides, offset }: Layout, order: readonly number[]): Layout {
  order.forEach((axis) => checkAxis(axis, shape.length));
  if (order.length !== shape.length || new Set(order).size !== shape.length) throw new ShapeError(`[${order}] does not name each of the ${shape.length} axes once`);
  return { shape: order.map((d) => shape[d]!), strides: order.map((d) => strides[d]!), offset };
}

// ---- several shapes together --------------------------------------------------------------------------

/** The shape they all stretch to. They are lined up at the last axis; an axis of length 1, or none at all, goes along with any length: as in NumPy. */
export function commonShape(shapes: readonly Shape[]): number[] {
  const rank = Math.max(0, ...shapes.map((s) => s.length));
  return Array.from({ length: rank }, (_, d) => {
    const here = shapes.flatMap((s, operand): AxisAt[] => { const axis = d - rank + s.length; return axis < 0 ? [] : [{ operand, axis, length: s[axis]! }]; });
    const long = here.find((a) => a.length !== 1);
    const other = long && here.find((a) => a.length !== 1 && a.length !== long.length);
    if (other) throw new ShapeError(`${shapes.map((s) => `[${s}]`).join(" and ")} do not line up: ${long.length} against ${other.length}`, [long, other]);
    return long ? long.length : 1;
  });
}
/** Stretched: along an axis that was not there or had length 1, the same element again and again, none of them copied. */
export function stretched({ shape, strides, offset }: Layout, to: Shape): Layout {
  const more = to.length - shape.length;
  if (more < 0 || shape.some((length, d) => length !== 1 && length !== to[d + more])) throw new ShapeError(`[${shape}] does not stretch to [${to}]`);
  return { shape: to, strides: to.map((_, d) => (d < more || shape[d - more] === 1 ? 0 : strides[d - more]!)), offset };
}

type Row = (at: readonly number[], steps: readonly number[], count: number) => void;
/** Goes over every index of the shape, the last axis fastest, in several layouts at once. `row` is told where a run of elements begins in each of them, how
    far apart they are there, and how many: the loop over the elements is its own. Axes that follow on from each other in all the layouts are one run. */
export function walk(shape: Shape, layouts: readonly Pick<Layout, "strides" | "offset">[], row: Row): void {
  if (sizeOf(shape) === 0) return;
  const lengths: number[] = [], steps: number[][] = [];
  shape.forEach((length, d) => {
    if (length === 1) return;
    const step = layouts.map((l) => l.strides[d]!), before = steps.at(-1);
    if (before?.every((s, k) => s === step[k]! * length)) { lengths[lengths.length - 1]! *= length; steps[steps.length - 1] = step; }
    else { lengths.push(length); steps.push(step); }
  });
  const count = lengths.pop() ?? 1, along = steps.pop() ?? layouts.map(() => 0);
  const at = layouts.map((l) => l.offset), index = lengths.map(() => 0);
  for (;;) {
    row(at, along, count);
    let d = lengths.length - 1;
    for (; d >= 0; d--) {
      const back = ++index[d]! === lengths[d], by = back ? 1 - lengths[d]! : 1, step = steps[d]!;
      for (let k = 0; k < at.length; k++) at[k]! += by * step[k]!;
      if (!back) break;
      index[d] = 0;
    }
    if (d < 0) return;
  }
}
