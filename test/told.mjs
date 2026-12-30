// Listens to a VM the way the app does: `told` gets a warning when it is first kept. created 2026-12-29 by Claude Code
import { createWarnings } from "../src/warnings.ts";

export function listen(vm, told, of = (w) => w.text) {
  const warnings = createWarnings((all) => { if (all.length) told.push(of(all.at(-1))); });
  vm.onWarning = warnings.add;
  return warnings;
}
