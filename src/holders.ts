// Who is still there because somebody holds it: a count for each, and the moment the last one lets go. That is the only place where it is known that something is over.
// Who holds what is not known here, nor what is held: the interpreter (vm.ts) says so, in ids. Being off the stage, having no scripts running and being let go of by one of several holders
// are not the end of anything. Two that hold each other are never let go of: nothing looks for such rings.
// created 2026-12-31 by Claude Code

export class Holders<T> {
  private readonly held = new Map<string, { who: T; count: number }>();
  private readonly over: T[] = [];
  private telling = false;
  private readonly ended: (who: T) => void;
  /** `ended` hears of each that nobody holds any more, once, and after it is gone from here. It may let go of others: they come after it, however long the chain. */
  constructor(ended: (who: T) => void) { this.ended = ended; }

  /** It is there from now on, held by the one who says so. */
  add(id: string, who: T): void { this.held.set(id, { who, count: 1 }); }
  get(id: string): T | undefined { return this.held.get(id)?.who; }
  /** All that are still there, wherever they are. */
  *all(): Generator<T> { for (const { who } of this.held.values()) yield who; }
  /** One more holds it. False: it is not there. */
  hold(id: string): boolean {
    const it = this.held.get(id);
    if (it) it.count++;
    return !!it;
  }
  letGo(id: string): void {
    const it = this.held.get(id);
    if (!it || --it.count > 0) return;
    this.end(id);
  }
  /** An explicit deletion invalidates the identity even in a cycle. */
  end(id: string): void {
    const it = this.held.get(id);
    if (!it) return;
    this.held.delete(id);
    this.over.push(it.who);
    if (this.telling) return;
    this.telling = true;
    try { for (let who; (who = this.over.shift()) !== undefined; ) this.ended(who); } finally { this.telling = false; }
  }
}
