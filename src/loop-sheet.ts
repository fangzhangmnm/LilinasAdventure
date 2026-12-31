// The sheet for where a sound loops: the whole of it above, with the two ends to drag; below, what is heard right before and right after it goes back, side by side, for the last few milliseconds.
// It only shows and asks; app.ts owns what happens. created 2026-12-31 by Claude Code
import { ask, el, sheet, toast } from "./dialogs.ts";
import { type End, inside, isAll, withEnd } from "./loop-region.ts";
import type { LoopRegion } from "./project.ts";
import { T } from "./strings.ts";

export interface LoopSheetHooks {
  name: string;
  buffer: AudioBuffer;
  /** Null: all of it. */
  loop: () => LoopRegion | null;
  set: (loop: LoopRegion | null) => void;
  /** Play it from a little before it goes back, over and over. Instead of what was heard before. */
  hear: (loop: LoopRegion) => void;
  hush: () => void;
  done: () => void;
}

const SVG = "http://www.w3.org/2000/svg", HIGH = 96, GRIP = 22;
/** Seconds on either side of the middle in the lower picture. */
const NEAR = 0.25;
function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  return e;
}

export function loopSheet(h: LoopSheetHooks): void {
  const { box, body, row } = sheet(T.loopTitle(h.name));
  box.classList.add("wide");
  const { duration, sampleRate } = h.buffer, channels = Array.from({ length: h.buffer.numberOfChannels }, (_, i) => h.buffer.getChannelData(i));
  const all: LoopRegion = { from: 0, to: duration };
  let now = inside(h.loop() ?? all, duration), heard = false;
  const whole = svg("svg", { class: "loop-view", preserveAspectRatio: "none", role: "img", "aria-label": T.loopTitle(h.name) }), join = svg("svg", { class: "loop-view join", preserveAspectRatio: "none", role: "img", "aria-label": T.loopJoin });

  /** The outline from `a` on, one point for each CSS pixel, so many seconds wide. Nothing where there is no sound. */
  function wave(a: number, secondsPerPixel: number, x0: number, w: number): string {
    const top: string[] = [], bottom: string[] = [];
    for (let x = 0; x < w; x++) {
      const i0 = Math.max(0, Math.floor((a + x * secondsPerPixel) * sampleRate)), i1 = Math.min(h.buffer.length, Math.max(i0 + 1, Math.floor((a + (x + 1) * secondsPerPixel) * sampleRate)));
      let low = 0, high = 0;
      if (a + (x + 1) * secondsPerPixel > 0) for (const c of channels) for (let i = i0; i < i1; i++) { const v = c[i]!; if (v < low) low = v; if (v > high) high = v; }
      const y = (v: number): string => (HIGH / 2 - Math.max(-1, Math.min(1, v)) * (HIGH / 2 - 4)).toFixed(1);
      top.push(`${x0 + x},${y(high)}`); bottom.push(`${x0 + x},${Number(y(low)) + 0.8}`);
    }
    return [...top, ...bottom.reverse()].join(" ");
  }
  const width = (view: SVGSVGElement): number => Math.floor(view.clientWidth);
  let outline: SVGPolygonElement | null = null, drawn = 0;
  function drawWhole(): void {
    const w = width(whole);
    if (!w) return;
    if (!outline || drawn !== w) { outline = svg("polygon", { class: "wave", points: wave(0, duration / w, 0, w) }); drawn = w; } // the same however the ends are dragged
    const a = now.from / duration * w, b = now.to / duration * w;
    whole.setAttribute("viewBox", `0 0 ${w} ${HIGH}`);
    whole.replaceChildren(outline,
      svg("rect", { class: "out", x: 0, y: 0, width: a, height: HIGH }), svg("rect", { class: "out", x: b, y: 0, width: Math.max(0, w - b), height: HIGH }),
      ...([["from", a, 1], ["to", b, -1]] as const).flatMap(([end, x, way]) => [svg("line", { class: "end", x1: x, x2: x, y1: 0, y2: HIGH }), svg("path", { class: "flag", d: `M${x} 0h${way * 10}l${way * -10} 12z`, "data-end": end })]));
  }
  function drawJoin(): void {
    const w = width(join), half = Math.floor(w / 2);
    if (!w) return;
    join.setAttribute("viewBox", `0 0 ${w} ${HIGH}`);
    join.replaceChildren(
      svg("polygon", { class: "wave", points: wave(now.to - NEAR, NEAR / half, 0, half) }), svg("polygon", { class: "wave", points: wave(now.from, NEAR / half, half, half) }),
      svg("line", { class: "end", x1: half, x2: half, y1: 0, y2: HIGH }));
  }

  const button = (cls: string, run: () => void): HTMLButtonElement => { const b = el("button", cls); b.type = "button"; b.addEventListener("click", run); return b; };
  const listen = button("btn", () => { heard = !heard; if (heard) h.hear(now); else h.hush(); draw(); });
  const reset = button("btn", () => settle(all));
  const field = (end: End): HTMLButtonElement => button("btn", () => void ask(T.loopEnds[end], now[end].toFixed(3), { number: true }).then((text) => {
    if (text === null) return;
    const n = Number(text);
    if (!text.trim() || !Number.isFinite(n)) { toast(T.notANumber); return; }
    settle(withEnd(now, end, n, duration));
  }));
  const ends = { from: field("from"), to: field("to") };
  function draw(): void {
    for (const end of ["from", "to"] as const) ends[end].textContent = `${T.loopEnds[end]} ${T.seconds(now[end].toFixed(3))}`;
    listen.textContent = heard ? T.loopHush : T.loopJoin;
    reset.textContent = T.loopAll;
    reset.disabled = isAll(now, duration);
    drawWhole(); drawJoin();
  }
  /** That is what it is from now on. */
  function settle(to: LoopRegion): void {
    now = to;
    h.set(isAll(now, duration) ? null : now);
    if (heard) h.hear(now);
    draw();
  }

  /** `take`: which end that is, and how many seconds it goes for a pixel. */
  function drags(view: SVGSVGElement, take: (x: number) => { end: End; perPixel: number } | null): void {
    let hold: { pointer: number; x: number; start: LoopRegion; end: End; perPixel: number } | null = null;
    view.addEventListener("pointerdown", (e) => {
      if (hold || (e.pointerType === "mouse" && e.button !== 0)) return;
      const got = take(e.clientX - view.getBoundingClientRect().left);
      if (!got) return;
      e.preventDefault();
      view.setPointerCapture(e.pointerId);
      hold = { pointer: e.pointerId, x: e.clientX, start: now, ...got };
    });
    view.addEventListener("pointermove", (e) => {
      if (e.pointerId !== hold?.pointer) return;
      now = withEnd(hold.start, hold.end, hold.start[hold.end] + (e.clientX - hold.x) * hold.perPixel, duration);
      draw();
    });
    const release = (e: PointerEvent): void => {
      if (e.pointerId !== hold?.pointer) return;
      const moved = now !== hold.start;
      hold = null;
      if (moved) settle(now);
    };
    view.addEventListener("pointerup", release);
    view.addEventListener("pointercancel", release);
  }
  drags(whole, (x) => {
    const w = width(whole), far = { from: Math.abs(x - now.from / duration * w), to: Math.abs(x - now.to / duration * w) };
    // both in reach: the one on that side, so that they can be drawn apart again
    const end: End = far.from === far.to ? (x < now.from / duration * w ? "from" : "to") : far.from < far.to ? "from" : "to";
    return far[end] > GRIP ? null : { end, perPixel: duration / w };
  });
  // the sound goes with the finger, so what is in the middle goes the other way
  drags(join, (x) => { const half = Math.floor(width(join) / 2); return { end: x < half ? "to" : "from", perPixel: -NEAR / half }; });

  const sides = el("div", "loop-sides"), line = el("div", "loop-ends"), about = el("div", "loop-ends");
  sides.append(el("span", "", T.loopBefore), el("span", "", T.loopAfter));
  line.append(ends.from, ends.to); about.append(listen, reset);
  body.append(whole, line, sides, join, about, el("p", "", T.loopBody));
  const ok = button("btn main", () => box.close());
  ok.textContent = T.ok;
  row.append(ok);
  const watch = new ResizeObserver(draw);
  box.addEventListener("close", () => { watch.disconnect(); h.hush(); h.done(); });
  box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
  box.showModal();
  draw();
  watch.observe(whole);
}
