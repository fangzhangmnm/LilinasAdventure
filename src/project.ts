// The project = everything a person makes here. This is also the file format (JSON), so it stands on its own:
// costumes are embedded as PNG, everything that is referred to has a GUID, and numbers are plain stage units.
// 1.1.0 (app 0.2.0) added unitsPerPixel, framesPerSecond, camera and spriteId; a 1.0 file has none of them and always
// meant 3, 30, the middle, and "every sprite". 1.1.0 also dropped `faces`: every costume is drawn looking right.
// 1.2.0 (app 0.2.2) added messages; an older file has none and gets what a new project starts with.
// created 2026-12-25 by Claude Code
import type { Point, RotationStyle } from "./geometry.ts";

export const FORMAT = "lilinas-adventure-project";
/** Format version, separate from the app version. A file with a newer major is refused. */
export const FORMAT_VERSION = "1.2.0";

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
  /** data:image/png;base64,... Drawn looking right. */
  png: string;
  /** Stage units covered by one pixel of the picture at size 100. */
  unitsPerPixel: number;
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
  /** Percent of the size the costume gives itself. */
  size: number;
  visible: boolean;
  scripts: BlocksState;
}
export interface Variable {
  id: string;
  name: string;
  value: number | string | boolean;
  shown: boolean;
  /** The one sprite it belongs to (each clone then has a value of its own), or null: shared by every sprite. */
  spriteId: string | null;
}
/** Something one script can broadcast and others can start on. Names are unique, whatever the case. */
export interface Message { id: string; name: string }
export const firstMessages = (): Message[] => [{ id: crypto.randomUUID(), name: "消息1" }];
export const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();
export type FramesPerSecond = 30 | 60;
export interface Project {
  format: typeof FORMAT;
  formatVersion: string;
  /** How often scripts take a turn. Speeds are written per frame, so this belongs to the project. */
  framesPerSecond: FramesPerSecond;
  /** The point of the world in the middle of the stage. */
  camera: Point;
  costumes: Costume[];
  sprites: SpriteState[];
  variables: Variable[];
  messages: Message[];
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
    const unitsPerPixel = c.unitsPerPixel === undefined ? 3 : num(c.unitsPerPixel, `${at} unitsPerPixel`);
    if (!(unitsPerPixel > 0)) fail(`${at} unitsPerPixel is not above 0`);
    return { id: str(c.id, `${at} id`), name: str(c.name, `${at} name`), png, unitsPerPixel };
  });
  unique(costumes.map((c) => c.id), "costumes");
  const costumeIds = new Set(costumes.map((c) => c.id));

  const variables = arr(raw.variables, "variables").map((v, i): Variable => {
    const at = `variable ${i + 1}`;
    if (!isObj(v)) return fail(`${at} is broken`);
    const value = v.value;
    if (typeof value !== "number" && typeof value !== "string" && typeof value !== "boolean") return fail(`${at} has no value`);
    return { id: str(v.id, `${at} id`), name: str(v.name, `${at} name`), value, shown: bool(v.shown, `${at} shown`), spriteId: v.spriteId === undefined || v.spriteId === null ? null : str(v.spriteId, `${at} spriteId`) };
  });
  unique(variables.map((v) => v.id), "variables");

  const messages = raw.messages === undefined ? firstMessages() : arr(raw.messages, "messages").map((q, i): Message => {
    if (!isObj(q)) return fail(`message ${i + 1} is broken`);
    return { id: str(q.id, `message ${i + 1} id`), name: str(q.name, `message ${i + 1} name`) };
  });
  unique(messages.map((q) => q.id), "messages");
  if (new Set(messages.map((q) => q.name.toLowerCase())).size !== messages.length) fail("two messages have the same name");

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
    for (const b of walkBlocks(blocks)) {
      if (!knownBlocks.has(b.type)) fail(`${at} uses a block this version does not know: ${b.type}`);
      const message = b.fields?.MESSAGE;
      if (message !== undefined && !messages.some((q) => q.id === message)) fail(`${at} uses a message that is not in the file`);
    }
    const size = num(s.size, `${at} size`);
    return {
      id: str(s.id, `${at} id`), name: str(s.name, `${at} name`), costumeIds: own, costumeId,
      x: num(s.x, `${at} x`), y: num(s.y, `${at} y`), direction: num(s.direction, `${at} direction`), rotationStyle, size,
      visible: bool(s.visible, `${at} visible`), scripts: { languageVersion: num(s.scripts.languageVersion, `${at} languageVersion`), blocks },
    };
  });
  if (!sprites.length) fail("there are no sprites");
  unique(sprites.map((s) => s.id), "sprites");
  for (const v of variables) if (v.spriteId !== null && !sprites.some((s) => s.id === v.spriteId)) fail(`variable ${v.name} belongs to a sprite that is not in the file`);
  for (const s of sprites) {
    const names = variables.filter((v) => v.spriteId === null || v.spriteId === s.id).map((v) => v.name);
    if (new Set(names).size !== names.length) fail(`${s.name} has two variables with the same name`);
  }
  const fps = raw.framesPerSecond === undefined ? 30 : raw.framesPerSecond;
  const framesPerSecond: FramesPerSecond = fps === 30 || fps === 60 ? fps : fail("framesPerSecond is neither 30 nor 60");
  const cam = raw.camera === undefined ? { x: 0, y: 0 } : raw.camera;
  if (!isObj(cam)) return fail("camera is broken");
  const camera = { x: num(cam.x, "camera x"), y: num(cam.y, "camera y") };
  return { format: FORMAT, formatVersion, framesPerSecond, camera, costumes, sprites, variables, messages };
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
