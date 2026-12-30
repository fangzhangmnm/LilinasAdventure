// What is wrong in the scripts of the project, and still holds: the one place that keeps it. Whoever runs into something adds it, as often as it
// happens; it is kept once for each place and reason. Whoever shows it is handed the whole list whenever that changes. In here nothing is known of
// either, nor of what the ids and the words mean.
// Only what the blocks of the one who makes the project do wrong. What goes wrong in this app itself does not belong in here.
// created 2026-12-29 by Claude Code

/** An error is worse than a warning, and a hint is about nothing that is wrong. What else follows from one is up to the one that adds it. */
export type Severity = "error" | "warning" | "hint";
/** `who` and `where`: ids. `why`: a word for the reason, the same every time. `text`: for people, and may differ from one time to the next. */
export interface Diagnostic { severity: Severity; who: string; where: string; why: string; text: string }

export interface Diagnostics {
  add: (d: Diagnostic) => void;
  /** Things start afresh. What is still wrong is added again when it happens again. */
  clear: () => void;
}

/** `changed` gets everything that is kept, in the order it came. One that stays is the same object every time. */
export function createDiagnostics(changed: (all: readonly Diagnostic[]) => void): Diagnostics {
  const kept = new Map<string, Diagnostic>();
  const tell = (): void => changed([...kept.values()]);
  return {
    add(d) {
      const key = [d.who, d.where, d.why].join("\n");
      if (kept.has(key)) return;
      kept.set(key, d);
      tell();
    },
    clear() {
      if (!kept.size) return;
      kept.clear();
      tell();
    },
  };
}
