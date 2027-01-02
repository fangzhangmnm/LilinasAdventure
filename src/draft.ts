// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
// Shared by the editor and the editable game. The player-only page never reads a draft.
import * as ids from "./ids.ts";
import { isSingleFile } from "./own-files.ts";
import { APP_VERSION } from "./version.ts";

// A browser shows every HTML file on the disk the same storage: an editor saved as one file keeps its slots apart by its version.
export const example = isSingleFile ? document.querySelector<HTMLElement>(`script[type="application/json"][id^="${ids.EXAMPLE_PREFIX}"]`) : null;
export const original = example?.textContent ?? null;
const experiment = example ? `:${example.id}` : isSingleFile && document.getElementById("stage-trial") ? ":stage-trial" : "";
export const slot = (key: string): string => (isSingleFile ? `${key}:${APP_VERSION}${experiment}` : ids.IS_DEV ? `${key}:dev` : key);
export const SAVE_KEY = slot(ids.SAVE_KEY);
export function readSlot(): string | null {
  try { return localStorage.getItem(SAVE_KEY) ?? original; }
  catch { return original; }
}
