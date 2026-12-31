// Draws what is said: in a bubble at whoever says it, in the box at the bottom of the screen (as in an ADV), or on the page that covers it (NVL). Who says what, and
// which of the three, is in vm.ts. Everything here is in units of the stage, y down. created 2026-12-30 by Claude Code; the bubble is from stage.ts
import type { Pen } from "./canvas.ts";
import type { Size } from "./geometry.ts";
import type { Line, Speech } from "./vm.ts";

export const FONT = "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
type G = Pen;
export interface Box { x: number; y: number; w: number; h: number }
/** Draws that costume into the square. */
export type Portrait = (costumeId: string, x: number, y: number, side: number) => void;
/** What is said, and how. `name`: of who says it; nothing: it is told. */
export interface Said { text: string; thought: boolean; speech: Speech; name: string; waits: boolean }

const EDGE = "#b9c3cf";
/** No more lines than that: the last one that is left ends in dots. */
function wrap(g: G, text: string, width: number, most: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const ch of para) {
      if (line && g.measureText(line + ch).width > width) { lines.push(line); line = ch; } else line += ch;
    }
    lines.push(line);
  }
  return lines.length > most ? [...lines.slice(0, Math.max(0, most - 1)), "…"] : lines;
}
/** Where there is no cloud to say so. The brackets go by the text and not by the language of the app: the game looks the same in both. */
const inBrackets = (text: string, thought: boolean): string => (!thought ? text : /\p{Script=Han}/u.test(text) ? `（${text}）` : `(${text})`);

/** `at`: the frame of who says it; `within`: what is looked at. Returns where it is. */
export function drawBubble(g: G, { text, thought, speech }: Said, at: { left: number; right: number; top: number }, within: Box, portrait: Portrait): Box {
  g.font = `15px ${FONT}`;
  const lh = 20, pad = 10, face = speech.portrait === null ? 0 : 40, beside = face && face + 8;
  const lines = wrap(g, text, 150, 6);
  const w = Math.max(28, ...lines.map((l) => g.measureText(l).width)) + beside + pad * 2, h = Math.max(lines.length * lh - 6, face) + pad * 2;
  const right = at.right - within.x + 6 + w <= within.w - 4; // it stays inside what is looked at
  const anchor = right ? at.right - 6 : at.left + 6;
  const x = within.x + Math.min(within.w - w - 4, Math.max(4, (right ? anchor : anchor - w) - within.x));
  const y = within.y + Math.min(within.h - h - 14, Math.max(4, at.top - h - 4 - within.y));
  const tip = Math.min(x + w - 18, Math.max(x + 18, right ? x + 18 : x + w - 18)), out = right ? -1 : 1;
  g.beginPath();
  g.roundRect(x, y, w, h, thought ? 16 : 12);
  if (thought) for (const [dx, dy, r] of [[0, 4, 4], [4, 11, 2.5]] as const) { const cx = tip + out * dx, cy = y + h + dy; g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 2 * Math.PI); }
  else { g.moveTo(tip - 7, y + h); g.lineTo(tip + out * 9, y + h + 10); g.lineTo(tip + 7, y + h); }
  g.strokeStyle = EDGE; g.lineWidth = 2; g.stroke();
  g.fillStyle = speech.paper; g.fill();
  if (face) portrait(speech.portrait!, x + pad, y + pad, face);
  g.fillStyle = speech.ink; g.textBaseline = "middle"; g.textAlign = "left";
  const top = y + (h - lines.length * lh) / 2;
  lines.forEach((l, i) => g.fillText(l, x + pad + beside, top + lh * (i + 0.5)));
  return { x, y, w, h };
}

const ROOM = 8;
function sheet(g: G, { x, y, w, h }: Box, paper: string): void {
  g.beginPath(); g.roundRect(x, y, w, h, 12);
  g.globalAlpha = 0.94; g.fillStyle = paper; g.fill(); g.globalAlpha = 1;
  g.strokeStyle = EDGE; g.lineWidth = 2; g.stroke();
}
/** A press is waited for. */
function goOn(g: G, { x, y, w, h }: Box, ink: string): void {
  const cx = x + w - 16, cy = y + h - 12;
  g.beginPath(); g.moveTo(cx - 6, cy - 4); g.lineTo(cx + 6, cy - 4); g.lineTo(cx, cy + 4); g.closePath();
  g.fillStyle = ink; g.fill();
}

/** From here on 0, 0 is the corner of the screen. The box gets higher when more is said. */
export function drawBox(g: G, { text, thought, speech, name, waits }: Said, screen: Size, portrait: Portrait): void {
  const pad = 12, lh = 24, face = speech.portrait === null ? 0 : 72, beside = face && face + pad, over = name ? 22 : 0, w = screen.width - 2 * ROOM;
  g.font = `17px ${FONT}`;
  const lines = wrap(g, inBrackets(text, thought), w - 2 * pad - beside, Math.max(1, Math.floor((screen.height - 2 * ROOM - 2 * pad - over) / lh)));
  const h = Math.max(over + Math.max(lines.length, name ? 2 : 3) * lh, face) + 2 * pad, at = { x: ROOM, y: screen.height - ROOM - h, w, h };
  sheet(g, at, speech.paper);
  if (face) portrait(speech.portrait!, at.x + pad, at.y + pad, face);
  const x = at.x + pad + beside, y = at.y + pad;
  g.fillStyle = speech.ink; g.textBaseline = "middle"; g.textAlign = "left";
  lines.forEach((l, i) => g.fillText(l, x, y + over + lh * (i + 0.5)));
  if (name) { g.font = `bold 15px ${FONT}`; g.fillText(name, x, y + 9); }
  if (waits) goOn(g, at, speech.ink);
}

/** The latest lines, as many as there is room for; the ones before them have gone off at the top. `nameOf`: of who said a line. */
export function drawPage(g: G, page: readonly Line[], nameOf: (id: string) => string, waits: boolean, screen: Size, portrait: Portrait): void {
  const last = page.at(-1);
  if (!last) return;
  const pad = 14, lh = 22, gap = 8, small = 30, at = { x: ROOM, y: ROOM, w: screen.width - 2 * ROOM, h: screen.height - 2 * ROOM }, room = at.h - 2 * pad;
  sheet(g, at, last.speech.paper);
  const shown: { line: Line; name: string; lines: string[]; h: number }[] = [];
  let used = 0;
  for (let i = page.length - 1; i >= 0; i--) {
    const line = page[i]!, name = page[i - 1]?.who === line.who ? "" : nameOf(line.who), over = name ? 19 : 0, face = line.speech.portrait === null ? 0 : small;
    g.font = `16px ${FONT}`;
    const lines = wrap(g, inBrackets(line.text, line.thought), at.w - 2 * pad - (face && face + 8), Math.max(1, Math.floor((room - over) / lh))), h = Math.max(over + lines.length * lh, face);
    if (shown.length && used + gap + h > room) break;
    used += h + (shown.length ? gap : 0);
    shown.unshift({ line, name, lines, h });
  }
  let y = at.y + pad;
  g.textBaseline = "middle"; g.textAlign = "left";
  for (const { line, name, lines, h } of shown) {
    const face = line.speech.portrait === null ? 0 : small, x = at.x + pad + (face && face + 8), over = name ? 19 : 0;
    if (face) portrait(line.speech.portrait!, at.x + pad, y, face);
    g.fillStyle = line.speech.ink;
    if (name) { g.font = `bold 14px ${FONT}`; g.fillText(name, x, y + 9); }
    g.font = `16px ${FONT}`;
    lines.forEach((l, i) => g.fillText(l, x, y + over + lh * (i + 0.5)));
    y += h + gap;
  }
  if (waits) goOn(g, at, last.speech.ink);
}
