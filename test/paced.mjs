// For blocks written down in tests: a loop that does not say what a round takes, takes one frame. created 2026-12-31 by Claude Code
import { EVERY, NO_PACE, PACE, isLoop } from "../src/project.ts";

export function paced(b) {
  if (!isLoop(b.type) || b.fields?.[PACE] === NO_PACE) return b;
  return { ...b, fields: { [PACE]: "frame", ...b.fields }, inputs: { [EVERY]: { shadow: { type: "la_number", ...(b.id ? { id: `${b.id}every` } : {}), fields: { NUM: 1 } } }, ...b.inputs } };
}
