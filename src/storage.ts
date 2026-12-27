// Where a project lives: one autosaved slot in localStorage, and files the person saves.
// A slot that cannot be read is never written over unless the person says so.
// Next to it, one choice about the editor that belongs to this device.
// created 2026-12-25 by Claude Code
import { BARS_KEY, MATH_VIEW_KEY, SAVE_KEY } from "./ids.ts";

export function readSlot(): string | null {
  try { return localStorage.getItem(SAVE_KEY); } catch { return null; }
}
export function writeSlot(text: string): boolean {
  try { localStorage.setItem(SAVE_KEY, text); return true; } catch { return false; }
}
/** Whether mathematics is shown as formulas; it is until someone says otherwise. */
export function readFormulas(): boolean {
  try { return localStorage.getItem(MATH_VIEW_KEY) !== "blocks"; } catch { return true; }
}
export function writeFormulas(on: boolean): void {
  try { localStorage.setItem(MATH_VIEW_KEY, on ? "formulas" : "blocks"); } catch { /* it holds until the page is closed */ }
}
/** Whether loops and ifs are closed with a bar; they are not until someone says so. */
export function readBars(): boolean {
  try { return localStorage.getItem(BARS_KEY) === "bars"; } catch { return false; }
}
export function writeBars(on: boolean): void {
  try { localStorage.setItem(BARS_KEY, on ? "bars" : "plain"); } catch { /* it holds until the page is closed */ }
}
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

export async function saveFile(name: string, text: string): Promise<"saved" | "cancelled" | "failed"> {
  const file = new File([text], name, { type: "application/json" });
  if (mobileShare() && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "saved"; }
    catch (e) { if ((e as Error).name === "AbortError") return "cancelled"; /* otherwise try a download */ }
  }
  try {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return "saved";
  } catch { return "failed"; }
}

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

export function fileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `lilinas-adventure-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
}
