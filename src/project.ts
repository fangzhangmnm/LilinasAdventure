// The project = everything a person makes here. This is also the file format (JSON), so it stands on its own:
// costumes are embedded as PNG and sounds as the audio file they came from, everything that is referred to has a GUID, and numbers are plain stage units.
// 1.1.0 (app 0.2.0) added unitsPerPixel, framesPerSecond, camera and spriteId; a 1.0 file has none of them and always
// meant 3, 30, the middle, and "every sprite". 1.1.0 also dropped `faces`: every costume is drawn looking right.
// 1.2.0 (app 0.2.2) added messages; an older file has none and gets what a new project starts with.
// 1.3.0 (app 0.2.3) added sounds, soundIds and volume; an older file has no sounds, and 100 was how loud everything was.
// 1.4.0 (app 0.2.5) added op_format (field TEMPLATE); its inputs are SLOT_ and a name from the text.
//       NUM of la_number may also be a fraction as it was typed: "7/7".
//       A la_text typed straight into data_set, op_gt, op_lt or op_equals reads the same way: it is the number 1, not words.
// 1.5.0 (app 0.2.9) added the mathematics: op_power, op_sqrt, op_root, op_abs, op_floor, op_ceil, op_negate, op_degrees, op_ge, op_le, op_ne,
//       op_choose, and op_fn1, op_fn2, op_fn3, whose field FN is the name of a function in calc.ts.
// 1.6.0 (app 0.2.10) added op_sum and op_product, whose field INDEX is the letter that counts, and op_index, that letter in use.
//       All three have extraState { index: id }; an op_index means the innermost sum or product around it with the same id.
// 1.7.0 (app 0.2.11) added op_log and op_constant, and more names for FN: cot, sec, csc; min, max, hypot of three numbers.
// 1.8.0 added custom blocks: procedures_definition with extraState { id, parts, warp }, where parts are { text } or { param: id, name, kind: "value" | "boolean" };
//       procedures_call with extraState { procedure: id of the definition } and one input per parameter, ARG_ and its id
//       (a la_text typed straight into one reads like in data_set); argument_reporter_string_number and argument_reporter_boolean with extraState { param: id }.
//       A call whose definition is not in the same sprite does nothing.
// 1.9.0 (app 0.2.19) added collisionCategories and the shapes of a costume; an older file has no shapes, so its pictures are what can be touched,
//       and gets the categories a new project starts with. Also sensing_touchingcategory, whose fields MINE and THEIRS are the id of a category, or "any".
// 1.10.0 (app 0.2.24) added sameLine: true in the extraState of a statement block: it stands to the right of the one before it, not under it;
//       when all that are in a mouth have it, to the right of the head. What runs is as ever.
//       On the first block of a stack, on a block with a mouth and right after one, it means nothing.
// 1.11.0 (app 0.2.28) added breaks: [names of inputs] in the extraState of a block with several parameters: each of these starts a new line of the block.
//       What runs is as ever. The name of an input that is not there, or has no words in front of it, means nothing. A block that has any, or with
//       such a value in it, has a line of the script to itself: sameLine on it, and on the one after it, means nothing.
// 1.12.0 (app 0.2.31) added event_waitreceived, whose field MESSAGE is the id of a message: the script goes on when that message is sent next.
// 1.13.0 (app 0.2.32) added event_broadcastself, with the input MESSAGE of event_broadcast: only the sprite or clone that sends it hears it.
// 1.14.0 (app 0.2.34) added messagesShown, whether the messages that are sent are written on the stage, like variables; an older file gets what a new project
//       starts with, true. Also event_showmessages and event_hidemessages.
// 1.15.0 (app 0.2.37) added alias: text in the extraState of a hat, but for the definition of a custom block: what the script is for, in the words
//       of whoever made it. Only for reading; what runs is as ever.
// 1.16.0 (app 0.2.39) added procedures_tailcall, with the extraState and inputs of a procedures_call and nothing under it: the custom block runs in the
//       place of the one it stands in, or of the script, which is over with that.
// 1.17.0 (app 0.2.40) added procedures_do, with extraState { parts } like those of a definition, but there may be none; the blocks are in its input DO, and
//       ARG_ and the id of a parameter is what that parameter is in there. What it has in DO runs as if it stood in its place.
// 1.18.0 (app 0.2.41) added control_interruptible, with the field MESSAGE, the id of a message, and the input DO: when that message is sent while the script is
//       anywhere in there, in custom blocks it calls too, all of that is given up and the script goes on after this block.
// 1.18.1 (app 0.2.48) added savedWith, the version of the app that wrote the file. For people to read; nothing is ever decided by it.
// 1.19.0 (app 0.2.53) added to every sprite: kind, "sprite", "scene" or "app"; parentId, the scene it is in, or null: right under the app; onStage, whether it
//       takes part. In an older file everything is a sprite under the app and on stage. A scene is a sprite that others are in, and the app the one
//       around all of it, at most one of these in a file; both have scripts, a name and sounds like any other, and a parentId of null.
//       What is in a scene that is not on stage takes no part either, and keeps its own onStage. The order of the sprites, back to front, is among those of a kind.
//       Also scene_enter, scene_leave and scene_switch, with the field TARGET: the id of a sprite or scene; in the first two also "_self_", whoever runs it, and
//       "_scene_", the scene that one is in; in the last one only a scene, or "-", none.
// 1.20.0 (app 0.2.57) gave every scene coordinates of its own: x and y of what is in it are places in that scene, and camera, on the scene, is the point of it
//       in the middle of the stage. The camera at the top of the file is that of the app, where everything is that is in no scene. In an older file a scene
//       has none and gets 0, 0. Also openingSceneId, the scene the game begins with, null when there are no scenes; an older file begins with its first one.
//       What scene_switch means is now: this scene is played instead of whichever is. In 1.19.0 it took off only the scene of the one that ran it.
// created 2026-12-25 by Claude Code
import { calcOf, runOf } from "./calc.ts";
import { type CollisionShape, type Point, type RotationStyle, isConvex } from "./geometry.ts";
import { checkProcedures } from "./procedures.ts";
import { readTemplate } from "./template.ts";
import { APP_VERSION } from "./version.ts";

export const FORMAT = "lilinas-adventure-project";
/** Format version, separate from the app version. A file with a newer major is refused. */
export const FORMAT_VERSION = "1.20.0";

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
/** Blocks with a letter that counts from FROM to TO in what is in EACH. True: added up, false: multiplied. */
export const SUMS: Readonly<Record<string, boolean>> = { op_sum: true, op_product: false };
export const INDEX_BLOCK = "op_index";
/** Which letter: the id shared by a sum and the pieces taken from it. */
export const indexOf = (b: BlockState): string | undefined => (b.extraState as { index?: string } | undefined)?.index;
export interface BlocksState { languageVersion: number; blocks: BlockState[] }

export interface Costume {
  id: string;
  name: string;
  /** data:image/png;base64,... Drawn looking right. */
  png: string;
  /** Stage units covered by one pixel of the picture at size 100. */
  unitsPerPixel: number;
  /** What can be touched, pressed and dragged: convex polygons in pixels of the picture, from its top left, y down. None: the opaque pixels are. */
  shapes: CollisionShape[];
}
export interface Sound {
  id: string;
  name: string;
  /** data:audio/...;base64,... An audio file exactly as it was brought in. */
  data: string;
}
/** A scene has sprites in it; the app is around everything. Both are sprites themselves, without a picture of their own. */
export type SpriteKind = "sprite" | "scene" | "app";
export interface SpriteState {
  id: string;
  name: string;
  kind: SpriteKind;
  /** The scene it is in; null: right under the app. */
  parentId: string | null;
  /** It takes part, as long as what it is in does. Kept until someone changes it, like a variable. */
  onStage: boolean;
  /** Of a scene, and only there: the point of it in the middle of the stage. */
  camera?: Point;
  /** This sprite's own costumes, in the order "next costume" walks through. */
  costumeIds: string[];
  costumeId: string;
  /** This sprite's own sounds; every sound belongs to one sprite. */
  soundIds: string[];
  /** 0 to 100, for the sounds it plays. */
  volume: number;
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
const RANK: Readonly<Record<SpriteKind, number>> = { sprite: 0, scene: 1, app: 2 };
/** Sprites from back to front, then the scenes, then the app: whoever is in front has the first turn, so a scene starts before those in it. */
export function addInOrder<S extends { kind: SpriteKind }>(list: S[], s: S): void {
  const i = list.findIndex((q) => RANK[q.kind] > RANK[s.kind]);
  list.splice(i < 0 ? list.length : i, 0, s);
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
/** A name for some of the collision shapes, given by whoever makes the project. It is about collisions and nothing else; no name means anything to the app. */
export interface CollisionCategory { id: string; name: string }
export const firstCategories = (): CollisionCategory[] => [{ id: crypto.randomUUID(), name: "普通" }];
/** In a block that asks about a category: whichever. */
export const ANY_CATEGORY = "any";
export const firstMessages = (): Message[] => [{ id: crypto.randomUUID(), name: "消息1" }];
export const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();
export type FramesPerSecond = 30 | 60;
export interface Project {
  format: typeof FORMAT;
  formatVersion: string;
  /** How often scripts take a turn. Speeds are written per frame, so this belongs to the project. */
  framesPerSecond: FramesPerSecond;
  /** The point in the middle of the stage, for what is right under the app. Every scene has its own. */
  camera: Point;
  /** The scene the game begins with; null: there are no scenes. */
  openingSceneId: string | null;
  costumes: Costume[];
  sounds: Sound[];
  sprites: SpriteState[];
  variables: Variable[];
  messages: Message[];
  /** Messages that were sent have readouts on the stage. */
  messagesShown: boolean;
  /** At least one. Every shape is in one of them. */
  collisionCategories: CollisionCategory[];
}

/** What a menu says when there is nothing to choose. */
export const NOTHING = "-";
/** The blocks that bring someone on stage or take them off, and what stands in their menu besides an id. */
export const STAGING: Readonly<Record<string, readonly string[]>> = { scene_enter: ["_self_", "_scene_"], scene_leave: ["_self_", "_scene_"], scene_switch: [NOTHING] };

export class ProjectError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const fail = (what: string): never => { throw new ProjectError(what); };
const str = (v: unknown, at: string): string => (typeof v === "string" ? v : fail(`${at} is not text`));
const num = (v: unknown, at: string): number => (typeof v === "number" && Number.isFinite(v) ? v : fail(`${at} is not a number`));
const bool = (v: unknown, at: string): boolean => (typeof v === "boolean" ? v : fail(`${at} is not true / false`));
const arr = (v: unknown, at: string): unknown[] => (Array.isArray(v) ? v : fail(`${at} is not a list`));
const point = (v: unknown, at: string): Point => (isObj(v) ? { x: num(v.x, `${at} x`), y: num(v.y, `${at} y`) } : fail(`${at} is broken`));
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
  if (raw.savedWith !== undefined) str(raw.savedWith, "savedWith"); // not kept: whoever saves it next writes their own

  const collisionCategories = raw.collisionCategories === undefined ? firstCategories() : arr(raw.collisionCategories, "collisionCategories").map((q, i): CollisionCategory => {
    if (!isObj(q)) return fail(`collision category ${i + 1} is broken`);
    return { id: str(q.id, `collision category ${i + 1} id`), name: str(q.name, `collision category ${i + 1} name`) };
  });
  if (!collisionCategories.length) fail("there are no collision categories");
  unique(collisionCategories.map((q) => q.id), "collision categories");
  if (new Set(collisionCategories.map((q) => q.name.toLowerCase())).size !== collisionCategories.length) fail("two collision categories have the same name");
  const isCategory = (id: unknown): boolean => collisionCategories.some((q) => q.id === id);

  const costumes = arr(raw.costumes, "costumes").map((c, i): Costume => {
    const at = `costume ${i + 1}`;
    if (!isObj(c)) return fail(`${at} is broken`);
    const png = str(c.png, `${at} png`);
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(png)) fail(`${at} is not an embedded PNG`);
    const unitsPerPixel = c.unitsPerPixel === undefined ? 3 : num(c.unitsPerPixel, `${at} unitsPerPixel`);
    if (!(unitsPerPixel > 0)) fail(`${at} unitsPerPixel is not above 0`);
    const shapes = (c.shapes === undefined ? [] : arr(c.shapes, `${at} shapes`)).map((q, j): CollisionShape => {
      const which = `${at} shape ${j + 1}`;
      if (!isObj(q)) return fail(`${which} is broken`);
      if (!isCategory(q.category)) fail(`${which} has no category that is in the file`);
      const points = arr(q.points, `${which} points`).map((r): Point => (isObj(r) ? { x: num(r.x, `${which} x`), y: num(r.y, `${which} y`) } : fail(`${which} has a broken point`)));
      if (!isConvex(points)) fail(`${which} is not a convex polygon`);
      return { category: q.category as string, points };
    });
    return { id: str(c.id, `${at} id`), name: str(c.name, `${at} name`), png, unitsPerPixel, shapes };
  });
  unique(costumes.map((c) => c.id), "costumes");
  const costumeIds = new Set(costumes.map((c) => c.id));

  const sounds = (raw.sounds === undefined ? [] : arr(raw.sounds, "sounds")).map((c, i): Sound => {
    const at = `sound ${i + 1}`;
    if (!isObj(c)) return fail(`${at} is broken`);
    const data = str(c.data, `${at} data`);
    if (!/^data:[\w.+-]+\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/.test(data)) fail(`${at} is not an embedded audio file`);
    return { id: str(c.id, `${at} id`), name: str(c.name, `${at} name`), data };
  });
  unique(sounds.map((c) => c.id), "sounds");
  const soundIds = new Set(sounds.map((c) => c.id));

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
  const messagesShown = raw.messagesShown === undefined ? true : bool(raw.messagesShown, "messagesShown");

  const sprites = arr(raw.sprites, "sprites").map((s, i): SpriteState => {
    const at = `sprite ${i + 1}`;
    if (!isObj(s)) return fail(`${at} is broken`);
    const own = arr(s.costumeIds, `${at} costumeIds`).map((c) => str(c, `${at} costume id`));
    const costumeId = str(s.costumeId, `${at} costumeId`);
    if (!own.length) fail(`${at} has no costumes`);
    for (const c of [...own, costumeId]) if (!costumeIds.has(c)) fail(`${at} uses a costume that is not in the file`);
    const heard = (s.soundIds === undefined ? [] : arr(s.soundIds, `${at} soundIds`)).map((c) => str(c, `${at} sound id`));
    if (heard.some((c) => !soundIds.has(c))) fail(`${at} has a sound that is not in the file`);
    const volume = s.volume === undefined ? 100 : num(s.volume, `${at} volume`);
    if (volume < 0 || volume > 100) fail(`${at} volume is not between 0 and 100`);
    const rs = s.rotationStyle;
    const rotationStyle = rs === "left-right" || rs === "all" || rs === "none" ? rs : fail(`${at} rotationStyle is unknown`);
    if (!isObj(s.scripts)) return fail(`${at} has no scripts`);
    const blocks = arr(s.scripts.blocks, `${at} scripts`) as BlockState[];
    for (const b of walkBlocks(blocks)) {
      if (!knownBlocks.has(b.type)) fail(`${at} uses a block this version does not know: ${b.type}`);
      if (b.type === "op_format") {
        const source = str(b.fields?.TEMPLATE, `${at} ${b.type}`);
        try { readTemplate(source); } catch (e) { fail(`${at} has ${JSON.stringify(source)}: ${(e as Error).message}`); }
      }
      const calc = calcOf(b.type);
      if (calc && !runOf(calc, b.fields?.FN)) fail(`${at} uses a function this version does not know: ${String(b.fields?.FN)}`);
      const sum = Object.hasOwn(SUMS, b.type);
      if (sum || b.type === INDEX_BLOCK) {
        if (!isObj(b.extraState) || !str(b.extraState.index, `${at} ${b.type} index`)) fail(`${at} has a ${b.type} without an index`);
        if (sum && !str(b.fields?.INDEX, `${at} ${b.type} letter`).trim()) fail(`${at} has a ${b.type} without a letter`);
      }
      if (isObj(b.extraState) && b.extraState.sameLine !== undefined && b.extraState.sameLine !== true) fail(`${at} has a ${b.type} whose sameLine is not true`);
      const alias = isObj(b.extraState) ? b.extraState.alias : undefined;
      if (alias !== undefined && !(typeof alias === "string" && alias.trim())) fail(`${at} has a ${b.type} whose alias is not text`);
      const breaks = isObj(b.extraState) ? b.extraState.breaks : undefined;
      if (breaks !== undefined && !(Array.isArray(breaks) && breaks.length && breaks.every((q) => typeof q === "string") && new Set(breaks).size === breaks.length)) fail(`${at} has a ${b.type} whose breaks are not names of inputs`);
      const message = b.fields?.MESSAGE;
      if (message !== undefined && !messages.some((q) => q.id === message)) fail(`${at} uses a message that is not in the file`);
      if (b.type === "sensing_touchingcategory") for (const f of ["MINE", "THEIRS"]) if (b.fields?.[f] !== ANY_CATEGORY && !isCategory(b.fields?.[f])) fail(`${at} uses a collision category that is not in the file`);
      const sound = b.fields?.SOUND;
      if (sound !== undefined && sound !== NOTHING && !soundIds.has(sound as string)) fail(`${at} uses a sound that is not in the file`);
    }
    try { checkProcedures([...walkBlocks(blocks)]); } catch (e) { fail(`${at}: ${(e as Error).message}`); }
    const size = num(s.size, `${at} size`);
    const kind = s.kind === undefined ? "sprite" : s.kind;
    if (kind !== "sprite" && kind !== "scene" && kind !== "app") return fail(`${at} is of a kind this version does not know`);
    const parentId = s.parentId === undefined || s.parentId === null ? null : str(s.parentId, `${at} parentId`);
    if (kind !== "sprite" && parentId !== null) fail(`${at} is a ${kind} inside another, which this version does not know`);
    const onStage = s.onStage === undefined ? true : bool(s.onStage, `${at} onStage`);
    if (kind === "app" && !onStage) fail("the app is not on stage");
    return {
      id: str(s.id, `${at} id`), name: str(s.name, `${at} name`), kind, parentId, onStage, ...(kind === "scene" ? { camera: s.camera === undefined ? { x: 0, y: 0 } : point(s.camera, `${at} camera`) } : {}), costumeIds: own, costumeId, soundIds: heard, volume,
      x: num(s.x, `${at} x`), y: num(s.y, `${at} y`), direction: num(s.direction, `${at} direction`), rotationStyle, size,
      visible: bool(s.visible, `${at} visible`), scripts: { languageVersion: num(s.scripts.languageVersion, `${at} languageVersion`), blocks },
    };
  });
  if (!sprites.length) fail("there are no sprites");
  unique(sprites.map((s) => s.id), "sprites");
  if (sprites.filter((s) => s.kind === "app").length > 1) fail("there are two apps");
  const scenes = sprites.filter((s) => s.kind === "scene");
  const openingSceneId = raw.openingSceneId === undefined ? scenes[0]?.id ?? null : raw.openingSceneId === null ? null : str(raw.openingSceneId, "openingSceneId");
  if (openingSceneId === null ? scenes.length : !scenes.some((s) => s.id === openingSceneId)) fail("the scene the game begins with is not in the file");
  for (const s of sprites) {
    if (s.parentId !== null && !sprites.some((q) => q.id === s.parentId && q.kind === "scene")) fail(`${s.name} is in a scene that is not in the file`);
    for (const b of walkBlocks(s.scripts.blocks)) {
      if (!Object.hasOwn(STAGING, b.type)) continue;
      const target = b.fields?.TARGET;
      if (!STAGING[b.type]!.includes(target as string) && !sprites.some((q) => q.id === target && (b.type === "scene_switch" ? q.kind === "scene" : q.kind !== "app"))) fail(`${s.name} has a ${b.type} for someone who is not in the file`);
    }
  }
  unique(sprites.flatMap((s) => s.soundIds), "the sprites' sounds");
  for (const v of variables) if (v.spriteId !== null && !sprites.some((s) => s.id === v.spriteId)) fail(`variable ${v.name} belongs to a sprite that is not in the file`);
  for (const s of sprites) {
    const names = variables.filter((v) => v.spriteId === null || v.spriteId === s.id).map((v) => v.name);
    if (new Set(names).size !== names.length) fail(`${s.name} has two variables with the same name`);
  }
  const fps = raw.framesPerSecond === undefined ? 30 : raw.framesPerSecond;
  const framesPerSecond: FramesPerSecond = fps === 30 || fps === 60 ? fps : fail("framesPerSecond is neither 30 nor 60");
  const camera = raw.camera === undefined ? { x: 0, y: 0 } : point(raw.camera, "camera");
  return { format: FORMAT, formatVersion, framesPerSecond, camera, openingSceneId, costumes, sounds, sprites, variables, messages, messagesShown, collisionCategories };
}

/** Written by a newer minor version: readable, but parts this version does not know are not kept when saving. */
export function isNewerMinor(formatVersion: string): boolean {
  return Number(formatVersion.split(".")[1]) > Number(FORMAT_VERSION.split(".")[1]);
}

/** JSON has no Infinity or NaN; blocks read the words "Infinity" and "NaN" exactly like the numbers, so those are written. */
export function writeProject(p: Project): string {
  const variables = p.variables.map((v) => (typeof v.value === "number" && !Number.isFinite(v.value) ? { ...v, value: String(v.value) } : v));
  return JSON.stringify({ ...p, format: FORMAT, formatVersion: FORMAT_VERSION, savedWith: APP_VERSION, variables });
}
