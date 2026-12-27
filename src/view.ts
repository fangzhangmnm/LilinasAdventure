// How this device likes to see scripts: one record, not part of a project. The window that sets it = view-window.ts, who draws by it = editor.ts.
// Something new to choose about the looks goes in here and gets a row in that window, not a button of its own over the scripts.
// created 2026-12-26 by Claude Code
export interface View {
  /** Loops and ifs closed with a bar, as in Scratch, or only their inside moved in, as in Python. */
  blocks: "scratch" | "python";
  /** How far that inside is moved in without the bar, in characters. */
  indent: number;
  /** Nested mathematics as formulas, or as the blocks it is made of. */
  math: "formulas" | "blocks";
}
export const INDENTS: readonly number[] = [1, 1.5, 2];
export const USUAL_VIEW: Readonly<View> = { blocks: "python", indent: 1, math: "formulas" };

/** What is not there, or is none of the choices, is as usual. */
export function parseView(text: string | null): View {
  type Said = Partial<Record<keyof View, unknown>> | null;
  const v = ((): Said => { try { return JSON.parse(text ?? "null") as Said; } catch { return null; } })();
  return {
    blocks: v?.blocks === "scratch" || v?.blocks === "python" ? v.blocks : USUAL_VIEW.blocks,
    indent: INDENTS.find((n) => n === v?.indent) ?? USUAL_VIEW.indent,
    math: v?.math === "formulas" || v?.math === "blocks" ? v.math : USUAL_VIEW.math,
  };
}
