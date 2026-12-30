// What went wrong and still holds: the one place that keeps it. Whoever runs into something adds it, as often as it happens; it is kept once
// for each place and reason. Whoever shows it is handed the whole list whenever that changes. In here nothing is known of either,
// nor of what the ids and the words mean.
// created 2026-12-29 by Claude Code

/** `who` and `where`: ids. `why`: a word for the reason, the same every time. `text`: for people, and may differ from one time to the next. */
export interface Warning { who: string; where: string; why: string; text: string }

export interface Warnings {
  add: (w: Warning) => void;
  /** Things start afresh. What is still wrong is added again when it happens again. */
  clear: () => void;
}

/** `changed` gets everything that is kept, in the order it came. */
export function createWarnings(changed: (all: readonly Warning[]) => void): Warnings {
  const kept = new Map<string, Warning>();
  const tell = (): void => changed([...kept.values()]);
  return {
    add(w) {
      const key = [w.who, w.where, w.why].join("\n");
      if (kept.has(key)) return;
      kept.set(key, w);
      tell();
    },
    clear() {
      if (!kept.size) return;
      kept.clear();
      tell();
    },
  };
}
