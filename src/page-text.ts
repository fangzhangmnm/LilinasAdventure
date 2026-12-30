// Puts the words on what is there in index.html, or player.html, from the start. created 2026-12-28 by Claude Code
import { ownFile } from "./own-files.ts";
import { T } from "./strings.ts";

/** data-text is the key of the text ("menu.space": inside a group), data-title that of the title, which is also what is read aloud. */
export function writePage(): void {
  const word = (key: string): string => String(key.split(".").reduce<unknown>((w, k) => (w as Record<string, unknown>)[k], T));
  document.documentElement.lang = T.code;
  const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (manifest) manifest.href = ownFile(T.manifest);
  for (const e of document.querySelectorAll<HTMLElement>("[data-text]")) e.textContent = word(e.dataset.text!);
  for (const e of document.querySelectorAll<HTMLElement>("[data-title]")) {
    e.setAttribute("aria-label", word(e.dataset.title!));
    if (e instanceof HTMLButtonElement) e.title = word(e.dataset.title!);
  }
}
