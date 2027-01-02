// Where the app's own files are: next to the page, or inside it when the page is an editor saved as one file (single-file.ts).
// Everyone who needs one asks here, and nobody else asks which of the two this is by looking at the page. created 2026-12-30 by Claude Code
import "../own-files.js";
import { KEPT_CACHE } from "./ids.ts";
import { type Files, unpacked } from "./single-file.ts";

const LIST = (globalThis as unknown as { LILINA_FILES: string[] }).LILINA_FILES;
const inside = unpacked();

export const openBundledEditor = inside?.next;
export const isSingleFile = inside !== null;

export function ownFile(path: string): string {
  const url = inside ? inside.url(path) : path;
  if (url === undefined) throw new Error(`${path} is not in this file`);
  return url;
}

/** The site has moved on: its files are no longer the ones this page runs. */
export class OtherVersion extends Error {}

/** The program that is running. It is named after what is in it: another version has another name. */
const program = (): string => document.querySelector('script[type="module"][src]')!.getAttribute("src")!;

/** Does the site have another version by now? Fails without a network. */
export async function siteMovedOn(): Promise<boolean> {
  const r = await fetch("./index.html", { cache: "no-store" });
  if (!r.ok) throw new Error(`index.html: ${r.status}`);
  return !(await r.text()).includes(program());
}
/** The service worker's set becomes what the site has now, so that the next load is all of one version. */
export async function renewOwnFiles(): Promise<void> {
  const page = await (await fetch("./index.html", { cache: "no-store" })).text(), next = new DOMParser().parseFromString(page, "text/html").querySelector('script[type="module"][src]')!.getAttribute("src")!;
  await fetch(next, { cache: "reload" }); // before the page that names it
  await Promise.all(["./", ...LIST].map((path) => fetch(path, { cache: "reload" })));
}

/** From the site, all of one version or none. */
async function fromSite(): Promise<Files> {
  const get = async (path: string): Promise<Blob> => {
    const r = await fetch(path, { cache: "no-store" });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.blob();
  };
  const ofThisVersion = async (): Promise<void> => { if (await siteMovedOn()) throw new OtherVersion(); };
  await ofThisVersion();
  const files = new Map(await Promise.all([...LIST, program()].map(async (path) => [path, await get(path)] as const)));
  await ofThisVersion(); // still, after the last one came in
  return files;
}

// The kept ones: a set of this version for when the site has moved on. dev and prod each have a cache.
const shelf = (): string => new URL("./kept/", location.href).href;
const place = (path: string): string => new URL(path, `${shelf()}${program().split("/").pop()!}/`).href;
/** Every open page holds the name of its version, so that a page of another version does not take its files away. The browser lets go of it when the page is gone. */
if (!inside && typeof caches !== "undefined") void navigator.locks.request(place("./"), { mode: "shared" }, () => new Promise(() => {}));

async function fromShelf(): Promise<Files | null> {
  if (typeof caches === "undefined") return null;
  const cache = await caches.open(KEPT_CACHE), files = new Map<string, Blob>();
  for (const path of [...LIST, program()]) {
    const r = await cache.match(place(path));
    if (!r) return null;
    files.set(path, await r.blob());
  }
  return files;
}

/** Puts this version on the shelf if it is not there, and takes off those that no open page runs. */
export async function keepOwnFiles(): Promise<void> {
  if (inside || typeof caches === "undefined") return;
  const cache = await caches.open(KEPT_CACHE);
  if (!await fromShelf()) await Promise.all([...await fromSite()].map(([path, file]) => cache.put(place(path), new Response(file))));
  const open = ((await navigator.locks.query()).held ?? []).map((lock) => lock.name!);
  for (const { url } of await cache.keys()) if (url.startsWith(shelf()) && !open.some((name) => url.startsWith(name))) await cache.delete(url);
}

/** All of them, the program too, and of this very version. */
export const ownFiles = async (): Promise<Files> => inside?.files ?? await fromShelf() ?? await fromSite();
