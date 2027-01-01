// What is drawn by hand on an oscilloscope: rows of numbers in the order they came, one for each time somebody pressed "step", a script or a person. It is the same screen as in scope.ts without its clock.
// The game keeps them, for every sprite and clone by itself, whether anybody looks or not (vm.ts); the page has a copy of those of the one that is looked at, and is told what is new (Teller). Nothing of this is saved.
// The two buttons can be taken off the scope and put into a script: a block of each, that knows by an id which scope it is of. No Blockly in here. created 2026-12-31 by Claude Code
import type { BlockState } from "./project.ts";
import { CHANNEL, CHANNELS, KEPT, STEP } from "./scope.ts";

/** The buttons, as blocks. The first has the sockets of the scope itself, by the same names. */
export const PLOT_STEP = "plot_step", PLOT_CLEAR = "plot_clear";
export const isButton = (type: string): boolean => type === PLOT_STEP || type === PLOT_CLEAR;
/** What is read for a row, in this order: what goes to the right, then the channels. */
export const PLOTTED: readonly string[] = [STEP, ...CHANNELS.map((c) => CHANNEL + c)];
/** The id of the scope that this is, or that this is a button of. */
export const plotOf = (b: BlockState): string | undefined => (b.extraState as { plot?: string } | undefined)?.plot;
/** What is wrong with a button, if anything is. That its scope is not there is not wrong: it can come back. */
export function wrongButton(b: BlockState): string | null {
  const plot: unknown = plotOf(b);
  if (typeof plot !== "string" || !plot) return "button does not say of which scope";
  const odd = Object.keys(b.inputs ?? {}).find((k) => b.type === PLOT_CLEAR || !PLOTTED.includes(k));
  return odd ? `button has an input it does not take: ${odd}` : null;
}

/** By PLOTTED. NaN: there was nothing, and there is a hole in the line. */
export type Row = readonly number[];
let made = 0;
/** Since it was last cleared; then there is a new one of these. */
export class Plot {
  /** All that came, of which only the last are kept. */
  count = 0;
  private rows: Row[] = [];
  /** Another one whenever there is something else in it, and in no other of these. */
  stamp = made++;
  private readonly held = new Set<string>();
  add(...rows: readonly Row[]): void {
    this.count += rows.length; this.stamp = made++;
    for (const r of rows) { this.rows.push(r); for (const c of CHANNELS) if (!Number.isNaN(r[Number(c)])) this.held.add(c); }
    if (this.rows.length > 2 * KEPT) this.rows.splice(0, this.rows.length - KEPT);
  }
  /** The last `n` of them, as far as they are kept. */
  last(n = KEPT): readonly Row[] { const k = Math.min(n, KEPT); return k > 0 ? this.rows.slice(-k) : []; }
  /** Of a channel, "1" and so on. */
  values(channel: string, rows = this.last()): number[] { return rows.map((r) => r[Number(channel)]!); }
  /** Whether there is anything of that channel. */
  has(channel: string): boolean { return this.held.has(channel); }
  /** The copy hears what is new. */
  hear({ count, rows }: PlotNews): void { this.add(...rows); this.count = count; }
}

/** `anew`: this is all there is, what came before is not a part of it. `cleared`: that is because somebody cleared it just now. */
export interface PlotNews { plot: string; anew: boolean; cleared: boolean; count: number; rows: readonly Row[] }
/** Knows what somebody who looks has been told, and says what they do not know yet. */
export class Teller {
  private readonly told = new Map<string, { who: object; plot: Plot | undefined; count: number }>();
  forget(): void { this.told.clear(); }
  /** `who`: whose they are. */
  news(who: object, ids: readonly string[], of: (id: string) => Plot | undefined): PlotNews[] {
    return ids.flatMap((id) => {
      const was = this.told.get(id), plot = of(id), count = plot?.count ?? 0, same = was?.who === who, anew = !same || was.plot !== plot;
      if (!anew && was.count === count) return [];
      this.told.set(id, { who, plot, count });
      return [{ plot: id, anew, cleared: same && anew, count, rows: plot?.last(anew ? undefined : count - was.count) ?? [] }];
    });
  }
}
