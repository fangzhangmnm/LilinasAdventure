// The project = everything a person makes here. This is also the file format (JSON), so it stands on its own:
// costumes are embedded as PNG, everything that is referred to has a GUID, and numbers are plain stage units.
// created 2026-12-25 by Claude Code
import type { RotationStyle } from "./geometry.ts";

export const FORMAT = "lilinas-adventure-project";
/** Format version, separate from the app version. A file with a newer major is refused. */
export const FORMAT_VERSION = "1.0.0";

/** One block as Blockly serializes it. */
export interface BlockState {
  type: string;
  id?: string;
  x?: number;
  y?: number;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: BlockState; shadow?: BlockState }>;
  next?: { block?: BlockState; shadow?: BlockState };
  [k: string]: unknown;
}
export interface BlocksState { languageVersion: number; blocks: BlockState[] }

export interface Costume {
  id: string;
  name: string;
  /** data:image/png;base64,... */
  png: string;
  /** Which way the drawing looks. */
  faces: "left" | "right";
}
export interface SpriteState {
  id: string;
  name: string;
  /** This sprite's own costumes, in the order "next costume" walks through. */
  costumeIds: string[];
  costumeId: string;
  x: number;
  y: number;
  /** Degrees, 90 = right, 0 = up, -90 = left. */
  direction: number;
  rotationStyle: RotationStyle;
  /** Percent; at 100 one costume pixel is 3 stage units. */
  size: number;
  visible: boolean;
  scripts: BlocksState;
}
export interface Variable { id: string; name: string; value: number | string | boolean; shown: boolean }
export interface Project {
  format: typeof FORMAT;
  formatVersion: string;
  costumes: Costume[];
  sprites: SpriteState[];
  variables: Variable[];
}

export class ProjectError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const fail = (what: string): never => { throw new ProjectError(what); };
const str = (v: unknown, at: string): string => (typeof v === "string" ? v : fail(`${at} is not text`));
const num = (v: unknown, at: string): number => (typeof v === "number" && Number.isFinite(v) ? v : fail(`${at} is not a number`));
const bool = (v: unknown, at: string): boolean => (typeof v === "boolean" ? v : fail(`${at} is not true / false`));
const arr = (v: unknown, at: string): unknown[] => (Array.isArray(v) ? v : fail(`${at} is not a list`));
const unique = (ids: string[], at: string): void => { if (new Set(ids).size !== ids.length) fail(`${at} has two entries with the same id`); };

export function* walkBlocks(blocks: BlockState[]): Generator<BlockState> {
  const stack = [...blocks];
  while (stack.length) {
    const b = stack.pop()!;
    if (!isObj(b) || typeof b.type !== "string") throw new ProjectError("a block is broken");
    yield b;
    for (const c of [...Object.values(b.inputs ?? {}), ...(b.next ? [b.next] : [])]) {
      if (c.block) stack.push(c.block);
      if (c.shadow) stack.push(c.shadow);
    }
  }
}

/** Read a project strictly: anything this version cannot read is an error with a reason, nothing is patched up. */
export function parseProject(text: string, knownBlocks: ReadonlySet<string>): Project {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return fail("not a JSON file"); }
  if (!isObj(raw) || raw.format !== FORMAT) return fail("not a Lilina's Adventure project");
  const formatVersion = str(raw.formatVersion, "formatVersion");
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(formatVersion);
  if (!m) return fail(`formatVersion ${formatVersion} is not a version`);
  if (Number(m[1]) !== Number(FORMAT_VERSION.split(".")[0])) return fail(`file format ${formatVersion}, this app reads ${FORMAT_VERSION}`);

  const costumes = arr(raw.costumes, "costumes").map((c, i): Costume => {
    const at = `costume ${i + 1}`;
    if (!isObj(c)) return fail(`${at} is broken`);
    const png = str(c.png, `${at} png`);
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(png)) fail(`${at} is not an embedded PNG`);
    const faces = c.faces === "left" || c.faces === "right" ? c.faces : fail(`${at} faces is neither left nor right`);
    return { id: str(c.id, `${at} id`), name: str(c.name, `${at} name`), png, faces };
  });
  unique(costumes.map((c) => c.id), "costumes");
  const costumeIds = new Set(costumes.map((c) => c.id));

  const variables = arr(raw.variables, "variables").map((v, i): Variable => {
    const at = `variable ${i + 1}`;
    if (!isObj(v)) return fail(`${at} is broken`);
    const value = v.value;
    if (typeof value !== "number" && typeof value !== "string" && typeof value !== "boolean") return fail(`${at} has no value`);
    return { id: str(v.id, `${at} id`), name: str(v.name, `${at} name`), value, shown: bool(v.shown, `${at} shown`) };
  });
  unique(variables.map((v) => v.id), "variables");

  const sprites = arr(raw.sprites, "sprites").map((s, i): SpriteState => {
    const at = `sprite ${i + 1}`;
    if (!isObj(s)) return fail(`${at} is broken`);
    const own = arr(s.costumeIds, `${at} costumeIds`).map((c) => str(c, `${at} costume id`));
    const costumeId = str(s.costumeId, `${at} costumeId`);
    if (!own.length) fail(`${at} has no costumes`);
    for (const c of [...own, costumeId]) if (!costumeIds.has(c)) fail(`${at} uses a costume that is not in the file`);
    const rs = s.rotationStyle;
    const rotationStyle = rs === "left-right" || rs === "all" || rs === "none" ? rs : fail(`${at} rotationStyle is unknown`);
    if (!isObj(s.scripts)) return fail(`${at} has no scripts`);
    const blocks = arr(s.scripts.blocks, `${at} scripts`) as BlockState[];
    for (const b of walkBlocks(blocks)) if (!knownBlocks.has(b.type)) fail(`${at} uses a block this version does not know: ${b.type}`);
    const size = num(s.size, `${at} size`);
    return {
      id: str(s.id, `${at} id`), name: str(s.name, `${at} name`), costumeIds: own, costumeId,
      x: num(s.x, `${at} x`), y: num(s.y, `${at} y`), direction: num(s.direction, `${at} direction`), rotationStyle, size,
      visible: bool(s.visible, `${at} visible`), scripts: { languageVersion: num(s.scripts.languageVersion, `${at} languageVersion`), blocks },
    };
  });
  if (!sprites.length) fail("there are no sprites");
  unique(sprites.map((s) => s.id), "sprites");
  return { format: FORMAT, formatVersion, costumes, sprites, variables };
}

/** Written by a newer minor version: readable, but parts this version does not know are not kept when saving. */
export function isNewerMinor(formatVersion: string): boolean {
  return Number(formatVersion.split(".")[1]) > Number(FORMAT_VERSION.split(".")[1]);
}

/** JSON has no Infinity or NaN; blocks read the words "Infinity" and "NaN" exactly like the numbers, so those are written. */
export function writeProject(p: Project): string {
  const variables = p.variables.map((v) => (typeof v.value === "number" && !Number.isFinite(v.value) ? { ...v, value: String(v.value) } : v));
  return JSON.stringify({ ...p, format: FORMAT, formatVersion: FORMAT_VERSION, variables });
}
