// GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
// One hand editing the page. Consumers pick a target at press time and receive moves and one finish.
// All points are CSS pixels in the viewport. Only a release may commit. A cancelled hand ends at null.
import { dragged, type Point } from "./input-motion.ts";
export type { Point };
const HOLD = 300;
const point = (e: PointerEvent): Point => ({ x: e.clientX, y: e.clientY });
type Gesture = {
  move(at: Point): void;
  end(at: Point | null, moved: boolean): void;
  /** A quick swipe along a full strip scrolls. A hold or a pull out to the destination takes the item. */
  scroll?: { strip: HTMLElement; axis: "x" | "y"; destination?: HTMLElement };
};
let editing = false;

/** A completed drag must not click the control under it. A new press always starts clean. */
function skipClick(id: number): void {
  const over = new AbortController();
  const on = { capture: true, signal: over.signal };
  const clear = () => over.abort();
  window.addEventListener("click", e => {
    if (e.detail === 0 || ("pointerId" in e && e.pointerId !== id && e.pointerId !== -1)) return;
    e.preventDefault(); e.stopImmediatePropagation(); clear();
  }, on);
  window.addEventListener("pointerdown", clear, on);
  setTimeout(clear, 600);
}

function interruptions(cancel: () => void, signal?: AbortSignal): void {
  // A blur of a child field just changes focus inside this window.
  window.addEventListener("blur", cancel, {signal});
  window.addEventListener("pagehide", cancel, {signal});
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); }, {signal});
}

/** Follow one existing press. A shared surface may pass the drag on by returning false.
 * The optional host owns capture. Without it the surface keeps its own native event routing. */
export function followPress(start: PointerEvent, hooks: {
  move(e: PointerEvent): boolean | void;
  end(e: PointerEvent | null, moved: boolean): void;
  hold?(): void;
  early?: boolean;
}, host?: Element): AbortSignal {
  const id = start.pointerId, controller = new AbortController(), {signal} = controller;
  const on = {capture:true, signal};
  let moved = false, last = start;
  if (host && start.defaultPrevented && host.isConnected) host.setPointerCapture(id);
  // On custom surfaces the page's inertial scroll can consume the tap after a swipe.
  if (host && start.defaultPrevented && start.pointerType === "touch")
    host.addEventListener("touchstart", e => e.preventDefault(), {once:true,passive:false,signal});
  const timer = hooks.hold && start.pointerType !== "mouse" ? setTimeout(() => {
    controller.abort();
    hooks.hold!();
  },750) : undefined;
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    if (host?.hasPointerCapture(id)) host.releasePointerCapture(id);
  });
  function finish(e: PointerEvent | null): void {
    if (signal.aborted) return;
    controller.abort();
    if (host && (moved || !e)) skipClick(id);
    hooks.end(e,moved);
  }
  const cancel = () => finish(null);
  function move(e: PointerEvent): void {
    if (e.pointerId !== id) return;
    if (host && !host.isConnected) { cancel(); return; }
    if (last.clientX === e.clientX && last.clientY === e.clientY) return;
    last = e;
    if (!moved) {
      if (!dragged(point(e),point(start),hooks.early)) return;
      moved = true;
      clearTimeout(timer);
      if (host && e.type === "pointermove") host.setPointerCapture(id);
    }
    if (hooks.move(e) === false) controller.abort();
  }
  window.addEventListener("pointermove", move, on);
  window.addEventListener("pointerup",e=>{
    if (e.pointerId !== id) return;
    if (host) move(e); // release coordinates can differ from the last delivered move
    finish(e);
  },on);
  window.addEventListener("pointercancel", e => { if (e.pointerId === id) cancel(); }, on);
  host?.addEventListener("lostpointercapture", (e: Event) => {
    if ((e as PointerEvent).pointerId === id && !host.hasPointerCapture(id)) cancel();
  }, on);
  host?.addEventListener("contextmenu", e => e.preventDefault(), on);
  window.addEventListener("pointerdown", cancel, on);
  interruptions(cancel,signal);
  window.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); cancel(); }
  }, on);
  return signal;
}

/** Return nothing to leave the press to the normal page. The grip has touch-action:none before contact.
 * Capture on the stable host, even when its children are replaced during a drag. */
export function onDrag(host: HTMLElement | SVGElement, take: (start: PointerEvent) => Gesture | void, capture = false): void {
  host.addEventListener("pointerdown", ((start: PointerEvent) => {
    if (editing || !start.isPrimary || start.button !== 0) return;
    const gesture = take(start);
    if (!gesture) return;
    editing = true;
    const from = point(start), sc = gesture.scroll, axis = sc?.axis ?? "y";
    const prop = axis === "x" ? "scrollLeft" : "scrollTop";
    const before = sc?.strip[prop] ?? 0;
    let scrolling: boolean | undefined;
    followPress(start,{
      move(e) {
        const at = point(e);
        if (sc && scrolling === undefined) {
          const dx = Math.abs(at.x - from.x), dy = Math.abs(at.y - from.y);
          const along = axis === "x" ? dx >= dy : dy >= dx;
          const full = axis === "x" ? sc.strip.scrollWidth > sc.strip.clientWidth : sc.strip.scrollHeight > sc.strip.clientHeight;
          scrolling = start.pointerType === "touch" && full && along && e.timeStamp - start.timeStamp < HOLD;
        }
        if (sc && scrolling) {
          const r = sc.destination?.getBoundingClientRect();
          if (!r || at.x < r.left || at.x > r.right || at.y < r.top || at.y > r.bottom) {
            sc.strip[prop] = before + from[axis] - at[axis];
            return;
          }
          sc.strip[prop] = before;
          scrolling = false;
        }
        gesture.move(at);
      },
      end(e,moved) {
        editing = false;
        gesture.end(e && !scrolling ? point(e) : null, moved && !scrolling);
      }
    },host);
  }) as EventListener, capture);
}

/** Independent contacts for a surface that accepts several fingers at once. Report the live
 * count after each change. A lost capture, window or tab ends each outstanding press once. */
export function contacts(host: HTMLElement,
  receive: (what: "down"|"up"|"move"|"leave"|"cancel", e: PointerEvent, count: number) => void,
  accepts: (e: PointerEvent)=>boolean = () => true, signal?: AbortSignal): void {
  const down = new Map<number,PointerEvent>();
  const finish = (e: PointerEvent, how: "up"|"cancel") => {
    if (down.delete(e.pointerId)) receive(how,e,down.size);
  };
  const cancel = () => {
    for (const e of down.values()) {
      finish(e,"cancel");
      if (host.hasPointerCapture(e.pointerId)) host.releasePointerCapture(e.pointerId);
    }
  };
  host.addEventListener("pointerdown",e=>{
    if (!accepts(e)) return;
    e.preventDefault();
    host.setPointerCapture(e.pointerId);
    down.set(e.pointerId,e);
    receive("down",e,down.size);
  },{signal});
  host.addEventListener("pointermove",e=>{
    if (down.has(e.pointerId)) down.set(e.pointerId,e);
    receive("move",e,down.size);
  },{signal});
  host.addEventListener("pointerup",e=>finish(e,"up"),{signal});
  for (const name of ["lostpointercapture","pointercancel"] as const)
    host.addEventListener(name,e=>finish(e,"cancel"),{signal});
  host.addEventListener("pointerleave",e=>receive("leave",e,down.size),{signal});
  interruptions(cancel,signal);
}

/** A drag can remain attached to a mouse beyond release, until the next click. */
export function carryPress(start: PointerEvent, h: {
  pressed: boolean; clickHolds?: boolean;
  move(e: PointerEvent): void; drop(e: PointerEvent): void; cancel(): void;
}, signal: AbortSignal): void {
  const on = {capture:true,signal};
  let id = h.pressed ? start.pointerId : null, first = h.pressed;
  const eat = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener("pointermove",e=>{ if (id === null || e.pointerId===id) h.move(e); },on);
  window.addEventListener("pointerdown",e=>{
    eat(e);
    if (e.button===1) return;
    if (id !== null || e.button!==0) { h.cancel(); return; }
    id=e.pointerId;
  },on);
  window.addEventListener("pointerup",e=>{
    if (e.pointerId!==id) return;
    eat(e);
    id=null;
    const stay = first && h.clickHolds && !dragged(point(e),point(start));
    first=false;
    if (!stay) h.drop(e);
  },on);
  window.addEventListener("pointercancel",e=>{ if (e.pointerId===id) h.cancel(); },on);
  interruptions(h.cancel,signal);
  window.addEventListener("wheel",eat,{...on,passive:false});
  window.addEventListener("keydown", e=>{ if (e.key==="Escape") { eat(e); h.cancel(); } },on);
  const kinds = ["click","auxclick","contextmenu"];
  const click = (e: Event) => { eat(e); if (signal.aborted) stop(); };
  const stop = () => { for (const k of kinds) window.removeEventListener(k,click,true); };
  for (const k of kinds) window.addEventListener(k,click,true);
  signal.addEventListener("abort",()=>setTimeout(stop,60));
}

/** Read-only. A release includes its click. One finger lifting cannot release the others. */
export function observeHands(count: (target: Element | null)=>boolean) {
  const held = new Map<number, PointerEvent>(), waiting = new Set<()=>void>();
  let at: Point = {x:0,y:0};
  const release = () => {
    if (held.size) return;
    const work = [...waiting];
    waiting.clear();
    for (const done of work) done();
  };
  window.addEventListener("pointerdown",e=>{
    at=point(e);
    if (count(e.target instanceof Element ? e.target : null)) held.set(e.pointerId,e);
  },true);
  window.addEventListener("pointermove",e=>{ if (e.isPrimary) at=point(e); },true);
  for (const kind of ["pointerup","pointercancel"] as const) window.addEventListener(kind,e=>{
    if (e.isPrimary) at=point(e);
    const press=held.get(e.pointerId);
    setTimeout(()=>{ if (held.get(e.pointerId)===press) held.delete(e.pointerId); release(); });
  },true);
  interruptions(()=>{ held.clear(); release(); });
  return {busy:()=>held.size>0, at:()=>at, released:(done:()=>void)=>{ waiting.add(done); }};
}
