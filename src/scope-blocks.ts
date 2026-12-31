// The oscilloscope: a block with a screen in its belly. Whatever is put in its sockets is worked out once a frame, for the one of the sprite that is looked at, as on the boards, and
// drawn. It is for whoever makes the project: it is no script, nothing in the game hears of it, and what it has seen is not saved. How that is kept and worked out is in scope.ts.
// At first there is little on it; the rest comes with a button, and is there or not for each of them. What is there stays where it is: what does not count right now is dim and not gone. The corner of the screen is pulled to make it larger; a mouse over the screen, or a finger on it, reads off what was there.
// It can also be drawn on by hand, without the clock ("plot", plot.ts): then it has two buttons more, "step" and "clear". They are pressed, or dragged off into a script: the block that comes off knows this scope by an id, and
// shows its animal (plot-blocks.ts). What was drawn that way is with the game; here is a copy of it.
// Saved: see signal_scope in project.ts. created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { boards, step } from "./board-blocks.ts";
import { LinesDrag } from "./block-lines.ts";
import { Control, InkMenu, roundedBox } from "./controls.ts";
import { toast } from "./dialogs.ts";
import { pieceOver, pressedOn } from "./drag-piece.ts";
import { DummyField, type Giver, nameDummies } from "./dummies.ts";
import { freeNumber } from "./dummy-looks.ts";
import type { Read, Showing } from "./game-talk.ts";
import { PLOT_CLEAR, PLOT_STEP, Plot } from "./plot.ts";
import { quietly } from "./procedure-blocks.ts";
import { SCOPE, SCOPE_MENUS, type ScopeShape } from "./project.ts";
import { CHANNEL, CHANNELS, LEAST_SECONDS, KEPT, MOST_SECONDS, STEP, type Readings, type Setting, type Stretch, Trace, type Trigger, marks, outline, rangeOf, readingsOf, spectrumOf } from "./scope.ts";
import { T } from "./strings.ts";
import { numbersOn } from "./sum-blocks.ts";
import { type Value, readFraction, readNumber } from "./values.ts";

const { createSvgElement } = Blockly.utils.dom, { Size, Svg } = Blockly.utils;
/** Of the screen, in units of the workspace. */
const USUAL = { width: 360, height: 236 }, SHOWN = { width: 228, height: 176 }, LEAST = { width: 240, height: 160 };
/** Those of pyplot in their order, as pens on the paper of the screen (#fffefa): the light ones darker, and the green towards blue and the red darker, so that whoever does not see all colours tells them apart as well. Checked with the six checks of dataviz. */
export const COLOURS: Readonly<Record<string, string>> = { "1": "#1a73c7", "2": "#d2650a", "3": "#249c5a", "4": "#b8243a", "5": "#8a68dc", "6": "#cf4393" };
/** Around the picture: the holes of the pad, the numbers, and half a runner. */
const ROOM = { left: 66, right: 24, top: 22, bottom: 48 };
/** The screen is a page of squared paper out of a pad: how far apart its holes are, and into how many squares the room between two numbers goes. */
const HOLES = 18, SQUARES = 5;

/** Somebody small runs in front of each line, in its colour. It opens its mouth on the way up, is startled on the way down, and sleeps while the picture is held.
 *  `climb`: how far up it just went, in units of the workspace; null: it is asleep. */
export function runner(x: number, y: number, colour: string, climb: number | null, size = 9): string {
  const eye = (side: number): string => climb === null ? `<path class="ink" d="M${side * 3.4 - 1.8} -1q1.8 1.8 3.6 0"/>` : `<circle cx="${side * 3.4}" cy="-1.6" r="2.5" fill="#fff"/><circle cx="${side * 3.4 + 0.7}" cy="${climb > 2 ? -2.4 : climb < -2 ? -0.7 : -1.6}" r="1.3" fill="#262520"/>`;
  const mouth = climb === null ? '<path class="ink" d="M-1.5 4h3"/>' : climb > 2 ? '<path d="M-2.6 2.6h5.2a2.6 3 0 0 1 -5.2 0z" fill="#262520"/>' : climb < -2 ? '<circle cy="4.4" r="1.7" fill="#262520"/>' : '<path class="ink" d="M-2.4 3q2.4 2.6 4.8 0"/>';
  return `<g class="la-runner" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size / 9})"><circle r="9" fill="${colour}" stroke="#fff" stroke-width="1.6"/>${eye(-1)}${eye(1)}${mouth}</g>`;
}

/** What app.ts does. */
export const scopes = {
  /** One of the two buttons of this scope, for whoever is looked at. */
  press: (_plot: string, _what: "step" | "clear"): void => {},
};

type Scope = Blockly.BlockSvg & Giver & {
  shape: ScopeShape;
  trace: Trace;
  /** What was drawn by hand by the one that is looked at. */
  plot: Plot;
  /** Whose values are in the trace, and how many frames a second there were. */
  of?: string;
  rate?: number;
};
const scopesOf = (ws: Blockly.Workspace): Scope[] => (ws.getBlocksByType(SCOPE, false) as Scope[]).filter((b) => !b.isInsertionMarker());
const sizeOf = (b: Scope): { width: number; height: number } => (b.isInFlyout ? SHOWN : { width: b.shape.width ?? USUAL.width, height: b.shape.height ?? USUAL.height });
const numberOn = (b: Blockly.Block, name: string): number => { const v = b.getFieldValue(name) as unknown; return typeof v === "string" ? readFraction(v)?.value ?? Number(v) : Number(v); };
/** It is drawn on by hand, and not by the clock. */
const byHand = (b: Scope): boolean => b.getFieldValue("VIEW") === "plot";
const rateOf = (b: Scope): number => b.rate ?? 60;
const settingOf = (b: Scope): Setting => ({ frames: Math.max(2, Math.round(numberOn(b, "SECONDS") * rateOf(b))), trigger: b.getFieldValue("VIEW") === "time" ? (b.getFieldValue("TRIGGER") as Trigger) : "none", level: numberOn(b, "LEVEL") });

/** Short, and never longer than there is room for. */
function brief(v: number): string {
  if (!Number.isFinite(v)) return "–";
  const size = Math.abs(v);
  return (size !== 0 && (size >= 1e6 || size < 1e-3) ? v.toExponential(1) : String(Number(v.toPrecision(5)))).replace("-", "−");
}

// ---- what is on it -----------------------------------------------------------------------------------------

/** How wide that is. */
const READING = 116;
/** The colour of a channel, and what is read off it; while nothing is in it, what to do with the socket behind it. As wide whatever that is: nothing moves while it runs. */
class Reading extends Blockly.Field<string> {
  override EDITABLE = false;
  override SERIALIZABLE = false;
  readonly channel: string;
  constructor(channel: string) { super(Blockly.Field.SKIP_SETUP); this.channel = channel; this.setValue("–"); }
  protected override initView(): void {
    createSvgElement(Svg.PATH, { d: roundedBox(0, 1, READING, 30, 15), class: "la-page" }, this.fieldGroup_);
    const colour = COLOURS[this.channel]; // the step is no line: nobody runs in front of it
    if (colour) createSvgElement(Svg.G, {}, this.fieldGroup_).innerHTML = runner(15, 16, colour, 0, 10);
    this.createTextElement_();
    this.fieldGroup_!.classList.add("la-reading");
  }
  protected override updateSize_(): void { this.size_ = new Size(READING, 32); this.textElement_?.setAttribute("x", String(READING - 10)); this.textElement_?.setAttribute("y", "17"); }
  /** Nothing is in it: only words, no face and no number. */
  invite(words: string | null): void { this.fieldGroup_?.classList.toggle("la-free", words !== null); if (words !== null) this.say(words); }
  /** Not through setValue: that would lay out the block again, sixty times a second. */
  say(text: string): void { if (this.textContent_ && this.textContent_.nodeValue !== text) this.textContent_.nodeValue = text; }
  protected override render_(): void { const was = this.textContent_?.nodeValue; super.render_(); if (this.textContent_ && was) this.textContent_.nodeValue = was; }
  override isClickable(): boolean { return false; }
}

class Screen extends Blockly.Field<string> {
  override EDITABLE = false;
  override SERIALIZABLE = false;
  private inside: SVGGElement | null = null;
  /** What it was last drawn for. */
  private drawn = "";
  /** Where the cursor is, from 0 at the left of the picture to 1 at the right. */
  cursor: number | null = null;
  constructor() { super(Blockly.Field.SKIP_SETUP); this.setValue(""); }
  private get scope(): Scope { return this.getSourceBlock() as Scope; }
  protected override initView(): void { this.fieldGroup_!.classList.add("la-screen"); this.inside = createSvgElement(Svg.G, {}, this.fieldGroup_); }
  protected override render_(): void { const { width, height } = sizeOf(this.scope); this.size_ = new Size(width, height); this.paint(true); }
  override isClickable(): boolean { return false; }
  /** From a place on the page to one in the picture. */
  point(e: PointerEvent): { x: number; y: number; width: number; height: number; scale: number } {
    const r = this.fieldGroup_!.querySelector(".la-glass")!.getBoundingClientRect(), { width, height } = sizeOf(this.scope), scale = r.width / width;
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale, width, height, scale };
  }
  aim(e: PointerEvent | null): void {
    if (!e) this.cursor = null;
    else { const { x, width } = this.point(e), at = (x - ROOM.left) / (width - ROOM.left - ROOM.right); this.cursor = Math.min(1, Math.max(0, at)); }
    this.paint();
  }

  paint(anew = false): void {
    const b = this.scope, root = this.inside;
    if (!root || !b?.shape) return;
    const { width, height } = sizeOf(b), view = String(b.getFieldValue("VIEW")), setting = settingOf(b), shown = b.isInFlyout ? sample() : b.trace, rate = rateOf(b);
    const key = JSON.stringify([width, height, view, setting, b.getFieldValue("RANGE"), numberOn(b, "LOW"), numberOn(b, "HIGH"), b.getFieldValue("READ"), channelsOf(b), !!b.getInputTargetBlock(STEP), shown.count, b.plot.stamp, shown.held, shown.waiting, rate, this.cursor]);
    if (!anew && key === this.drawn) return;
    this.drawn = key;
    const plotted = byHand(b) && !b.isInFlyout, points = plotted ? b.plot.last() : [], bySteps = view === "steps" && !b.isInFlyout, clocked = !plotted && !bySteps, channels = b.isInFlyout ? ["1", "2"] : channelsOf(b), first = channels[0] ?? "1", w = width - ROOM.left - ROOM.right, h = height - ROOM.top - ROOM.bottom, stretch = shown.stretch(setting, first);
    const lines: string[] = [], texts: string[] = [], runners: string[] = [], fixed = b.getFieldValue("RANGE") === "fixed" && numberOn(b, "HIGH") > numberOn(b, "LOW");
    const text = (x: number, y: number, words: string, anchor = "middle", kind = ""): void => { texts.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" class="${kind}">${words}</text>`); };
    const values = new Map(channels.map((c) => [c, plotted ? b.plot.values(c, points) : bySteps ? [...shown.steps.values(c)] : shown.values(c, stretch)]));
    const range = (all: Iterable<number>): [number, number] => (fixed ? [numberOn(b, "LOW"), numberOn(b, "HIGH")] : rangeOf(all));
    const flat = [...values.values()].flat();
    /** The two that a tap changes: how high at the left, how long at the right. */
    const low = numberOn(b, "LOW"), high = numberOn(b, "HIGH"), tall = !fixed ? T.scope.menus.RANGE.auto : low === -high ? `±${brief(high)}` : T.scope.menus.RANGE.fixed, long = `${brief(numberOn(b, "SECONDS"))} ${T.scope.short}`;
    const chip = { left: width - CORNER.touch - (clocked ? 58 : 0) }, chips = [[11, 62, tall] as const, ...(clocked ? [[chip.left, 58, long] as const] : [])].map(([x, wide, words]) => `<path class="chip" d="${roundedBox(x, height - 36, wide, 24, 12)}"/><text class="chip" x="${x + wide / 2}" y="${height - 18.5}" text-anchor="middle">${words}</text>`);
    /** The lines behind the picture, and the numbers on them. */
    const grid = (x: [number, number], y: [number, number], unit: string): { x: (v: number) => number; y: (v: number) => number } => {
      const at = { x: (v: number): number => ROOM.left + ((v - x[0]) / (x[1] - x[0])) * w, y: (v: number): number => ROOM.top + h - ((v - y[0]) / (y[1] - y[0])) * h };
      const down = marks(y[0], y[1], Math.max(2, h / 44), false), along = marks(x[0], x[1], Math.max(2, w / 80), false);
      const between = (all: readonly number[], [from, to]: [number, number], line: (v: number) => string): string => {
        const step = (all[1]! - all[0]!) / SQUARES, n = Math.floor((to - all[0]!) / step), k = Math.ceil((from - all[0]!) / step);
        return all.length > 1 && step > 0 ? Array.from({ length: n - k + 1 }, (_, i) => line(all[0]! + (k + i) * step)).join("") : "";
      };
      lines.push(`<path class="square" d="${between(down, y, (v) => `M${ROOM.left} ${at.y(v).toFixed(1)}h${w}`)}${between(along, x, (v) => `M${at.x(v).toFixed(1)} ${ROOM.top}v${h}`)}"/>`);
      for (const v of down) { lines.push(`<path class="${v === 0 ? "zero" : ""}" d="M${ROOM.left} ${at.y(v).toFixed(1)}h${w}"/>`); text(ROOM.left - 8, at.y(v) + 5, brief(v), "end"); }
      for (const v of along) { lines.push(`<path class="${v === 0 ? "zero" : ""}" d="M${at.x(v).toFixed(1)} ${ROOM.top}v${h}"/>`); if (at.x(v) > ROOM.left + 30 && at.x(v) < chip.left - 20) text(at.x(v), height - 18.5, brief(v) + unit); }
      return at;
    };
    const draw = (channel: string, d: string): void => { lines.push(`<path class="wave" style="stroke:${COLOURS[channel]}" d="${d}"/>`); };
    /** `before`: how high it was a moment ago. What is off the picture waits at its edge. */
    const run = (channel: string, x: number, y: number, before = y): void => {
      if (Number.isFinite(x) && Number.isFinite(y)) runners.push(runner(Math.min(ROOM.left + w, Math.max(ROOM.left, x)), Math.min(ROOM.top + h, Math.max(ROOM.top, y)), COLOURS[channel]!, shown.held ? null : Number.isFinite(before) ? before - y : 0));
    };
    let read: Map<string, number> | null = null;

    if (plotted) {
      const xs = points.map((r) => r[0]!), [from, to] = rangeOf(xs), at = grid([from, to], range(flat), "");
      for (const [c, v] of values) draw(c, outline((i) => at.x(xs[i]!), (i) => at.y(v[i]!), v.length, false)); // in the order they came, wherever that goes
      for (const [c, v] of values) { let i = v.length - 1; while (i > 0 && !Number.isFinite(v[i]!)) i--; let k = i - 1; while (k > 0 && !Number.isFinite(v[k]!)) k--; if (i >= 0) run(c, at.x(xs[i]!), at.y(v[i]!), at.y(v[Math.max(0, k)]!)); }
      if (this.cursor !== null && points.length) {
        const aim = from + this.cursor * (to - from), far = (i: number): number => (Number.isFinite(xs[i]!) ? Math.abs(xs[i]! - aim) : Infinity), i = xs.reduce((best, _, k) => (far(k) < far(best) ? k : best), 0);
        read = new Map([...values].map(([c, v]) => [c, v[i]!]));
        cursorAt((xs[i]! - from) / (to - from), `${T.scope.across} ${brief(xs[i]!)}`);
      }
      if (!points.length) for (const [i, words] of T.scope.plotEmpty.entries()) text(ROOM.left + w / 2, ROOM.top + h / 2 - 14 + 24 * i, words, "middle", "say");
    } else if (view === "xy") {
      const [, ...others] = channels, xs = values.get(first) ?? [], at = grid(range(xs), range(others.flatMap((c) => values.get(c)!)), "");
      for (const c of others) {
        const ys = values.get(c)!;
        draw(c, outline((i) => at.x(xs[i]!), (i) => at.y(ys[i]!), xs.length, false));
        run(c, at.x(xs.at(-1)!), at.y(ys.at(-1)!), at.y(ys.at(-3)!));
      }
      if (channels.length === 1) text(ROOM.left + w / 2, ROOM.top + h / 2, T.scope.needsTwo, "middle", "say");
    } else if (bySteps) {
      const xs = shown.steps.at, n = xs.length, from = xs[0] ?? 0, to = n > 1 ? xs[n - 1]! : from + 1, at = grid([from, to], range(flat), "");
      for (const [c, v] of values) draw(c, outline((i) => at.x(xs[i]!), (i) => at.y(v[i]!), v.length));
      for (const [c, v] of values) if (n) run(c, at.x(xs[n - 1]!), at.y(v[n - 1]!), at.y(v[Math.max(0, n - 2)]!));
      if (this.cursor !== null && n) {
        const aim = from + this.cursor * (to - from), i = xs.reduce((best, x, k) => (Math.abs(x - aim) < Math.abs(xs[best]! - aim) ? k : best), 0);
        read = new Map([...values].map(([c, v]) => [c, v[i]!]));
        cursorAt((xs[i]! - from) / (to - from), `${T.scope.step} ${brief(xs[i]!)}`);
      }
      if (channels.length && !b.getInputTargetBlock(STEP)) text(ROOM.left + w / 2, ROOM.top + h / 2 - 12, T.scope.needsStep, "middle", "say");
    } else if (view === "spectrum") {
      const all = new Map(channels.map((c) => [c, spectrumOf(values.get(c)!, rate)])), at = grid([0, rate / 2], range([0, ...[...all.values()].flatMap((s) => s.size)]), " Hz");
      for (const [c, s] of all) draw(c, outline((i) => at.x(i * s.step), (i) => at.y(s.size[i]!), s.size.length));
      for (const [c, s] of all) { const top = s.size.reduce((best, v, i) => (v > s.size[best]! ? i : best), 0); if (s.size[top]! > 0) run(c, at.x(top * s.step), at.y(s.size[top]!)); } // on the highest top
      if (this.cursor !== null) {
        const f = (this.cursor * rate) / 2;
        read = new Map([...all].map(([c, s]) => [c, s.size[Math.min(s.size.length - 1, Math.round(f / s.step))] ?? NaN]));
        cursorAt(this.cursor, `${brief(Number(f.toPrecision(3)))} Hz`);
      }
    } else {
      const zero = stretch.at ?? stretch.to - 1, seconds = (i: number): number => (stretch.from + i - zero) / rate, at = grid([seconds(0), seconds(setting.frames - 1)], range(flat), "");
      for (const [c, v] of values) draw(c, outline((i) => at.x(seconds(i)), (i) => at.y(v[i]!), v.length));
      for (const [c, v] of values) { let i = v.length - 1; while (i > 0 && !Number.isFinite(v[i]!)) i--; if (v.length) run(c, at.x(seconds(i)), at.y(v[i]!), at.y(v[Math.max(0, i - 2)]!)); }
      if (setting.trigger !== "none") lines.push(`<path class="level" d="M${ROOM.left} ${at.y(setting.level).toFixed(1)}h${w}"/>`);
      if (this.cursor !== null) {
        const i = Math.round(this.cursor * (setting.frames - 1));
        read = new Map([...values].map(([c, v]) => [c, v[i]!]));
        cursorAt(i / (setting.frames - 1), `${brief(Number(seconds(i).toFixed(3)))} s`);
      }
    }
    function cursorAt(share: number, words: string): void {
      const x = ROOM.left + share * w;
      lines.push(`<path class="cursor" d="M${x.toFixed(1)} ${ROOM.top}v${h}"/>`);
      text(x + (share > 0.75 ? -5 : 5), ROOM.top + 16, words, share > 0.75 ? "end" : "start", "say");
    }
    const state = shown.held ? T.scope.held : plotted ? (b.plot.count > KEPT ? T.scope.onlyLast(KEPT) : "") : shown.waiting ? T.scope.waiting : setting.trigger !== "none" && stretch.at === null && shown.count > setting.frames ? T.scope.noTrigger : "";
    if (state && (channels.length || plotted) && this.cursor === null) text(ROOM.left + 5, ROOM.top + 16, state, "start", "say");
    if (!channels.length && !plotted) text(ROOM.left + w / 2, ROOM.top + h / 2 - 12, T.scope.empty, "middle", "say");

    const n = Math.floor((width - 16) / HOLES), holes = Array.from({ length: n }, (_, i) => `M${width / 2 + (i - (n - 1) / 2) * HOLES - 3} 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`).join("");
    const grip = b.isInFlyout ? "" : `<path class="grip" d="M${width - 5} ${height - 17}q-1 11 -12 12"/>`;
    root.innerHTML = `<path class="la-glass" d="${roundedBox(0, 0, width, height, 6)}"/><path class="hole" d="${holes}"/><svg x="${ROOM.left}" y="${ROOM.top - 2}" width="${w}" height="${h + 4}" viewBox="${ROOM.left} ${ROOM.top - 2} ${w} ${h + 4}">${lines.join("")}</svg>${runners.join("")}${texts.join("")}${chips.join("")}${grip}`;
    this.sayReadings(b, values, read, clocked ? rate : NaN);
  }
  /** `rate`: how many there are in a second; NaN: they do not come evenly in time, and there is no frequency to them. */
  private sayReadings(b: Scope, values: Map<string, number[]>, read: Map<string, number> | null, rate: number): void {
    const which = String(b.getFieldValue("READ")) as keyof Readings;
    const used = b.isInFlyout ? usedOf(b) : channelsOf(b), hand = byHand(b);
    for (const f of b.getFields()) if (f instanceof Reading) {
      if (f.channel === STEP && hand) { const now = b.plot.last(1)[0]?.[0]; f.invite(now === undefined ? T.scope.across : null); if (now !== undefined) f.say(`${T.scope.across} ${brief(now)}`); continue; }
      if (f.channel === STEP) { const now = b.trace.steps.at.at(-1); f.invite(b.getInputTargetBlock(STEP) && now !== undefined ? null : T.scope.step); if (b.getInputTargetBlock(STEP) && now !== undefined) f.say(`${T.scope.step} ${brief(now)}`); continue; }
      const free = !used.includes(f.channel); f.invite(free ? (used.length ? T.scope.another : T.scope.first) : null);
      if (free) continue;
      if (!values.has(f.channel)) { f.say(""); continue; }
      const v = read ? read.get(f.channel) ?? NaN : readingsOf(hand ? values.get(f.channel)!.filter(Number.isFinite) : values.get(f.channel)!, rate)[which];
      f.say(brief(v) + (!read && which === "hz" && Number.isFinite(v) ? " Hz" : ""));
    }
  }
}
/** The channels something is in. */
const usedOf = (b: Scope): string[] => CHANNELS.filter((c) => !!b.getInputTargetBlock(CHANNEL + c));
/** Those that have a line: of one drawn on by hand also what a button of it in a script has something for, and what there is already. */
function channelsOf(b: Scope): string[] {
  if (!byHand(b)) return usedOf(b);
  const buttons = b.workspace.getBlocksByType(PLOT_STEP, false).filter((q) => (q as Blockly.Block & { plot?: string }).plot === b.shape.plot);
  return CHANNELS.filter((c) => [b, ...buttons].some((q) => !!q.getInputTargetBlock(CHANNEL + c)) || b.plot.has(c));
}
/** What the one in the palette shows: somebody who walks to and fro and hops. */
let example: Trace | null = null;
function sample(): Trace {
  if (example) return example;
  example = new Trace();
  for (let i = 0; i < 600; i++) example.push(new Map([["1", 90 * Math.sin(i / 38)], ["2", Math.max(0, 70 * Math.sin(i / 13))]]), { frames: 2, trigger: "none", level: 0 }, "1");
  return example;
}

// ---- how it is laid out ------------------------------------------------------------------------------------

const HEAD = "HEAD", GLASS = "GLASS", PRESS = "PRESS", ONCE = "ONCE", ANIMAL = "ANIMAL", ROW = "ROW_", STEP_ROW = "STEP_ROW", LOOK = "LOOK", UPRIGHT = "UPRIGHT", SET_OFF = "SET_OFF", SCREEN = "SCREEN", TOOLS = "TOOLS", FULL = "FULL", HOLD = "HOLD", WHOSE = "WHOSE";
const menu = (name: keyof typeof SCOPE_MENUS): Blockly.FieldDropdown => new InkMenu(SCOPE_MENUS[name].map((k): [string, string] => [(T.scope.menus[name] as Record<string, string>)[k]!, k]));
const label = (text: string): Blockly.FieldLabel => new Blockly.FieldLabel(text);
const between = (low: number, high: number) => (v: number): number => Math.min(high, Math.max(low, v));

function build(b: Scope): void {
  const number = (start: number, check?: (v: number) => number): Blockly.FieldNumber => { const f = Blockly.fieldRegistry.fromJson({ type: "la_num", value: start }) as Blockly.FieldNumber; if (check) f.setValidator((v) => check(typeof v === "string" ? readFraction(v)?.value ?? 1 : v)); return f; };
  const on = (run: () => void) => (): void => { if (!b.isInFlyout) { run(); paint(b); } };
  b.appendEndRowInput(HEAD).appendField(label(T.scope.name)).appendField(new DummyField("", b.getColour()), ANIMAL).appendField(menu("VIEW"), "VIEW").appendField(label(""), WHOSE)
    .appendField(new Control("press", T.scope.hold, on(() => { if (b.trace.held) b.trace.run(); else b.trace.hold(); })), HOLD)
    .appendField(new Control("press", T.scope.more, () => unfold(b)), FULL);
  b.appendEndRowInput(GLASS).appendField(new Screen(), SCREEN);
  const press = (type: string, words: string, run: () => void): Control => new Control("press", words, on(run));
  b.appendEndRowInput(PRESS).appendField(press(PLOT_STEP, T.scope.press, () => { if (!usedOf(b).length) { toast(T.scope.plotNeeds); return; } letGo(b); scopes.press(b.shape.plot!, "step"); }), PLOT_STEP).appendField(press(PLOT_CLEAR, T.scope.wipe, () => { letGo(b); wipe(b); }), PLOT_CLEAR);
  b.appendValueInput(STEP).appendField(new Reading(STEP)); b.appendEndRowInput(STEP_ROW);
  for (const c of CHANNELS) { b.appendValueInput(CHANNEL + c).appendField(new Reading(c)); b.appendEndRowInput(ROW + c); }
  b.appendEndRowInput(TOOLS).appendField(label(T.scope.read)).appendField(menu("READ"), "READ")
    .appendField(new Control("press", T.scope.once, on(() => { if (!byHand(b)) b.trace.run(true); })), ONCE).appendField(new Control("press", T.scope.clear, on(() => wipe(b))));
  b.appendEndRowInput(LOOK).appendField(label(T.scope.long)).appendField(number(5, between(LEAST_SECONDS, MOST_SECONDS)), "SECONDS").appendField(label(T.scope.seconds));
  b.appendEndRowInput(UPRIGHT).appendField(label(T.scope.range)).appendField(menu("RANGE"), "RANGE").appendField(number(-1), "LOW").appendField(label(T.scope.to)).appendField(number(1), "HIGH");
  b.appendEndRowInput(SET_OFF).appendField(label(T.scope.trigger)).appendField(menu("TRIGGER"), "TRIGGER").appendField(number(0), "LEVEL");
}
/** What only shows when it is asked for. It counts all the same: what was set stays set. */
const FOLDED = [TOOLS, LOOK, UPRIGHT, SET_OFF];
function unfold(b: Scope): void {
  if (b.isInFlyout) return;
  step(() => {
    const before = written(b.shape), { advanced, ...rest } = b.shape;
    b.shape = advanced ? rest : { ...rest, advanced: true };
    quietly(() => lay(b));
    tell(b, before);
  });
  paint(b);
}
/** One line for each that has something in it and one more, and the rest when it is asked for. All of them are always there; the others are not seen. */
function lay(b: Scope): void {
  const free = CHANNELS.find((c) => !b.getInputTargetBlock(CHANNEL + c)), advanced = !!b.shape.advanced;
  const show = (name: string, seen: boolean): boolean => { const i = b.getInput(name)!, was = i.isVisible(); if (was !== seen) i.setVisible(seen); return was !== seen; };
  const hand = byHand(b), steps = hand || b.getFieldValue("VIEW") === "steps" || !!b.getInputTargetBlock(STEP), lines = b.isInFlyout ? [] : channelsOf(b);
  const all = [show(PRESS, hand), show(STEP, steps), show(STEP_ROW, steps), ...CHANNELS.flatMap((c) => [CHANNEL, ROW].map((k) => show(k + c, c === free || lines.includes(c) || !!b.getInputTargetBlock(CHANNEL + c)))), ...FOLDED.map((name) => show(name, advanced))];
  (b.getField(FULL) as Control).show(advanced ? T.scope.fewer : T.scope.more);
  if (all.includes(true) && b.rendered) b.queueRender();
}
const written = (s: ScopeShape): string => JSON.stringify(s);
function tell(b: Scope, before: string): void {
  Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, written(b.shape)));
}
/** What is on it goes, in the game too. */
function wipe(b: Scope): void { b.trace.clear(); b.plot = new Plot(); scopes.press(b.shape.plot!, "clear"); }
/** It is drawn on again. What came in the meantime comes with the next frame. */
function letGo(b: Scope): void { if (b.trace.held) b.trace.run(); }
/** What a tap on the numbers goes through: how long the screen is, in seconds, and how far up and down it goes; after the last of those, as far as is needed again. */
const LENGTHS = [1, 2, 5, 10, 30, 60], HEIGHTS = [1, 10, 100, 250, 1000];
function goOn(b: Scope, side: "time" | "height"): void {
  step(() => {
    if (side === "time") { const now = numberOn(b, "SECONDS"); b.setFieldValue(LENGTHS.find((v) => v > now) ?? LENGTHS[0]!, "SECONDS"); return; }
    const now = b.getFieldValue("RANGE") === "auto" ? 0 : Math.max(Math.abs(numberOn(b, "LOW")), Math.abs(numberOn(b, "HIGH"))), next = HEIGHTS.find((v) => v > now);
    b.setFieldValue(next ? "fixed" : "auto", "RANGE");
    if (next) { b.setFieldValue(-next, "LOW"); b.setFieldValue(next, "HIGH"); }
  });
  paint(b);
}

function paint(b: Scope): void {
  if (b.isDeadOrDying()) return;
  if (byHand(b)) b.trace.clear(); // the clock begins anew when it is back
  lay(b);
  const view = b.getFieldValue("VIEW"), dim = (name: string, idle: boolean): void => { b.getField(name)?.getSvgRoot()?.classList.toggle("la-idle", idle); };
  for (const name of ["LOW", "HIGH"]) dim(name, b.getFieldValue("RANGE") === "auto");
  dim("SECONDS", view === "steps" || view === "plot"); dim(ONCE, view === "plot"); dim("TRIGGER", view !== "time"); dim("LEVEL", view !== "time" || b.getFieldValue("TRIGGER") === "none");
  (b.getField(SCREEN) as Screen | null)?.paint();
  quietly(() => {
    (b.getField(HOLD) as Control | null)?.show(b.trace.held ? T.scope.run : T.scope.hold);
    const whose = b.isInFlyout ? "" : boards.whose();
    if (b.getFieldValue(WHOSE) !== whose) b.setFieldValue(whose, WHOSE);
  });
}
/** After each frame, and when something on one of them has changed. */
export function paintScopes(ws: Blockly.WorkspaceSvg): void { if (!ws.isDragging()) for (const b of scopesOf(ws)) paint(b); }

/** The game begins: they draw from the left. It was stopped: what they have stands still, to be looked at. What was drawn by hand does so without being held, unless it was that of a `clone`, which is gone now. */
export function playScopes(ws: Blockly.WorkspaceSvg, on: boolean, clone = false): void {
  for (const b of scopesOf(ws)) {
    if (on) { b.trace.run(); b.plot = new Plot(); } else if (byHand(b) ? clone : usedOf(b).length) b.trace.hold();
    paint(b);
  }
}

/** Of those that draw on: the sockets that are to be read after every frame of the game, unless that is done by hand, and what was drawn by hand on each of them. */
export function scopeReads(ws: Blockly.WorkspaceSvg): Omit<Showing["reads"], "list"> {
  const all = scopesOf(ws).filter((b) => !b.trace.held);
  return { of: all.filter((b) => !byHand(b)).flatMap(socketsOf), plots: all.map((b) => b.shape.plot!) };
}
function socketsOf(b: Scope): [block: string, input: string][] {
  const used = usedOf(b).map((c) => CHANNEL + c);
  return [...used, ...(used.length && b.getInputTargetBlock(STEP) ? [STEP] : [])].map((input): [string, string] => [b.id, input]);
}
/** Frames of the game went by. `who`: whose values they are; those of another one are not drawn on with them. `rows`: for each frame what was in the sockets `of`, in that order; null: nothing. */
export function feedScopes(ws: Blockly.WorkspaceSvg, who: string, rate: number, of: Showing["reads"]["of"], rows: readonly Read[]): void {
  const at = new Map(of.map(([block, input], i) => [`${block} ${input}`, i]));
  for (const { drawn, values } of rows) {
    for (const q of drawn) for (const b of scopesOf(ws)) if (b.shape.plot === q.plot && !b.trace.held) {
      if (q.anew) b.plot = new Plot();
      if (q.cleared) b.trace.clear();
      b.plot.hear(q);
    }
    feed(ws, who, rate, (block, input) => values[at.get(`${block} ${input}`) ?? -1] ?? null);
  }
}
function feed(ws: Blockly.WorkspaceSvg, who: string, rate: number, read: (block: string, input: string) => Value | null): void {
  for (const b of scopesOf(ws)) {
    if (b.trace.held || byHand(b)) continue;
    if (b.of !== who || b.rate !== rate) { b.trace.clear(); b.of = who; b.rate = rate; }
    const values = new Map<string, number>();
    const used = usedOf(b);
    if (!used.length) { b.trace.clear(); continue; }
    const number = (input: string): number | null => { const v = read(b.id, input); return v === null ? null : typeof v === "boolean" ? Number(v) : readNumber(v) ?? NaN; };
    for (const c of used) { const v = number(CHANNEL + c); if (v !== null) values.set(c, v); }
    if (values.size || b.trace.count) b.trace.push(values, settingOf(b), used[0]!, b.getInputTargetBlock(STEP) ? number(STEP) : null);
  }
}

// ---- by hand -----------------------------------------------------------------------------------------------

/** The corner is taken hold of from this far (units): a finger needs more. */
const CORNER = { mouse: 18, touch: 34 };
/** The numbers beside the picture: a tap on them changes how much is on it. */
const sideAt = (e: PointerEvent, s: Screen): "time" | "height" | null => { const { x, y, height } = s.point(e); return x < ROOM.left - 2 ? "height" : y > height - ROOM.bottom && !["steps", "plot"].includes(s.getSourceBlock()!.getFieldValue("VIEW")) ? "time" : null; };
/** A value that is let go anywhere on one goes in, into the first socket that is free: nobody has to aim. In one step with the drag. */
function letIn(ws: Blockly.WorkspaceSvg, e: Blockly.Events.Abstract): void {
  if (e.type !== Blockly.Events.BLOCK_DRAG || (e as Blockly.Events.BlockDrag).isStart) return;
  const one = ws.getBlockById((e as Blockly.Events.BlockDrag).blockId ?? ""), out = one?.outputConnection;
  if (!one || !out || out.isConnected()) return;
  const { left, right, top, bottom } = one.getBoundingRectangle(), x = (left + right) / 2, y = (top + bottom) / 2;
  for (const b of scopesOf(ws)) {
    const free = [...(b.getFieldValue("VIEW") === "steps" ? [STEP] : []), ...CHANNELS.map((c) => CHANNEL + c)].map((name) => b.getInput(name)!.connection!).find((c) => !c.isConnected());
    if (!free || !b.getBoundingRectangle().contains(x, y) || !ws.connectionChecker.canConnect(out, free, false)) continue;
    const was = Blockly.Events.getGroup();
    Blockly.Events.setGroup(e.group);
    try { free.connect(out); } finally { Blockly.Events.setGroup(was); }
    paint(b);
    return;
  }
}
/** Once per workspace. */
export function setUpScopes(host: HTMLElement, ws: Blockly.WorkspaceSvg): void {
  ws.addChangeListener((e) => letIn(ws, e));
  const at = (e: Event): Screen | null => {
    const glass = e.target instanceof Element ? e.target.closest(".la-screen") : null;
    if (!glass || glass.closest(".blocklyFlyout")) return null;
    const b = ws.getBlockById(glass.closest("[data-id]")?.getAttribute("data-id") ?? "");
    return (b?.getField(SCREEN) as Screen | null) ?? null;
  };
  const corner = (e: PointerEvent, s: Screen): boolean => { const { x, y, width, height } = s.point(e), reach = e.pointerType === "mouse" ? CORNER.mouse : CORNER.touch; return x > width - reach && y > height - reach; };
  let over: Screen | null = null;
  const leave = (): void => { const s = over; over = null; if (s?.getSourceBlock() && !s.getSourceBlock()!.isDeadOrDying()) s.aim(null); };
  host.addEventListener("pointermove", (e) => {
    if (e.buttons || e.pointerType !== "mouse" || ws.isDragging()) return;
    const s = at(e);
    if (s !== over) leave();
    host.classList.toggle("sizing", !!s && corner(e, s));
    host.classList.toggle("on-numbers", !!s && !corner(e, s) && !!sideAt(e, s));
    if (s) { over = s; s.aim(sideAt(e, s) ? null : e); }
  });
  host.addEventListener("pointerleave", () => { leave(); host.classList.remove("sizing", "on-numbers"); });
  host.addEventListener("pointerdown", (e) => {
    const s = e.button || ws.isDragging() ? null : at(e);
    if (!s) return;
    const sizes = corner(e, s), side = sizes ? null : sideAt(e, s);
    if (!sizes && !side && e.pointerType === "mouse") { leave(); return; } // the mouse reads without pressing, and drags the block
    e.preventDefault(); e.stopPropagation(); // Blockly would drag the block
    Blockly.hideChaff();
    Blockly.getFocusManager().focusNode(s.getSourceBlock() as Scope); // Ctrl+Z is for these blocks now
    const b = s.getSourceBlock() as Scope, before = written(b.shape), from = sizeOf(b), done = new AbortController(), on = { capture: true, signal: done.signal };
    if (sizes) host.classList.add("sizing"); else if (!side) s.aim(e);
    window.addEventListener("pointermove", (m) => {
      if (m.pointerId !== e.pointerId) return;
      m.stopPropagation();
      if (side) return;
      if (!sizes) { s.aim(m); return; }
      const to = (was: number, by: number, least: number): number => Math.round(Math.max(least, was + by / ws.scale));
      resize(b, { ...b.shape, width: to(from.width, m.clientX - e.clientX, LEAST.width), height: to(from.height, m.clientY - e.clientY, LEAST.height) });
    }, on);
    const end = (m: PointerEvent): void => {
      if (m.pointerId !== e.pointerId) return;
      done.abort(); host.classList.remove("sizing");
      if (b.isDeadOrDying()) return;
      if (side) { if (m.type === "pointerup" && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 8) goOn(b, side); }
      else if (!sizes) s.aim(null); else if (before !== written(b.shape)) step(() => tell(b, before));
    };
    window.addEventListener("pointerup", end, on);
    window.addEventListener("pointercancel", end, on);
  }, true);
}
function resize(b: Scope, shape: ScopeShape): void {
  if (written(shape) === written(b.shape)) return;
  b.shape = shape;
  b.getField(SCREEN)?.forceRerender();
}

/** Dragged by one of its two buttons, it stays, and the block of that button comes off. */
class ButtonDrag extends LinesDrag {
  protected override getTargetBlock(): Blockly.BlockSvg {
    const b = this.block as Scope;
    if (!b.isInFlyout) for (const type of [PLOT_STEP, PLOT_CLEAR]) {
      const button = b.getField(type)?.getSvgRoot();
      if (!pressedOn(button)) continue;
      const piece = pieceOver(button, b.workspace, { type, extraState: { plot: b.shape.plot } });
      nameDummies(b.workspace);
      piece.render();
      return piece;
    }
    return super.getTargetBlock();
  }
}

export function registerScopeBlocks(): void {
  Blockly.Extensions.registerMutator("la_scope", {
    saveExtraState(this: Scope): ScopeShape | null { return Object.keys(this.shape).length ? { ...this.shape } : null; },
    loadExtraState(this: Scope, s: ScopeShape) {
      quietly(() => {
        resize(this, { ...(s.plot ? { plot: s.plot, number: s.number } : {}), ...(s.width ? { width: s.width } : {}), ...(s.height ? { height: s.height } : {}), ...(s.advanced ? { advanced: true } : {}) });
        lay(this);
      });
    },
  }, function (this: Scope) {
    this.shape = this.isInFlyout ? {} : { plot: crypto.randomUUID(), number: freeNumber(numbersOn(this.workspace, this)) }; // one from a file or the undo list then gets its own back
    this.trace = new Trace(); this.plot = new Plot();
    this.dummies = () => (this.shape.plot === undefined ? [] : [{ id: this.shape.plot, name: "", number: this.shape.number!, tile: this.getField(ANIMAL) as DummyField, within: null }]);
    this.setDragStrategy(new ButtonDrag(this));
    quietly(() => { build(this); lay(this); }); });
}
