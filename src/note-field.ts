// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// A literal label on a piece of paper. Only the note being written in has a text area.
// Dimensions are in workspace units, as on an oscilloscope. Resizing is a single undo.
import * as Blockly from "blockly/core";
import { T } from "./strings.ts";

type Size = { width: number; height?: number };
type Note = Blockly.BlockSvg & { paper: Size };
const { createSvgElement } = Blockly.utils.dom, { Svg } = Blockly.utils;
const WIDTH = 280, BINDING = 17, FOOT = 13, MIN_H = 60;
const svgNS = "http://www.w3.org/2000/svg";

class NoteField extends Blockly.Field<string> {
  static override fromJson(): NoteField { return new NoteField(""); }
  override SERIALIZABLE = true;
  private label = document.createElement("div");
  private page = document.createElementNS(svgNS, "foreignObject");
  private holes = createSvgElement(Svg.PATH, { class: "la-binding" });
  private grip = createSvgElement(Svg.PATH, { class: "la-note-grip" });
  private input: HTMLTextAreaElement | null = null;

  protected override initView(): void {
    this.label.className = "la-note-label";
    this.page.append(this.label);
    this.page.setAttribute("y", String(BINDING));
    this.fieldGroup_!.append(this.holes, this.page, this.grip);
    this.grip.addEventListener("pointerdown", (e) => this.drag(e), true);
    this.page.addEventListener("wheel", e => {
      const el = this.input ?? this.label;
      if (el.scrollHeight > el.clientHeight) e.stopPropagation();
    });
  }

  protected override render_(): void {
    const b = this.getSourceBlock() as Note;
    const { width, height } = b.paper ?? { width: WIDTH };
    const body = this.input ?? this.label;
    if (!this.input) this.label.textContent = this.getValue() ?? "";
    this.page.setAttribute("width", String(width));
    // Let the browser measure real line breaks, including CJK and emoji, before capping at ten lines.
    const top = body.scrollTop;
    body.style.height = "auto";
    const h = height ?? Math.max(MIN_H, Math.min(268, body.scrollHeight) + BINDING + FOOT);
    body.style.height = `${h - BINDING - FOOT}px`;
    body.scrollTop = top;
    this.page.setAttribute("height", String(h - BINDING - FOOT));
    this.size_ = new Blockly.utils.Size(width, h);
    // The binding holes of the old oscilloscope pad, before a1ac9d7.
    const n = Math.floor((width - 16) / 18);
    this.holes.setAttribute("d", Array.from({ length: n }, (_, i) =>
      `M${width / 2 + (i - (n - 1) / 2) * 18 - 3} 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`).join(""));
    this.grip.setAttribute("d", `M${width - 17} ${h - 2} l14 -14 m0 8 l-6 6`);
  }

  protected override showEditor_(): void {
    if (this.input) return;
    const b = this.getSourceBlock() as Note;
    const input = this.input = document.createElement("textarea");
    input.className = "la-note-label";
    input.rows = 1; input.value = this.getValue() ?? "";
    input.setAttribute("aria-label", T.templateTitle);
    input.spellcheck = false;
    for (const event of ["pointerdown", "mousedown", "click"]) input.addEventListener(event, e => e.stopPropagation());
    input.addEventListener("input", () => this.forceRerender());
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Escape") input.value = this.getValue() ?? "";
      else if (!(e.key === "Enter" && (e.ctrlKey || e.metaKey))) return;
      e.preventDefault(); input.blur(); Blockly.getFocusManager().focusNode(b);
    });
    input.addEventListener("blur", () => {
      this.input = null;
      if (b.isDeadOrDying()) return;
      input.replaceWith(this.label);
      this.setValue(input.value);
      this.forceRerender();
    }, { once: true });
    this.label.replaceWith(input);
    this.render_();
    input.focus({ preventScroll: true });
  }

  private drag(e: PointerEvent): void {
    const b = this.getSourceBlock() as Note;
    if (e.button || b.isInFlyout || b.workspace.isDragging()) return;
    e.stopPropagation(); e.preventDefault();
    this.input?.blur();
    Blockly.getFocusManager().focusNode(b);
    const before = JSON.stringify(b.paper), { width, height } = this.size_, scale = b.workspace.getAbsoluteScale();
    const done = new AbortController(), on = { capture: true, signal: done.signal };
    window.addEventListener("pointermove", (m) => {
      if (m.pointerId !== e.pointerId || b.isDeadOrDying()) return;
      m.stopPropagation();
      b.paper = {
        width: Math.max(106, Math.round(width + (m.clientX - e.clientX) / scale)),
        height: Math.max(MIN_H, Math.round(height + (m.clientY - e.clientY) / scale)),
      };
      this.forceRerender();
    }, on);
    const end = (m: PointerEvent): void => {
      if (m.pointerId !== e.pointerId) return;
      done.abort();
      const after = JSON.stringify(b.paper);
      if (before !== after && !b.isDeadOrDying()) Blockly.Events.fire(new Blockly.Events.BlockChange(b, "mutation", null, before, after));
    };
    window.addEventListener("pointerup", end, on);
    window.addEventListener("pointercancel", end, on);
  }
}

export function registerNotes(): void {
  Blockly.fieldRegistry.register("la_note_body", NoteField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.registerMutator("la_note_size", {
    saveExtraState(this: Note): Size { return { ...this.paper }; },
    loadExtraState(this: Note, size: Size) {
      this.paper = { ...size };
      this.getField("TEXT")?.forceRerender();
    },
  }, function (this: Note) { this.paper = { width: WIDTH }; });
}
