// Pictures in, a GIF out. It knows sizes and times, not where the pictures come from: the colours are taken from the
// pictures themselves, so a photo and pixel art go the same way. created 2026-12-27 by Claude Code
import { GIFEncoder, applyPalette, quantize } from "../vendor/gifenc/index.js";

/** `rgba` has a buffer of its own; `at` is in milliseconds from the start. */
export interface Picture { at: number; rgba: Uint8Array }
export interface GifOptions {
  width: number;
  height: number;
  /** At most this many pictures a second; what stands still takes no picture at all. */
  fps: number;
  /** Milliseconds. Pictures from here on are left out, and the last one stays until here. */
  length: number;
  /** One more is used for "as before". Small pictures and small files want few. */
  colours?: number;
  progress?: (done: number) => void;
  signal?: AbortSignal;
}

/** How many pictures, spread over the whole, the colours are taken from. */
const SAMPLES = 16;
/** Milliseconds of work before the page gets its turn. */
const TURN = 30;

/** Not a timer: in a page that is not in front those come once a second. */
const turn = (): Promise<void> => new Promise((done) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); done(); };
  port2.postMessage(0);
});

/** `read` is called twice, each time from the start: once for the colours, once for the pictures. */
export async function toGif(read: () => AsyncIterable<Picture>, o: GifOptions): Promise<Uint8Array<ArrayBuffer>> {
  const { width, height, fps, length, colours = 63, progress, signal } = o, size = width * height;
  let since = performance.now();
  const rest = async (done: number): Promise<void> => {
    signal?.throwIfAborted();
    if (performance.now() - since < TURN) return;
    progress?.(done);
    await turn();
    since = performance.now();
  };

  const samples: Uint8Array[] = [];
  for await (const p of read()) {
    if (p.at >= length || samples.length === SAMPLES) break;
    if (p.at >= (samples.length * length) / SAMPLES) samples.push(p.rgba);
    await rest(0);
  }
  if (!samples.length) throw new Error("no pictures");
  const some = new Uint8Array(samples.length * size * 4);
  samples.forEach((s, i) => some.set(s, i * size * 4));
  const palette = quantize(some, colours), same = palette.length, table = [...palette, [0, 0, 0]];
  await rest(0);

  const gif = GIFEncoder(), end = Math.max(1, Math.round((length * fps) / 1000));
  /** GIF counts in hundredths of a second; rounding the times and not the steps keeps the whole as long as it was. */
  const time = (slot: number): number => Math.round((slot * 100) / fps) * 10;
  let shown: Uint8Array | null = null, held: Uint8Array | null = null, from = 0, first = true, last = -1;
  const write = (until: number): void => {
    if (!held) return;
    gif.writeFrame(held, width, height, { delay: time(until) - time(from), dispose: 1, transparentIndex: same, transparent: !first, ...(first ? { palette: table } : {}) });
    first = false;
  };
  for await (const p of read()) {
    if (p.at >= length) break;
    const slot = Math.floor((p.at * fps) / 1000);
    if (slot === last || slot >= end) continue;
    last = slot;
    const now = applyPalette(p.rgba, palette);
    let fresh = now, changed = !shown;
    if (shown) {
      fresh = new Uint8Array(size);
      for (let i = 0; i < size; i++) if (now[i] === shown[i]) fresh[i] = same; else { fresh[i] = now[i]!; changed = true; }
    }
    if (changed) {
      write(slot);
      if (held) from = slot;
      held = fresh; shown = now;
    }
    await rest(p.at / length);
  }
  write(end);
  gif.finish();
  progress?.(1);
  return gif.bytes();
}
