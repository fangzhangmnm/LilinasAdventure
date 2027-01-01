// The keys a person typed in for big models, by the origin each of them is for. They are on this device and nowhere else: not in a project, not in the game, and a key goes to its own origin only, so that an
// address in somebody else's project cannot have it. created 2026-12-31 by Claude Code

/** Where they are kept. Without one they are gone with the page. */
export interface Shelf { read: () => string | null; write: (text: string) => boolean }
export interface Keys {
  get: (origin: string) => string | undefined;
  /** null: none any more. Returns whether it will be there the next time as well. */
  set: (origin: string, key: string | null) => boolean;
  /** Where there is one for. */
  origins: () => string[];
}
/** What goes into a header. Null: this is no key, there is a space or a strange letter in it. */
export const keyIn = (typed: string): string | null => { const k = typed.trim(); return /^[\x21-\x7e]+$/.test(k) ? k : null; };

export function createKeys(shelf?: Shelf): Keys {
  let here: Record<string, string> = {};
  /** Each time anew: another tab may have changed them. */
  const all = (): Record<string, string> => {
    const text = shelf?.read();
    if (!text) return here;
    try { return JSON.parse(text) as Record<string, string>; } catch { return here; }
  };
  return {
    origins: () => Object.keys(all()),
    get: (origin) => { const now = all(); return Object.hasOwn(now, origin) ? now[origin] : undefined; },
    set(origin, key) {
      const { [origin]: _, ...rest } = all();
      here = key === null ? rest : { ...rest, [origin]: key };
      return !shelf || shelf.write(JSON.stringify(here));
    },
  };
}
