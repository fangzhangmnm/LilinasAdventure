// Where a project lives: one autosaved slot in localStorage, and files the person saves.
// A slot that cannot be read is never written over unless the person says so.
// Next to it, how this device likes to see scripts (view.ts).
// created 2026-12-25 by Claude Code
import * as ids from "./ids.ts";
import type { Shelf } from "./ai-keys.ts";
import { isSingleFile } from "./own-files.ts";
import { APP_VERSION } from "./version.ts";
import { parseView, type View } from "./view.ts";

// A browser shows every HTML file on the disk the same storage: an editor saved as one file keeps its slots apart by its version.
const example = isSingleFile ? document.querySelector(`script[type="application/json"][id^="${ids.EXAMPLE_PREFIX}"]`) : null;
const experiment = example ? `:${example.id}` : isSingleFile && document.getElementById("stage-trial") ? ":stage-trial" : "";
const slot = (key: string): string => (isSingleFile ? `${key}:${APP_VERSION}${experiment}` : ids.IS_DEV ? `${key}:dev` : key);
const SAVE_KEY = slot(ids.SAVE_KEY), VIEW_KEY = slot(ids.VIEW_KEY), KEYS_KEY = slot(ids.KEYS_KEY), NET_KEY = slot(ids.NET_KEY);

export function readSlot(): string | null {
  try { return localStorage.getItem(SAVE_KEY) ?? example?.textContent ?? null; }
  catch { return example?.textContent ?? null; }
}
export function writeSlot(text: string): boolean {
  try { localStorage.setItem(SAVE_KEY, text); return true; } catch { return false; }
}
export function readView(): View {
  try { return parseView(localStorage.getItem(VIEW_KEY)); } catch { return parseView(null); }
}
export function writeView(view: View): void {
  try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch { /* it holds until the page is closed */ }
}
/** The keys for big models: ai-keys.ts. */
export const keyShelf: Shelf = {
  read() { try { return localStorage.getItem(KEYS_KEY); } catch { return null; } },
  write(text) { try { localStorage.setItem(KEYS_KEY, text); return true; } catch { return false; } },
};
/** Whether the project in the slot may use the network. */
export function readNet(): boolean { try { return localStorage.getItem(NET_KEY) === "open"; } catch { return false; } }
export function writeNet(open: boolean): void { try { if (open) localStorage.setItem(NET_KEY, "open"); else localStorage.removeItem(NET_KEY); } catch { /* it holds until the page is closed */ } }
/** Another tab wrote the slot. */
export function onOtherTab(run: (text: string) => void): void {
  window.addEventListener("storage", (e: StorageEvent) => { if (e.key === SAVE_KEY && e.newValue !== null) run(e.newValue); });
}

/** iOS / iPadOS / Android: "save" goes through the share sheet. iPadOS pretends to be a Mac, hence the touch check. */
function mobileShare(): boolean {
  const ua = navigator.userAgent;
  const mobile = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua));
  return mobile && typeof navigator.canShare === "function";
}

export const fileOf = (name: string, data: string | Blob): File => new File([data], name, { type: typeof data === "string" ? "application/json" : data.type });
/** Several go through one share sheet, or down one after the other. */
export async function saveFiles(files: File[]): Promise<"saved" | "cancelled" | "failed"> {
  if (mobileShare() && navigator.canShare({ files })) {
    try { await navigator.share({ files }); return "saved"; }
    catch (e) { if ((e as Error).name === "AbortError") return "cancelled"; /* otherwise try a download */ }
  }
  try {
    for (const file of files) {
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url; a.download = file.name;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }
    return "saved";
  } catch { return "failed"; }
}
export const saveFile = (name: string, data: string | Blob): Promise<"saved" | "cancelled" | "failed"> => saveFiles([fileOf(name, data)]);

function pick(accept: string, multiple: boolean): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.addEventListener("change", () => resolve([...(input.files ?? [])]));
    input.addEventListener("cancel", () => resolve([]));
    input.click();
  });
}
export const pickFile = async (): Promise<File | null> => (await pick(".json,application/json", false))[0] ?? null;
export const pickPictures = (): Promise<File[]> => pick("image/*", true);
export const pickSounds = (): Promise<File[]> => pick("audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac", true);

export const fileSize = (b: { size: number }): string => (b.size < 1e5 ? `${Math.ceil(b.size / 1000)} KB` : `${(b.size / 1e6).toFixed(2)} MB`);

export function fileName(stem: string, ending = "json", now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${stem}-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.${ending}`;
}
