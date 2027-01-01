// A canvas that is on no page. The game draws in a thread of its own, where there is no page to make one with. created 2026-12-30 by Claude Code
export type Sheet = HTMLCanvasElement | OffscreenCanvas;
export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Without a pen: a canvas has one kind of context for good. */
export const bareSheet = (width: number, height: number): Sheet => (typeof document === "undefined" ? new OffscreenCanvas(width, height) : Object.assign(document.createElement("canvas"), { width, height }));
export function newSheet(width: number, height: number, how?: CanvasRenderingContext2DSettings): { sheet: Sheet; pen: Pen } {
  const sheet = bareSheet(width, height);
  return { sheet, pen: (sheet as HTMLCanvasElement).getContext("2d", how)! };
}
