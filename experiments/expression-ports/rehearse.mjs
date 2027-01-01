// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
// A separate consumer. It gets a snapshot and a way to try substitutions on it.
// No VM, raw evaluator, variable names, write operation, or network layout.
import { differentiate } from "./expression.mjs";

export function rehearse(sample, rate, tryValues) {
  const trial = new Map();
  for (const [key, d] of differentiate(sample)) {
    const next = sample.valueOfCell(key) - rate * d;
    if (!Number.isFinite(next)) throw Error("invalid update");
    trial.set(key, next);
  }
  return tryValues(trial);
}
