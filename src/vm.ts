// The interpreter. No DOM, Blockly or audio — the host calls tick() once per frame, framesPerSecond
// times a second, and hands in something that can play a sound.
// Scripts are looked up block by block while they run, so editing a script changes what is already running.
// Rules (as in Scratch unless noted): every loop goes round once per tick; the flag, clicks and messages restart a script,
// a key press does not restart one that is still running; the sprite in front starts first; what a script starts
// (a message, a clone) still runs in the same tick; the flag does not reset positions.
// "When I come on stage" runs for the flag, being called on, and being made. Each hat declares its own locals.
// Clones share scripts and copy the original's members. The arguments go to the hat. A script can copy them to members.
// Sounds: a sprite and its clones share one player for each sound, so starting it again, or from another clone, cuts it off;
// volume and effects belong to the one who plays; "until done" ends with the clone, a started sound plays on.
// Not in Scratch: a sound played with a pitch of its own has a player for each pitch, so that several can be heard at once. Looping one that loops already lets it go on.
// Looks and speech, not all in Scratch: colours, being see-through and emphases are only for the eye. Everyone says things in a way of their own: in a bubble, in the box at the
// bottom of the screen, or on the page that covers it, where lines stay until a new page. In the last two one is heard without being shown. An emphasis of a scene is one of the whole
// picture. None of this is in the file: it is as at first again when everything stops, or when the scene is over.
// Not as in Scratch: no limit on clones, no fence around the stage, a camera (the edge is the edge of what it sees),
// and a key or press shorter than a frame still counts for one frame.
// Custom blocks: a call waits for the blocks under the definition; "stop this script" inside goes back to the call; a call
// without a definition does nothing.
// Time, not as in Scratch: only a block that says so waits. A loop says itself what every round of it takes: so many frames, so many beats, or nothing; what was waited for inside a round is a part of it.
// Nothing else takes a frame: no call, no volume, no "wait 0 seconds". Beats: beat.ts. A frame that does not come to its end is never passed over: tick() lets go of it halfway and goes on with it when it is called again.
// "Wait for a message" is not in Scratch: only one sent after the waiting began counts, whoever sends it. Nor is "broadcast to
// myself": only the one that sends it hears it, not its clones nor what it was cloned from. A script that had its turn
// before the sender goes on in the next frame, one after it in the same.
// Scenes, not in Scratch: every sprite is in a scene, and takes part, "in play", when it is on stage and its scene is too. Out of play its
// scripts are over, nothing starts them, and it is not drawn, touched or pressed; its values stay, and so does being on stage or not. Coming on stage starts
// the scripts under its flag, and those of everyone on stage in it; whoever is there already begins again. A scene that goes off is over: the clones born
// in it are gone and its sounds stop. A clone is born in the scene of the one that made it, and on stage, wherever its original is:
// at the place of the one that made it, not of its original as in Scratch, or as far from there, or at the coordinates, as the block says.
// Every scene has coordinates and a camera of its own. x and y only mean something together with the scene: what is in one never touches what is in
// another, does not go to it and does not turn to it. The pointer, the edge and a random place are those of one's own camera. A camera stays where it is
// while its scene is off. The app is in no scene and has none of this: blocks about places, looks, cameras and clones do nothing in its scripts, and say so.
// The flag of a scene has that one played instead of whichever is, and so does "switch"; the app goes on. The flag of the app is the game from the start:
// everything stops, the app begins, and the opening scene is played.
// Constants: one number for a sprite and all its clones, kept in variables like a shared one. Nothing in a script changes them.
// Variables: "set", "change", "show" and "hide" take the variable as a block that names it, in their input CELL (Scratch has a menu there).
// The block in there is not asked for its value. With nothing in the socket they do nothing, and say so.
// By hand: valueIn() and setValueIn() read and write what one sprite or clone has, that one alone. Clones are counted as they are made, so that the editor can
// say which one it looks at; scripts cannot ask for that number.
// Sprites as values: "me" is the very one that runs the script, and stays that one whatever it is called and wherever it goes. Who is on the stage is held by it, and one more time by every variable and every parameter it is in
// (holders.ts), those of others that are off the stage too. One that left the stage does nothing any more and is not touched; whoever has it can still read it, as it was then. It is over when the last one lets go: the variable is
// given something else, the call comes to its end or is cut off. What the page is told holds nothing.
// Lists: a value like any other, so "set A to B" gives A a list of its own, and so does handing one to a custom block. Adding, replacing and taking out are done to a variable. Until two that have the same one part, there is
// only one of it here, with a count of who has it: a list that only its variable has is changed where it is, however long it is, and one that somebody else has as well is copied first. A list holds the sprites in it, one
// time for each place they are at, as long as somebody has the list. A loop that goes through one has it until the loop is over, as it was when it began.
// Blocks that remember (timed.ts): each keeps what it knows for itself, in every sprite and clone separately, and it is gone when everything stops or that one leaves
// the stage. A step goes over all the time since the one before, however many frames that is; asked again within a frame it says the same and takes no step.
// Scopes that are drawn on by hand (plot.ts): each sprite and clone has rows of its own on each of them. A script adds one when it comes to the button of a scope, with what is in the sockets of the button
// right then; by hand it is what is in those of the scope. The green flag clears them, stopping leaves them. Nothing in a script reads them.
// Big models (ai-talk.ts): each sprite says for answers and for pictures which one it asks, as it says how it talks; a clone begins with that of its original, and it is gone when everything stops. Only the script that asks waits.
// What is asked goes by what was said then. Nobody waits for it any more when the script is over; what comes is thrown away.
// A micro:bit (microbit.ts): the hats are those of Scratch: they begin when something comes to be so, not while it stays so. Not as in Scratch: showing a picture takes no time, for only what says so does; only
// letters are waited for. Without one connected everything about it is no, or 0, and that is said. What it shows stays when everything stops.
// created 2026-12-25 by Claude Code
import { DATE_PARTS, dateText, inZone, validInstant } from "./datetime.ts";
import { type Calc, calcOf, fnOf, inputsOf, mod, runOf, wholeOf } from "./calc.ts";
import { ciphers, compute, decode64, encode64, GameRandom } from "./information.ts";
import { roundsOf, sha256 } from "./sha256.ts";
import { gradients } from "./learning.ts";
import { type AiCall, type AiUse, AI_USE, type Asking } from "./ai-talk.ts";
import type { Diagnostic } from "./diagnostics.ts";
import { atan2, cos, sin } from "./exact-math/exact.ts";
import {
  type Bounds, type Camera, type CostumeMask, type Point, type Pose, type RotationStyle, type Size, STILL, USUAL_STAGE,
  type Ray, bounds, fromScreen, hit, overlaps, rayHit, seenBy, toScreen, touchesEdge, view, wrapDirection,
} from "./geometry.ts";
import { ANY_CATEGORY, AT, type Anchor, birthIds, ON_STAGE, BIRTH_VALUE, BREAK, type BlockState, CELL, CONSTANT_BLOCK, GIVE, MET, messageLocal, type Message, type Instance, type Project, FILL, FILLED, FOR, FOREACH, FROM, IF_ITEM, IF_KEY, IF_POSITION, IF_ROLE, isBinding, INDEX_AT, NO_PACE, habitOf, MOST_PLACES, RANDOM_TABLE, RAY, READ, RESHAPE, SEQUENCE, SIZE, STRIDE, SUMS, TABLE, TABULATE, TO, WITH, axesOf, inOrder, indicesOf, placeNamed, placesOfShape, shapeOfTable, takesIndices, type Sound, type SpriteKind, type SpriteState, type Variable, addInOrder, indexOf, isCellBlock, needsScene, sameName, SCOPE, CASE, CASE_DO, ELSE, SWITCH, type Branches, isBranching, SUBS, WHERE, linesOf } from "./project.ts";
import { EMPHASES, type Emphasis, type Look, PLAIN, within } from "./looks.ts";
import { type Keyword, PICK, isKey, keywordOf, keywordsOf, wordFor } from "./keywords.ts";
import { type Asked, TOGETHER, hasNaN, isWhole, joined, manyOf, ranged, reshaped, withHabits } from "./many.ts";
import { Sideways, Uneven, Unequal, derivativeOf, integralOf, rootOf } from "./calculus.ts";
import { fromBase, isApprox } from "./numeric.ts";
import { ASK, CHOOSE, FUNCTION_TABLE, type Outs, OFFSET, OFFSET_XY, RAYCAST, SEVERAL, outsOf } from "./outputs.ts";
import type { PadState } from "./pad.ts";
import { ASKED, HUSH, LONGEST_TONE, MICROBIT_HATS, type Direction, type Microbit, NO_LEDS, ledsIn, ledsMessage, soundMessage, textMessage, toneMessage } from "./microbit.ts";
import { PLOTTED, PLOT_CLEAR, PLOT_STEP, Plot, isButton, plotOf } from "./plot.ts";
import { ACTION, ARG, CALL, CALL_ACTION, CAN, DEFINITION, DO, MOUTH, type CommandCondition, type Param, type Procedure, RECEIVE, RETURN, TAIL_CALL, TELL, TRUTH, WHICH, WHO, byOrder, callOutputOf, callSiteOf, calledBy, checkedRow, commandOptions, fieldsOf, givesOf, hasCallRow, isCallOutput, isDeclaration, isKeyword, isParamBlock, isUse, paramOf, paramsOf, readDo, readProcedure, readsNumber, receiverProblem, titleOf, usualOf, withsOf } from "./procedures.ts";
import { T } from "./strings.ts";
import { fill, readTemplate } from "./template.ts";
import { Beat, TEMPI, USUAL_TEMPO } from "./beat.ts";
import { type Go, type Out, type Parameter, STOPWATCH, SYSTEMS, TIMED, TIMED_BLOCK, isSystem, isTimed, normal } from "./timed.ts";
import { Holders } from "./holders.ts";
import { CallValues, ValueHolds } from "./value-holds.ts";
import { type Cell, type CellReader, VariableCells } from "./variable-cells.ts";
import { belongs } from "./holds.ts";
import { newId } from "./ids.ts";
import { type Scalar, ShapeError, at as elementAt, flat, fromFlat, full, isComplex, generated, replaced, scattered, shapeOf, stack, tabulate } from "./tensor/index.ts";
import { LONGEST_SIDE, dotsOf, maskOf, pictureSize, pictured, pixelsOf, seeThrough } from "./table-picture.ts";
import { type DictValue, type Key, atKey, isDict, isKey as isDictKey } from "./dictionary.ts";
import { isCollection, keyText, type Actor, type Comparison, type ListValue, type Many, type Kind, type PictureValue, type Value, classify, compare, glance, hasAxes, isAction, isActor, isEqual, isList, isMany, isPicture, readComplex, readFraction, readAnswer, readNumber, readTyped, sizeText, textOf, countText, findText, replaceText } from "./values.ts";

/** A held key starts its scripts again after this many seconds, like a keyboard repeating. */
const KEY_REPEAT_DELAY = 0.4;
function randomBetween(a: number, b: number, u: number): number {
  return Number.isFinite(b - a) ? a + u * (b - a) : (1 - u) * a + u * b;
}
/** How long (s) the readout of a message stays lit after it was sent: a frame is too short to be seen. */
const MESSAGE_LIT = 0.3;
/** How long (ms) a frame is worked on before it is let go of halfway, and how many rounds and calls go by between two looks at the clock. */
const PATIENCE = 1000, LOOKS = 16;
/** So many calls inside calls are a block that never stops calling itself. The script ends there, before the memory does. */
const MAX_CALLS = 100_000;
/** Of a camera, in percent. */
export const MIN_ZOOM = 1, MAX_ZOOM = 10000;
export const MIN_SIZE = 5;
/** Far enough to fill the stage with a table of 2 × 2, whose places are one unit at size 100. */
export const MAX_SIZE = 100000;

/** Fixed words in menus. Everything else in a menu is an id. */
export const MENU = { edge: "_edge_", mouse: "_mouse_", random: "_random_", any: "any", anyone: "any", self: "_self_", scene: "_scene_", none: "_none_", newMessage: "_new_", newCategory: "_newcategory_", otherZone: "_otherzone_" } as const;

/** How a sound is played: volume 0 to 100, pitch in tenths of a semitone, pan from -100 (left) to 100 (right). */
export interface Tone { volume: number; pitch: number; pan: number }
/** One sound being played. */
export interface Voice {
  /** Played to its end, or stopped. */
  readonly done: boolean;
  set: (tone: Tone) => void;
  stop: () => void;
}
export interface Speaker {
  /** From the beginning; null when this device cannot play that sound. */
  play: (soundId: string, tone: Tone, loop?: boolean) => Voice | null;
  /** Whatever gamepads can, shake that much, 0 to 1, for so many seconds; 0 stops it. */
  rumble?: (strength: number, seconds: number) => void;
}
/** Sockets that grow out of what is written on a block are called this and then their name. */
export const SLOT = "SLOT_";
export const slotName = (slot: string): string => (slot.startsWith("#") ? T.namelessSlot(slot.slice(1)) : slot);

/** What to call a socket of this block: a keyword by its name, any other by where it is. They stand in the file as they do on the block. */
const slotOf = (n: Node, name: string): string => { const k = keywordOf(n.type, name); return k ? T.keywords[wordFor(name, k)]! : T.nthSlot(Object.keys(n.inputs).indexOf(name) + 1); };
/** What is meant where the file says nothing of a keyword. Undefined: it is none, or is empty by default. */
const unsaid = (k: Keyword | undefined): Value | undefined => (k && ("picks" in k ? k.picks[0] : "number" in k ? k.number : undefined));

/** What a block about a micro:bit asks for: Microbit.on. */
const askedOf = (n: Node): string => { const [what, field] = ASKED[n.type]!; return `${what}:${String(n.fields[field])}`; };

const NO_SPEAKER: Speaker = { play: () => null };
const MAX_PITCH = 360; // three octaves
/** The note at which a sound is heard as it was made: middle C, as MIDI counts them. The built-in instruments are tuned to it. */
export const MIDDLE_C = 60;
/** Lines closer together than this (beats) are closer than frames are anyway. */
const LEAST_BEATS = 1 / 64;
const MAX_PAN = 100;
/** Gamepads take no more at once. In seconds. */
const MAX_RUMBLE = 5;

/** Where things are said. */
export type Way = "bubble" | "box" | "page";
/** How one says things: where, with which costume as a portrait, in which colours. */
export interface Speech { way: Way; portrait: string | null; ink: string; paper: string }
const FIRST_SPEECH: Readonly<Speech> = { way: "bubble", portrait: null, ink: "#2b2f3a", paper: "#ffffff" };
/** Which big model one asks. null: that was not said. */
type Whom = Readonly<Record<AiUse, { address: string; model: string } | null>>;
const NO_AI: Whom = { answer: null, draw: null };
/** A line on a page. `who`: the id of the sprite; `speech`: as it was when that was said. */
/** `reply`: it is what the player answered, and `who` is nobody. */
export interface Line { who: string; text: string; thought: boolean; speech: Speech; reply?: true }
/** What the player is asked. `n`: no other has that one. `items`: one of these is picked; null: the answer is typed, and `draft` is what there is of it. */
export interface Question { n: number; who: VmSprite; text: string; speech: Speech; items: readonly string[] | null; draft: string; answer?: string | number }
/** Where something is from where it stands. */
interface Apart { distance: number; direction: number; dx: number; dy: number }
/** A ray that was cast: from where, to where it met something or ended, and where it would have ended. */
export interface Cast { by: VmSprite; from: Point; to: Point; end: Point; reach: number; hit: boolean; actor?: Actor }
/** How long (s) one is still to be seen when its block casts no other. */
const RAY_LIT = 0.3;
/** Of one block in one frame, so many are kept to be drawn: a loop can cast any number. */
const MOST_RAYS = 1000;
/** A ray has to end somewhere. In units. */
const LONGEST_RAY = 1e6;
/** There is never room for more on a page. */
const MOST_LINES = 100;
/** All that were ever asked, in whatever game: an answer that comes late is for none of them. */
let questions = 0;

interface Place { input: string; at: readonly number[] }
interface Node {
  type: string;
  fields: Record<string, unknown>;
  inputs: Record<string, string>;
  next: string | null;
  /** Of a sum or product and the letters that belong to it. */
  index: string | undefined;
  /** A call inside another branch cannot supply this piece, even if that branch ran. */
  outsideCall?: true;
  /** Of a call or an action: the custom block. Of a piece of a parameter: the parameter. Of a button of a scope: the scope. */
  ref: string;
  condition?: CommandCondition;
  /** Previous block in the stack, or the enclosing block at the start of a mouth. */
  previous?: string;
  /** Of a "do": what it knows by name. */
  locals: readonly Param[];
  /** Of an if or a switch: the ids of its cases, in order. Of a formula: of its lines. */
  cases: readonly string[];
  /** Parameters actually read below this hat. */
  birth?: Set<string>;
  /** Of a table of numbers: how long its axes are. */
  shape: readonly number[];
  /** Of a table: the places that something was put into, in the order of the places. */
  places: readonly Place[];
  /** Of a table that is worked out: the ids of its axes. */
  axes: readonly string[];
  /** Of a block that is about one place: how many indices it has. Of a call of an action: how many values it hands over. */
  indices: number;
  /** Of a block that gives several things: the ids of those, by name. */
  outs: Outs;
}
/** A custom block and the hat it is defined under. */
interface Defined extends Procedure { topId: string }
/** `scopes`: the block of each, by the id its buttons know it by. */
export interface Program { birth: Set<string>; nodes: Map<string, Node>; tops: string[]; procedures: Map<string, Defined>; receivers: Map<string, Defined | null>; scopes: Map<string, string> }

const NO_LOCALS: readonly Param[] = [], NO_CASES: readonly string[] = [], NO_AXES: readonly number[] = [], NO_PLACES: readonly Place[] = [];
const placesOf = (b: BlockState): readonly Place[] => { const shape = shapeOfTable(b); return Object.keys(b.inputs ?? {}).flatMap((input) => { const at = placeNamed(input, shape); return at ? [{ input, at }] : []; }).sort((a, z) => inOrder(a.at, z.at)); };
/** Blockly's nested tree -> a map by block id. A real block in a socket hides the shadow behind it. */
export function flatten(blocks: BlockState[]): Program {
  const nodes = new Map<string, Node>(), scopes = new Map<string, string>();
  // A call may precede its definition. A command may be implemented entirely in other sprites.
  const procedures = new Map<string, Defined>(), receivers = new Map<string, Defined | null>();
  const definitions = blocks.map((b) => {
    if (!isDeclaration(b.type)) return;
    const p = { ...readProcedure(b), topId: "" };
    if (b.type === RECEIVE) receivers.set(p.id, receivers.has(p.id) ? null : p);
    else procedures.set(p.id, p);
    return p;
  });
  // A spawn, call or lookup with no wire must not keep a departed sprite alive while its maker waits.
  // Only a read further down the same script counts, including in a nested input.
  const birth = new Set<string>();
  const pending = new Map<string, () => void>(), sites: string[] = [];
  const rows = new Map<string, Record<string, string>>();
  let made = 0;
  const add = (b: BlockState, previous?: string): string => {
    let first = "";
    const start = sites.length;
    let prev: Node | null = null;
    for (let cur: BlockState | undefined = b; cur; cur = cur.next?.block ?? cur.next?.shadow) {
      const id = cur.id ?? `?${made++}`;
      const node: Node = { type: cur.type, fields: cur.fields ?? {}, inputs: {}, next: null, index: indexOf(cur), ref: isUse(cur.type) ? calledBy(cur) : isButton(cur.type) ? plotOf(cur)! : paramOf(cur), locals: cur.type === DO ? paramsOf({ parts: readDo(cur) }) : NO_LOCALS, cases: isBranching(cur.type) ? (cur.extraState as Branches | undefined)?.cases ?? NO_CASES : cur.type === SUBS ? linesOf(cur) : NO_CASES, shape: cur.type === TABLE ? shapeOfTable(cur) : NO_AXES, places: cur.type === TABLE ? placesOf(cur) : NO_PLACES, axes: axesOf(cur), indices: takesIndices(cur.type) ? indicesOf(cur) : cur.type === CALL_ACTION ? givesOf(cur) : 0, outs: outsOf(cur) };
      if (previous) node.previous = previous;
      previous = id;
      if (cur.type === TELL) node.condition = commandOptions(cur).condition;
      nodes.set(id, node);
      if (cur.type === "op_index" && node.index) {
        const wire = pending.get(node.index);
        if (wire) wire();
        else if (isCallOutput(node.index)) {
          const pair = callOutputOf(cur), row = pair && rows.get(pair[0]);
          if (pair && row) row[pair[1]] = node.index;
          else node.outsideCall = true;
        }
      }
      if (cur.type === SCOPE) scopes.set(plotOf(cur)!, id);
      if (prev) prev.next = id; else first = id;
      prev = node;
      // Only a piece in the success arm can keep this item alive across a wait.
      const item = isBinding(cur.type) ? node.index : undefined;
      if (item) node.index = undefined;
      for (const [name, c] of Object.entries(cur.inputs ?? {})) {
        const child = c.block ?? c.shadow;
        if (item && name === "DO") pending.set(item, () => { node.index = item; });
        if (child) node.inputs[name] = add(child, id);
        if (item && name === "DO") pending.delete(item);
      }
      for (const key of birthIds(cur)) {
        birth.add(key);
        pending.set(key, () => (node.birth ??= new Set()).add(key));
      }
      const initial = node.outs;
      if (initial.actor && cur.type !== RAYCAST) {
        node.outs = {};
        pending.set(initial.actor, () => { node.outs = initial; });
      } else if (hasCallRow(cur.type)) {
        const site = callSiteOf(cur) ?? id;
        sites.push(site);
        rows.set(site, node.outs = Object.create(null));
      }
    }
    while (sites.length > start) rows.delete(sites.pop()!);
    return first;
  };
  const tops = blocks.map((b, i) => {
    const top = add(b), p = definitions[i];
    if (p) p.topId = top;
    pending.clear();
    return top;
  });
  return { birth, nodes, tops, procedures, receivers, scopes };
}

/** Moving a wait above a completed step could run that step twice. Compare the path
    back to the hat only on edits, leaving changes to the rest of the body live. */
function samePath(before: Program | undefined, after: Program, id: string): boolean {
  for (let left = after.nodes.size; left; left--) {
    const old = before?.nodes.get(id), now = after.nodes.get(id);
    if (!old || !now || old.type !== now.type || old.previous !== now.previous) return false;
    if (!old.previous) return true;
    id = old.previous;
  }
  return false;
}

/** Names and order may change while the call is suspended. */
function sameFields(a: readonly Param[], b: readonly Param[]): boolean {
  return a.length === b.length && a.every((q) => b.some((r) => q.param === r.param && q.kind === r.kind));
}

export function toNumber(v: Value): number {
  const n = readNumber(v);
  return n === null || Number.isNaN(n) ? 0 : n;
}
/** How many there are from one to the other, with both ends: 0 to 0.3 by 0.1 has 0.3 in it. */
const stepsIn = (from: number, to: number, step: number): number => { const far = (to - from) / step; return far < 0 ? 0 : Math.floor(far + 1e-9 * Math.max(1, far)) + 1; };
const short = (words: string): string => (words.length > 20 ? `${words.slice(0, 20)}…` : words);
const clamp = (n: number, least: number, most: number): number => Math.min(most, Math.max(least, n));
export function toBool(v: Value): boolean {
  const { kind, value } = classify(v);
  switch (kind) {
    case "boolean": return value;
    case "number": return value !== 0 && !Number.isNaN(value);
    case "text": return value !== "" && value !== "0" && value.toLowerCase() !== "false";
    default: return false;
  }
}
/** What was typed into a slot that takes numbers and words alike; null when a block stands there. */
function typed(program: Program, id: string): Value | null {
  const n = program.nodes.get(id);
  return n?.type === "la_text" || n?.type === BIRTH_VALUE ? readTyped(String(n.fields.TEXT ?? "")) : null;
}

export interface VmSprite extends Pose, Tone {
  /** The sprite it is, or was cloned from. */
  id: string;
  /** Its own id, which no other has, no clone and no original: Actor.actor. */
  actor: string;
  kind: SpriteKind;
  clone: boolean;
  persistent?: boolean;
  /** The scene a sprite is in; null: this is a scene, or the app. */
  parent: VmSprite | null;
  /** Of a scene: how it is seen. */
  camera?: Camera;
  /** What x and y are a place in. */
  goesWith: Anchor;
  /** Its own state; whether it takes part is inPlay(). */
  onStage: boolean;
  /** Values of the variables that belong to this sprite alone. */
  own: Map<string, Value>;
  /** What its blocks that remember know, by the id of the block: what they are, the frame of the last step, what it gave, and what they go on from. */
  memory: Map<string, { fn: string; frame: number; out: Out; now: readonly number[] }>;
  /** How many times each message has reached it, by id: for its scripts that wait for the next one. */
  heard: Map<string, number>;
  costumeIds: string[];
  costumeId: string;
  /** The picture it wears instead of that costume. Not in the file: another costume, or the end of everything, takes it off. */
  painted: PictureValue | null;
  soundIds: string[];
  visible: boolean;
  /** What it says right now. On a page only what is waited for; the lines are in pageOf(). */
  bubble: string | null;
  /** That is not said but thought. */
  thinks: boolean;
  /** Which of all things said that was: the latest is in front. */
  spoke: number;
  speech: Speech;
  look: Look;
  ai: Whom;
  emphasis: { how: Emphasis; from: number; frames: number } | null;
  /** What its bubble says when a press on that is waited for. */
  bursts?: string | null;
  /** 0: was here before this tick. 1: made in this tick. 2: made in this tick by one that was, and waits for the next. */
  young: 0 | 1 | 2;
  /** Of a clone: the how-manieth it is of all that were made since everything last stopped, from 1. Only for telling them apart by eye. */
  born?: number;
}

const reference = (s: VmSprite): Actor => ({ actor: s.actor, of: s.id });

/** What a script says when it lets go: nothing = until the next frame; "return" = done here;
    "call" = something was put on top, run that and come back; a call = a custom block that takes the place of this one, run that;
    "late" = until somebody wants to go on with this frame;
    "sent" = a message went out, which may be what a mouth around this block is given up for. */
type Script = Generator<void | "call" | Call | "sent" | "late" | "return", void, void>;
/** A failed lookup or missing call result has no value. Skip the statement that tried to read it. */
const NO_ANSWER = Symbol("no answer");
/** A script, a custom block that is being called, or the mouth of a block that can be interrupted: that is a level of its own, so that it can be given up
    together with everything above it, the way an exception unwinds a stack. */
interface Call {
  /** Whose blocks, private variables and "me" this level uses. */
  readonly sprite: VmSprite;
  run: Script;
  program: () => Program | undefined;
  /** Parameters, locals, indices, outputs and anything this call is waiting with. */
  values: CallValues;
  /** The custom block; nothing goes by it, it says where a script is. */
  procedure: string | null;
  /** The declaration on entry and where a complete answer goes. A mouth shares these with its call. */
  answer?: { expected: Defined; destination?: { values: CallValues; outs: Outs } };
  /** A waiting command keeps the chosen instance, the original hat and its caller, even across a tail jump. */
  command?: { caller: VmSprite; block: string; hat: Defined };
  /** Statement suspended in this frame, including inside a private helper. */
  cursor?: string;
  /** Of a mouth: the message it is given up for, and how many of those had been heard when it began. It belongs to the script or custom block below it. */
  until: { message: string; heard: number } | null;
  /** How many loops of this script or custom block the block that is running is in. */
  loops: number;
}
interface Thread {
  /** The hat belongs to this instance throughout, even while calling someone else. */
  readonly owner: VmSprite;
  /** The instance at the top of the stack. */
  readonly sprite: VmSprite;
  /** A departure during this generator's own turn must wait for it to yield before unwinding. */
  executing: boolean;
  unwind?: Call;
  topId: string;
  /** Where the blocks running right now are. */
  program: () => Program | undefined;
  /** Started from the palette: not tied to a script on the workspace. */
  loose: boolean;
  /** The script itself, and the calls it is inside of, innermost last. */
  calls: Call[];
  /** Those of the calls that can be interrupted, in the same order. */
  mouths: Call[];
  /** On the way out of the innermost loop. */
  breaking: boolean;
  /** The beat it waited for last, which hardly ever comes right on a frame, and the frame it came in. */
  due: number;
  dueIn: number;
  dead: boolean;
}

/** `until`: started by "play until done". */
/** `pitch`: on top of that of the one who plays. */
interface Playing { key: string; sound: string; by: string; source: string; scene: string | undefined; voice: Voice; until: boolean; loop: boolean; pitch: number; frame: number }

export class Vm {
  /** Sprites and their clones, bottom layer first; then the scenes, then the app. */
  readonly sprites: VmSprite[] = [];
  /** These, and those that left and are still in a variable or a parameter. */
  private readonly holders = new Holders<VmSprite>((s) => { for (const v of s.own.values()) this.ownership.release(v); this.onEnd(s); });
  private readonly ownership = new ValueHolds(this.holders);
  /** Nobody holds this one any more. */
  onEnd: (s: VmSprite) => void = () => {};
  /** `value` here is for shared variables and for constants; a sprite's own variables are in its `own`. */
  private readonly cells = new VariableCells(this.holders, this.ownership);
  readonly variables: ReadonlyMap<string, Variable> = this.cells.declarations;
  framesPerSecond: number;
  /** What the player sees of a scene, in units. */
  stage: Size;
  /** Where the pointer is on the stage, whatever the cameras look at. */
  readonly mouse = { x: 0, y: 0, down: false };
  /** Which sprite a camera goes with, by scene. */
  private readonly follows = new Map<VmSprite, string>();
  private readonly tapped = new Set<string>();
  private clicked = false;
  private pads: PadState = { held: new Set(), sticks: {} };
  /** Pressed since the last tick, held or not. */
  private readonly padTapped = new Set<string>();
  /** The micro:bit as it is now; null: there is none. */
  microbit: Microbit | null = null;
  /** What came to be so since the last tick, however short. */
  private readonly microbitNews = new Set<string>();
  /** The number of its sound that was asked for last; whether there may be one. It has one at a time. */
  private microbitPlays = 0;
  private microbitLoud = false;
  /** What it is told. */
  tellMicrobit: (bytes: Uint8Array) => void = () => {};
  private readonly programs = new Map<string, Program>();
  private readonly held = new Map<string, number>();
  /** In the order they take their turns. During a tick finished ones stay in it, so that a restarted script keeps its place. */
  private threads: Thread[] = [];
  /** The last playing of each sound, by sprite and sound. */
  private readonly playing = new Map<string, Playing>();
  private frame = 0;
  /** Of everything that runs: what goes by it keeps the same time. */
  private beat: Beat;
  private usual: number;
  /** When (ms) this frame was taken up, and this script; and how long (ms) that may go on. */
  private since = 0;
  private turnSince = 0;
  patience = PATIENCE;
  private looks = 0;
  private late = false;
  /** Of a frame that was let go of halfway: whose turn it is. */
  private halfway: number | null = null;
  private ticking = false;
  private readonly messages: readonly Message[];
  messagesShown: boolean;
  /** By id, in the order they were first sent since the flag: how many times, to anyone, and in which frame last. */
  private readonly sent = new Map<string, { times: number; frame: number }>();
  private readonly sounds: readonly Pick<Sound, "id" | "name">[];
  private readonly costumes: readonly { id: string; name: string }[];
  private readonly masks: ReadonlyMap<string, CostumeMask>;
  private readonly draws: GameRandom;
  private readonly privateKeys = new Map<string, CryptoKey>();
  private readonly speaker: Speaker;
  /** Something went wrong in a block; it went on with 0 or "not a number", as Scratch does, or did nothing. `who`: the sprite, `where`: the block.
      Told every time it happens: what was told before is not kept here. */
  onDiagnostic: (d: Diagnostic) => void = () => {};
  /** A switch can start the new scene's scripts before the page sees another frame. */
  onSceneSwitch: () => void = () => {};
  /** At the end of every frame, before what was pressed in it is forgotten. */
  onTick: () => void = () => {};
  /** A costume as a picture by itself; null: there is no such costume. The costumes are not here. */
  pictureOf: (costumeId: string) => PictureValue | null = () => null;
  /** To a big model. Without anybody to take it there the network counts as shut. */
  ask: (call: AiCall) => Asking = () => ({ answer: { wrong: "shut", says: "" }, stop() {} });
  /** What scripts are waiting for from there. */
  private readonly asking = new Map<Thread, Asking>();
  /** The names visible to the running block. An editor read is outside all calls. */
  private args?: CallValues;
  /** Seconds since 1970-01-01 00:00 UTC, independent of frames and the slow frame guard. */
  unixSeconds: () => number = () => Date.now() / 1000;
  /** Milliseconds; only for how long a frame is worked on. */
  clock: () => number = () => performance.now();
  /** The sums and products being worked out right now, innermost last, and how far each has counted. */
  private readonly counting: { index: string | undefined; k: Value }[] = [];
  /** Clones made since everything last stopped. */
  private made = 0;
  /** How many things were said. */
  private said = 0;
  /** By who cast them and in which block: those of the last frame it cast any in. Only to be seen. */
  private readonly rays = new Map<VmSprite, Map<string, { frame: number; list: Cast[] }>>();
  /** By whose they are and which scope: what was drawn on it by hand. */
  private plots = new WeakMap<VmSprite, Map<string, Plot>>();
  /** What scripts ask the player, in the order in which they came to it. `open`: it was said; only the first one is. */
  private readonly questions = new Map<Thread, Question & { open: boolean }>();
  /** By scene: what stands on its page, the latest last. */
  private readonly pages = new Map<VmSprite, Line[]>();

  /** `p.messages`, `p.sounds`, `p.costumes` and `masks` are read as they are at the time; the app adds to them. */
  constructor(p: Pick<Project, "sprites" | "variables" | "messages" | "messagesShown" | "framesPerSecond"> & Partial<Pick<Project, "instances" | "stage" | "beatsPerMinute">> & { sounds: readonly Pick<Sound, "id" | "name">[]; costumes?: readonly { id: string; name: string }[] }, masks: ReadonlyMap<string, CostumeMask>, random: () => number = Math.random, speaker = NO_SPEAKER) {
    this.masks = masks;
    this.messages = p.messages;
    this.messagesShown = p.messagesShown;
    this.sounds = p.sounds;
    this.costumes = p.costumes ?? [];
    this.draws = new GameRandom(random);
    this.speaker = speaker;
    this.framesPerSecond = p.framesPerSecond;
    this.beat = new Beat(this.usual = p.beatsPerMinute ?? USUAL_TEMPO);
    this.stage = p.stage ?? USUAL_STAGE;
    // what others are in comes first
    for (const holds of [true, false]) for (const s of p.sprites) if (holds === (s.kind === "scene" || s.kind === "app")) this.addSprite(s);
    const placed = (p.instances ?? []).map(q => [this.placeInstance(q), q] as const);
    for (const v of p.variables) this.setVariable({ ...v });
    for (const [s,q] of placed) this.restoreMembers(s,q);
  }

  /** Beats in a minute as the project has it: so it is until a script says otherwise, and again when everything stops. */
  get beatsPerMinute(): number { return this.usual; }
  set beatsPerMinute(to: number) { if (to !== this.usual) this.usual = this.beat.tempo = to; }

  // ---- from the editor -------------------------------------------------------------------------------

  /** A running receiver may survive a rename or reorder, never a change of identity or kind. */
  checkMessages(next: readonly Message[]): void {
    const signature = (m: Message) => JSON.stringify((m.params ?? []).map(q => [q.param, q.kind]).sort());
    const now = new Map(next.map(m => [m.id, signature(m)]));
    const changed = new Set(this.messages.filter(m => now.get(m.id) !== signature(m)).map(m => m.id));
    if (changed.size) for (const t of this.threads) {
      const hat = t.calls[0]?.program()?.nodes.get(t.topId);
      if (hat?.type === "event_received" && changed.has(String(hat.fields.MESSAGE))) this.end(t);
    }
  }

  setScripts(spriteId: string, blocks: BlockState[]): void {
    const before = this.programs.get(spriteId), program = flatten(blocks);
    this.programs.set(spriteId, program);
    // Keep an in-flight call through a rename or reorder. Never resume it under a different hat
    // or strand the caller behind a wait that has been removed.
    for (const t of this.threads) {
      if (t.dead || t.unwind) continue;
      if (!t.loose && t.owner.id === spriteId) {
        const hat = before?.nodes.get(t.topId), to = program.nodes.get(t.topId);
        if (hat?.type === "event_received" && (to?.type !== hat.type || to.fields.MESSAGE !== hat.fields.MESSAGE || to.next !== hat.next)) { this.end(t); continue; }
      }
      const cut = this.interruptedCommand(t, spriteId, before, program);
      if (!cut) continue;
      if (t.executing) t.unwind = cut;
      else this.leaveThrough(t, cut);
    }
  }

  private interruptedCommand(t: Thread, spriteId: string, before: Program | undefined, program: Program): Call | undefined {
    let active: Call | undefined;
    for (const c of t.calls) {
      if (c.command && !c.until) {
        active = c;
        const { hat, caller, block } = c.command;
        if (caller.id === spriteId && !t.loose) {
          const site = program.nodes.get(block);
          if (site?.type !== TELL || site.ref !== hat.id) return c;
        }
        if (c.sprite.id === spriteId) {
          const p = program.receivers.get(hat.id);
          if (!p || p.topId !== hat.topId || !sameFields(paramsOf(hat), paramsOf(p)) || !sameFields(hat.outputs ?? [], p.outputs ?? [])) return c;
        }
      }
      if (active && c.sprite.id === spriteId && c.cursor && !samePath(before, program, c.cursor)) return active;
    }
    return undefined;
  }

  addSprite(s: SpriteState): void {
    const one: VmSprite = {
      id: s.id, actor: s.id, kind: s.kind, parent: s.parentId === null ? null : this.sprite(s.parentId), onStage: s.onStage, ...(s.camera ? { camera: { ...s.camera } } : {}), clone: false, own: new Map(), memory: new Map(), heard: new Map(), costumeIds: s.costumeIds, costumeId: s.costumeId, soundIds: s.soundIds, x: s.x, y: s.y, direction: s.direction,
      size: s.size, rotationStyle: s.rotationStyle, goesWith: s.goesWith ?? "scene", visible: s.visible, bubble: null, thinks: false, spoke: 0, speech: { ...FIRST_SPEECH }, look: { ...PLAIN }, ai: NO_AI, painted: null, emphasis: null, young: 0, volume: s.volume, pitch: 0, pan: 0,
    };
    addInOrder(this.sprites, one);
    this.holders.add(one.actor, one);
    this.setScripts(s.id, s.scripts.blocks);
  }
  private placeInstance(q: Instance): VmSprite {
    const { own, parentId, born, ...state } = q;
    const of = this.sprite(q.id);
    const s = this.copyActor(of, this.sprite(parentId), q.actor, true);
    Object.assign(s, state, { goesWith: q.goesWith ?? "scene" });
    return s;
  }
  private restoreMembers(s: VmSprite, q: Instance): void {
    for (const [key, value] of Object.entries(q.own)) {
      const v = this.variables.get(key);
      if (v && v.spriteId === s.id && !v.constant) this.setValueIn(s, v, value);
    }
  }
  /** Placing and undo do not fire a birth hat. Editing an existing copy preserves its running scripts. */
  editInstance(actor: string, state: Instance | null): void {
    const s = this.holders.get(actor);
    if (!s && state) { this.restoreMembers(this.placeInstance(state),state); return; }
    if (!s?.persistent) return;
    if (!state) { this.remove(s); return; }
    if (s.onStage && !state.onStage) this.takeOff(s);
    s.onStage = state.onStage;
    this.place(s,state.x,state.y);
    if (s.costumeId !== state.costumeId) this.wear(s,state.costumeId);
  }
  instances(map: (v: Value) => Value = v => v): Instance[] {
    return this.sprites.filter(s => s.persistent).sort((a,b) => a.born! - b.born!).map(s => ({
      id:s.id, actor:s.actor, parentId:s.parent!.id, born:s.born!, onStage:s.onStage, x:s.x, y:s.y, direction:s.direction,
      size:s.size, visible:s.visible, rotationStyle:s.rotationStyle, volume:s.volume, costumeId:s.costumeId,
      ...(s.goesWith === "screen" ? { goesWith:"screen" as const } : {}),
      own:Object.fromEntries([...s.own].map(([id,v]) => [id,map(v)]))
    }));
  }
  removeSprite(id: string): void {
    for (const s of this.sprites.filter((q) => q.id === id || q.parent?.id === id && q.clone)) this.remove(s);
    for (const p of this.playing.values()) if (p.source === id) p.voice.stop();
    this.programs.delete(id);
    this.unfollow(id);
    for (const v of [...this.variables.values()]) if (v.spriteId === id) this.dropVariable(v.id);
  }
  setVariable(v: Variable): void { this.cells.declare(v); }
  dropVariable(id: string): void { this.cells.drop(id); }
  /** For saving: poses and values as they are now. */
  state(): Pick<Project,"messagesShown" | "variables" | "instances"> {
    return { instances: this.instances(), messagesShown: this.messagesShown, variables: [...this.variables.values()].map((v) => ({ ...v, value: this.valueOf(v) })) };
  }
  /** The messages sent since the flag, for their readouts. `lit`: sent a moment ago. */
  sentMessages(): { name: string; times: number; lit: boolean }[] {
    return [...this.sent].map(([id, s]) => ({ name: this.messages.find((m) => m.id === id)?.name ?? id, times: s.times, lit: this.frame - s.frame < MESSAGE_LIT * this.framesPerSecond }));
  }
  /** What a readout shows: a sprite's own variable is read from the sprite itself, not from its clones. */
  valueOf(v: Variable): Value { return this.cells.original(v); }
  /** What this one has for it: a clone has its own of what belongs to its sprite. Scripts read the same way. */
  valueIn(s: VmSprite, v: Variable): Value { return this.cells.at(v.id, s)?.value ?? 0; }
  /** For handing a live read to another expression. No access to the variable table or to assignment. */
  captureCell(s: VmSprite, id: string): CellReader | undefined { return this.cells.capture(id, s); }
  /** By hand, for this one alone: the sprite it was cloned from and the other clones keep what they have. A constant is one for all of them. */
  setValueIn(s: VmSprite | undefined, v: Variable, value: Value): void {
    const cell = this.cells.at(v.id, s);
    if (cell) this.cells.assign(cell, this.ownership.known(value));
  }

  // ---- sprites as values: who is held ------------------------------------------------------------------

  /** Whom it is about, on the stage or not. */
  whoIs(v: Actor): VmSprite | undefined { return v.lost ? undefined : this.holders.get(v.actor); }
  /** The script does not go on, wherever it is. It may be the one that runs right now: its JavaScript is left as it stands. */
  private end(t: Thread): void { t.dead = true; this.asking.get(t)?.stop(); this.asking.delete(t); this.questions.delete(t); for (const c of t.calls) c.values.close(); }
  /** The owner takes its script with it. A departing guest ends only its call and everything inside. */
  private stopFor(gone: (s: VmSprite) => boolean): void {
    for (const t of this.threads) {
      if (t.dead) continue;
      if (gone(t.owner)) { this.end(t); continue; }
      const from = t.calls.find((c) => c === t.unwind || gone(c.sprite));
      if (!from) continue;
      if (t.executing) t.unwind = from;
      else this.leaveThrough(t, from);
    }
  }
  /** The stage has nothing to do with these any more. */
  private dismiss(gone: ReadonlySet<VmSprite>): void {
    this.sprites.splice(0, this.sprites.length, ...this.sprites.filter((s) => !gone.has(s)));
    for (const s of gone) {
      this.holders.end(s.actor);
      this.rays.delete(s);
      this.plots.delete(s);
      s.memory.clear(); s.own.clear(); s.heard.clear(); this.plain(s);
    }
    this.stopFor((s) => gone.has(s));
    if (!this.ticking) this.threads = this.threads.filter((t) => !t.dead);
  }
  /** Still there. A temporary clone goes on exit, never on stop. */
  has(s: VmSprite): boolean { return this.sprites.includes(s); }

  /** The sprite itself, never a clone. */
  sprite(id: string): VmSprite {
    const s = this.original(id);
    if (!s) throw new Error(`no sprite ${id}`);
    return s;
  }
  private original(id: unknown): VmSprite | undefined { return this.sprites.find((q) => q.id === id && !q.clone); }
  wear(s: VmSprite, costumeId: string): void { s.costumeId = costumeId; s.painted = null; }
  mask(s: VmSprite): CostumeMask {
    if (s.painted) return maskOf(s.painted);
    const m = this.masks.get(s.costumeId);
    if (!m) throw new Error(`no costume ${s.costumeId}`);
    return m;
  }
  boundsOf(s: VmSprite): Bounds { return bounds(s, this.mask(s)); }

  /** On stage, and in nothing that is not. */
  inPlay(s: VmSprite): boolean { return s.onStage && (s.parent === null || s.parent.onStage); }
  private present(sprites: readonly VmSprite[]): VmSprite[] { return sprites.filter((s) => this.inPlay(s)); }
  /** The scene this is in, or is; null: it is the app. */
  private sceneOf(s: VmSprite): VmSprite | null { return s.kind === "scene" ? s : s.parent; }

  /** The camera that shows this one: its scene's. The app has none, and is nowhere to be seen. */
  cameraOf(s: VmSprite): Camera {
    const camera = this.sceneOf(s)?.camera;
    if (!camera) throw new Error(`no camera shows ${s.id}`);
    return camera;
  }
  /** The one it is seen through itself: nothing moves what goes with the screen. */
  cameraFor(s: VmSprite): Camera { return s.goesWith === "screen" ? STILL : this.cameraOf(s); }
  /** How it is seen on the screen, and how it would stand in its scene to be seen like that. */
  onScreen(s: VmSprite): Pose { return seenBy(this.cameraFor(s), STILL, s); }
  inScene(s: VmSprite): Pose { return seenBy(this.cameraFor(s), this.cameraOf(s), s); }
  /** Where `o` is, as `s`, of the same scene, counts places: where it is seen. */
  private placeFor(s: VmSprite, o: VmSprite): Point {
    return s.goesWith === o.goesWith ? o : fromScreen(this.cameraFor(s), toScreen(this.cameraFor(o), o));
  }
  private goWith(s: VmSprite, id: string, to: Anchor): void {
    if (s.kind !== "sprite") { this.warn(s, id, "scene", T.warnSceneStays); return; }
    if (to === s.goesWith) return;
    const { x, y, size, tilt } = to === "screen" ? this.onScreen(s) : this.inScene(s);
    s.goesWith = to; s.x = x; s.y = y;
    this.resize(s, size);
    if (s.rotationStyle === "all") this.face(s, s.direction + tilt!); // the others are never seen turned by their direction, and stand upright where they are now
    if (to === "screen" && !s.clone && this.follows.get(s.parent!) === s.id) { this.unfollow(s.id); this.warn(s, id, "camera", T.warnFollowsScreen); }
  }
  /** From back to front: those that go with the screen are in front of all the others. */
  inOrder(): VmSprite[] { return [...this.sprites.filter((s) => s.goesWith === "scene"), ...this.sprites.filter((s) => s.goesWith === "screen")]; }
  private together(a: VmSprite, b: VmSprite): boolean { return this.sceneOf(a) === this.sceneOf(b); }
  /** No camera goes with this one any more. */
  private unfollow(id: string): void { for (const [scene, who] of this.follows) if (who === id) this.follows.delete(scene); }

  /** Topmost visible sprite that is seen at this place of the scene, by the same rule as touching the pointer. Later sprites are drawn on top.
      A place is only one within one scene: `among` picks out those that are in it. */
  spriteAt(x: number, y: number, among: (s: VmSprite) => boolean = (s) => this.inPlay(s)): VmSprite | null {
    return this.topmost((s) => { return s.goesWith === "scene" ? { x, y } : toScreen(this.cameraOf(s), { x, y }); }, among);
  }
  /** The one the pointer is on in the game, each seen through its own camera. */
  spriteUnderPointer(): VmSprite | null { return this.topmost((s) => this.pointerOf(s), (s) => this.inPlay(s)); }
  private topmost(at: (s: VmSprite) => Point, among: (s: VmSprite) => boolean): VmSprite | null {
    for (const s of this.inOrder().reverse()) {
      if (!s.visible || s.kind === "app" || !among(s)) continue;
      const p = at(s);
      if (hit(s, this.mask(s), p.x, p.y)) return s;
    }
    return null;
  }
  /** Not a place (1 / 0 and the like): stay. */
  place(s: Point, x: number, y: number): void { if (Number.isFinite(x) && Number.isFinite(y)) { s.x = x; s.y = y; } }
  /** Where the pointer is for this one. */
  pointerOf(s: VmSprite): Point { return fromScreen(this.cameraFor(s), this.mouse); }
  private lookAt(s: VmSprite, x: number, y: number): void { if (x !== s.x || y !== s.y) this.face(s, 90 - (atan2(y - s.y, x - s.x) * 180) / Math.PI); }
  private face(s: VmSprite, direction: number): void { if (Number.isFinite(direction)) s.direction = wrapDirection(direction); }

  // ---- starting and stopping -------------------------------------------------------------------------

  get running(): boolean { return this.threads.length > 0; }
  runningTops(spriteId: string): Set<string> {
    return new Set(this.threads.filter((t) => t.owner.id === spriteId && !t.loose).map((t) => t.topId));
  }

  /** Restoring a declaration never depends on delivery of a broadcast. */
  private resetTemporary(scene: VmSprite | null): void {
    for (const v of this.variables.values()) {
      if (v.initial === undefined) continue;
      if (v.spriteId === null) {
        if (!scene) this.setValueIn(undefined,v,v.initial);
      } else for (const s of this.sprites) {
        if (s.id === v.spriteId && this.sceneOf(s) === scene) this.setValueIn(s,v,v.initial);
      }
    }
  }

  /** The game from the start: the app begins, and the opening scene is played. A sprite that is not on stage stays off, and no value changes by itself.
      With the id of a scene: that one is played instead of whichever is, and the app goes on as it was. */
  greenFlag(sceneId: string | null = null): void {
    this.playInput();
    if (sceneId !== null) { this.bringOn(this.sprite(sceneId)); return; }
    this.plots = new WeakMap();
    this.sent.clear();
    this.stopAll();
    for (const scene of this.sprites.filter((s) => s.kind === "scene" && s.onStage)) this.takeOff(scene);
    const opening = this.sprites.find((s) => s.kind === "scene"); // the first one
    this.resetTemporary(null);
    if (opening) this.resetTemporary(opening);
    for (const s of this.sprites) if (s.kind === "scene") s.onStage = s === opening;
    this.startHats([ON_STAGE], this.present(this.sprites), true);
  }
  /** The order of the project after its cards changed places. Clones stay behind the one they were made of. */
  sort(ids: readonly string[]): void { this.sprites.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); }
  /** By hand: a card in the editor. */
  comeOn(id: string): void { this.bringOn(this.sprite(id)); }
  goOff(id: string): void { this.takeOff(this.sprite(id)); }
  /** Into another scene. What it was doing stops; whether it is on stage, where it is and its values stay.
      Its clones stay in the scene they were born in. */
  moveTo(id: string, sceneId: string): void {
    const s = this.sprite(id), was = s.onStage;
    this.takeOff(s);
    s.onStage = was;
    const to = this.sprite(sceneId);
    if (to !== s.parent) this.unfollow(id); // the camera stays behind with its scene
    s.parent = to;
  }
  /** This scene, and no other. It comes on before the others go off, so that there is no frame without any. */
  private playOnly(scene: VmSprite): void {
    this.onSceneSwitch();
    this.bringOn(scene);
    for (const s of this.sprites.filter((q) => q.kind === "scene" && q !== scene && q.onStage)) this.takeOff(s);
  }
  private bringOn(s: VmSprite): void {
    this.takeOff(s);
    s.onStage = true;
    this.startHats([ON_STAGE], this.present(s.kind === "scene" ? this.sprites.filter((q) => this.sceneOf(q) === s) : [s]), true);
  }
  /** One sprite only leaves; a scene is over, with all that began in it. */
  private takeOff(s: VmSprite): void {
    s.onStage = false;
    const scene = s.kind === "scene", over = (q: VmSprite): boolean => (scene ? this.sceneOf(q) === s : q === s);
    // finished ones keep their place until the end of the tick
    if (scene) this.dismiss(new Set(this.sprites.filter((q) => q.clone && !q.persistent && over(q))));
    this.stopFor(over);
    if (!this.ticking) this.threads = this.threads.filter((t) => !t.dead);
    for (const p of this.playing.values()) if ((scene && p.scene === s.id) || (p.by === s.actor && (scene || p.until))) { p.voice.stop(); this.playing.delete(p.key); }
    for (const q of this.sprites) if (over(q)) { q.bubble = q.emphasis = null; q.memory.clear(); if (scene) this.plain(q); }
    if (!scene) return;
    this.resetTemporary(s);
    this.pages.delete(s);
    this.follows.delete(s);

  }
  /** Without what scripts gave it that is not in the file. */
  private plain(s: VmSprite): void {
    s.bubble = s.emphasis = null; s.pitch = s.pan = 0;
    s.speech = { ...FIRST_SPEECH }; s.look = { ...PLAIN }; s.painted = null; s.ai = NO_AI;
  }
  /** Everything stops, sounds too; identities and positions stay; effects are cleared; the cameras stay where they are. */
  stopAll(): void {
    for (const t of this.threads) this.end(t);
    this.threads = [];
    this.follows.clear();
    this.rays.clear();
    for (const s of this.sprites) { const paint = s.painted; this.plain(s); s.painted = paint; s.memory.clear(); }
    this.pages.clear();
    this.beat = new Beat(this.usual);
    if (this.halfway !== null) { this.halfway = null; this.ticking = this.late = false; }
    this.hush();
    this.speaker.rumble?.(0, 0);

  }
  /** Only an explicit author stop closes input. A quiet scheduler is not an editor state. */
  private playingInput = true;
  redStop(): void {
    this.playingInput = false;
    this.releaseKeys(); this.mouseUp(true);
    this.padTapped.clear(); this.microbitNews.clear();
    this.stopAll();
  }
  playInput(): void { this.playingInput = true; }
  keyDown(key: string): void {
    if (!this.playingInput) return;
    if (this.held.has(key)) return;
    this.held.set(key, 0);
    this.tapped.add(key);
    this.fireKey(key);
  }
  keyUp(key: string): void { this.held.delete(key); }
  releaseKeys(): void { this.held.clear(); this.tapped.clear(); }
  mouseDown(): void { if (!this.playingInput) return; this.mouse.down = true; this.clicked = true; }
  mouseUp(cancel = false): void { this.mouse.down = false; if (cancel) this.clicked = false; }
  waitsForPress(s: VmSprite): boolean { return s.bubble !== null && s.bursts === s.bubble; }
  /** A press on what it says. Whether that was waited for; when it was not, the press is for what is behind it. */
  clickBubble(s: VmSprite): boolean {
    if (!this.waitsForPress(s)) return false;
    s.bubble = s.bursts = null;
    return true;
  }
  /** What the player has to answer right now. */
  get question(): Question | undefined { const q = this.first; return q?.open ? q : undefined; }
  private get first(): (Question & { open: boolean }) | undefined { return this.questions.values().next().value; }
  /** What is typed so far. */
  draft(n: number, text: string): void { const q = this.question; if (q?.n === n && !q.items) q.draft = text; }
  /** What was typed, or the how-manieth was picked. Too late is nothing. */
  reply(n: number, answer: string | number): void { const q = this.question; if (q?.n === n && typeof answer === (q.items ? "number" : "string")) q.answer ??= answer; }
  clickSprite(s: VmSprite, button = "left"): void {
    if (!this.playingInput || !this.has(s)) return;
    this.startHats(["event_click", "event_clickbutton"], this.present([s]), true, (n) => (n.type === "event_click" ? button === "left" : n.fields.BUTTON === button));
  }
  /** What the gamepads say now. */
  padIs(now: PadState): void {
    const fresh = [...now.held].filter((b) => !this.pads.held.has(b));
    this.pads = now;
    if (!this.playingInput) return;
    for (const b of fresh) { this.padTapped.add(b); this.startHats(["event_pad"], this.present(this.sprites), false, (n) => n.fields.BUTTON === b || n.fields.BUTTON === MENU.any); }
  }

  /** How the micro:bit is now. */
  microbitIs(now: Microbit | null): void {
    const was = this.microbit, fresh = [...now?.on ?? []].filter((q) => !was?.on.has(q));
    this.microbit = now;
    if (!this.playingInput) return;
    for (const q of fresh) { this.microbitNews.add(q); this.startHats(MICROBIT_HATS, this.present(this.sprites), false, (n) => askedOf(n) === q); }
  }
  /** Before anything that is about it. */
  private microbitFor(s: VmSprite, id: string): Microbit | null {
    if (!this.microbit) this.warn(s, id, "microbit", T.warnNoMicrobit);
    return this.microbit;
  }
  /** Before anything about its microphone or its speaker. */
  private microbitSound(s: VmSprite, id: string): NonNullable<Microbit["sound"]> | null {
    const it = this.microbitFor(s, id);
    if (it && !it.sound) this.warn(s, id, "microbit sound", T.warnMicrobitSound);
    return it?.sound ?? null;
  }
  /** A number for the next of its sounds, other than that of the one before and of the one it says it has played. */
  private nextMicrobitSound(): number {
    const after = (q: number): number => q % 255 + 1, next = after(this.microbitPlays);
    return this.microbitPlays = next === this.microbit?.sound?.played ? after(next) : next;
  }
  private hushMicrobit(): void { if (this.microbitLoud) { this.microbitLoud = false; this.nextMicrobitSound(); this.tellMicrobit(HUSH); } }

  /** A copy with its own pose and values, one layer below, at a place in the scene of the one that makes it. Only the on-stage scripts get the arguments. */
  private copyActor(of: VmSprite, parent: VmSprite | null, actor: string, persistent: boolean): VmSprite {
    const c: VmSprite = { ...of, actor, persistent, clone: true, bubble: null, speech: { ...of.speech }, look: { ...of.look }, emphasis: null, parent, onStage: true, own: new Map(of.own), memory: new Map(), heard: new Map(), young: 0, born: ++this.made };
    this.sprites.splice(this.sprites.indexOf(of), 0, c);
    this.holders.add(c.actor, c);
    for (const v of c.own.values()) this.ownership.hold(v);
    return c;
  }
  private clone(of: VmSprite, by: VmSprite, x: number, y: number, given: ReadonlyMap<string, Value>, persistent = false): Actor {
    const c = this.copyActor(of, this.sceneOf(by), newId(), persistent);
    c.x = x; c.y = y; c.young = by.young ? 2 : 1;
    this.startHats([ON_STAGE], [c], true, undefined, given);
    return reference(c);
  }
  private remove(s: VmSprite): void {
    if (!this.has(s)) return;
    this.dismiss(new Set([s]));
    for (const p of this.playing.values()) if (p.by === s.actor && (p.until || p.loop)) { p.voice.stop(); this.playing.delete(p.key); }
  }

  /** Double-tapping a stack in the editor: start it, or stop it if it is running. */
  toggleStack(spriteId: string, topId: string): void {
    const old = this.threads.filter((t) => t.owner.id === spriteId && !t.loose && t.topId === topId);
    if (old.length) { for (const t of old) this.end(t); if (!this.ticking) this.threads = this.threads.filter((t) => !t.dead); return; }
    this.threads.push(this.thread(this.sprite(spriteId), topId, () => this.programs.get(spriteId), false));
  }
  /** Double-tapping a block in the palette: run that one block. */
  runLoose(spriteId: string, block: BlockState): void {
    const program = flatten([block]);
    this.threads.push(this.thread(this.sprite(spriteId), program.tops[0]!, () => program, true));
  }
  /** Probes have no surrounding statement to skip. Send no result back to the editor. */
  private probe(s: VmSprite, program: Program, child: string): Value | null {
    this.args = undefined;
    try { return this.value(s, program, child); }
    catch (error) { if (error !== NO_ANSWER) throw error; return null; }
  }
  /** What a reporter block says right now, in the sprite itself or in the one of its clones that is asked. */
  report(spriteId: string, block: BlockState, asked: VmSprite = this.sprite(spriteId)): Value | null {
    const program = flatten([block]);
    return this.probe(asked, program, program.tops[0]!);
  }

  /** Trying a value in the editor must not start or reset the script's clocks, even inside another expression. */
  preview(s: VmSprite, block: BlockState): Value | null {
    const kept = s.memory;
    s.memory = new Map(kept);
    try { return this.report(s.id, block, s); } finally { s.memory = kept; }
  }

  /** What is in a socket of a block in the scripts of this one right now; null when it is empty. */
  readSocket(s: VmSprite, blockId: string, name: string): Value | null {
    const program = this.programs.get(s.id), child = program?.nodes.get(blockId)?.inputs[name];
    if (!program || !child) return null;
    return this.probe(s, program, child);
  }

  /** What this one has on that scope; undefined: nothing was ever drawn, or not since the flag. */
  plotIn(s: VmSprite, plot: string): Plot | undefined { return this.plots.get(s)?.get(plot); }
  /** By hand, on the scope itself. */
  pressPlot(s: VmSprite, plot: string, what: "step" | "clear"): void {
    const id = this.programs.get(s.id)?.scopes.get(plot);
    if (id !== undefined) { if (what === "clear") this.wipe(s, plot); else this.plot(s, id, plot, (name) => this.readSocket(s, id, name)); }
  }
  /** Another one, also when there was nothing on it: whoever looks hears of it. */
  private wipe(s: VmSprite, plot: string): Plot {
    const own = this.plots.get(s) ?? new Map<string, Plot>(), fresh = new Plot();
    this.plots.set(s, own.set(plot, fresh));
    return fresh;
  }
  /** One row. Each socket is asked once, null: there is nothing in it. Without anything that goes to the right it is the how-manieth it is, from 0. */
  private plot(s: VmSprite, id: string, plot: string, ask: (name: string) => Value | null): void {
    const given = PLOTTED.map(ask);
    if (given.slice(1).every((v) => v === null)) { this.warn(s, id, "plot", T.warnPlotNothing); return; }
    const on = this.plotIn(s, plot) ?? this.wipe(s, plot);
    on.add(given.map((v, i) => {
      if (v === null) return i ? NaN : on.count;
      const x = typeof v === "boolean" ? Number(v) : readNumber(v);
      if (x === null) this.notNumber(s, id, T.scope.sockets[i]!, v);
      return x ?? NaN;
    }));
  }

  private fireKey(key: string): void {
    this.startHats(["event_key"], this.present(this.sprites), false, (n) => n.fields.KEY === key || n.fields.KEY === MENU.any);
  }
  /** Starts every script under a hat like these, and returns them. One that is still going starts over in its old place. */
  private startHats(types: readonly string[], sprites: readonly VmSprite[], restart: boolean, match: (n: Node) => boolean = () => true, born?: ReadonlyMap<string, Value>): Thread[] {
    const place = new Map<VmSprite, Map<string, number>>();
    // a clone was just born: nothing of it can be there yet
    if (!born || types.includes("event_received")) this.threads.forEach((t, i) => {
      if (t.loose) return;
      const tops = place.get(t.owner);
      if (tops) tops.set(t.topId, i); else place.set(t.owner, new Map([[t.topId, i]]));
    });
    const started: Thread[] = [];
    for (let k = sprites.length - 1; k >= 0; k--) {
      const s = sprites[k]!, program = this.programs.get(s.id);
      if (!program) continue;
      for (const top of program.tops) {
        const n = program.nodes.get(top);
        if (!n || !types.includes(n.type) || !match(n)) continue;
        const i = place.get(s)?.get(top), old = i === undefined ? undefined : this.threads[i];
        if (old && !old.dead && !restart) continue;
        const t = this.thread(s, top, () => this.programs.get(s.id), false, born);
        if (old) { this.end(old); this.threads[i!] = t; } else this.threads.push(t);
        started.push(t);
      }
    }
    return started;
  }
  private thread(sprite: VmSprite, topId: string, program: () => Program | undefined, loose: boolean, born?: ReadonlyMap<string, Value>): Thread {
    const t: Thread = {
      owner: sprite, topId, loose, calls: [], mouths: [], executing: false, breaking: false, due: 0, dueIn: -1, dead: false,
      get sprite() { return this.calls[this.calls.length - 1]!.sprite; },
      program: () => t.calls[t.calls.length - 1]?.program(),
    };
    const values = new CallValues(this.ownership), keys = program()?.nodes.get(topId)?.birth;
    // Hold at scheduling time, including when the caller replaces the source before the hat gets a turn.
    if (born && program()?.nodes.get(topId)?.type === "event_received") values.bind([...born].map(([key, value]) => [messageLocal(key), value] as const));
    if (keys) values.bind([...keys].map((key) => [key, born?.get(key) ?? 0] as const));
    t.calls.push({ sprite, run: this.stack(t, topId), program, values, procedure: null, until: null, loops: 0 });
    return t;
  }
  /** One frame of one script. The calls are a list and not generators inside generators, so that depth costs no JavaScript stack. */
  private step(t: Thread): void {
    this.turnSince = this.clock();
    while (!t.dead) {
      const given = t.mouths.find((m) => (m.sprite.heard.get(m.until!.message) ?? 0) !== m.until!.heard); // the outermost one: the others go with it
      if (given) this.leaveThrough(t, given);
      const c = t.calls[t.calls.length - 1];
      if (!c) { t.dead = true; return; }
      this.args = c.values;
      t.executing = true;
      const r = c.run.next();
      t.executing = false;
      if (t.unwind) {
        this.leaveThrough(t, t.unwind);
        t.unwind = undefined;
      } else if (r.done) {
        if (!c.until && c.answer) this.missing(c, c.answer.expected.topId);
        this.leave(t);
      } else if (r.value === undefined || r.value === "late") return;
      else if (r.value === "return" || typeof r.value === "object") {
        while (this.leave(t).until); // out of the mouths, and out of what they are in
        if (typeof r.value === "object") t.calls.push(r.value);
      }
    }
  }
  private leaveThrough(t: Thread, from: Call): void {
    if (from.command && !from.until) {
      const { caller, block, hat } = from.command;
      this.warn(caller, block, "interrupted", T.commandInterrupted(titleOf(hat, T.actionGap)));
    }
    while (this.leave(t) !== from);
  }
  /** Takes the innermost level off, wherever it was. */
  private leave(t: Thread): Call {
    const c = t.calls.pop()!;
    if (c.until) t.mouths.pop();
    try { c.run.return(); } finally { c.values.close(); }
    return c;
  }
  /** Wherever one could go round and round within a frame. */
  private *look(t: Thread, id: string): Script {
    if (++this.looks % LOOKS) return;
    const now = this.clock();
    if (now - this.since <= this.patience) return;
    this.late = true;
    if (now - this.turnSince > this.patience / 2) this.warn(t.sprite, id, "endless", T.warnEndless); // else there are only too many of them
    yield "late";
  }
  /** The last frame has not come to its end: it took too long. The next tick() goes on with it, right where it was. */
  get isHalfway(): boolean { return this.halfway !== null; }

  /**
   * One frame, or the rest of one. Returns whether any script ran; a short one starts and ends within a single tick.
   * A script has one place in the list, so it runs once at most, and of the clones made in a tick only
   * those made by sprites that were already here run in it.
   */
  tick(): boolean {
    this.since = this.clock();
    let i = this.halfway ?? 0;
    if (this.halfway === null) {
      this.frame++;
      this.ticking = true;
      for (const [key, ticks] of this.held) {
        this.held.set(key, ticks + 1);
        if (ticks + 1 > KEY_REPEAT_DELAY * this.framesPerSecond) this.fireKey(key);
      }
      if (this.threads.length) this.beat.begin();
      this.beat.step(this.framesPerSecond);
    }
    this.halfway = null;
    const ran = this.threads.length > 0;
    for (; i < this.threads.length; i++) { // it grows and is changed on the way
      const t = this.threads[i]!;
      if (!t.dead && t.owner.young < 2) this.step(t);
      if (this.late) { this.late = false; this.halfway = i; return ran; }
    }
    this.ticking = false;
    this.threads = this.threads.filter((t) => !t.dead);
    for (const s of this.sprites) s.young = 0;
    for (const [scene, id] of this.follows) { const leader = this.original(id); if (leader) this.place(scene.camera!, leader.x, leader.y); }
    this.onTick();
    this.tapped.clear();
    this.padTapped.clear();
    this.microbitNews.clear();
    this.clicked = false;
    return ran;
  }

  // ---- statements ------------------------------------------------------------------------------------

  /** What comes out of the blocks in here is known until the end of it and no longer: the next round, and whoever comes after the branch, has nothing of it. */
  private *stack(t: Thread, first: string, locals?: [string, Value][]): Script {
    const frame = t.calls.at(-1)!, { values } = frame, leave = values.scope();
    let id: string | null = first;
    try {
      if (locals) values.bind(locals);
      while (id !== null && !t.dead) {
        const n: Node | undefined = t.program()?.nodes.get(id);
        if (!n) return; // the block was taken away while running
        frame.cursor = id;
        try { yield* this.statement(t, id, n); }
        catch (error) {
          if (error !== NO_ANSWER) throw error;
          if (n.type === TAIL_CALL) { this.missing(t.calls.at(-1)!, id); yield "return"; }
        }
        if (t.breaking) return;
        id = t.program()?.nodes.get(id)?.next ?? null;
      }
    } finally { leave(); }
  }
  /** What came out of a block, in the order of its outputs. It belongs to this level of this script alone: another clone, another script or the same custom block further up has its own. */
  private give(t: Thread, n: Node, values: readonly Value[]): void {
    const outputs: [string, Value][] = [];
    SEVERAL.get(n.type)!.outs.forEach(({ name }, i) => { const id = n.outs[name]; if (id !== undefined) outputs.push([id, values[i]!]); });
    t.calls.at(-1)!.values.bind(outputs);
  }
  /** Asks a big model, and waits. When nothing comes of it that is said, and there is no result. */
  private *askAi(t: Thread, id: string, n: Node): Script {
    const s = t.sprite, use: AiUse = n.type === "ai_draw" ? "draw" : "answer", whom = s.ai[use], text = textOf(this.input(t, id, "TEXT")), nothing = use === "draw" ? NaN : "";
    // the socket for a picture may stay empty; with something else in it nothing is sent, which could cost something
    const shown = n.inputs.PICTURE ? this.picture(s, id, this.input(t, id, "PICTURE")) : undefined;
    if (!whom) this.warn(s, id, "ai none", T.aiNone(T.aiUses[use]));
    if (!whom || shown === null) { this.give(t, n, [nothing]); return; }
    const pending = this.ask({ use, ...whom, text, picture: shown ?? null }), still = (): boolean => !t.dead && t.program()?.nodes.get(id)?.type === n.type;
    this.asking.set(t, pending);
    try { while (still() && pending.answer === undefined) yield; } finally { if (pending.answer === undefined) pending.stop(); this.asking.delete(t); }
    const { answer } = pending;
    if (!answer || !still()) return;
    if ("wrong" in answer) this.warn(s, id, `ai ${answer.wrong}`, T.aiWrong[answer.wrong](whom.address, answer.says));
    this.give(t, n, ["text" in answer ? answer.text : "dots" in answer ? pictured(answer.dots, false) : nothing]);
  }
  /** Asks the player, and waits; first for those who asked before. Undefined: it was given up. */
  private *askPlayer(t: Thread, id: string, type: string, text: string, items: readonly string[] | null): Generator<void, string | number | undefined, void> {
    const s = t.sprite, still = (): boolean => !t.dead && t.program()?.nodes.get(id)?.type === type;
    const q: Question & { open: boolean } = { n: ++questions, who: s, text, speech: s.speech, items, draft: "", open: false };
    this.questions.set(t, q);
    try {
      while (still() && this.first !== q) yield;
      if (!still()) return undefined;
      q.open = true; q.speech = { ...s.speech };
      s.bubble = null; // it talks about something else now
      const page = q.speech.way === "page", write = (line: Omit<Line, "speech" | "thought">): void => this.print(s, { ...line, speech: q.speech, thought: false });
      if (page && text) write({ who: s.id, text });
      do yield; while (still() && q.answer === undefined);
      if (!still()) return undefined;
      const said = typeof q.answer === "number" ? items![q.answer] : q.answer;
      if (page && said) write({ who: "", text: said, reply: true });
      return q.answer;
    } finally { if (this.questions.get(t) === q) this.questions.delete(t); }
  }
  /** Keep the choices from the moment they join the queue. Hand the selected value to the output
      before letting go of all the choices, and before entering a branch that can itself wait. */
  private *choose(t: Thread, id: string, n: Node): Generator<void, string | undefined, void> {
    const text = textOf(this.input(t, id, "TEXT"));
    if (!n.cases.length) { this.give(t, n, [""]); return; }
    const items = n.cases.map((q) => this.input(t, id, CASE + q));
    const release = t.calls.at(-1)!.values.temporary(items);
    try {
      const picked = yield* this.askPlayer(t, id, n.type, text, items.map(textOf));
      if (typeof picked !== "number" || n.cases[picked] === undefined) return;
      const one = items[picked]!;
      this.give(t, n, [typeof one === "string" ? readAnswer(one) : one]);
      return n.cases[picked];
    } finally { release(); }
  }
  /** The blocks inside a C-shaped block, looked up fresh every time round. */
  private *inside(t: Thread, id: string, name: string, locals?: [string, Value][]): Script {
    const first = t.program()?.nodes.get(id)?.inputs[name];
    if (first) yield* this.stack(t, first, locals);
  }
  /** A loop, whichever: `more` says whether there is another round after so many; null: not found out yet, ask again. What a round takes at least is in its menu, looked up fresh every time. */
  private *loop(t: Thread, id: string, more: (rounds: number) => boolean | null): Script {
    const c = t.calls[t.calls.length - 1]!;
    c.loops++;
    try { yield* this.rounds(t, id, more); }
    finally { c.loops--; t.breaking = false; }
  }
  private *rounds(t: Thread, id: string, more: (rounds: number) => boolean | null): Script {
    const s = t.sprite, node = (): Node | undefined => (t.dead ? undefined : t.program()?.nodes.get(id));
    const every = (n: Node, as: (x: number) => number): number => {
      const x = this.takenAs(s, id, n, "EVERY", this.numberIn(s, id, n, "EVERY", this.input(t, id, "EVERY")), as);
      if (x === Infinity) this.warn(s, id, "forever", T.warnForever);
      return x;
    };
    const self = this;
    function* another(i: number): Generator<void | "late", boolean, void> {
      let is = more(i);
      while (is === null) { yield* self.look(t, id) as Generator<void | "late", void, void>; is = node() ? more(i) : false; }
      return is;
    }
    for (let i = 0, n = node(); n; i++, n = node()) {
      const pace = n.fields.PACE;
      if (pace === "beat" || pace === "beats") {
        const beats = pace === "beat" ? 1 : every(n, (x) => Math.max(LEAST_BEATS, x));
        if (i === 0) yield* this.toLine(t, node, beats, -1);
        if (!node() || !(yield* another(i))) return;
        const line = this.beat.line(beats);
        yield* this.inside(t, id, "DO");
        if (t.breaking) return;
        yield* this.toLine(t, node, beats, line);
      } else {
        if (!(yield* another(i))) return;
        const until = this.frame + (pace === "frame" ? 1 : pace === "frames" ? every(n, (x) => Math.max(1, Math.round(x))) : 0);
        yield* this.inside(t, id, "DO");
        if (t.breaking) return;
        if (pace !== NO_PACE) while (node() && this.frame < until) yield;
        else yield* this.look(t, id);
      }
    }
  }
  /** Every number along every axis of a loop that counts, the last axis fastest; `at` is told where each of them stands. An axis is worked out when it begins, with those above it where they are. One that has
      nothing in it is passed over one at a time, for there may be no end of those. */
  private through(t: Thread, id: string, n: Node): () => boolean | null {
    const s = t.sprite, at = t.calls.at(-1)!.values.indices(), open: { from: number; step: number; rounds: number; k: number }[] = [];
    const stand = (): void => { const d = open.length - 1, { from, step, k } = open[d]!; at.set(n.axes[d]!, k ? from + k * step : from); };
    const begin = (axis: string): void => {
      const [from, to, step] = [FROM, TO, STRIDE].map((q) => this.numberIn(s, id, n, q + axis, this.input(t, id, q + axis))) as [number, number, number];
      let rounds = 0;
      if (step === 0) this.warn(s, id, "result", T.warnForStep);
      else if (!Number.isFinite(from) || !Number.isFinite(step)) this.warn(s, id, "result", T.warnForEnds);
      else rounds = stepsIn(from, to, step);
      open.push({ from, step, rounds, k: 0 });
    };
    /** From the innermost one outwards, the first that is not over yet. */
    const on = (): boolean => {
      for (let q; (q = open.at(-1)); ) {
        if (++q.k < q.rounds) { stand(); return true; }
        open.pop();
        at.delete(n.axes[open.length]!);
      }
      return false;
    };
    return () => {
      if (open.length === n.axes.length && !on()) return false;
      while (open.length < n.axes.length) {
        begin(n.axes[open.length]!);
        if (open.at(-1)!.rounds > 0) stand(); else return on() ? null : false;
      }
      return true;
    };
  }
  /** Until one of the lines so many beats apart comes that is later than that one; not at all when it just did. What waits for beats after that counts them from the line. */
  private *toLine(t: Thread, there: () => unknown, beats: number, after: number): Script {
    while (there() && !(this.beat.onLine(beats) && this.beat.line(beats) > after)) yield;
    t.due = this.beat.line(beats) * beats; t.dueIn = this.frame;
  }
  /** Nothing is 0; anything more is a frame at least. */
  private *pause(seconds: number): Script {
    for (let i = seconds > 0 ? Math.max(1, Math.round(seconds * this.framesPerSecond)) : 0; i > 0; i--) yield;
  }
  /** Beats right after others are counted from where those were over, not from the frame that came with it: they do not add up what each is off by. */
  private *beats(t: Thread, count: number): Script {
    const due = (t.dueIn === this.frame ? t.due : this.beat.now) + count;
    while (!t.dead && !this.beat.past(due)) yield;
    t.due = due; t.dueIn = this.frame;
  }

  /** What stands on the page of this scene. */
  pageOf(scene: VmSprite): readonly Line[] { return this.pages.get(scene) ?? []; }
  /** The emphasis it is in the middle of, and how much of that is over, 0 to 1. */
  emphasisOf(s: VmSprite): { how: Emphasis; t: number } | null {
    const e = s.emphasis, t = e ? (this.frame - e.from) / e.frames : 1;
    return e && t < 1 ? { how: e.how, t } : null;
  }
  /** Something goes on to be seen without any script. */
  get moving(): boolean { return this.casts().length > 0 || this.sprites.some((s) => s.emphasis !== null && this.emphasisOf(s) !== null); }
  /** On the page of its scene. */
  private print(s: VmSprite, line: Line): void { const scene = this.sceneOf(s)!; this.pages.set(scene, [...this.pages.get(scene) ?? [], line].slice(-MOST_LINES)); }
  /** Says it, or thinks it; "" is nothing. `waits`: the script stays until that is over. Returns what it says now. */
  private speak(s: VmSprite, v: Value, thinks: boolean, waits: boolean): string | null {
    const mine = v === "" ? null : textOf(v), page = s.speech.way === "page";
    if (page && mine !== null) {
      this.print(s, { who: s.id, text: mine, thought: thinks, speech: { ...s.speech } });
    }
    s.bubble = page && !waits ? null : mine;
    s.thinks = thinks;
    s.spoke = ++this.said;
    return mine;
  }

  private *statement(t: Thread, id: string, n: Node): Script {
    const s = t.sprite;
    const val = (name: string): Value => this.input(t, id, name);
    const number = (name: string): number => this.numberIn(s, id, n, name, val(name));
    const truth = (name: string): boolean => this.truth(s, id, val(name));
    const seconds = (slot = "SECS"): number => {
      const x = this.takenAs(s, id, n, slot, number(slot), (v) => Math.max(0, v));
      if (x === Infinity) this.warn(s, id, "forever", T.warnForever);
      return x;
    };
    const turn = (to: number): void => { if (Number.isFinite(to)) this.face(s, to); else this.warn(s, id, "infinite", T.warnNoDirection); };
    const still = (): boolean => !t.dead && (t.program()?.nodes.has(id) ?? false);
    const place = (who: Point, x: number, y: number): void => { if (Number.isFinite(x) && Number.isFinite(y)) this.place(who, x, y); else this.warn(s, id, "infinite", T.warnNowhere); };
    const move = (x: number, y: number): void => place(s, x, y);
    if (s.kind === "app" && needsScene(n.type)) {
      this.warn(s, id, "place", T.warnNoPlace);
      if (n.outs.actor && n.type !== RAYCAST) this.give(t, n, [NaN]);
      return;
    }

    if (ciphers.includes(n.type)) {
      const field = (name: string) => n.inputs[name] ? textOf(val(name)) : "";
      const pending = compute(this.privateKeys, n.type, String(n.fields.FN), field("A"), field("KEY"), field("SIGNATURE"));
      let answer: Awaited<typeof pending> | undefined;
      void pending.then(v => { answer = v; });
      // Only this thread waits. A script that was stopped, or whose block is gone, is given nothing late.
      while (still() && answer === undefined) yield;
      if (!answer || !still() || t.program()!.nodes.get(id)!.type !== n.type) return;
      if (typeof answer === "string") {
        this.warn(s, id, answer, T.cryptoFailure[answer]);
        this.give(t, n, [n.type === "crypto_verify" ? false : ""]);
      } else {
        if (answer.key) this.privateKeys.set(String(answer.value), answer.key);
        this.give(t, n, [answer.value]);
      }
      return;
    }
    switch (n.type) {
      case "game_seed": {
        const seed = readNumber(val("A"));
        if (seed === null || !Number.isSafeInteger(seed)) this.warn(s, id, "seed", T.warnNeedsWhole(T.nthSlot(1)));
        else this.draws.state = seed >>> 0;
        return;
      }
      case "game_unseed": this.draws.state = null; return;
      case "ml_train": {
        const rate = readNumber(val("RATE")), found = this.gradients(s, t.program()!, n), g = found?.by;
        const updates = new Map<Cell, number>();
        if (g && rate !== null) for (const [cell, d] of g) updates.set(cell, readNumber(cell.value)! - rate * d);
        if (!updates.size || ![...updates.values()].every(Number.isFinite)) this.warn(s, id, "gradient", T.warnGradient);
        else for (const [cell, value] of updates) this.write(s, id, cell, value);
        this.give(t, n, [found?.loss ?? NaN]);
        return;
      }
      case ON_STAGE: case "event_key": case "event_click": case "event_clickbutton": case "event_pad": case "event_received": case DEFINITION: case RECEIVE: case "microbit_whenbutton": case "microbit_whengesture": case "microbit_whentilted": case "microbit_whenpin": case "microbit_whensound": return;

      case "event_broadcast": this.broadcast(t, id, this.sprites); yield "sent"; return;
      case "event_broadcastself": this.broadcast(t, id, [s]); yield "sent"; return;
      case "event_broadcastwait": {
        const started = this.broadcast(t, id, this.sprites);
        yield "sent";
        while (still() && started.some((q) => !q.dead)) yield;
        return;
      }

      case "event_showmessages": this.messagesShown = true; return;
      case "event_hidemessages": this.messagesShown = false; return;
      case "event_waitreceived": {
        const message = String(n.fields.MESSAGE), before = s.heard.get(message);
        while (still() && s.heard.get(message) === before) yield;
        return;
      }

      case "motion_move": {
        const d = number("STEPS"), a = ((90 - s.direction) * Math.PI) / 180;
        return move(s.x + d * cos(a), s.y + d * sin(a));
      }
      case "motion_turnright": return turn(s.direction + number("DEGREES"));
      case "motion_turnleft": return turn(s.direction - number("DEGREES"));
      case "motion_point": return turn(number("DIRECTION"));
      case "motion_pointtowards": {
        const p = this.target(s, id, n.fields.TARGET);
        if (p) this.lookAt(s, p.x, p.y);
        return;
      }
      case "motion_pointxy": return this.lookAt(s, number("X"), number("Y"));
      case "motion_goto": return move(number("X"), number("Y"));
      case "motion_gototarget": { const p = this.target(s, id, n.fields.TARGET); if (p) move(p.x, p.y); return; }
      case "motion_changex": return move(s.x + number("DX"), s.y);
      case "motion_setx": return move(number("X"), s.y);
      case "motion_changey": return move(s.x, s.y + number("DY"));
      case "motion_sety": return move(s.x, number("Y"));
      case "motion_rotationstyle": s.rotationStyle = n.fields.STYLE as RotationStyle; return;
      case "motion_goeswith": this.goWith(s, id, n.fields.WITH === "screen" ? "screen" : "scene"); return;

      case "looks_say": case "looks_think": this.speak(s, val("TEXT"), n.type === "looks_think", false); return;
      case "looks_sayfor": case "looks_thinkfor": {
        const v = val("TEXT"), secs = seconds();
        const mine = this.speak(s, v, n.type === "looks_thinkfor", true);
        try { yield* this.pause(secs); } finally { if (s.bubble === mine) s.bubble = null; }
        return;
      }
      case "looks_sayuntilclick": case "looks_thinkuntilclick": {
        const mine = s.bursts = this.speak(s, val("TEXT"), n.type === "looks_thinkuntilclick", true);
        try { do yield; while (still() && mine !== null && s.bubble === mine); } finally { if (s.bubble === mine) s.bubble = null; } // over as well when it says something else by now
        return;
      }
      case "looks_costume": if (this.masks.has(String(n.fields.COSTUME))) this.wear(s, String(n.fields.COSTUME)); else this.nobody(s, id); return;
      case "looks_costumeby": { const c = this.named(s, id, n, "COSTUME", s.costumeIds, this.costumes, val("COSTUME"), T.warnNoCostume); if (c !== undefined) this.wear(s, c); return; }
      case "looks_nextcostume": this.wear(s, s.costumeIds[(s.costumeIds.indexOf(s.costumeId) + 1) % s.costumeIds.length]!); return;
      case "looks_wear": { const p = this.picture(s, id, val("PICTURE")); if (p) s.painted = p; return; }
      case "looks_changesize": this.resize(s, s.size + number("DELTA")); return;
      case "looks_setsize": this.resize(s, number("SIZE")); return;
      case "looks_speechway": s.speech.way = n.fields.WAY as Way; return;
      case "looks_newpage": this.pages.delete(this.sceneOf(s)!); return;
      case "looks_portrait": {
        const c = String(n.fields.COSTUME);
        if (c === MENU.none) s.speech.portrait = null; else if (this.masks.has(c)) s.speech.portrait = c; else this.nobody(s, id);
        return;
      }
      case "looks_speechcolour": s.speech[n.fields.WHAT === "paper" ? "paper" : "ink"] = String(n.fields.COLOUR); return;
      case ASK: {
        const typed = yield* this.askPlayer(t, id, n.type, textOf(val("TEXT")), null);
        if (typed !== undefined) this.give(t, n, [readAnswer(String(typed))]);
        return;
      }
      case CHOOSE: {
        const q = yield* this.choose(t, id, n);
        if (q !== undefined) yield* this.inside(t, id, CASE_DO + q);
        return;
      }
      case AI_USE: s.ai = { ...s.ai, [n.fields.WHAT === "draw" ? "draw" : "answer"]: { address: textOf(val("ADDRESS")).trim(), model: textOf(val("MODEL")).trim() } }; return;
      case "ai_ask": case "ai_draw": return yield* this.askAi(t, id, n);
      case "looks_changelook": case "looks_setlook": case "camera_changelook": case "camera_setlook": {
        const what = n.fields.LOOK as keyof Look, { look } = n.type.startsWith("camera_") ? this.sceneOf(s)! : s; // what a camera does to its picture is the look of its scene
        const to = this.takenAs(s, id, n, "VALUE", number("VALUE"), (v) => (Number.isFinite(v) ? v : 0)) + (n.type.endsWith("_changelook") ? look[what] : 0);
        look[what] = within(what, to);
        return;
      }
      case "looks_clearlooks": s.look = { ...PLAIN }; return;
      case "camera_clearlooks": this.sceneOf(s)!.look = { ...PLAIN }; return;
      case "looks_emphasize": {
        const how = EMPHASES.find((q) => q === n.fields.HOW), secs = this.takenAs(s, id, n, "SECS", number("SECS"), (v) => (Number.isFinite(v) ? Math.max(0, v) : 0));
        if (how) s.emphasis = { how, from: this.frame, frames: Math.max(1, Math.round(secs * this.framesPerSecond)) };
        return;
      }
      case "looks_show": s.visible = true; return;
      case "looks_hide": s.visible = false; return;

      case "sound_play": this.startSound(t, id, false); return;
      case "sound_playuntildone": {
        const p = this.startSound(t, id, true);
        while (p && still() && this.playing.get(p.key) === p && !p.voice.done) yield;
        return;
      }
      case "sound_playloop": this.startSound(t, id, false, true); return;
      case "sound_playpitch": this.startSound(t, id, false, false, clamp(number("PITCH"), -MAX_PITCH, MAX_PITCH)); return;
      case "sound_playnote": this.startSound(t, id, false, false, (this.takenAs(s, id, n, "NOTE", number("NOTE"), (v) => clamp(v, MIDDLE_C - MAX_PITCH / 10, MIDDLE_C + MAX_PITCH / 10)) - MIDDLE_C) * 10); return;
      case "sound_stop": { const sound = this.soundFor(t, id); for (const p of this.playing.values()) if (p.source === s.id && p.sound === sound) p.voice.stop(); return; }
      case "sound_rumble": {
        const strength = this.takenAs(s, id, n, "STRENGTH", number("STRENGTH"), (v) => clamp(v, 0, 100)), secs = this.takenAs(s, id, n, "SECS", number("SECS"), (v) => clamp(v, 0, MAX_RUMBLE));
        this.speaker.rumble?.(secs ? strength / 100 : 0, secs);
        return;
      }
      case "microbit_show": {
        const leds = ledsIn(textOf(val("LEDS")));
        if (leds === null) this.warn(s, id, "microbit leds", T.warnMicrobitLeds);
        else if (this.microbitFor(s, id)) this.tellMicrobit(ledsMessage(leds));
        return;
      }
      case "microbit_clear": if (this.microbitFor(s, id)) this.tellMicrobit(ledsMessage(NO_LEDS)); return;
      case "microbit_text": {
        const { bytes, cut, odd, seconds } = textMessage(textOf(val("TEXT")));
        if (odd) this.warn(s, id, "microbit letters", T.warnMicrobitLetters);
        if (cut) this.warn(s, id, "microbit long", T.warnMicrobitLong);
        if (!this.microbitFor(s, id) || !bytes) return;
        this.tellMicrobit(bytes);
        yield* this.pause(seconds);
        return;
      }
      case "microbit_playsound": case "microbit_playsounduntildone": {
        if (!this.microbitSound(s, id)) return;
        const mine = this.nextMicrobitSound();
        this.microbitLoud = true; this.tellMicrobit(soundMessage(mine, String(n.fields.EFFECT)));
        if (n.type === "microbit_playsounduntildone") while (still() && this.microbitPlays === mine && this.microbit?.sound && this.microbit.sound.played !== mine) yield;
        return;
      }
      case "microbit_playtone": {
        const note = this.takenAs(s, id, n, "NOTE", number("NOTE"), (v) => clamp(v, 0, 127)), secs = this.takenAs(s, id, n, "SECS", number("SECS"), (v) => clamp(v, 0, LONGEST_TONE));
        if (!this.microbitSound(s, id) || !secs) return;
        this.microbitLoud = true; this.tellMicrobit(toneMessage(this.nextMicrobitSound(), note, secs));
        yield* this.pause(secs);
        return;
      }
      case "microbit_stopsounds": if (this.microbitSound(s, id)) { this.microbitLoud = true; this.hushMicrobit(); } return;
      case "sound_changeeffect": case "sound_seteffect": {
        const [what, most] = n.fields.EFFECT === "pan" ? ["pan", MAX_PAN] as const : ["pitch", MAX_PITCH] as const;
        s[what] = clamp((n.type === "sound_changeeffect" ? s[what] : 0) + number("VALUE"), -most, most);
        return this.retune(s);
      }
      case "sound_cleareffects": s.pitch = s.pan = 0; return this.retune(s);
      case "sound_changevolume": case "sound_setvolume":
        s.volume = clamp((n.type === "sound_changevolume" ? s.volume : 0) + number("VALUE"), 0, 100);
        return this.retune(s);

      case "debug_note": return; // literal text, no evaluation or wait
      case "control_wait": return yield* this.pause(seconds());
      case "control_waitframes": {
        const frames = this.takenAs(s, id, n, "FRAMES", number("FRAMES"), (v) => Math.max(0, Math.round(v)));
        if (frames === Infinity) this.warn(s, id, "forever", T.warnForever);
        for (let i = frames; i > 0; i--) yield;
        return;
      }
      case "control_waitbeats": return yield* this.beats(t, seconds("BEATS"));
      case "control_settempo":
        if (s.kind !== "app") this.warn(s, id, "tempo", T.warnDirectorsTempo);
        else this.beat.tempo = this.takenAs(s, id, n, "TEMPO", number("TEMPO"), (v) => clamp(v, TEMPI.least, TEMPI.most));
        return;
      case "control_repeat": {
        const times = this.takenAs(s, id, n, "TIMES", number("TIMES"), (v) => Math.max(0, Math.round(v)));
        if (times > 0) yield* this.loop(t, id, (i) => i < times);
        return;
      }
      case "control_forever": return yield* this.loop(t, id, () => true);
      case "control_while": return yield* this.loop(t, id, () => truth("COND"));
      case "control_dountil": return yield* this.loop(t, id, (i) => i === 0 || !truth("COND"));
      case FOR: case FOREACH: {
        const list = n.type === FOREACH ? this.listIn(s, id, n, val) : undefined;
        if (list === null) return;
        const { values } = t.calls.at(-1)!, leave = values.scope();
        try {
          if (list) {
            const source = t.program()?.nodes.get(n.inputs.LIST!);
            const cell = source && isCellBlock(source.type) ? this.cells.at(this.varId(source), s) : undefined;
            const walk = cell && !cell.declaration.constant ? this.cells.walk(cell, list.items.length) : undefined;
            yield* this.loop(t, id, values.each(list, n.index!, walk));
          } else yield* this.loop(t, id, this.through(t, id, n));
        } finally { leave(); }
        return;
      }
      case BREAK:
        if (t.calls[t.calls.length - 1]!.loops) t.breaking = true; else this.warn(s, id, "outside", T.warnBreakOutside);
        return;
      case "control_waituntil":
        while (still() && !truth("COND")) yield;
        return;
      case "control_iftouch": case IF_ITEM: case IF_POSITION: case IF_KEY: case IF_ROLE: {
        const found = n.type === "control_iftouch" ? this.contact(s,n.fields.TARGET,n.fields.MINE,n.fields.THEIRS) : n.type === IF_ROLE ? this.matchRole(s, id, n, val)
          : n.type === IF_POSITION ? this.firstPosition(s, id, n, (name) => this.input(t, id, name, true))
          : this.lookup(s, id, n, val);
        if (found === null) return yield* this.inside(t, id, ELSE);
        return yield* this.inside(t, id, "DO", n.index ? [[n.index, found]] : undefined);
      }
      case "control_if": {
        if (truth("COND")) return yield* this.inside(t, id, "DO");
        const holds = n.cases.find((q) => truth(CASE + q));
        return yield* this.inside(t, id, holds === undefined ? ELSE : CASE_DO + holds);
      }
      case SWITCH: {
        const it = this.input(t, id, "VALUE", true), same = n.cases.find((q) => isEqual(it, this.input(t, id, CASE + q, true)));
        return yield* this.inside(t, id, same === undefined ? ELSE : CASE_DO + same);
      }
      case "control_clone": case "control_clonerelative": case "control_cloneabsolute": {
        const of = n.fields.TARGET === MENU.self ? s : this.original(n.fields.TARGET);
        let born: Actor | undefined;
        if (!of) this.nobody(s, id); else if (of.kind !== "sprite") this.warn(s, id, "clone", T.warnNoClone); else {
          const from = n.type === "control_cloneabsolute" ? { x: 0, y: 0 } : this.together(of, s) ? this.placeFor(of, s) : s, by = n.type === "control_clone" ? { x: 0, y: 0 } : { x: number("X"), y: number("Y") };
          const x = from.x + by.x, y = from.y + by.y;
          if (Number.isFinite(x) && Number.isFinite(y)) born = this.clone(of, s, x, y, this.given(t, id, n, of), n.fields.LIFE === "keep"); else this.warn(s, id, "infinite", T.warnNowhere);
        }
        if (n.outs.actor) this.give(t, n, [born ?? NaN]);
        return;
      }
      case "control_stopscripts": {
        const tree = n.fields.WHO === "tree";
        this.stopFor((q) => q === s || (tree && (s.kind === "app" || (s.kind === "scene" && q.parent === s))));
        yield; // the executing guest has to unwind before its caller can resume
        return;
      }
      case "control_stop":
        if (n.fields.WHAT === "all") this.stopAll();
        else this.missing(t.calls.at(-1)!, id);
        yield "return"; // never resumed
        return;
      case "control_interruptible": {
        const first = n.inputs[MOUTH], c = t.calls[t.calls.length - 1]!, message = String(n.fields.MESSAGE);
        if (!first) return;
        const mouth: Call = { ...c, values: c.values.mouth(), run: this.stack(t, first), until: { message, heard: s.heard.get(message) ?? 0 } };
        t.calls.push(mouth); t.mouths.push(mouth);
        yield "call";
        return;
      }
      case DO: return yield* this.inside(t, id, MOUTH, this.handed(t, id, n, n.locals));
      case RETURN: {
        const program = this.programs.get(s.id);
        const p = program?.procedures.get(n.ref) ?? program?.receivers.get(n.ref);
        if (!p || t.calls.at(-1)?.procedure !== n.ref) {
          this.warn(s, id, "return", p ? T.wrongReturn(titleOf(p, T.actionGap)) : T.warnNoDefinition);
          return;
        }
        const row = this.readRow(t, id, n, p);
        if (row) this.deliver(t.calls.at(-1)!, id, p, row);
        yield "return";
        return;
      }
      case CALL: case CALL_ACTION: case TELL: return yield* this.call(t, id, n);
      case TAIL_CALL: return yield* this.tailCall(t, id, n);

      case "scene_enter": case "scene_leave": {
        const who = n.fields.TARGET === MENU.self ? s : n.fields.TARGET === MENU.scene ? this.sceneOf(s) : this.original(n.fields.TARGET);
        if (!who && s.kind !== "app") this.nobody(s, id); else if (!who || who.kind === "app") this.warn(s, id, "app", T.warnAppStays);
        else if (n.type === "scene_enter") this.bringOn(who);
        else if (who.clone && !who.persistent) this.remove(who);
        else this.takeOff(who);
        if (t.unwind) yield; // the caller survives this departure
        return;
      }
      case "scene_switch": {
        const to = this.original(n.fields.TARGET);
        if (to) this.playOnly(to); else this.warn(s, id, "scene", T.warnNoScene);
        yield "return"; // like any exit; when its scene is over so is the script
        return;
      }

      case "camera_goto": this.follows.delete(this.sceneOf(s)!); place(this.cameraOf(s), number("X"), number("Y")); return;
      case "camera_changezoom": case "camera_setzoom": case "camera_changeangle": case "camera_setangle": {
        const c = this.cameraOf(s), v = this.takenAs(s, id, n, "VALUE", number("VALUE"), (q) => (Number.isFinite(q) ? q : n.type === "camera_setzoom" ? c.zoom : n.type === "camera_setangle" ? c.angle : 0));
        if (n.type === "camera_setzoom" || n.type === "camera_changezoom") c.zoom = clamp((n.type === "camera_changezoom" ? c.zoom : 0) + v, MIN_ZOOM, MAX_ZOOM);
        else c.angle = wrapDirection((n.type === "camera_changeangle" ? c.angle : 0) + v);
        return;
      }
      case "camera_gototarget": {
        const who = this.original(n.fields.TARGET);
        if (!who) this.nobody(s, id);
        else if (!this.together(who, s)) this.warn(s, id, "elsewhere", T.warnElsewhere);
        else { this.follows.delete(this.sceneOf(s)!); const p = this.inScene(who); this.place(this.cameraOf(s), p.x, p.y); }
        return;
      }
      case "camera_follow": {
        const who = this.original(n.fields.TARGET);
        if (!who) { this.follows.delete(this.sceneOf(s)!); if (n.fields.TARGET !== MENU.none) this.nobody(s, id); }
        else if (who.goesWith === "screen" && this.together(who, s)) this.warn(s, id, "camera", T.warnFollowsScreen);
        else if (this.together(who, s)) this.follows.set(this.sceneOf(s)!, who.id);
        else this.warn(s, id, "elsewhere", T.warnElsewhere);
        return;
      }

      case "data_setcell": {
        const c = this.cell(t, id, n);
        if (!c) return;
        const value = this.input(t, id, "VALUE", true);
        if (c.declaration.holds) {
          const source = t.program()?.nodes.get(n.inputs.VALUE ?? "");
          const code = t.program(), proc = t.calls.at(-1)?.procedure ?? "";
          const owner = code?.procedures.get(proc) ?? code?.receivers.get(proc);
          const parameter = source && isParamBlock(source.type) && owner && paramsOf(owner).some((q) => q.param === source.ref);
          if (parameter || (source?.type === "op_index" && source.index && isCallOutput(source.index))) {
            const problem = receiverProblem(c.declaration, classify(value).kind);
            if (problem) { this.warn(s, id, "VALUE", problem); return; }
          }
        }
        this.write(s, id, c, value);
        return;
      }
      case "data_changecell": { const c = this.cell(t, id, n); if (c) this.write(s, id, c, this.reckon(s, id, (x, by) => x + by, [[c.declaration.name, c.value], [T.nthSlot(2), val("VALUE")]], undefined, manyOf("op_add"))); return; }
      case "dict_set": case "dict_delete": return this.changeDict(t, id, n);
      case "list_add": case "list_insert": case "list_replace": case "list_delete": return this.changeList(t, id, n);
      case "list_removecurrent": {
        const item = t.program()?.nodes.get(n.inputs.ITEM ?? "");
        const issue = item?.type === "op_index" && item.index ? t.calls.at(-1)!.values.removeCurrent(item.index) : "outside";
        if (issue) this.warn(s, id, issue, issue === "readonly" ? T.warnListSource : T.warnListPiece);
        return;
      }
      case "data_showcell": case "data_hidecell": { const c = this.cell(t, id, n); if (c) c.declaration.shown = n.type === "data_showcell"; return; }
      case "datetime_parts": {
        const reading = this.dateReading(s, id, n, val);
        this.give(t, n, DATE_PARTS.map((part) => reading?.[part] ?? NaN));
        return;
      }
      case RAYCAST: { const { hit, reach, to, actor } = this.ray(s, id, n, number); this.give(t, n, [hit, reach, to.x, to.y, actor ?? NaN]); return; }
      case OFFSET: { const { distance, direction, dx, dy } = this.apart(s, this.whereIs(s, id, n)); this.give(t, n, [distance, direction, dx, dy]); return; }
      case OFFSET_XY: { const { distance, direction, dx, dy } = this.apart(s, { x: number("X"), y: number("Y") }); this.give(t, n, [distance, direction, dx, dy]); return; }
      case PLOT_STEP: case PLOT_CLEAR:
        if (!this.programs.get(s.id)?.scopes.has(n.ref)) this.warn(s, id, "scope", T.warnNoScope);
        else if (n.type === PLOT_CLEAR) this.wipe(s, n.ref); else this.plot(s, id, n.ref, (q) => (n.inputs[q] === undefined ? null : this.input(t, id, q, true)));
        return;
      default: { // a loose reporter, or a board: nothing to do
        if (isSystem(n.type)) {
          const is = this.picked(s, t.program()!, id, n), made = is && this.remembered(s, id, n, n.type, SYSTEMS[n.type], val), at = n.type === "system_lockin" ? 1 : -1; // its phase, the way its menu says
          this.give(t, n, SEVERAL.get(n.type)!.outs.map((_, i) => (made ? (i === at ? ranged(made[i]!, is!("RANGE")) : made[i]!) : NaN)));
          return;
        }
        if (n.type === FUNCTION_TABLE) { this.give(t, n, this.listed(s, id, n, val) ?? [NaN, NaN, NaN]); return; }
        const how = TOGETHER.get(n.type), is = how && this.picked(s, t.program()!, id, n);
        if (!how) return;
        if (!is) { this.give(t, n, SEVERAL.get(n.type)!.outs.map(() => NaN)); return; }
        const given = how.takes.map((name, i) => { const v = val(name), slot = keywordOf(n.type, name) ? slotOf(n, name) : T.nthSlot(i + 1); return [slot, how.lists ? this.asRow(s, id, slot, v) : v] as const; });
        const made = given.some(([, v]) => v === null) ? null : this.tried(s, id, { axes: how.axes ?? true, asks: how.asks, ...(how.real ? { real: true } : {}) }, given as [string, Value][], (x) => {
          const found = how.run(x, is), all = SEVERAL.get(n.type)!.outs.map((_, i) => found[i] ?? NaN);
          if (!x.some(hasNaN)) {
            if (all.some(hasNaN)) { const lost = typeof how.lost === "function" ? how.lost(x, is) : how.lost; this.warn(s, id, "result", lost ? T.warnLost[lost] : T.warnBlockNoResult); }
            else { const why = how.unsure?.(x, all); if (why) this.warn(s, id, "unsure", T.warnUnsureOf[why]); }
          }
          return all;
        });
        this.give(t, n, SEVERAL.get(n.type)!.outs.map((_, i) => made?.[i] ?? NaN));
        return;
      }
    }
  }

  /** null is a condition that did not match. A diagnostic is never a miss.
      A retained instance can still be recognised by its definition after it has left. */
  private receiver(who: Value, command: string, site?: Node): { sprite: VmSprite; p: Defined } | string | null {
    if (!isActor(who)) return T.warnNoActor(short(glance(who)));
    const sprite = this.whoIs(who), condition = site?.condition;
    const p = sprite && this.programs.get(sprite.id)?.receivers.get(command);
    if (condition) {
      // A dangling reference is a wiring error, even if this particular actor wouldn't match.
      if (p === undefined && !this.hasCommand(command)) return T.warnCommandUnwired;
      if (condition === "is" && (!sprite || sprite.id !== site?.fields.TARGET)) return null;
    }
    if (!sprite) return condition === "try" ? null : T.warnCommandLost;
    if (!this.has(sprite) || !this.inPlay(sprite)) return condition === "try" ? null : T.warnCommandOff;
    if (p === null) return T.warnCommandAmbiguous;
    if (!p) return condition === "try" ? null : T.warnCommandAbsent;
    return { sprite, p };
  }

  private hasCommand(command: string): boolean {
    for (const program of this.programs.values()) if (program.receivers.has(command)) return true;
    return false;
  }

  /** Resolve a definition on one instance. Even for a bound action all arguments are evaluated
      here, on the caller, before the new level becomes current. */
  private callee(t: Thread, id: string, n: Node): { sprite: VmSprite; p: Defined; args: Map<string, Value> } | null | undefined {
    const s = t.sprite;
    if (n.type !== CALL_ACTION) {
      // A call tapped in the palette comes without any definitions.
      const target = n.type === TELL
        ? n.inputs[WHO] === undefined ? T.warnCommandMissing : this.receiver(this.input(t, id, WHO), n.ref, n)
        : { sprite: s, p: this.programs.get(s.id)?.procedures.get(n.ref) };
      if (target === null) return null;
      if (typeof target === "string") { this.warn(s, id, WHO, target); return undefined; }
      const { sprite, p } = target;
      if (!p) { this.warn(s, id, "definition", T.warnNoDefinition); return undefined; }
      const args = this.readRow(t, id, n, p);
      return args && { sprite, p, args };
    }
    const no = (why: string): undefined => { this.warn(s, id, "action", why); return undefined; };
    if (n.inputs[WHICH] === undefined) return no(T.warnActionMissing);
    const what = this.input(t, id, WHICH);
    if (!isAction(what)) return no(T.warnNoAction(short(glance(what))));
    const sprite = this.whoIs(what.receiver), name = short(textOf(what));
    if (!sprite) return no(T.warnActionLost(name));
    if (sprite !== s && (!this.has(sprite) || !this.inPlay(sprite))) return no(T.warnActionOff(name));
    const p = this.programs.get(sprite.id)?.procedures.get(what.action);
    if (!p) return no(T.warnActionGone(name));
    const params = byOrder(paramsOf(p)), least = params.filter((q) => !isKeyword(q)).length;
    if (n.indices < least || n.indices > params.length) return no(T.warnActionGives(name, least, params.length, n.indices));
    const args = this.readRow(t, id, n, p, params);
    return args && { sprite, p, args };
  }

  /** The three ways to fill a declaration: by input id, by position, or by output id.
      Always read in the current frame, even for an action bound to a different sprite. */
  private readRow(t: Thread, id: string, n: Node, p: Procedure, positional?: Param[]): Map<string, Value> | undefined {
    const slots = positional && withsOf(n.indices);
    let i = 0;
    return checkedRow(p, positional ?? fieldsOf(p, n.type), (q) => {
      const slot = slots ? slots[i++] : ARG + q.param;
      if (slot === undefined) return usualOf(q);
      if (n.inputs[slot] !== undefined) {
        if (n.type === RETURN && q.kind === "number") {
          const child = t.program()?.nodes.get(n.inputs[slot]);
          if (child?.type === "la_text" && child.fields.TEXT === "") return undefined;
        }
        try { return this.input(t, id, slot, readsNumber(q)); }
        catch (error) { if (error !== NO_ANSWER) throw error; return undefined; }
      }
      if (n.type === RETURN) return undefined;
      if (isKeyword(q)) return usualOf(q);
      if (q.kind === "value") return "";
      if (q.kind === "boolean" && !positional) return this.sorry(t.sprite, id);
      return undefined;
    }, (q, why) => this.warn(t.sprite, id, ARG + q.param, why));
  }
  /** What is written on that custom block, whoever's it is. */
  titleOf(action: string): string | undefined {
    for (const program of this.programs.values()) { const p = program.procedures.get(action); if (p) return titleOf(p, T.actionGap); }
    return undefined;
  }
  /** What stands in the sockets for these parameters. */
  private handed(t: Thread, id: string, n: Node, params: readonly Param[]): [string, Value][] {
    return params.map((q) => [q.param, n.inputs[ARG + q.param] !== undefined ? this.input(t, id, ARG + q.param, readsNumber(q)) : usualOf(q) ?? (q.kind === "boolean" ? this.sorry(t.sprite, id) : "")]);
  }

  /** Evaluate once in the caller. The hat, never the sprite, owns the argument. */
  private given(t: Thread, id: string, n: Node, of: VmSprite): Map<string, Value> {
    const out = new Map<string, Value>(), known = this.programs.get(of.id)?.birth;
    for (const [name, child] of Object.entries(n.inputs)) {
      if (!name.startsWith(GIVE)) continue;
      const q = t.program()?.nodes.get(child);
      if (!q || (q.type === BIRTH_VALUE && q.fields.TEXT === "")) continue;
      const key = name.slice(GIVE.length);
      if (known?.has(key)) out.set(key, this.input(t, id, name, true));
      else this.warn(t.sprite, id, name, T.warnNotAtBirth);
    }
    return out;
  }

  /** Report the first promised field that cannot be supplied. A bare exit is fine without outputs. */
  private missing(c: Call, id: string, field = c.answer?.expected.outputs?.[0]): void {
    if (c.answer && field) this.warn(c.sprite, id, ARG + field.param, T.noReturn(titleOf(c.answer.expected, T.actionGap), field.name, T.portKinds[field.kind]));
  }

  /** A tail jump or an edit while suspended may change the declaration. Names and positions never match fields. */
  private supplies(c: Call, id: string, next: Procedure): boolean {
    if (!c.answer || c.answer.expected === next) return true;
    const absent = c.answer.expected.outputs?.find((q) => !next.outputs?.some((r) => r.param === q.param && r.kind === q.kind));
    if (absent) this.missing(c, id, absent);
    return !absent;
  }

  /** Take the caller's holds before leaving any scope of the callee, even an interruptible mouth. */
  private deliver(c: Call, id: string, p: Defined, row: ReadonlyMap<string, Value>): void {
    const to = c.answer?.destination;
    if (!this.supplies(c, id, p) || !to) return;
    const wired: [string, Value][] = [];
    for (const [field, output] of Object.entries(to.outs)) {
      const v = row.get(field);
      if (v === undefined) return; // a wire lost its field while the call was suspended
      wired.push([output, v]);
    }
    to.values.bind(wired);
  }

  /** A custom block about to run. What it is called with is held from here on, before whoever called it lets go. */
  private begun(t: Thread, { sprite, p, args }: NonNullable<ReturnType<Vm["callee"]>>): Call {
    const answer = p.outputs?.length ? { expected: p } : undefined;
    return { sprite, run: this.stack(t, p.topId), program: () => this.programs.get(sprite.id), values: new CallValues(this.ownership, args), procedure: p.id, answer, until: null, loops: 0 };
  }
  /** The custom block goes on top; this one goes on when that is over. */
  private *call(t: Thread, id: string, n: Node): Script {
    yield* this.look(t, id); // before anything is worked out: what is, is held at once
    const to = this.callee(t, id, n);
    if (to === null) return yield* this.inside(t, id, ELSE);
    if (!to) return;
    if (t.calls.length > MAX_CALLS) {
      this.warn(t.sprite, id, "depth", T.warnTooDeep);
      this.end(t);
      yield; // never resumed
    }
    const child = this.begun(t, to);
    if (n.type === TELL && child.answer) child.command = { caller: t.sprite, block: id, hat: to.p };
    if (child.answer && Object.keys(n.outs).length) child.answer.destination = { values: t.calls.at(-1)!.values, outs: n.outs };
    t.calls.push(child);
    yield "call";
  }

  /**
   * The custom block takes the place of the one this stands in, or of the script, which is over with that: the calls get no deeper, however often.
   * The mouths it stands in that can be interrupted are over too, like with any exit: a state has its own, and does not leave them behind for the next one.
   */
  private *tailCall(t: Thread, id: string, n: Node): Script {
    yield* this.look(t, id);
    const to = this.callee(t, id, n);
    const outer = t.calls.at(-1)!;
    if (!to) { this.missing(outer, id); yield "return"; return; }
    const child = this.begun(t, to);
    if (outer.command) child.command = outer.command;
    if (this.supplies(outer, id, to.p) && child.answer) child.answer.destination = outer.answer?.destination;
    yield child; // never resumed
  }

  /** `to`: every sprite and clone, the sender too, or the sender alone. A name put together by blocks works as well. */
  private broadcast(t: Thread, id: string, to: readonly VmSprite[]): Thread[] {
    const program = t.program(), child = program?.nodes.get(program.nodes.get(id)?.inputs.MESSAGE ?? "");
    const name = child?.type === "la_message" ? null : textOf(this.input(t, id, "MESSAGE"));
    const message = name === null ? child!.fields.MESSAGE : this.messages.find((m) => sameName(m.name, name))?.id;
    if (message === undefined) { this.warn(t.sprite, id, "name", T.warnNoMessage(name ?? "")); return []; }
    const m: Message = this.messages.find(m => m.id === message) ?? {id:String(message),name:String(message)}, send = program!.nodes.get(id)!;
    const params = m.params ?? [];
    if (Object.keys(send.inputs).some(k => k.startsWith(ARG) && !params.some(q => k === ARG + q.param))) {
      this.warn(t.sprite, id, "arguments", T.staleMessage);
      return [];
    }
    const args = checkedRow({ id:m.id, parts:[{text:m.name}] }, params, q => {
      const slot = ARG + q.param, input = program!.nodes.get(send.inputs[slot] ?? "");
      if (!input || (q.kind === "number" && input.type === "la_text" && input.fields.TEXT === "")) return undefined;
      try { return this.input(t, id, slot, readsNumber(q)); }
      catch (e) { if (e !== NO_ANSWER) throw e; return undefined; }
    }, (q, why) => this.warn(t.sprite, id, ARG + q.param, why));
    if (!args) return [];
    const key = String(message), was = this.sent.get(key);
    this.sent.set(key, { times: (was?.times ?? 0) + 1, frame: this.frame });
    const there = this.present(to);
    for (const s of there) s.heard.set(key, (s.heard.get(key) ?? 0) + 1);
    return this.startHats(["event_received"], there, true, (n) => n.fields.MESSAGE === message, args);
  }

  /** The sound in the menu; or, when a block sits in its place, one of this sprite's own by name, else by number, round and round. */
  private soundFor(t: Thread, id: string): string | undefined {
    const program = t.program(), child = program?.nodes.get(program.nodes.get(id)?.inputs.SOUND ?? "");
    if (child?.type === "la_sound") {
      const picked = this.sounds.find((q) => q.id === child.fields.SOUND)?.id;
      if (picked === undefined) this.nobody(t.sprite, id);
      return picked;
    }
    return this.named(t.sprite, id, program!.nodes.get(id)!, "SOUND", t.sprite.soundIds, this.sounds, this.input(t, id, "SOUND"), T.warnNoSound);
  }
  /** One of these by its name, or else by its number, round and round. */
  private named(s: VmSprite, id: string, n: Node, slot: string, own: readonly string[], all: readonly { id: string; name: string }[], what: Value, none: (name: string) => string): string | undefined {
    const name = textOf(what), called = own.find((o) => all.some((q) => q.id === o && q.name === name));
    if (called !== undefined) return called;
    const count = readNumber(what);
    if (count === null || !Number.isFinite(count) || !own.length) { this.warn(s, id, "name", none(name)); return undefined; }
    return own[mod(this.takenAs(s, id, n, slot, count, Math.trunc) - 1, own.length)];
  }
  /** What a block is to do something with that takes pictures. Null, and that is said: it is none. */
  private picture(s: VmSprite, id: string, v: Value): PictureValue | null {
    if (isPicture(v)) return v;
    this.warn(s, id, "picture", hasAxes(v) ? T.warnTableNoPicture(sizeText(shapeOf(v))) : T.warnNoPicture(short(textOf(v))));
    return null;
  }
  /** The same picture to look at. How it was written before means nothing any more. */
  private writtenAs(p: PictureValue | null, as: Kind): Value { return p ? { ...pictured(p.dots!, p.pixelated, p.unitsPerPixel), as } : NaN; }
  /** A table as a picture. Of one that is none it is said, and there is no result. */
  private colouredIn(s: VmSprite, id: string, is: (name: string) => string, table: Value, decades: number, most: number | null): Value {
    if (!hasAxes(table)) { this.warn(s, id, "table", T.warnNoTable(short(textOf(table)))); return NaN; }
    const shape = shapeOf(table), size = pictureSize(shape);
    if (!size || (size.parts && isComplex(table))) { this.warn(s, id, "table", T.warnPictureShape(sizeText(shape))); return NaN; }
    if (Math.max(size.width, size.height) > LONGEST_SIDE) { this.warn(s, id, "table", T.warnPictureLong(sizeText(shape), LONGEST_SIDE)); return NaN; }
    if (most !== null && !(most > 0 && most < Infinity)) { this.warn(s, id, "most", T.warnPictureMost(textOf(most))); return NaN; }
    if (!(decades >= 0 && decades < Infinity)) { this.warn(s, id, "decades", T.warnDecades(textOf(decades))); return NaN; }
    return pictured(dotsOf(table, { colours: is("COLOURS") === "gray" ? "gray" : "phase", decades, most }), is("GRAIN") === "pixelated");
  }
  /** What is chosen for each keyword of a block that is a choice; of a menu on the block, what is picked there. Null, and a warning, when something in a socket is none of the words it takes. */
  private picked(s: VmSprite, program: Program, id: string, n: Node): ((name: string) => string) | null {
    const all: Record<string, string> = {};
    for (const [name, k] of keywordsOf(n.type)) {
      if (!("picks" in k)) continue;
      const at = n.inputs[name], held = at === undefined ? undefined : program.nodes.get(at), got = !held ? k.picks[0]! : isKey(held.type) ? String(held.fields[PICK]) : textOf(this.value(s, program, at!)).trim();
      if (!k.picks.includes(got)) { this.warn(s, id, `keyword ${name}`, T.warnKeyword(T.keywords[wordFor(name, k)]!, short(got), k.picks.join(", "))); return null; }
      all[name] = got;
    }
    return (name) => all[name] ?? habitOf(n.type, name, n.fields);
  }
  /** `pitch`: for this time only; not given, it is as the others are. */
  private startSound(t: Thread, id: string, until: boolean, loop = false, pitch?: number): Playing | undefined {
    const by = t.sprite, sound = this.soundFor(t, id);
    if (sound === undefined) return undefined;
    const key = `${by.id} ${sound} ${pitch ?? ""}`, old = this.playing.get(key);
    if (loop && old?.loop && !old.voice.done) return old;
    // twice in one frame is once
    const same = old && old.by === by.actor && old.loop === loop && old.frame === this.frame && !old.voice.done;
    if (old && !same) old.voice.stop();
    const voice = same ? old.voice : this.speaker.play(sound, this.toneOf(by, pitch), loop);
    if (!voice) { if (this.speaker !== NO_SPEAKER) this.warn(by, id, "silent", T.warnSilent); this.playing.delete(key); return undefined; }
    const now = { key, sound, by: by.actor, source: by.id, scene: by.parent?.id, voice, until, loop, pitch: pitch ?? 0, frame: this.frame };
    if (pitch !== undefined) for (const [k, p] of this.playing) if (p.voice.done) this.playing.delete(k); // there may be any number of pitches
    this.playing.set(key, now);
    return now;
  }
  /** Volume or effects of this one changed: heard at once in what it is playing. */
  private retune(s: VmSprite): void { for (const p of this.playing.values()) if (p.by === s.actor) p.voice.set(this.toneOf(s, p.pitch)); }
  private toneOf(s: VmSprite, pitch = 0): Tone { return { volume: s.volume, pitch: clamp(s.pitch + pitch, -MAX_PITCH, MAX_PITCH), pan: s.pan }; }
  private hush(): void {
    for (const p of this.playing.values()) p.voice.stop();
    this.playing.clear();
    this.hushMicrobit();
  }

  private write(s: VmSprite, id: string, cell: Cell, value: Value): void {
    this.cells.assign(cell, this.ownership.known(this.into(s, id, cell.declaration, value)));
  }
  /** What a block puts into a variable, as it is. When that is not what the variable was said to hold, it is said. */
  private into(s: VmSprite, id: string, v: Variable, value: Value): Value {
    if (v.holds && !belongs(value, v.holds)) this.warn(s, id, "holds", T.warnHolds(v.name, T.holds[v.holds], short(glance(value))));
    return value;
  }
  private changeList(t: Thread, id: string, n: Node): void {
    const s = t.sprite, cell = this.cell(t, id, n);
    if (!cell) return;
    const list = cell.value;
    if (!isList(list)) { this.warn(s, id, "list", T.warnCellNoList(cell.declaration.name, short(glance(list)))); return; }
    const insert = n.type === "list_insert";
    if (insert && (!n.inputs.INDEX || !n.inputs.VALUE)) { this.warn(s, id, "lookup", T.warnInsertInput); return; }
    const at = n.type === "list_add" ? list.items.length : this.placeIn(s, n.inputs.INDEX ?? id, list, this.input(t, id, "INDEX"), insert);
    const put = n.type === "list_delete" ? undefined : this.input(t, id, "VALUE", true);
    if (at === null) return;
    if (put !== undefined && isDict(put)) { this.warn(s, id, "nested", T.warnCollectionItem); return; }
    if (put !== undefined && isList(put)) { this.warn(s, id, "nested", T.warnListInList); return; }
    this.cells.splice(cell, list, at, insert || n.type === "list_add" ? 0 : 1, put === undefined ? [] : [put]);
  }
  private dictionary(s: VmSprite, id: string, got: Value): DictValue {
    if (isDict(got)) return got;
    this.warn(s, id, "dict", T.warnNoDict(short(glance(got))));
    throw NO_ANSWER;
  }
  private key(s: VmSprite, id: string, got: Value): Key {
    if (isDictKey(got)) return got;
    this.warn(s, id, "key", T.warnBadKey(short(glance(got))));
    throw NO_ANSWER;
  }
  private changeDict(t: Thread, id: string, n: Node): void {
    const s = t.sprite, cell = this.cell(t, id, n);
    if (!cell) return;
    const dict = this.dictionary(s, n.inputs[CELL]!, cell.value);
    if (!n.inputs.KEY || (n.type === "dict_set" && !n.inputs.VALUE)) { this.warn(s, id, "entry", T.warnEntry); return; }
    const key = this.key(s, n.inputs.KEY, this.input(t, id, "KEY"));
    const value = n.type === "dict_set" ? this.input(t, id, "VALUE", true) : undefined;
    if (value !== undefined && isCollection(value)) { this.warn(s, n.inputs.VALUE!, "nested", T.warnCollectionItem); return; }
    const changed = this.ownership.change(dict, key, value);
    if (changed !== dict) this.cells.assign(cell, changed);
  }
  /** A retained actor keeps its definition even after leaving. Acting is checked at the command itself. */
  private matchRole(s: VmSprite, id: string, n: Node, val: (name: string) => Value): Actor | null {
    if (!n.inputs.WHO) { this.warn(s, id, "actor", T.warnRoleInput); throw NO_ANSWER; }
    const who = val("WHO");
    if (!isActor(who)) { this.warn(s, n.inputs.WHO, "actor", T.warnNoActor(short(glance(who)))); throw NO_ANSWER; }
    const instance = this.whoIs(who);
    return instance && instance.id === n.fields.TARGET ? who : null;
  }
  /** Like =, read each side once, even when the list is empty. A missing value is distinct from position zero. */
  private firstPosition(s: VmSprite, id: string, n: Node, val: (name: string) => Value): number | null {
    if (!n.inputs.LIST || !n.inputs.VALUE) { this.warn(s, id, "lookup", T.warnSearchInput); throw NO_ANSWER; }
    const list = val("LIST"), target = val("VALUE");
    if (!isList(list)) {
      this.warn(s, n.inputs.LIST, "list", T.warnNoList(short(glance(list))));
      throw NO_ANSWER;
    }
    const at = list.items.findIndex((item) => isEqual(item, target));
    if (at >= 0) return at;
    if (n.type !== "list_position") return null;
    this.warn(s, id, "missing", T.warnNotInList(short(glance(target))));
    throw NO_ANSWER;
  }
  /** A valid miss returns null only for a branch. Invalid inputs have no result in either form. */
  private lookup(s: VmSprite, id: string, n: Node, val: (name: string) => Value): Value | null {
    if (n.type === IF_KEY || n.type === "dict_item") {
      if (!n.inputs.DICT || !n.inputs.KEY) { this.warn(s, id, "lookup", T.warnDictInput); throw NO_ANSWER; }
      const dict = this.dictionary(s, n.inputs.DICT, val("DICT")), key = this.key(s, n.inputs.KEY, val("KEY"));
      const item = atKey(dict, key);
      if (item !== undefined) return item;
      if (n.type === IF_KEY) return null;
      this.warn(s, id, "key", T.warnNoKey(short(keyText(key))));
      throw NO_ANSWER;
    }
    if (!n.inputs.LIST || !n.inputs.INDEX) { this.warn(s, id, "lookup", T.warnLookupInput); throw NO_ANSWER; }
    const list = val("LIST"), given = val("INDEX");
    if (!isList(list)) {
      this.warn(s, n.inputs.LIST, "list", T.warnNoList(short(glance(list))));
      throw NO_ANSWER;
    }
    const at = readNumber(given);
    if (at === null || !Number.isInteger(at)) {
      this.warn(s, n.inputs.INDEX, "index", T.warnListIndex(short(glance(given))));
      throw NO_ANSWER;
    }
    if (at >= 0 && at < list.items.length) return list.items[at]!;
    if (n.type === IF_ITEM) return null;
    this.warn(s, id, "index", T.warnItem(short(glance(given)), list.items.length));
    throw NO_ANSWER;
  }
  /** Only insertion can name the position just after the last item. */
  private placeIn(s: VmSprite, id: string, { items }: ListValue, given: Value, insert: boolean): number | null {
    const at = readNumber(given);
    if (at !== null && Number.isInteger(at) && at >= 0 && (insert ? at <= items.length : at < items.length)) return at;
    this.warn(s, id, "index", (insert ? T.warnInsertAt : T.warnItem)(short(glance(given)), items.length));
    return null;
  }
  /** The list that a block is to do something with. Null, and that is said: it is none. */
  private listIn(s: VmSprite, id: string, n: Node, val: (name: string) => Value): ListValue | null {
    const got = val("LIST");
    if (isList(got)) return got;
    if (n.inputs.LIST) this.warn(s, id, "list", T.warnNoList(short(glance(got)))); // with nothing in there that was said
    return null;
  }
  /** Bind the name in a socket once, before evaluating the rest of the command. */
  private cell(t: Thread, id: string, n: Node): Cell | undefined {
    const node = t.program()?.nodes.get(n.inputs[CELL] ?? "");
    const cell = node && this.cells.at(this.varId(node), t.sprite);
    if (node && !cell) { this.nobody(t.sprite, id); return; }
    if (node && isCellBlock(node.type) && !cell?.declaration.constant) return cell;
    this.warn(t.sprite, id, "cell", cell?.declaration.constant ? T.warnConstant : T.warnNoCell);
  }
  private varId(n: Node): string { return String((n.fields.VAR as { id?: string } | undefined)?.id ?? ""); }

  private resize(s: VmSprite, size: number): void { s.size = clamp(size, MIN_SIZE, MAX_SIZE); }
  private target(s: VmSprite, blockId: string, what: unknown): { x: number; y: number } | null {
    if (what === MENU.mouse) return this.pointerOf(s);
    if (what === MENU.random) { // on the screen
      // Sample in camera space. Rounding world coordinates can move a corner outside a turned or zoomed view.
      const c = this.cameraFor(s), { width, height } = this.stage;
      const x = (this.draws.next() - 0.5) * width, y = (this.draws.next() - 0.5) * height;
      const p = fromScreen(c, { x, y }), check = toScreen(c, p);
      if (Math.abs(check.x) <= width / 2 && Math.abs(check.y) <= height / 2) return p;
      // A draw on the boundary can round outwards even without integer rounding. Allow for precision lost adding the camera offset.
      const slack = 8 * Number.EPSILON * Math.max(width, height, Math.max(Math.abs(c.x), Math.abs(c.y)) * (c.zoom / 100));
      const k = Math.max(0, 1 - 2 * slack / Math.min(width, height));
      return fromScreen(c, { x: x * k, y: y * k });
    }
    const o = this.original(what);
    if (o && !this.together(o, s)) { this.warn(s, blockId, "elsewhere", T.warnElsewhere); return null; }
    if (!o) this.nobody(s, blockId);
    return o && o !== s ? this.placeFor(s, o) : null;
  }

  // ---- reporters -------------------------------------------------------------------------------------

  private input(t: Thread, id: string, name: string, literal = false): Value {
    const program = t.program();
    const child = program?.nodes.get(id)?.inputs[name];
    if (!program) return "";
    if (!child) return unsaid(keywordOf(program.nodes.get(id)?.type ?? "", name)) ?? this.sorry(t.sprite, id);
    return (literal ? typed(program, child) : null) ?? this.value(t.sprite, program, child);
  }

  private gradients(s: VmSprite, program: Program, n: Node) {
    return gradients(program.nodes, n.inputs.LOSS, id => readNumber(this.value(s, program, id)) ?? NaN, id => {
      const node = program.nodes.get(id);
      if (!node || !isCellBlock(node.type)) return;
      const cell = this.cells.at(this.varId(node), s);
      if (cell && !cell.declaration.constant) return { key: cell, value: readNumber(cell.value) ?? NaN };
    });
  }

  private dateReading(s: VmSprite, id: string, n: Node, val: (name: string) => Value) {
    const instant = n.inputs.INSTANT ? val("INSTANT") : "", seconds = readNumber(instant);
    const zone = n.inputs.ZONE ? textOf(val("ZONE")) : "";
    if (seconds === null || !validInstant(seconds)) {
      this.warn(s, n.inputs.INSTANT ?? id, "instant", T.warnInstant(short(glance(instant))));
      return null;
    }
    const reading = inZone(seconds, zone);
    if (!reading) {
      this.warn(s, n.inputs.ZONE ?? id, "zone", T.warnZone(short(zone)));
      return null;
    }
    return reading;
  }

  private value(s: VmSprite, program: Program, id: string): Value {
    const n = program.nodes.get(id);
    if (!n) return "";
    const val = (name: string): Value => { const c = n.inputs[name]; return c ? this.value(s, program, c) : unsaid(keywordOf(n.type, name)) ?? this.sorry(s, id); };
    const how = (): ReturnType<typeof withHabits> | null => { const is = this.picked(s, program, id, n); return is && withHabits(n.type, is); };
    const either = (name: string): Value => { const c = n.inputs[name]; return (c ? typed(program, c) : null) ?? val(name); };
    const number = (name: string): number => this.numberIn(s, id, n, name, val(name));
    const truth = (name: string): boolean => this.truth(s, id, val(name));
    const place = (name: string, least: number): number => this.takenAs(s, id, n, name, number(name), (v) => Math.max(least, Math.round(v)));
    const reckon = (run: (...x: number[]) => number, ...names: string[]): Value => this.reckon(s, id, run, names.map((name, i) => [T.nthSlot(i + 1), val(name)]), undefined, manyOf(n.type));
    const compared = (test: Comparison): boolean => {
      const result = compare(either("A"), either("B"), test);
      if (typeof result === "boolean") return result;
      this.warn(s, id, "order", result);
      return false;
    };
    if (s.kind === "app" && needsScene(n.type)) { this.warn(s, id, "place", T.warnNoPlaceValue); return n.type.startsWith("sensing_touching") ? false : 0; }
    switch (n.type) {
      case "la_number": { const v = n.fields.NUM as Value; return (typeof v === "string" && (readFraction(v) ?? readComplex(v))?.value) || toNumber(v); }
      case TABLE: {
        const one = (input: string, at: readonly number[] | null): Scalar => { const c = n.inputs[input]; return c ? this.element(s, id, at, this.value(s, program, c)) : 0; };
        const elsewhere = one(FILL, null);
        return scattered(n.shape, elsewhere, n.places.map(({ input, at }) => [at, one(input, at)] as const));
      }
      case FILLED: case TABULATE: case RANDOM_TABLE: {
        const shape = this.sizes(s, id, n, val);
        if (!shape) return NaN;
        if (n.type === RANDOM_TABLE) return generated(shape, n.fields.FN === "randn" ? () => normal(this.draws.next) : this.draws.next);
        if (n.type === FILLED) return full(shape, this.element(s, id, null, val("VALUE")));
        const at = n.axes.map((index) => ({ index, k: 0 as Value }));
        this.counting.push(...at); // how long the axes are was worked out before: there the letters mean nothing
        try { return tabulate(shape, (...index) => { index.forEach((k, d) => { at[d]!.k = k; }); return this.element(s, id, index, val("EACH")); }); } finally { this.counting.length -= at.length; }
      }
      case RESHAPE: {
        const held = val("A"), shape = this.sizes(s, id, n, val), given = isMany(held) ? held : readNumber(held);
        if (!shape) return NaN;
        if (given === null) { this.notNumber(s, id, T.nthSlot(1), held); return NaN; }
        const has = placesOfShape(shapeOf(given));
        if (has !== placesOfShape(shape)) { this.warn(s, id, "size", T.warnReshape(sizeText(shapeOf(given)), has, sizeText(shape), placesOfShape(shape))); return NaN; }
        const is = this.picked(s, program, id, n);
        return is ? reshaped(given, shape, is("FILL") === "columns") : NaN;
      }
      case AT: case WITH: return this.inPlace(s, id, n, val);
      case "op_transpose": case "op_adjoint": case "op_inverse": case "op_expm": case "op_det": case "op_trace": case "op_norm": case "op_normalize": case "op_diagonal": case "op_eigenvalues": case "op_eigenvectors": case "op_singularvalues": case "op_leftsingular": case "op_rightsingular":
      case "op_real": case "op_imag": case "op_modulus": case "op_angle": case "op_conj": { const by = how(); return by ? this.reckoned(s, id, by, [[T.nthSlot(1), val("A")]]) : NaN; }
      case "op_complexpolar": { const by = how(); return by ? this.reckoned(s, id, by, ["A", "B"].map((name, i) => [T.nthSlot(i + 1), val(name)] as const)) : NaN; }
      case "op_realharmonic": case "op_complexharmonic": case "op_spinharmonic": {
        const spun = n.type === "op_spinharmonic", given = ["A", "B", "C", "D", ...(spun ? ["E"] : [])].map((name, i) => [T.nthSlot(i + 1), val(name)] as const), odd = given.slice(0, spun ? 3 : 2).find(([, v]) => !isWhole(isMany(v) ? v : readNumber(v) ?? 0));
        const by = how();
        return by ? this.reckoned(s, id, by, given, odd ? T.warnNeedsWhole(odd[0]) : undefined) : NaN;
      }
      case "op_polyroots": { const v = this.asRow(s, id, T.nthSlot(1), val("A")); const by = how(); return v === null || !by ? NaN : this.reckoned(s, id, by, [[T.nthSlot(1), v]]); }
      case SEQUENCE: return this.inTurn(s, id, n, val);
      case "op_matrixfn": return this.reckoned(s, id, manyOf(n.type, n.fields.FN), [[T.nthSlot(1), val("A")]]);
      case "op_matmul": case "op_dot": case "op_cross": case "op_cross2": case "op_kron": case "op_outer": case "op_linearsolve": { const by = how(); return by ? this.reckoned(s, id, by, [[T.nthSlot(1), val("A")], [T.nthSlot(2), val("B")]]) : NaN; }
      case TRUTH: return n.fields.IS === "true";
      case "la_text": case BIRTH_VALUE: return String(n.fields.TEXT ?? "");
      case ACTION: return { action: n.ref, receiver: reference(s) };
      case "actor_clones": {
        const id = n.fields.TARGET === MENU.self ? s.id : n.fields.TARGET;
        const scene = this.sceneOf(s);
        const present = this.sprites.filter(q => q.clone && q.parent === scene && q.id === id && this.inPlay(q));
        return { items: present.sort((a,b) => a.born! - b.born!).map(reference) };
      }
      case "actor_isclone": return s.clone;
      case "actor_me": return reference(s);
      case CAN: return n.inputs[WHO] !== undefined && typeof this.receiver(val(WHO), n.ref) !== "string";
      case "actor_x": case "actor_y": case "actor_direction": case "actor_size": case "actor_costumenumber": case "actor_costumename": {
        const target = val("WHO"), who = n.inputs.WHO && this.whom(s, n.inputs.WHO, target);
        if (!who) {
          if (n.type === "actor_costumename") throw NO_ANSWER;
          return NaN;
        }
        return this.attribute(s, id, who, n.type);
      }
      case "dict_empty": return { pairs: [] };
      case "dict_length": {
        if (!n.inputs.DICT) { this.warn(s, id, "dict", T.warnDictRequired); throw NO_ANSWER; }
        return this.dictionary(s, n.inputs.DICT, val("DICT")).pairs.length;
      }
      case "list_empty": return { items: [] };
      case "text_split": { const by = textOf(val("BY")), text = textOf(val("TEXT")); return { items: by === "" ? [...text] : text.split(by) }; }
      case "text_joinlist": { const list = this.listIn(s, id, n, val), by = textOf(val("BY")); return list ? list.items.map(textOf).join(by) : ""; }
      case "list_position": return this.firstPosition(s, id, n, either)!;
      case "list_contains": return this.firstPosition(s, id, n, either) !== null;
      case "list_length": return this.listIn(s, id, n, val)?.items.length ?? NaN;
      case "dict_item": case "list_item": return this.lookup(s, id, n, val)!;
      case "motion_x": case "motion_y": case "motion_direction": case "looks_size": case "looks_costumenumber": case "looks_costumename":
        return this.attribute(s, id, s, n.type);
      case "motion_distance": return this.apart(s, this.whereIs(s, id, n))[habitOf(n.type, READ, n.fields) as keyof Apart];
      case "motion_distancexy": return this.apart(s, { x: number("X"), y: number("Y") })[habitOf(n.type, READ, n.fields) as keyof Apart];
      case RAY: { const { hit, reach, to, actor } = this.ray(s, id, n, number); return { hit, distance: reach, x: to.x, y: to.y, actor:actor ?? NaN }[habitOf(n.type, MET, n.fields) as "hit" | "distance" | "x" | "y"]; }
      case "la_note": return Number(n.fields.NOTE);
      case "control_tempo": return this.beat.tempo;
      case "control_beat": return this.beat.line(1) + 1;
      case "sound_volume": return s.volume;
      case "looks_costumepicture": { const p = this.pictureOf(String(n.fields.COSTUME)); if (!p) this.nobody(s, id); return p ?? NaN; }
      case "picture_oftable": {
        const is = this.picked(s, program, id, n);
        return is ? this.colouredIn(s, id, is, val("TABLE"), number("DECADES"), n.inputs.MOST === undefined ? null : number("MOST")) : NaN;
      }
      case "picture_aspng": return this.writtenAs(this.picture(s, id, val("PICTURE")), { format: "png" });
      case "picture_aslossy": {
        const p = this.picture(s, id, val("PICTURE")), asked = number("QUALITY"), quality = Math.min(100, Math.max(0, asked)), format = n.fields.FORMAT === "jpeg" ? "jpeg" : "webp";
        if (quality !== asked) this.warn(s, id, "quality", T.warnQuality(textOf(asked), quality));
        if (p && format === "jpeg" && seeThrough(p.dots!)) this.warn(s, id, "see-through", T.warnNoSeeThrough);
        return this.writtenAs(p, { format, quality });
      }
      case "picture_pixels": { const p = this.picture(s, id, val("PICTURE")); return p ? pixelsOf(p.dots!, n.fields.AS === "gray") : NaN; }
      case "picture_size": { const p = this.picture(s, id, val("PICTURE")); return p ? p.dots![n.fields.SIDE === "height" ? "height" : "width"] : NaN; }
      case "sensing_touchingcategory": if (!this.original(n.fields.TARGET)) this.nobody(s, id); return this.touchingCategory(s, n.fields.TARGET, n.fields.MINE, n.fields.THEIRS);
      case "sensing_touching": if (!this.original(n.fields.TARGET) && n.fields.TARGET !== MENU.edge && n.fields.TARGET !== MENU.mouse) this.nobody(s, id); return this.touching(s, n.fields.TARGET);
      case "sensing_touchingxy": return s.visible && this.inPlay(s) && hit(s, this.mask(s), number("X"), number("Y"));
      case "sensing_key": {
        const key = String(n.fields.KEY);
        return key === MENU.any ? this.held.size + this.tapped.size > 0 : this.held.has(key) || this.tapped.has(key);
      }
      case "sensing_pad": {
        const button = String(n.fields.BUTTON);
        return button === MENU.any ? this.pads.held.size + this.padTapped.size > 0 : this.pads.held.has(button) || this.padTapped.has(button);
      }
      case "sensing_axis": return this.pads.sticks[String(n.fields.AXIS)] ?? 0;
      case "microbit_button": case "microbit_tilted": { const q = askedOf(n); return !!this.microbitFor(s, id)?.on.has(q) || this.microbitNews.has(q); }
      case "microbit_tilt": return this.microbitFor(s, id)?.tilt[n.fields.DIRECTION as Direction] ?? 0;
      case "microbit_loudness": return this.microbitSound(s, id)?.level ?? 0;
      case "la_leds": return String(n.fields.LEDS);
      case "sensing_mousedown": return this.mouse.down || this.clicked;
      case "sensing_mousex": return this.pointerOf(s).x;
      case "sensing_mousey": return this.pointerOf(s).y;
      case "camera_x": return this.cameraOf(s).x;
      case "camera_y": return this.cameraOf(s).y;
      case "camera_zoom": return this.cameraOf(s).zoom;
      case "camera_angle": return this.cameraOf(s).angle;
      case "op_add": return reckon((a, b) => a + b, "A", "B");
      case "op_subtract": return reckon((a, b) => a - b, "A", "B");
      case "op_multiply": return reckon((a, b) => a * b, "A", "B");
      case "op_divide": return reckon((a, b) => a / b, "A", "B");
      case "op_mod": return reckon(mod, "A", "B");
      case "op_round": return reckon(Math.round, "A");
      case "datetime_zone": {
        try {
          const name = new Intl.DateTimeFormat().resolvedOptions().timeZone;
          if (name) return name;
        } catch { /* the host has no Intl */ }
        this.warn(s, id, "zone", T.warnDeviceZone);
        return "";
      }
      case "datetime_now": return this.unixSeconds();
      case "la_zone": return String(n.fields.ZONE ?? "");
      case "datetime_format": case "datetime_part": {
        const reading = this.dateReading(s, id, n, val);
        if (!reading) return n.type === "datetime_format" ? "" : NaN;
        if (n.type === "datetime_format") return dateText(reading);
        const part = DATE_PARTS.find((p) => p === n.fields.PART);
        if (part) return reading[part];
        this.nobody(s, id);
        return NaN;
      }
      case "op_seed": return this.draws.state ?? "";
      case "op_sha256": return sha256(textOf(val("A"))).digest;
      case "op_sha256state": {
        const message = textOf(val("A")), group = readNumber(val("GROUP")), round = readNumber(val("ROUND"));
        const words = group !== null && round !== null ? roundsOf(message, group)?.[round] : undefined;
        if (!words) this.warn(s, id, "round", T.warnRound);
        return words ?? "";
      }
      case "op_encode64": return encode64(textOf(val("A")));
      case "op_decode64": {
        const input = textOf(val("A"));
        try { return decode64(input); } catch { this.warn(s, id, "base64", T.warnBase64); return ""; }
      }
      case "op_weight": case "op_gradient": {
        const cell = program.nodes.get(n.inputs.CELL ?? "");
        if (!cell || !isCellBlock(cell.type)) { this.warn(s, id, "cell", T.warnNoCell); return NaN; }
        if (n.type === "op_weight") return val(CELL);
        const target = this.cells.at(this.varId(cell), s);
        const d = target && this.gradients(s, program, n)?.by.get(target);
        if (d === undefined) this.warn(s, id, "gradient", T.warnGradient);
        return d ?? NaN;
      }
      case "op_randomint": { // whole numbers, both ends included
        const y = reckon((a, b) => (Number.isSafeInteger(a) && Number.isSafeInteger(b) ? Math.min(a, b) + Math.floor(this.draws.next() * (Math.abs(b - a) + 1)) : Infinity), "A", "B");
        if (y !== Infinity) return y;
        this.warn(s, id, "result", T.warnNotWhole);
        return NaN;
      }
      case "op_randomreal": return reckon((a, b) => randomBetween(a, b, this.draws.next()), "A", "B");
      case "op_gt": return compared((c) => c > 0);
      case "op_lt": return compared((c) => c < 0);
      case "op_equals": return isEqual(either("A"), either("B"));
      case "op_ge": return compared((c) => c >= 0);
      case "op_le": return compared((c) => c <= 0);
      case "op_ne": return !isEqual(either("A"), either("B"));
      case "op_approx": return compared("approx");
      case "op_choose": return either(truth("COND") ? "A" : "B"); // the other one is not worked out
      case "op_and": return truth("A") && truth("B");
      case "op_or": return truth("A") || truth("B");
      case "op_not": return !truth("A");
      case "op_gate": {
        const a = truth("A"), b = truth("B"), gate = n.fields.GATE;
        return gate === "xor" ? a !== b : gate === "xnor" ? a === b : gate === "nand" ? !(a && b) : !(a || b);
      }
      case "op_length": return [...textOf(val("A"))].length;
      case "op_part": {
        const all = [...textOf(val("A"))], many = Math.min(place("B", 0), all.length);
        return (n.fields.SIDE === "last" ? all.slice(all.length - many) : all.slice(0, many)).join("");
      }
      case "op_substring": return [...textOf(val("A"))].slice(place("B", 1) - 1, place("C", 0)).join("");
      case "op_has": {
        const text = textOf(val("A")), what = textOf(val("B")), how = n.fields.HOW;
        return how === "start" ? text.startsWith(what) : how === "end" ? text.endsWith(what) : text.includes(what);
      }
      case "op_find": return findText(textOf(val("A")), textOf(val("B")));
      case "op_count": return countText(textOf(val("A")), textOf(val("B")));
      case "op_replace": return replaceText(textOf(val("A")), textOf(val("B")), textOf(val("C")));
      case "op_recase": { const text = textOf(val("A")), how = n.fields.HOW; return how === "upper" ? text.toUpperCase() : how === "lower" ? text.toLowerCase() : text.trim(); }
      case "op_frombase": { const a = textOf(val("A")), base = String(n.fields.FN), y = fromBase(a, Number(base)); if (Number.isNaN(y)) this.warn(s, id, "result", T.warnDigits(short(a), base)); return y; }
      case "op_join": return textOf(val("A")) + textOf(val("B"));
      case "op_format": return fill(readTemplate(String(n.fields.TEMPLATE)), (slot) => val(SLOT + slot), (slot, got) => this.notNumber(s, id, slot, got));
      case "op_sum": case "op_product": case "op_integral": case "op_derivative": case "op_solve": {
        if (n.type in SUMS) return this.series(s, id, n, val);
        return this.along(s, id, n, val);
      }
      case SUBS: {
        const were = this.counting.length;
        try {
          for (const q of n.cases) { const k = val(WHERE + q); this.counting.push({ index: q, k }); }
          return val("BODY");
        } finally { this.counting.length = were; }
      }
      case "op_index": {
        for (let i = this.counting.length - 1; i >= 0; i--) if (this.counting[i]!.index === n.index) return this.counting[i]!.k;
        const k = n.outsideCall ? undefined : this.args?.get(n.index ?? "");
        if (k !== undefined) return k;
        if (n.index && isCallOutput(n.index) && this.args) {
          this.warn(s, id, "outside", T.warnNoAnswer);
          throw NO_ANSWER;
        }
        this.warn(s, id, "outside", T.warnOutside);
        return 0;
      }
      case "data_get": case CONSTANT_BLOCK: {
        const cell = this.cells.at(this.varId(n), s);
        if (!cell) this.nobody(s, id);
        return cell?.value ?? 0;
      }
      case "argument_reporter_string_number": case "argument_reporter_boolean": {
        const v = this.args?.get(n.ref);
        if (v === undefined) this.warn(s, id, "outside", T.warnParamOutside);
        return v ?? 0;
      }
      case "control_stopwatch": return this.remembered(s, id, n, n.type, STOPWATCH, val) ?? NaN;
      case TIMED_BLOCK: {
        const fn = String(n.fields.FN);
        if (!isTimed(fn)) throw new Error(`no function ${fn}`);
        return this.remembered(s, id, n, fn, TIMED[fn], val) ?? NaN;
      }
      default: { const c = calcOf(n.type); return c ? this.calculated(s, id, c, n.type, fnOf(n.type, n.fields), val) : ""; }
    }
  }
  /** One step of a block that remembers. How long it was since the last one is said here and nowhere else: provisional, see timed.ts. */
  private remembered<O extends Out>(s: VmSprite, id: string, n: Node, fn: string, { inputs, go }: { inputs: readonly Parameter[]; go: Go<O> }, val: (name: string) => Value): O | null {
    const old = s.memory.get(id), was = old?.fn === fn ? old : undefined;
    if (was?.frame === this.frame) return was.out as O;
    const x: number[] = [];
    for (const [i, { name, start, least, most }] of inputs.entries()) {
      if (start === "may" && !n.inputs[name]) { x.push(0); continue; }
      const got = val(name), slot = T.nthSlot(i + 1);
      if (typeof start === "string") { x.push(Number(this.truth(s, id, got))); continue; }
      const given = readNumber(got), v = given ?? 0;
      if (given === null) this.notNumber(s, id, slot, got);
      const held = v + 0 < least ? least : v > most ? most : v; // NaN stays
      if (held !== v) this.warn(s, id, `as ${name}`, T.warnTakenAs(slot, textOf(v), textOf(held)));
      x.push(held);
    }
    if (!x.every(Number.isFinite)) return null; // it knows what it knew, and goes on from there
    const { now, out } = go(was?.now ?? null, x, was ? (this.frame - was.frame) / this.framesPerSecond : 0, this.draws.next);
    if (![out].flat().every((v) => typeof v === "boolean" || Number.isFinite(v)) || !now.every(Number.isFinite)) { s.memory.delete(id); this.warn(s, id, "result", T.warnBlockNoResult); return null; }
    s.memory.set(id, { fn, frame: this.frame, out, now });
    return out;
  }
  private calculated(s: VmSprite, id: string, c: Calc, type: string, fn: unknown, val: (name: string) => Value): Value {
    const run = runOf(c, fn);
    if (!run) throw new Error(`no function ${String(fn)}`);
    const given = inputsOf(c, fn).map((name, i) => { const k = keywordOf(type, name); return [k ? T.keywords[wordFor(name, k)]! : T.nthSlot(i + 1), val(name)] as const; }), x = given.map(([, v]) => readNumber(v) ?? 0);
    if (!given.some(([, v]) => isMany(v)) && type === "op_fn3" && fn === "clamp" && x[1]! > x[2]!) this.warn(s, id, "ends", T.warnEnds);
    const odd = wholeOf(type, fn).filter((i) => { const v = given[i]![1]; return !isWhole(isMany(v) ? v : x[i]!); });
    return this.reckon(s, id, run, given, odd.length ? T.warnNeedsWhole(given[odd[0]!]![0]) : undefined, manyOf(type, fn));
  }
  /** Words count as 0, and that is said. NaN goes through whatever is done with it; the block where it came up says so, and no other. */
  private reckon(s: VmSprite, id: string, run: (...x: number[]) => number | string, given: readonly (readonly [string, Value])[], reason: string = T.warnBlockNoResult, many?: ReturnType<typeof manyOf>): Value {
    if (given.some(([, v]) => isMany(v))) return this.reckoned(s, id, many, given, reason);
    const x = given.map(([slot, v]) => { const n = readNumber(v); if (n === null) this.notNumber(s, id, slot, v); return n ?? 0; });
    if (x.some(Number.isNaN)) return NaN;
    const y = run(...x);
    if (Number.isNaN(y)) this.warn(s, id, "result", reason);
    return y;
  }
  /** The same where something is complex or has axes. What cannot be done with it is said, and there is no result; it does not count as 0. */
  private reckoned(s: VmSprite, id: string, how: ReturnType<typeof manyOf>, given: readonly (readonly [string, Value])[], reason: string = T.warnBlockNoResult): Value {
    return this.tried(s, id, how, given, (x) => {
      const y = how!.run(...x);
      if (!x.some(hasNaN)) {
        const lost = typeof how!.lost === "function" ? how!.lost(x) : how!.lost;
        if (hasNaN(y)) this.warn(s, id, "result", lost ? T.warnLost[lost] : reason);
        else { const why = how!.unsure?.(x, y); if (why) this.warn(s, id, "unsure", T.warnUnsureOf[why]); }
      }
      return y;
    }) ?? NaN;
  }
  /** What is given, as numbers, and what is done with them; null, and that is said, when it cannot be. */
  private tried<R>(s: VmSprite, id: string, how: { axes?: boolean; real?: true; asks?: Asked | ((x: readonly (number | Many)[]) => Asked) } | undefined, given: readonly (readonly [string, Value])[], run: (x: (number | Many)[]) => R): R | null {
    let lost = false;
    const x = given.map(([slot, v]): number | Many => {
      if (isMany(v) && how && (how.axes || !hasAxes(v)) && !(how.real && isComplex(v))) return v;
      if (isMany(v) && how?.axes && hasAxes(v)) { this.warn(s, id, `slot ${slot}`, T.warnComplexTable(slotName(slot), sizeText(shapeOf(v)))); lost = true; return 0; }
      const n = readNumber(v);
      if (n === null) { this.notNumber(s, id, slot, v); lost ||= isMany(v); }
      return n ?? 0;
    });
    if (lost) return null;
    try { return run(x); } catch (e) {
      if (!(e instanceof ShapeError)) throw e;
      const asks = typeof how!.asks === "function" ? how!.asks(x) : how!.asks;
      this.warn(s, id, "shapes", asks ? T.warnAsks[asks](sizeText(shapeOf(x.find((q) => shapeOf(q).length) ?? x[0]!))) : T.warnShapes(x.map(shapeOf), e.axes));
      return null;
    }
  }
  /** ∫, a slope and a root. What is worked out on the way may be complex or a table as well, each number in it by itself; an integral goes along one number, and a slope and a root are at anything. */
  private along(s: VmSprite, id: string, n: Node, val: (name: string) => Value): Value {
    const asked = (name: string, called: string): number | Many => { const v = val(name), x = isMany(v) ? v : readNumber(v); if (x === null) this.notNumber(s, id, called, v); return x ?? 0; };
    const place = (name: string, called: string): Scalar => { const x = asked(name, called); if (!hasAxes(x)) return x as Scalar; this.notNumber(s, id, called, x); lost = true; return 0; };
    let lost = false;
    const roots = n.type === "op_solve", ends = n.type === "op_integral" ? [place("FROM", T.sumFrom), place("TO", T.sumTo)] as const : null, where = ends ? 0 : asked("AT", T.atPoint);
    if (lost) return NaN;
    const at: { index: string | undefined; k: Value } = { index: n.index, k: 0 }, each = (k: number | Many): number | Many => { at.k = k; return asked("EACH", T.sumEach); };
    this.counting.push(at); // the ends were worked out before: the letter means nothing there
    try {
      const y = ends ? integralOf(each, ...ends, () => this.warn(s, id, "unsure", T.warnUnsure)) : roots ? rootOf(each, where) ?? NaN : derivativeOf(each, where);
      if (hasNaN(y)) this.warn(s, id, "result", roots ? T.warnNoRoot : T.warnBlockNoResult);
      return y;
    } catch (e) {
      const why = e instanceof Uneven ? T.warnUneven(sizeText(e.first), sizeText(e.then)) : e instanceof Unequal ? T.warnUnequal(e.unknowns, e.equations) : e instanceof Sideways ? T.warnSideways : null;
      if (why === null) throw e;
      this.warn(s, id, "shapes", why);
      return NaN;
    } finally { this.counting.pop(); }
  }
  /** ∑ and ∏. What is worked out each time may be a table as well: added place by place, multiplied as matrices. */
  private series(s: VmSprite, id: string, n: Node, val: (name: string) => Value): Value {
    const end = (name: string, called: string): number => { const v = val(name), x = readNumber(v); if (x === null) this.notNumber(s, id, called, v); return x ?? 0; };
    const from = end("FROM", T.sumFrom), to = end("TO", T.sumTo), adds = SUMS[n.type]!, at: { index: string | undefined; k: Value } = { index: n.index, k: 0 };
    if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to)) { this.warn(s, id, "result", T.warnBounds); return NaN; }
    let all: number | Many = adds ? 0 : 1;
    this.counting.push(at); // the ends were worked out before: the letter means nothing there
    try {
      for (let k = from; k <= to; k++) {
        at.k = k;
        const v = val("EACH"), x = isMany(v) ? v : readNumber(v);
        if (x === null) this.notNumber(s, id, T.sumEach, v);
        const next = x ?? 0;
        if (typeof all === "number" && typeof next === "number") { all = adds ? all + next : all * next; continue; }
        try { all = joined(adds, all, next); } catch (e) {
          if (!(e instanceof ShapeError)) throw e;
          this.warn(s, id, "shapes", T.warnSeriesShapes(sizeText(shapeOf(all)), k, sizeText(shapeOf(next))));
          return NaN;
        }
      }
    } finally { this.counting.pop(); }
    if (hasNaN(all)) this.warn(s, id, "result", T.warnBlockNoResult);
    return all;
  }
  /** A list as a vector, where a row of numbers is asked for. What is in it that is no number counts as 0, and that is said. Null, and that is said: there is nothing in it. */
  private asRow(s: VmSprite, id: string, slot: string, v: Value): Value | null {
    if (!isList(v)) return v;
    if (!v.items.length) { this.warn(s, id, `slot ${slot}`, T.warnEmptyRow(slotName(slot))); return null; }
    return fromFlat([v.items.length], v.items.map((q) => { if (isMany(q) && !hasAxes(q)) return q as Scalar; const x = readNumber(q); if (x === null) this.notNumber(s, id, slot, q); return x ?? 0; }));
  }
  /** Everything the letter goes through, and what comes of it each time: both side by side, and each by itself. Null, and that is said: there is no such table. */
  private listed(s: VmSprite, id: string, n: Node, val: (name: string) => Value): [Value, Value, Value] | null {
    const [from, to, step] = ["FROM", "TO", "STEP"].map((name) => this.numberIn(s, id, n, name, val(name))) as [number, number, number], rounds = step && Number.isFinite(from) && Number.isFinite(step) ? stepsIn(from, to, step) : 0;
    if (!rounds) { this.warn(s, id, "result", step ? T.warnTableEnds : T.warnTableStep); return null; }
    if (!(rounds <= MOST_PLACES)) { this.warn(s, id, "size", T.warnTooMany(String(rounds), MOST_PLACES)); return null; }
    const at: { index: string | undefined; k: Value } = { index: n.index, k: 0 }, went: number[] = [], rows: Scalar[] = [], beside: Scalar[] = [];
    let first: readonly number[] | null = null;
    this.counting.push(at); // the ends were worked out before: the letter means nothing there
    try {
      for (let k = 0; k < rounds; k++) {
        const x = k ? from + k * step : from;
        at.k = x;
        const v = val("EACH"), y = isMany(v) ? v : readNumber(v);
        if (y === null) this.notNumber(s, id, T.tableEach, v);
        const shape = shapeOf(y ?? 0), one = flat(y ?? 0);
        first ??= shape;
        if (shape.length > 1) { this.warn(s, id, "shapes", T.warnTableRow(sizeText(shape))); return null; }
        if (shape.length !== first.length || shape[0] !== first[0]) { this.warn(s, id, "shapes", T.warnUneven(sizeText(first), sizeText(shape))); return null; }
        if (rounds * (one.length + 1) > MOST_PLACES) { this.warn(s, id, "size", T.warnTooMany(sizeText([rounds, one.length + 1]), MOST_PLACES)); return null; }
        went.push(x); beside.push(x);
        for (const q of one) { rows.push(q); beside.push(q); }
      }
    } finally { this.counting.pop(); }
    return [fromFlat([rounds, beside.length / rounds], beside), fromFlat([rounds], went), fromFlat([rounds, ...first!], rows)];
  }
  /** Each out of the one before it, all of them along a new first axis. */
  private inTurn(s: VmSprite, id: string, n: Node, val: (name: string) => Value): Value {
    const asked = (name: string, called: string): number | Many => { const v = val(name), x = isMany(v) ? v : readNumber(v); if (x === null) this.notNumber(s, id, called, v); return x ?? 0; };
    const first = asked("FIRST", T.sequenceFirst), wanted = val("COUNT"), count = readNumber(wanted), shape = shapeOf(first);
    if (count === null || !Number.isSafeInteger(count) || count < 1) { this.warn(s, id, "size", T.warnSequenceCount(short(glance(wanted)))); return NaN; }
    if (count * placesOfShape(shape) > MOST_PLACES) { this.warn(s, id, "size", T.warnTooMany(sizeText([count, ...shape]), MOST_PLACES)); return NaN; }
    const all: (number | Many)[] = [first], before: { index: string | undefined; k: Value } = { index: n.axes[0], k: first }, at: { index: string | undefined; k: Value } = { index: n.axes[1], k: 1 };
    this.counting.push(before, at);
    try {
      for (let k = 2; k <= count; k++) {
        at.k = k;
        const next = asked("EACH", T.sequenceEach), now = shapeOf(next);
        if (now.length !== shape.length || now.some((q, d) => q !== shape[d])) { this.warn(s, id, "shapes", T.warnUneven(sizeText(shape), sizeText(now))); return NaN; }
        all.push(next); before.k = next;
      }
    } finally { this.counting.length -= 2; }
    return shape.length ? stack(all, 0) : fromFlat([count], all as Scalar[]);
  }
  /** How long the axes of a table are that is worked out. Null: one of them cannot be, or there would be too many places; that is said. */
  private sizes(s: VmSprite, id: string, n: Node, val: (name: string) => Value): number[] | null {
    const given = n.axes.map((q) => val(SIZE + q)), shape = given.map((v) => readNumber(v)), odd = shape.findIndex((x) => x === null || !Number.isSafeInteger(x) || x < 1);
    if (odd >= 0) { this.warn(s, id, "size", T.warnSize(odd, short(glance(given[odd]!)))); return null; }
    if (placesOfShape(shape as number[]) > MOST_PLACES) { this.warn(s, id, "size", T.warnTooMany(sizeText(shape as number[]), MOST_PLACES)); return null; }
    return shape as number[];
  }
  /** The number in one place, or the same table with another number there. An index that is not there is said, and there is no result. */
  private inPlace(s: VmSprite, id: string, n: Node, val: (name: string) => Value): Value {
    const held = val("A"), given = Array.from({ length: n.indices }, (_, i) => val(INDEX_AT + i)), put = n.type === WITH ? this.element(s, id, null, val("VALUE")) : 0;
    if (!hasAxes(held)) { this.warn(s, id, "axes", T.warnNoTable(short(textOf(held)))); return NaN; }
    const shape = shapeOf(held), at = given.map((v) => readNumber(v));
    if (shape.length !== at.length) { this.warn(s, id, "axes", T.warnIndices(sizeText(shape), shape.length, at.length)); return NaN; }
    const odd = at.findIndex((x, d) => x === null || !Number.isInteger(x) || x < 0 || x >= shape[d]!);
    if (odd >= 0) { this.warn(s, id, "index", T.warnIndex(odd, short(glance(given[odd]!)), shape[odd]!)); return NaN; }
    return n.type === AT ? elementAt(held, at as number[]) : replaced(held, at as number[], put);
  }
  /** What stands in one place of a table: one number, and nothing else. `at`: null when it is one for many places. */
  private element(s: VmSprite, id: string, at: readonly number[] | null, v: Value): Scalar {
    const x = isMany(v) && !hasAxes(v) ? v as Scalar : readNumber(v);
    if (x === null) this.warn(s, id, `element ${at}`, T.warnElement(at?.join(", ") ?? null, hasAxes(v) ? sizeText(shapeOf(v)) : null, short(glance(v))));
    return x ?? (isMany(v) ? NaN : 0);
  }
  /** For a block that does something with a number and hands none on: words and NaN count as 0, and both are said. */
  private numberIn(s: VmSprite, id: string, n: Node, name: string, v: Value): number {
    const x = readNumber(v);
    if (x === null) this.notNumber(s, id, slotOf(n, name), v);
    else if (Number.isNaN(x)) this.warn(s, id, "NaN", T.warnNaN);
    return x || 0;
  }
  /** The number a block goes by when it can do nothing with quite this one. Said, unless that is only the last digits. */
  private takenAs(s: VmSprite, id: string, n: Node, name: string, x: number, as: (x: number) => number): number {
    const y = as(x) + 0; // never -0
    if (!isApprox(x, y)) { const slot = slotOf(n, name); this.warn(s, id, `as ${name}`, T.warnTakenAs(slot, textOf(x), textOf(y))); }
    return y;
  }
  /** Whether a condition holds. Words are neither yes nor no: that is said, and they go by the rule of toBool. */
  private truth(s: VmSprite, id: string, v: Value): boolean {
    const holds = toBool(v), { kind, value } = classify(v);
    if (kind === "text") this.warn(s, id, "condition", T.warnCondition(short(value), holds));
    else if (kind !== "number" && kind !== "boolean") this.warn(s, id, "condition", T.warnManyCondition(short(glance(v))));
    return holds;
  }
  /** A sprite reports the same state to itself and to anyone holding its number. */
  private attribute(s: VmSprite, id: string, who: VmSprite, type: string): number | string {
    switch (type) {
      case "motion_x": case "actor_x": return who.x;
      case "motion_y": case "actor_y": return who.y;
      case "motion_direction": case "actor_direction": return who.direction;
      case "looks_size": case "actor_size": return who.size;
      case "looks_costumenumber": case "actor_costumenumber": return who.costumeIds.indexOf(who.costumeId) + 1;
      case "looks_costumename": case "actor_costumename": {
        const costume = this.costumes.find((c) => c.id === who.costumeId);
        if (costume) return costume.name;
        this.nobody(s, id);
        throw NO_ANSWER;
      }
      default: throw new Error(type);
    }
  }
  /** The sprite that a block is to read something of. When there is none it is said, and there is no answer. */
  private whom(s: VmSprite, id: string, v: Value): VmSprite | undefined {
    if (!isActor(v)) { this.warn(s, id, "actor", T.warnNoActor(short(glance(v)))); return undefined; }
    const who = this.whoIs(v);
    if (!who) this.warn(s, id, "actor", T.warnActorLost(textOf(v))); else if (who.kind !== "sprite") this.warn(s, id, "actor", T.warnActorNowhere(textOf(v))); else return who;
    return undefined;
  }
  /** What a menu is set to is not there, or there was nothing to pick. */
  private nobody(s: VmSprite, id: string): void { this.warn(s, id, "nobody", T.warnNobody); }
  private warn(s: VmSprite, blockId: string, why: string, text: string): void {
    this.onDiagnostic({ severity: "warning", who: s.id, where: blockId, why, text });
  }
  /** Nothing stands in a slot that was read: the program is not finished there. It goes on as if with no. */
  private sorry(s: VmSprite, blockId: string): boolean {
    this.warn(s, blockId, "sorry", T.warnSorry);
    return false;
  }
  private notNumber(s: VmSprite, blockId: string, slot: string, got: Value): void {
    const name = slotName(slot), words = short(glance(got)), { kind, value } = classify(got);
    const say = (text: string) => this.warn(s, blockId, `slot ${slot}`, text);
    switch (kind) {
      case "dict": return say(T.warnDictSlot(name, words));
      case "list": return say(T.warnListSlot(name, words));
      case "actor": return say(T.warnActorSlot(name, words));
      case "action": return say(T.warnActionSlot(name, words));
      case "picture": return say(T.warnPictureSlot(name, words));
      case "tensor": return say(T.warnMany(name, sizeText(shapeOf(value)), words));
      case "complex": return say(T.warnMany(name, null, words));
      default: return say(kind === "text" && !value.trim() ? T.warnBlank(name) : T.warnWords(name, words));
    }
  }
  private touching(s: VmSprite, what: unknown): boolean {
    if (!this.inPlay(s) || (!s.visible && what !== MENU.edge)) return false;
    if (what === MENU.edge) return touchesEdge(bounds(this.onScreen(s), this.mask(s)), view(STILL, this.stage));
    if (what === MENU.mouse) { const p = this.pointerOf(s); return hit(s, this.mask(s), p.x, p.y); }
    return this.touchingCategory(s, what, ANY_CATEGORY, ANY_CATEGORY);
  }
  /** Where `o`, of the same scene, stands for touching, as `s` counts places. */
  private poseFor(s: VmSprite, o: VmSprite): Pose { return s.goesWith === o.goesWith ? o : seenBy(this.cameraFor(o), this.cameraFor(s), o); }
  /** The ray that a block says. Its sockets are asked once each. */
  /** Who is in its menu TARGET: the sprite itself, not a clone of it, as "go to" and "point towards" have it. */
  private whereIs(s: VmSprite, id: string, n: Node): Point | null { return n.fields.TARGET === s.id && !s.clone ? s : this.target(s, id, n.fields.TARGET); }
  /** From its middle to there. Where it is already, the direction is the one it has: pointing there changes nothing. */
  private apart(s: VmSprite, p: Point | null): Apart {
    if (!p) return { distance: NaN, direction: NaN, dx: NaN, dy: NaN };
    const dx = p.x - s.x, dy = p.y - s.y;
    return { distance: Math.sqrt(dx * dx + dy * dy), direction: dx || dy ? wrapDirection(90 - (atan2(dy, dx) * 180) / Math.PI) : s.direction, dx, dy };
  }
  private ray(s: VmSprite, id: string, n: Node, number: (name: string) => number): Cast {
    const direction = this.takenAs(s, id, n, "DIRECTION", number("DIRECTION"), (v) => (Number.isFinite(v) ? v : 0));
    const length = this.takenAs(s, id, n, "LENGTH", number("LENGTH"), (v) => clamp(v, 0, LONGEST_RAY));
    if (n.fields.TARGET !== MENU.anyone && !this.original(n.fields.TARGET)) this.nobody(s, id);
    return this.cast(s, id, direction, length, n.fields.TARGET, n.fields.THEIRS);
  }
  /** The nearest there is on a straight line from its middle. It is not in its own way. */
  private cast(s: VmSprite, id: string, direction: number, length: number, what: unknown, theirs: unknown): Cast {
    const angle = ((90 - direction) * Math.PI) / 180, ray: Ray = { x: s.x, y: s.y, dx: cos(angle), dy: sin(angle), length };
    const category = theirs === ANY_CATEGORY ? undefined : String(theirs);
    let reach = length, actor: Actor | undefined;
    if (this.inPlay(s)) for (const o of this.sprites) {
      if (o === s || o.kind !== "sprite" || (what !== MENU.anyone && o.id !== what) || !this.together(o, s) || !o.visible || !this.inPlay(o)) continue;
      const far = rayHit(ray, this.poseFor(s, o), this.mask(o), category);
      if (far !== null && (!actor || far < reach)) { actor = reference(o); reach = far; }
    }
    const at = (far: number): Point => ({ x: ray.x + ray.dx * far, y: ray.y + ray.dy * far }), made: Cast = { by: s, from: at(0), to: at(reach), end: at(length), reach, hit: !!actor, actor };
    const own = this.rays.get(s) ?? new Map<string, { frame: number; list: Cast[] }>(), last = own.get(id);
    this.rays.set(s, own);
    if (last?.frame !== this.frame) own.set(id, { frame: this.frame, list: [made] }); else if (last.list.length < MOST_RAYS) last.list.push(made);
    return made;
  }
  /** The rays to be seen now. One that is cast again takes the place of the one before. */
  casts(): Cast[] {
    const out: Cast[] = [];
    for (const [s, own] of this.rays) {
      for (const [id, { frame, list }] of own) if (this.frame - frame < RAY_LIT * this.framesPerSecond) out.push(...list); else own.delete(id);
      if (!own.size || !this.has(s)) this.rays.delete(s);
    }
    return out.filter((r) => this.has(r.by));
  }
  /** The sprite or any of its clones, in the same scene. */
  private touchingCategory(s: VmSprite, what: unknown, mine: unknown, theirs: unknown): boolean {
    return this.contact(s,what,mine,theirs) !== null;
  }
  private contact(s: VmSprite, what: unknown, mine: unknown, theirs: unknown): Actor | null {
    const only = (category: unknown): string | undefined => (category === ANY_CATEGORY ? undefined : String(category));
    const first = s.visible && this.inPlay(s) && this.sprites.find((o) => o.id === what && o !== s && this.together(o, s) && o.visible && this.inPlay(o) && overlaps(s, this.mask(s), this.poseFor(s, o), this.mask(o), only(mine), only(theirs)));
    return first ? reference(first) : null;
  }
}
