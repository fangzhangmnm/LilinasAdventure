// Pictures kept in memory while they come in, small: each is stored as its difference from the one before, and the
// browser's own deflate makes little of what did not change. Lossless. created 2026-12-27 by Claude Code

export interface Reel {
  /** `rgba` has a buffer of its own. A picture is left out when the device cannot keep up, or when the reel is full. */
  add: (rgba: Uint8ClampedArray | Uint8Array, at: number) => void;
  /** No more pictures; everything taken in can be read once this is done. */
  end: () => Promise<void>;
  /** Set when it ran full or broke: the pictures stop here (milliseconds). */
  readonly stoppedAt: number | null;
  readonly bytes: number;
  /** From the start, as often as wanted. */
  read: () => AsyncGenerator<{ at: number; rgba: Uint8Array<ArrayBuffer> }>;
}

/** Pictures on their way into the deflater before new ones are left out. */
const WAITING = 3;

/** Null when this browser has no CompressionStream. */
export function createReel(width: number, height: number, most: number): Reel | null {
  if (typeof CompressionStream === "undefined" || typeof DecompressionStream === "undefined") return null;
  const size = width * height, times: number[] = [], pieces: Uint8Array<ArrayBuffer>[] = [];
  const pack = new CompressionStream("deflate-raw"), into = pack.writable.getWriter();
  let before = new Uint32Array(size), waiting = 0, bytes = 0, stoppedAt: number | null = null;
  const out = (async () => {
    for (const r = pack.readable.getReader(); ;) {
      const { done, value } = await r.read();
      if (done) return;
      pieces.push(value as Uint8Array<ArrayBuffer>);
      bytes += value.length;
    }
  })();
  out.catch(() => undefined); // end() says so
  return {
    get stoppedAt() { return stoppedAt; },
    get bytes() { return bytes; },
    add(rgba, at) {
      if (stoppedAt !== null || waiting >= WAITING) return;
      if (bytes > most) { stoppedAt = at; return; }
      const now = new Uint32Array(rgba.buffer as ArrayBuffer), change = new Uint32Array(size);
      for (let i = 0; i < size; i++) change[i] = now[i]! ^ before[i]!;
      before = now;
      times.push(at);
      waiting++;
      into.write(new Uint8Array(change.buffer)).then(() => { waiting--; }, () => { stoppedAt ??= at; });
    },
    async end() { await into.close(); await out; },
    async *read() {
      const r = new Blob(pieces).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
      let last = new Uint32Array(size), next = new Uint8Array(size * 4), filled = 0, n = 0;
      try {
        for (;;) {
          const { done, value } = await r.read();
          if (done) return;
          for (let i = 0; i < value.length;) {
            const part = value.subarray(i, i + next.length - filled);
            next.set(part, filled);
            filled += part.length; i += part.length;
            if (filled < next.length) continue;
            const words = new Uint32Array(next.buffer);
            for (let k = 0; k < size; k++) words[k]! ^= last[k]!;
            last = words.slice(); // the one given away may be changed by whoever gets it
            yield { at: times[n++]!, rgba: next };
            next = new Uint8Array(size * 4); filled = 0;
          }
        }
      } finally { r.cancel().catch(() => undefined); }
    },
  };
}
