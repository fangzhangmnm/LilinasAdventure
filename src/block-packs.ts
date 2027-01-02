// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
// Packages are the optional suppliers in the editor's palette. The VM and the shared block definitions stay intact.
import { CURVE_BLOCK, isCurve } from "./calc.ts";
import { walkBlocks, type Project } from "./project.ts";
import { SUPPLIERS, standOfCurve, standOfFn, type Supplier } from "./shelves.ts";
import type { Files } from "./single-file.ts";
import type { Language } from "./view.ts";

export type Pack = Supplier["key"];
export type Packs = Record<Language, Supplier[]>;
const path = "./dist/block-packs.js", prefix = "globalThis.LILINA_PACKS=";
export const packScript = (packs: Packs): string => prefix + JSON.stringify(packs).replace(/</g, "\\u003c") + ";\n";

export const optionalPacks = SUPPLIERS.filter(s => !s.ours).map(s => s.key);
const byBlock = new Map<string, Pack>(), byStand = new Map<string, Pack>();
for (const supplier of SUPPLIERS) for (const stand of supplier.stands) {
  byStand.set(stand.key, supplier.key);
  // Basic blocks are also shown with samples in the sciences. Their plain form needs only the core.
  for (const item of stand.contents) if (item.type && !byBlock.has(item.type)) byBlock.set(item.type, supplier.key);
}

/** Include nested values and shadows, also in scripts that never run. */
export function requiredPacks(project: Project): Set<Pack> {
  const used = new Set<Pack>();
  for (const sprite of project.sprites) for (const block of walkBlocks(sprite.scripts.blocks)) {
    const fn = String(block.fields?.FN);
    const owner = (block.extraState as { science?: boolean } | undefined)?.science ? "science"
      : /^op_fn\d$/.test(block.type) ? byStand.get(standOfFn(fn))
      : block.type === CURVE_BLOCK && isCurve(fn) ? byStand.get(standOfCurve(fn))
      : byBlock.get(block.type);
    if (owner && optionalPacks.includes(owner)) used.add(owner);
  }
  return used;
}

/** Only rewrite our own data file. No edits to the program, to a project, or to the currently running editor. */
export async function withoutPacks(files: Files, omit: ReadonlySet<Pack>): Promise<Files> {
  if (!omit.size) return files;
  const file = files.get(path);
  if (!file) throw new Error(path);
  const text = await file.text();
  if (!text.startsWith(prefix) || !text.endsWith(";\n")) throw new Error(path);
  const packs = JSON.parse(text.slice(prefix.length, -2)) as Packs;
  for (const language of Object.keys(packs) as Language[]) packs[language] = packs[language].filter(s => !omit.has(s.key));
  return new Map(files).set(path, new Blob([packScript(packs)], { type: file.type }));
}
