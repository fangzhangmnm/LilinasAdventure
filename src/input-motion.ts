// GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
export type Point = { x: number; y: number };
const DRAG = 6, EARLY = 4; // steal a competing drag before the native surface reaches its threshold
/** Also used inside the stage worker, which receives viewport points through a message port. */
export const dragged = (a: Point, b: Point, early = false) =>
  Math.hypot(a.x-b.x,a.y-b.y) > (early ? EARLY : DRAG);
