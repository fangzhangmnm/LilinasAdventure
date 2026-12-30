// Where the app's own files are: next to the page, or inside it when the page is an editor saved as one file (single-file.ts).
// Everyone who needs one asks here, and nobody else asks which of the two this is by looking at the page. created 2026-12-30 by Claude Code
import "../own-files.js";
import { type Files, unpacked } from "./single-file.ts";

const LIST = (globalThis as unknown as { LILINA_FILES: string[] }).LILINA_FILES;
const inside = unpacked();

export const isSingleFile = inside !== null;

export function ownFile(path: string): string {
  const url = inside ? inside.url(path) : path;
  if (url === undefined) throw new Error(`${path} is not in this file`);
  return url;
}

/** The site has moved on: its files are no longer the ones this page runs. */
export class OtherVersion extends Error {}

/** All of them, the program too, and of this very version. */
export async function ownFiles(): Promise<Files> {
  if (inside) return inside.files;
  const get = async (path: string): Promise<Blob> => {
    const r = await fetch(path, { cache: "no-store" });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.blob();
  };
  const program = document.querySelector('script[type="module"][src]')!.getAttribute("src")!; // named after what is in it: another version has another name
  const ofThisVersion = async (): Promise<void> => { if (!(await (await get("./index.html")).text()).includes(program)) throw new OtherVersion(); };
  await ofThisVersion();
  const files = new Map(await Promise.all([...LIST, program].map(async (path) => [path, await get(path)] as const)));
  await ofThisVersion(); // still, after the last one came in
  return files;
}
