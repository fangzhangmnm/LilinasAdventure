// What an oscilloscope keeps and works out: the last values of up to six channels, one for each frame of the game, which stretch of them is on the screen, and what
// can be read off it. No Blockly and no page in here; the block is in scope-blocks.ts. Nothing of this is saved, and nothing in a script can see it.
// Its time is counted in frames of the game: while the game stands still, so does this. created 2026-12-30 by Claude Code

/** The sockets of the block. Each has its number and its colour for good: when one is emptied the others stay what they are. */
export const CHANNELS = ["1", "2", "3", "4", "5", "6"] as const;
export const CHANNEL = "CH_";
/** And one for how far it is: what goes to the right when it is drawn by steps, a round of training, a turn of a game. */
export const STEP = "STEP";
/** The longest a screen can be, in seconds, and the shortest. */
export const MOST_SECONDS = 60, LEAST_SECONDS = 0.1;
/** How many frames are kept: two of the longest screens at 60 a second, so that there is something to look for a trigger in. */
export const KEPT = 2 * MOST_SECONDS * 60;

export type Trigger = "none" | "rise" | "fall";
export interface Stretch { /** The first frame on the screen; may be from before there was anything. */ from: number; /** One past the last. */ to: number; /** Where it was set off; null: it was not. */ at: number | null }
export interface Setting { /** Frames on a screen. */ frames: number; trigger: Trigger; level: number }
/** How much of the screen is from before it was set off. */
const LEAD = 0.2;

/** What there was at each step. The same step again: it is the last that counts. A smaller one: it begins anew. All of it is kept, but when it is too much, only every other step. */
export class Steps {
  readonly at: number[] = [];
  private readonly rows = new Map<string, number[]>();
  clear(): void { this.at.length = 0; this.rows.clear(); }
  push(step: number, values: ReadonlyMap<string, number>): void {
    if (!Number.isFinite(step)) return;
    if (step < this.at[this.at.length - 1]!) this.clear();
    if (step !== this.at[this.at.length - 1]) {
      if (this.at.length >= KEPT) for (const row of [this.at, ...this.rows.values()]) row.splice(0, row.length, ...row.filter((_, i) => i % 2 === 0));
      this.at.push(step);
    }
    const n = this.at.length;
    for (const c of values.keys()) if (!this.rows.has(c)) this.rows.set(c, []);
    for (const [c, row] of this.rows) { while (row.length < n - 1) row.push(NaN); row[n - 1] = values.get(c) ?? NaN; }
  }
  values(channel: string): readonly number[] { return this.rows.get(channel) ?? []; }
}

export class Trace {
  readonly steps = new Steps();
  private readonly rows = new Map<string, Float64Array>();
  /** Frames since it was cleared. */
  count = 0;
  held = false;
  /** Holds by itself as soon as there is one whole screen, or one that was set off. */
  private once = false;

  clear(): void { this.rows.clear(); this.steps.clear(); this.count = 0; }
  hold(): void { this.held = true; this.once = false; }
  /** What was held is let go: there would be a hole in it. */
  run(once = false): void { this.clear(); this.held = false; this.once = once; }
  get waiting(): boolean { return this.once; }

  /** One frame. What is not among the values has none in this one. */
  push(values: ReadonlyMap<string, number>, setting: Setting, first: string, step: number | null = null): void {
    if (this.held) return;
    if (step !== null) this.steps.push(step, values);
    for (const c of values.keys()) if (!this.rows.has(c)) this.rows.set(c, new Float64Array(KEPT).fill(NaN));
    for (const [c, row] of this.rows) row[this.count % KEPT] = values.get(c) ?? NaN;
    this.count++;
    if (this.once && (setting.trigger === "none" ? this.count >= setting.frames : this.stretch(setting, first).at !== null)) this.hold();
  }
  /** NaN: there was none, or it is not kept any more. */
  at(channel: string, frame: number): number { return frame < 0 || frame < this.count - KEPT || frame >= this.count ? NaN : this.rows.get(channel)?.[frame % KEPT] ?? NaN; }

  /** What is on the screen: the last whole stretch that `first` set off by going through the level; as long as nothing does, simply the last one. */
  stretch({ frames, trigger, level }: Setting, first: string): Stretch {
    const last = { from: this.count - frames, to: this.count, at: null };
    if (trigger === "none") return last;
    const lead = Math.floor(frames * LEAD), sign = trigger === "rise" ? 1 : -1;
    for (let t = this.count - (frames - lead); t > Math.max(0, this.count - KEPT); t--) if (sign * (this.at(first, t - 1) - level) < 0 && sign * (this.at(first, t) - level) >= 0) return { from: t - lead, to: t - lead + frames, at: t };
    return last;
  }
  values(channel: string, { from, to }: Stretch): number[] { return Array.from({ length: to - from }, (_, i) => this.at(channel, from + i)); }
}

export interface Readings { now: number; min: number; max: number; mean: number; span: number; hz: number }
/** NaN for what cannot be said. The frequency is counted from where it goes up through the middle; it has to come well below that in between, so that a little noise does not count. */
export function readingsOf(values: readonly number[], rate: number): Readings {
  const there = values.filter(Number.isFinite), none = !there.length;
  const min = none ? NaN : there.reduce((a, b) => Math.min(a, b)), max = none ? NaN : there.reduce((a, b) => Math.max(a, b)), span = max - min;
  let first = NaN, last = NaN, ups = 0, low = false;
  const middle = (min + max) / 2;
  values.forEach((v, i) => {
    if (v < middle - span / 10) low = true;
    else if (low && v >= middle) {
      const before = values[i - 1]!, when = i - (Number.isFinite(before) && v > before ? (v - middle) / (v - before) : 0);
      low = false; ups++; last = when;
      if (ups === 1) first = when;
    }
  });
  return { now: values[values.length - 1] ?? NaN, min, max, mean: none ? NaN : there.reduce((a, b) => a + b, 0) / there.length, span, hz: ups > 1 ? ((ups - 1) * rate) / (last - first) : NaN };
}

/** How strong each frequency is in it, from 0 to half the rate, evenly spaced: a sine that goes from -3 to 3 reads about 3. What does not change is left out. Hann window, radix 2. */
export function spectrumOf(values: readonly number[], rate: number): { step: number; size: number[] } {
  const there = values.filter(Number.isFinite), n = there.length;
  if (n < 4) return { step: rate / 2, size: [] };
  const mean = there.reduce((a, b) => a + b, 0) / n, m = 2 ** Math.ceil(Math.log2(n)), re = new Float64Array(m), im = new Float64Array(m);
  let weight = 0;
  there.forEach((v, i) => { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); weight += w; re[i] = (v - mean) * w; });
  for (let i = 1, j = 0; i < m; i++) {
    let bit = m >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [re[i], re[j]] = [re[j]!, re[i]!];
  }
  for (let len = 2; len <= m; len *= 2) for (let k = 0; k < len / 2; k++) {
    const a = (-2 * Math.PI * k) / len, c = Math.cos(a), s = Math.sin(a);
    for (let i = k; i < m; i += len) {
      const j = i + len / 2, x = re[j]! * c - im[j]! * s, y = re[j]! * s + im[j]! * c;
      re[j] = re[i]! - x; im[j] = im[i]! - y; re[i]! += x; im[i]! += y;
    }
  }
  return { step: rate / m, size: Array.from({ length: m / 2 + 1 }, (_, i) => (2 * Math.hypot(re[i]!, im[i]!)) / weight) };
}

/** Round numbers from one that is not above `low` to one that is not below `high`, about `many` apart, for the lines on the screen. */
export function marks(low: number, high: number, many: number, outward = true): number[] {
  if (!(high > low) || !Number.isFinite(high - low)) return [];
  const rough = (high - low) / many, power = 10 ** Math.floor(Math.log10(rough)), step = power * ([1, 2, 5].find((k) => k * power >= rough * 0.999) ?? 10);
  const from = outward ? Math.floor(low / step + 1e-9) : Math.ceil(low / step - 1e-9), to = outward ? Math.ceil(high / step - 1e-9) : Math.floor(high / step + 1e-9);
  return Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)));
}
/** The range that holds all of these, with ends on round numbers. */
export function rangeOf(values: Iterable<number>): [number, number] {
  let low = Infinity, high = -Infinity;
  for (const v of values) if (Number.isFinite(v)) { low = Math.min(low, v); high = Math.max(high, v); }
  if (low > high) return [-1, 1];
  if (high - low <= Math.abs(high) * 1e-9) { const room = Math.abs(high) * 0.1 || 1; low -= room; high += room; }
  const m = marks(low, high, 4);
  return m.length ? [m[0]!, m[m.length - 1]!] : [low, high];
}

/** An outline through these points; one that is not a number is a hole. Where many are above one another only the outermost of each step of `x` are drawn, so that no peak is lost. */
export function outline(xs: (i: number) => number, ys: (i: number) => number, n: number, thin = true): string {
  let d = "", open = false, column = NaN, low = 0, high = 0, end = 0;
  const f = (v: number): string => String(Math.round(v * 10) / 10);
  const flush = (): void => { if (high !== low) d += `V${f(low)}V${f(high)}V${f(end)}`; };
  for (let i = 0; i < n; i++) {
    const x = xs(i), y = ys(i);
    if (!Number.isFinite(x) || !Number.isFinite(y)) { if (open) flush(); open = false; column = NaN; low = high = 0; continue; }
    if (thin && open && Math.floor(x) === column) { low = Math.min(low, y); high = Math.max(high, y); end = y; continue; }
    if (open) flush();
    d += open ? `L${f(x)} ${f(y)}` : `M${f(x)} ${f(y)}h.01`; // a point alone is a dot
    open = true; column = Math.floor(x); low = high = end = y;
  }
  if (open) flush();
  return d;
}
