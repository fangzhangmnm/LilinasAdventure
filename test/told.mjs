// Listens to a VM the way the app does: `told` gets what is wrong when it is first kept. created 2026-12-29 by Claude Code
import { createDiagnostics } from "../src/diagnostics.ts";

export function listen(vm, told, of = (w) => w.text) {
  const kept = createDiagnostics((all) => { if (all.length) told.push(of(all.at(-1))); });
  vm.onDiagnostic = kept.add;
  return kept;
}
