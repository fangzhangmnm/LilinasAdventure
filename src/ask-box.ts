// Where the player types what a script asks for. What it looks like is drawn by the game (speech.ts), on the canvas, where a film of it has it too; this is the real field on top of that, with the same letters in
// the same place, because only a page has a keyboard, and the candidates of an input method. The game says where it is: in a bubble it goes where whoever asks goes. In the editor and in the player alike, so the looks of
// it are here and not in a style sheet. created 2026-12-31 by Claude Code
import type { Field } from "./game-talk.ts";
import { T } from "./strings.ts";

export interface AskBox {
  /** `unit`: CSS pixels for one unit of the stage. null: nothing is asked. */
  show: (at: Field | null, unit: number) => void;
}
/** Next to the canvas, in what it stands in, which is as it is for a full screen. `mayFocus`: nobody is typing anywhere else, so what is typed from now on can be for this. */
export function createAskBox(canvas: HTMLCanvasElement, mayFocus: () => boolean, typed: (n: number, text: string) => void, done: (n: number, text: string) => void): AskBox {
  let open: number | null = null, made: { box: HTMLFormElement; text: HTMLInputElement; ok: HTMLButtonElement } | null = null;
  /** Most projects ask nothing. */
  const make = (): NonNullable<typeof made> => {
    const box = document.createElement("form"), text = document.createElement("input"), ok = document.createElement("button");
    box.hidden = true; box.className = "ask-box";
    Object.assign(box.style, { position: "absolute", transformOrigin: "0 0", margin: "0", zIndex: "1", touchAction: "manipulation" });
    Object.assign(text.style, { position: "absolute", left: "3px", top: "3px", boxSizing: "border-box", margin: "0", padding: "0 5px", border: "0", outline: "0", borderRadius: "6px", background: "#fff", color: "#2b2f3a", caretColor: "#4c8ff0", font: "16px system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif", userSelect: "text", webkitUserSelect: "text", appearance: "none" });
    Object.assign(ok.style, { position: "absolute", right: "0", top: "0", padding: "0", border: "0", background: "none", cursor: "pointer" }); // the one that is seen is on the canvas
    text.type = "text"; text.autocomplete = "off"; text.spellcheck = false; text.enterKeyHint = "done"; text.setAttribute("autocapitalize", "off"); text.setAttribute("aria-label", T.askField);
    ok.type = "submit"; ok.title = T.ok; ok.setAttribute("aria-label", T.ok);
    box.append(text, ok);
    canvas.after(box);
    text.addEventListener("input", () => { if (open !== null) typed(open, text.value); });
    // the Enter that ends a word in an input method is not one of ours; Safari says so only by this number
    text.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.isComposing || e.keyCode === 229)) e.preventDefault(); });
    box.addEventListener("submit", (e) => { e.preventDefault(); if (open !== null) done(open, text.value); });
    return { box, text, ok };
  };
  return {
    show(at, unit) {
      if (!at) { if (open !== null) { open = null; made!.box.hidden = true; made!.text.blur(); } return; }
      const { box, text, ok } = made ??= make();
      Object.assign(box.style, { left: `${canvas.offsetLeft + canvas.clientLeft}px`, top: `${canvas.offsetTop + canvas.clientTop}px`, width: `${at.w}px`, height: `${at.h}px`, transform: `scale(${unit}) matrix(${at.matrix.join(", ")})` });
      Object.assign(text.style, { width: `${at.w - at.h}px`, height: `${at.h - 6}px` });
      Object.assign(ok.style, { width: `${at.h}px`, height: `${at.h}px` });
      if (open === at.n) return;
      open = at.n; text.value = ""; box.hidden = false;
      if (mayFocus()) text.focus({ preventScroll: true });
    },
  };
}
