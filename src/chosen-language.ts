// The language that was chosen on this device, said to strings.ts before that is loaded: the page of the editor imports this first of all.
// created 2026-12-30 by Claude Code, out of strings.ts
import { readView } from "./storage.ts";

(globalThis as { LILINA_LANGUAGE?: string }).LILINA_LANGUAGE = readView().language;
