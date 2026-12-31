// The one clock of the music in a game, and of all that goes by it: how many beats have gone by, and how fast they come. It is the director's (vm.ts keeps it); everyone else asks it where it is
// and waits for it, and nobody counts beats on their own. It goes on once a frame. Pure. created 2026-12-31 by Claude Code

/** Beats in a minute: as in a MIDI file that does not say, and how few and how many there can be, as in Scratch. */
export const USUAL_TEMPO = 120, TEMPI = { least: 20, most: 500 } as const;
export const isTempo = (n: number): boolean => n >= TEMPI.least && n <= TEMPI.most;
/** What adding up a frame at a time may be off by, in beats. */
const OFF = 1e-6;

export class Beat {
  tempo: number;
  /** Since the beginning, in beats; it was `before` a frame ago, null in the first frame. A change of tempo makes no jump in it, for it is added up. */
  private at = 0;
  private before: number | null = null;
  private begun = false;
  private fresh = false;
  constructor(tempo: number) { this.tempo = tempo; }
  /** It stands still until something first runs; the frame that does is at 0. */
  begin(): void { if (!this.begun) { this.begun = true; this.fresh = true; } }
  /** Once in every frame. */
  step(framesPerSecond: number): void {
    if (!this.begun) return;
    if (this.fresh) { this.fresh = false; return; }
    this.before = this.at;
    this.at += this.tempo / 60 / framesPerSecond;
  }
  get now(): number { return this.at; }
  /** Whether it has come so far. */
  past(beat: number): boolean { return this.at + OFF >= beat; }
  /** With a line at every so many beats from the beginning on: the last one there was, from 0. */
  line(every: number): number { return Math.floor((this.at + OFF) / every); }
  /** Whether one came with this frame. */
  onLine(every: number): boolean { return this.before === null || Math.floor((this.before + OFF) / every) < this.line(every); }
}
