// The two ends between which a sound loops, as they are dragged and typed. Pure. created 2026-12-31 by Claude Code
import type { LoopRegion } from "./project.ts";

export type End = "from" | "to";
/** Seconds. Nearer than this the ends do not come: it would only buzz. */
export const SHORTEST = 0.02;

const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.0005; // less than can be typed
const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));
/** That is the same as none. */
export const isAll = ({ from, to }: LoopRegion, duration: number): boolean => near(from, 0) && near(to, duration);
/** With that end there, or as far that way as it can go. The other one stays. */
export function withEnd(r: LoopRegion, end: End, at: number, duration: number): LoopRegion {
  return end === "from" ? { ...r, from: clamp(at, 0, Math.max(0, r.to - SHORTEST)) } : { ...r, to: clamp(at, Math.min(duration, r.from + SHORTEST), duration) };
}
/** As much of it as there is; past the end there is nothing to loop, and then it is all of it. */
export const inside = ({ from, to }: LoopRegion, duration: number): LoopRegion => from < duration ? { from, to: Math.min(to, duration) } : { from: 0, to: duration };
