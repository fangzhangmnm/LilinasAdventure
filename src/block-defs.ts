// The blocks: words, shapes and colours. What they do is in vm.ts, which of them are in the palette and where in shelves.ts.
// created 2026-12-25 by Claude Code
import * as Blockly from "blockly/core";
import { CURVES, CURVE_BLOCK, FN_GROUPS, curvesOf, isCurve } from "./calc.ts";
import { changeCurve, registerCurveBlocks } from "./curve-blocks.ts";
import { registerFnNames } from "./fn-names.ts";
import { CONSTANT, NAMES, registerBoardBlocks } from "./board-blocks.ts";
import { registerProcedureBlocks } from "./procedure-blocks.ts";
import { ANY_CATEGORY, BIRTH_VALUE, BOARD, CELL, CONSTANT_BLOCK, CONSTANT_BOARD, IMPORT_BOARD, NAME_BLOCK, NOTHING, needsScene } from "./project.ts";
import { registerSourceBlocks } from "./source-field.ts";
import { SHELVES } from "./shelves.ts";
import { changeTarget, registerSpawnBlocks } from "./spawn-blocks.ts";
import { registerSumBlocks } from "./sum-blocks.ts";
import { T } from "./strings.ts";
import { readFraction } from "./values.ts";
import { MENU } from "./vm.ts";

/** The functions that stand in one menu with this one. One that is not offered is there where a block has it. */
const likeIt = (type: string, held: string): [string, string][] => {
  const groups = FN_GROUPS[type]!, own = groups.find((g) => g.includes(held));
  return [...(own ?? groups[0]!), ...(own || !held ? [] : [held])].map((k) => [k, k]);
};
/** Menus that depend on what is picked in them, or on the project; app.ts fills the latter in. `held` is what the block says now. */
export const menus = {
  fn1: (held: string): [string, string][] => likeIt("op_fn1", held),
  fn2: (held: string): [string, string][] => likeIt("op_fn2", held),
  fn3: (held: string): [string, string][] => likeIt("op_fn3", held),
  curves: (held: string): [string, string][] => curvesOf(CURVES[isCurve(held) ? held : "relu"].field).map((k) => [T.curves[k].name, k]),
  sprites: (): [string, string][] => [],
  /** Who can be told to come on stage or leave it, by name: those in the same scene, and every scene. */
  stagers: (_held: string): [string, string][] => [],
  scenes: (_held: string): [string, string][] => [],
  costumes: (): [string, string][] => [],
  messages: (_held: string): [string, string][] => [],
  categories: (): [string, string][] => [],
  sounds: (_held: string): [string, string][] => [],
  /** "New message" was picked. Resolves to the id of the message to use, or null. */
  newMessage: async (_name?: string): Promise<string | null> => null,
  /** Whether any block of any sprite has this message. */
  messageInUse: (_id: string): boolean => false,
  /** The same for a collision category. */
  newCategory: async (): Promise<string | null> => null,
};

const KEYS: [string, string][] = [
  [T.menu.space, "space"], ["↑", "up"], ["↓", "down"], ["←", "left"], ["→", "right"], [T.menu.any, MENU.any],
  ..."abcdefghijklmnopqrstuvwxyz0123456789".split("").map((k): [string, string] => [k, k]),
];

class MenuField extends Blockly.FieldDropdown {
  static override fromJson(options: object): MenuField {
    const o = options as { menu: "fn1" | "fn2" | "fn3" | "curves" | "sprites" | "stagers" | "scenes" | "costumes" | "messages" | "sounds" | "categories"; fixed?: [string, string][]; tail?: [string, string][]; retired?: [string, string][] };
    const held = { value: "" };
    const field = new MenuField(() => {
      const list = [...(o.fixed ?? []), ...menus[o.menu](held.value), ...(o.retired ?? []).filter(([, v]) => v === held.value), ...(o.tail ?? [])];
      return list.length ? list : [["-", NOTHING]];
    });
    field.held = held;
    return field;
  }
  /** Not there yet while Blockly's own constructor picks the first option. */
  private held?: { value: string };
  /** A value is checked against the list as it was last made; the project may have changed since. */
  protected override doClassValidation_(value?: string): string | null {
    if (this.held && value !== undefined && value !== this.held.value) { this.held.value = value; this.getOptions(false); }
    return super.doClassValidation_(value) ?? null;
  }
  /** Of a block whose sockets go by what is picked. */
  protected override doValueUpdate_(value: string): void {
    super.doValueUpdate_(value);
    (this.getSourceBlock() as (Blockly.Block & { reshape?: () => void }) | null)?.reshape?.();
  }
  protected override onItemSelected_(menu: Blockly.Menu, item: Blockly.MenuItem): void {
    const make = { [MENU.newMessage]: menus.newMessage, [MENU.newCategory]: menus.newCategory }[String(item.getValue())];
    if (!make) {
      const block = this.getSourceBlock(), to = String(item.getValue()), pick = (): void => super.onItemSelected_(menu, item);
      (block?.type === CURVE_BLOCK ? changeCurve : changeTarget)(block, to, pick);
      return;
    }
    void make().then((id) => {
      if (id !== null && !this.getSourceBlock()?.isDeadOrDying()) this.setValue(id);
    });
  }
}

/** A number, or a fraction that stays as it was typed: 7/7 is easier to tune than 1. */
class NumberField extends Blockly.FieldNumber {
  static override fromJson(options: object): NumberField { return new NumberField((options as { value: number }).value); }
  protected override doClassValidation_(value?: unknown): number | null {
    const fraction = typeof value === "string" ? readFraction(value) : null;
    return fraction ? (fraction.text as unknown as number) : super.doClassValidation_(value);
  }
}

type Json = Record<string, unknown>;
const value = (name: string, check?: string): Json => ({ type: "input_value", name, ...(check ? { check } : {}) });
const body = (name: string): Json => ({ type: "input_statement", name });
const eol: Json = { type: "input_dummy" };
const choice = (name: string, options: [string, string][]): Json => ({ type: "field_dropdown", name, options });
const menu = (name: string, kind: string, fixed: [string, string][] = [], tail: [string, string][] = [], retired: [string, string][] = []): Json => ({ type: "la_menu", name, menu: kind, fixed, tail, retired }); // retired: no longer offered, still shown where a block has it
/** The variable on the block that names one: no menu. And the socket such a block goes into, to say which variable is meant (board-blocks.ts). */
const name: Json = { type: "la_name", name: "VAR", variable: T.viewVariables, variableTypes: [""], defaultType: "" };
const constant: Json = { ...name, variableTypes: [CONSTANT], defaultType: CONSTANT };
const cell: Json = { type: "input_value", name: CELL, check: NAMES };

type Kind = "hat" | "do" | "end" | "number" | "boolean";
function def(type: string, category: string, kind: Kind, message: string, args: Json[] = [], more: Json = {}): Json {
  const shape: Json =
    kind === "hat" ? { nextStatement: null } :
    kind === "do" ? { previousStatement: null, nextStatement: null } :
    kind === "end" ? { previousStatement: null } :
    { output: kind === "boolean" ? "Boolean" : null };
  return { type, message0: message, args0: args, inputsInline: true, style: `${category}_${kind === "hat" ? "hat" : "block"}`, ...shape, ...more };
}

const flag: Json = { type: "field_image", src: "./assets/flag.svg", width: 24, height: 24, alt: T.greenFlag };
const target = (...fixed: [string, string][]): Json => menu("TARGET", "sprites", fixed);
const message: Json = menu("MESSAGE", "messages", [], [[T.newMessage, MENU.newMessage]]);
const collisionCategory = (name: string): Json => menu(name, "categories", [[T.menu.any, ANY_CATEGORY]], [[T.newCategory, MENU.newCategory]]);
const effect = choice("EFFECT", [[T.menu.pitch, "pitch"], [T.menu.pan, "pan"]]);
const stager: Json = menu("TARGET", "stagers", [[T.menu.myself, MENU.self], [T.menu.myScene, MENU.scene]]);
const MOUSE: [string, string] = [T.menu.mouse, MENU.mouse];

const tile: Json = { type: "la_tile", name: "INDEX", text: "i" };

const DEFS: Json[] = [
  { type: "la_number", message0: "%1", args0: [{ type: "la_num", name: "NUM", value: 0 }], output: "Number", style: "value_block" },
  { type: "la_text", message0: "%1", args0: [{ type: "field_input", name: "TEXT", text: "" }], output: "String", style: "value_block" },

  // what stands in the socket for a variable given at birth: spawn-blocks.ts
  { type: BIRTH_VALUE, message0: "%1", args0: [{ type: "la_birth", name: "TEXT", text: "" }], output: "String", style: "value_block" },

  def("event_onstage", "event", "hat", T.blocks.event_onstage, [flag]),
  // these two are not in the palette since 0.2.66: the one above is both. Projects that have them go on as before
  def("event_flag", "event", "hat", T.blocks.event_flag, [flag]),
  def("control_startasclone", "control", "hat", T.blocks.control_startasclone),
  def("event_key", "event", "hat", T.blocks.event_key, [choice("KEY", KEYS)]),
  def("event_click", "event", "hat", T.blocks.event_click),
  def("event_received", "event", "hat", T.blocks.event_received, [message]),
  def("event_broadcast", "event", "do", T.blocks.event_broadcast, [value("MESSAGE")]),
  def("event_broadcastwait", "event", "do", T.blocks.event_broadcastwait, [value("MESSAGE")]),
  // for the time being, until messages are gone over with scenes: scene.md, 5
  def("event_broadcastself", "event", "do", T.blocks.event_broadcastself, [value("MESSAGE")]),
  def("event_waitreceived", "event", "do", T.blocks.event_waitreceived, [message]),
  def("event_showmessages", "event", "do", T.blocks.event_showmessages),
  def("event_hidemessages", "event", "do", T.blocks.event_hidemessages),
  { type: "la_message", message0: "%1", args0: [message], output: "String", style: "event_block" },

  def("motion_move", "motion", "do", T.blocks.motion_move, [value("STEPS")]),
  def("motion_turnright", "motion", "do", T.blocks.motion_turnright, [value("DEGREES")]),
  def("motion_turnleft", "motion", "do", T.blocks.motion_turnleft, [value("DEGREES")]),
  def("motion_goto", "motion", "do", T.blocks.motion_goto, [eol, value("X"), value("Y")]),
  def("motion_gototarget", "motion", "do", T.blocks.motion_gototarget, [target([T.menu.randomPosition, MENU.random], MOUSE)]),
  def("motion_glide", "motion", "do", T.blocks.motion_glide, [value("SECS"), eol, value("X"), value("Y")]),
  def("motion_point", "motion", "do", T.blocks.motion_point, [value("DIRECTION")]),
  def("motion_pointtowards", "motion", "do", T.blocks.motion_pointtowards, [target(MOUSE)]),
  def("motion_changex", "motion", "do", T.blocks.motion_changex, [value("DX")]),
  def("motion_setx", "motion", "do", T.blocks.motion_setx, [value("X")]),
  def("motion_changey", "motion", "do", T.blocks.motion_changey, [value("DY")]),
  def("motion_sety", "motion", "do", T.blocks.motion_sety, [value("Y")]),
  // not in the palette since 0.2.19; projects that have it go on as before
  def("motion_bounce", "motion", "do", T.blocks.motion_bounce),
  def("motion_rotationstyle", "motion", "do", T.blocks.motion_rotationstyle, [choice("STYLE", [[T.menu.leftRight, "left-right"], [T.menu.allAround, "all"], [T.menu.dontRotate, "none"]])]),
  def("motion_x", "motion", "number", T.blocks.motion_x),
  def("motion_y", "motion", "number", T.blocks.motion_y),
  def("motion_direction", "motion", "number", T.blocks.motion_direction),

  def("looks_sayfor", "looks", "do", T.blocks.looks_sayfor, [value("TEXT"), value("SECS")]),
  def("looks_say", "looks", "do", T.blocks.looks_say, [value("TEXT")]),
  def("looks_costume", "looks", "do", T.blocks.looks_costume, [menu("COSTUME", "costumes")]),
  def("looks_nextcostume", "looks", "do", T.blocks.looks_nextcostume),
  def("looks_changesize", "looks", "do", T.blocks.looks_changesize, [value("DELTA")]),
  def("looks_setsize", "looks", "do", T.blocks.looks_setsize, [value("SIZE")]),
  def("looks_show", "looks", "do", T.blocks.looks_show),
  def("looks_hide", "looks", "do", T.blocks.looks_hide),
  def("looks_costumenumber", "looks", "number", T.blocks.looks_costumenumber),
  def("looks_size", "looks", "number", T.blocks.looks_size),

  def("sound_playuntildone", "sound", "do", T.blocks.sound_playuntildone, [value("SOUND")]),
  def("sound_play", "sound", "do", T.blocks.sound_play, [value("SOUND")]),
  def("sound_stopall", "sound", "do", T.blocks.sound_stopall),
  def("sound_changeeffect", "sound", "do", T.blocks.sound_changeeffect, [effect, value("VALUE")]),
  def("sound_seteffect", "sound", "do", T.blocks.sound_seteffect, [effect, value("VALUE")]),
  def("sound_cleareffects", "sound", "do", T.blocks.sound_cleareffects),
  def("sound_changevolume", "sound", "do", T.blocks.sound_changevolume, [value("VALUE")]),
  def("sound_setvolume", "sound", "do", T.blocks.sound_setvolume, [value("VALUE")]),
  def("sound_volume", "sound", "number", T.blocks.sound_volume),
  { type: "la_sound", message0: "%1", args0: [menu("SOUND", "sounds")], output: "String", style: "sound_block" },

  def("control_wait", "control", "do", T.blocks.control_wait, [value("SECS")]),
  def("control_repeat", "control", "do", T.blocks.control_repeat, [value("TIMES"), eol, body("DO")]),
  def("control_forever", "control", "end", T.blocks.control_forever, [eol, body("DO")]),
  def("control_if", "control", "do", T.blocks.control_if, [value("COND", "Boolean"), eol, body("DO")]),
  def("control_ifelse", "control", "do", T.blocks.control_ifelse, [value("COND", "Boolean"), eol, body("DO"), eol, body("ELSE")]),
  def("control_interruptible", "control", "do", T.blocks.control_interruptible, [message, eol, body("DO")]),
  def("control_waituntil", "control", "do", T.blocks.control_waituntil, [value("COND", "Boolean")]),
  def("control_repeatuntil", "control", "do", T.blocks.control_repeatuntil, [value("COND", "Boolean"), eol, body("DO")]),
  def("control_stop", "control", "end", "%1", [choice("WHAT", [[T.menu.stopAll, "all"], [T.menu.exit, "this"]])]),

  def("control_clone", "control", "do", T.blocks.control_clone, [target([T.menu.myself, MENU.self])], { mutator: "la_spawn" }),
  def("control_clonerelative", "control", "do", T.blocks.control_clonerelative, [target([T.menu.myself, MENU.self]), eol, value("X"), value("Y")], { mutator: "la_spawn" }),
  def("control_cloneabsolute", "control", "do", T.blocks.control_cloneabsolute, [target([T.menu.myself, MENU.self]), eol, value("X"), value("Y")], { mutator: "la_spawn" }),
  def("control_deleteclone", "control", "end", T.blocks.control_deleteclone),

  // not in Scratch: scene.md
  def("scene_enter", "scene", "do", T.blocks.scene_enter, [stager]),
  def("scene_leave", "scene", "do", T.blocks.scene_leave, [stager]),
  def("scene_switch", "scene", "end", T.blocks.scene_switch, [menu("TARGET", "scenes")]),

  def("camera_goto", "camera", "do", T.blocks.camera_goto, [eol, value("X"), value("Y")]),
  def("camera_follow", "camera", "do", T.blocks.camera_follow, [menu("TARGET", "sprites", [], [[T.menu.nobody, MENU.none]])]),
  def("camera_x", "camera", "number", T.blocks.camera_x),
  def("camera_y", "camera", "number", T.blocks.camera_y),

  def("sensing_touching", "sensing", "boolean", T.blocks.sensing_touching, [menu("TARGET", "sprites", [MOUSE], [], [[T.menu.edge, MENU.edge]])]),
  def("sensing_touchingcategory", "sensing", "boolean", T.blocks.sensing_touchingcategory, [collisionCategory("MINE"), target(), collisionCategory("THEIRS")]),
  def("sensing_key", "sensing", "boolean", T.blocks.sensing_key, [choice("KEY", KEYS)]),
  def("sensing_mousedown", "sensing", "boolean", T.blocks.sensing_mousedown),
  def("sensing_mousex", "sensing", "number", T.blocks.sensing_mousex),
  def("sensing_mousey", "sensing", "number", T.blocks.sensing_mousey),

  def("op_add", "operator", "number", "%1 + %2", [value("A"), value("B")]),
  def("op_subtract", "operator", "number", "%1 - %2", [value("A"), value("B")]),
  def("op_multiply", "operator", "number", "%1 × %2", [value("A"), value("B")]),
  def("op_divide", "operator", "number", "%1 ÷ %2", [value("A"), value("B")]),
  def("op_random", "operator", "number", T.blocks.op_random, [value("A"), value("B")]),
  def("op_gt", "operator", "boolean", "%1 > %2", [value("A"), value("B")]),
  def("op_lt", "operator", "boolean", "%1 < %2", [value("A"), value("B")]),
  def("op_equals", "operator", "boolean", "%1 = %2", [value("A"), value("B")]),
  def("op_ge", "operator", "boolean", "%1 ≥ %2", [value("A"), value("B")]),
  def("op_le", "operator", "boolean", "%1 ≤ %2", [value("A"), value("B")]),
  def("op_ne", "operator", "boolean", "%1 ≠ %2", [value("A"), value("B")]),
  def("op_and", "operator", "boolean", T.blocks.op_and, [value("A", "Boolean"), value("B", "Boolean")]),
  def("op_or", "operator", "boolean", T.blocks.op_or, [value("A", "Boolean"), value("B", "Boolean")]),
  def("op_not", "operator", "boolean", T.blocks.op_not, [value("A", "Boolean")]),
  def("op_join", "operator", "number", T.blocks.op_join, [value("A"), value("B")]),
  def("op_format", "operator", "number", T.blocks.op_format, [{ type: "la_source", name: "TEMPLATE", text: T.samples.template }], { extensions: ["la_slots"] }),
  def("op_mod", "operator", "number", T.blocks.op_mod, [value("A"), value("B")]),
  def("op_round", "operator", "number", T.blocks.op_round, [value("A")]),

  def("op_power", "math", "number", T.blocks.op_power, [value("A"), value("B")]),
  def("op_sqrt", "math", "number", T.blocks.op_sqrt, [value("A")]),
  def("op_root", "math", "number", T.blocks.op_root, [value("A"), value("B")]),
  def("op_abs", "math", "number", T.blocks.op_abs, [value("A")]),
  def("op_floor", "math", "number", T.blocks.op_floor, [value("A")]),
  def("op_ceil", "math", "number", T.blocks.op_ceil, [value("A")]),
  def("op_negate", "math", "number", "- %1", [value("A")]),
  def("op_degrees", "math", "number", "%1 °", [value("A")]),
  def("op_log", "math", "number", T.blocks.op_log, [value("A"), value("B")]),
  def("op_constant", "math", "number", "%1", [choice("FN", [["π", "pi"], ["e", "e"]])]),
  def("op_fn1", "math", "number", "%1 %2", [menu("FN", "fn1"), value("A")]),
  def("op_fn2", "math", "number", "%1 %2 %3 %4", [menu("FN", "fn2"), eol, value("A"), value("B")], { extensions: ["la_fn_names"] }),
  def("op_fn3", "math", "number", "%1 %2 %3 %4 %5", [menu("FN", "fn3"), eol, value("A"), value("B"), value("C")], { extensions: ["la_fn_names"] }),
  def(CURVE_BLOCK, "math", "number", "%1 %2", [menu("FN", "curves"), eol], { extensions: ["la_curve"] }),
  def("op_choose", "math", "number", T.blocks.op_choose, [value("COND", "Boolean"), value("A"), value("B")]),
  def("op_sum", "math", "number", T.blocks.op_sum, [tile, eol, value("FROM"), value("TO"), value("EACH")], { mutator: "la_sum" }),
  def("op_product", "math", "number", T.blocks.op_product, [tile, eol, value("FROM"), value("TO"), value("EACH")], { mutator: "la_sum" }),
  def("op_index", "math", "number", "%1", [{ type: "field_label", name: "NAME", text: "" }], { mutator: "la_index" }),

  def(NAME_BLOCK, "data", "number", "%1", [name]),
  def(CONSTANT_BLOCK, "constant", "number", "%1", [constant]),
  def("data_setcell", "data", "do", T.blocks.data_setcell, [cell, value("VALUE")]),
  def("data_changecell", "data", "do", T.blocks.data_changecell, [cell, value("VALUE")]),
  def("data_showcell", "data", "do", T.blocks.data_showcell, [cell]),
  def("data_hidecell", "data", "do", T.blocks.data_hidecell, [cell]),
  // what is on it comes from the variables it keeps: board-blocks.ts
  { type: BOARD, message0: "", args0: [], inputsInline: true, style: "data_block", mutator: "la_board" },
  { type: CONSTANT_BOARD, message0: "", args0: [], inputsInline: true, style: "constant_block", mutator: "la_board" },
  { type: IMPORT_BOARD, message0: "", args0: [], inputsInline: true, style: "shared_block", mutator: "la_board" },

  // the words on these come from the definition: procedure-blocks.ts
  def("procedures_definition", "custom", "hat", "", [], { mutator: "la_definition" }),
  def("procedures_call", "custom", "do", "", [], { mutator: "la_call" }),
  def("procedures_tailcall", "custom", "end", "", [], { mutator: "la_call" }),
  def("procedures_do", "custom", "do", "", [], { mutator: "la_do" }),
  def("argument_reporter_string_number", "custom", "number", "%1", [{ type: "field_label", name: "NAME", text: "" }], { mutator: "la_param" }),
  def("argument_reporter_boolean", "custom", "boolean", "%1", [{ type: "field_label", name: "NAME", text: "" }], { mutator: "la_param" }),
];

/** Parameters that can start a new line of their block (param-lines.ts): the words in front of each of them are taken hold of.
    Not the signs of arithmetic, and not the words inside one phrase ("a 除以 b 的余数"). */
export const NAMED: Readonly<Record<string, readonly string[] | "all">> = {
  motion_goto: ["X", "Y"], motion_glide: ["X", "Y"], camera_goto: ["X", "Y"], control_clone: "all", control_clonerelative: "all", control_cloneabsolute: "all",
  op_and: ["B"], op_or: ["B"], op_join: ["B"], op_choose: ["A", "B"], op_fn2: ["A", "B"], op_fn3: ["A", "B", "C"],
  op_sum: ["FROM", "TO", "EACH"], op_product: ["FROM", "TO", "EACH"], [CURVE_BLOCK]: "all",
  procedures_call: "all", procedures_tailcall: "all", procedures_do: "all",
};

export const KNOWN_BLOCKS: ReadonlySet<string> = new Set(DEFS.map((d) => d.type as string));

const COLOURS: Record<string, [string, string, string]> = {
  motion: ["#4c8ff0", "#4280d8", "#2f66b5"],
  looks: ["#9270e6", "#8160d0", "#6648b0"],
  sound: ["#cc62c8", "#b852b4", "#933c90"],
  event: ["#f2b90c", "#dba600", "#b88a00"],
  control: ["#f29c27", "#dc8a18", "#b87010"],
  scene: ["#8c7a5b", "#7b6a4d", "#5e503a"],
  camera: ["#e0608a", "#cc4d77", "#a63a5d"],
  sensing: ["#4aa8cf", "#3c97bd", "#2b7a9b"],
  operator: ["#4fb45c", "#43a04f", "#33803d"],
  math: ["#2fa593", "#268f7f", "#1b7164"],
  data: ["#f07f2e", "#d96f22", "#b35715"],
  shared: ["#a4552a", "#8c4520", "#6b3315"], // also the names of shared variables: board-blocks.ts
  constant: ["#64748b", "#566579", "#414d5e"],
  custom: ["#e8505b", "#d43f4a", "#ad2f39"],
  value: ["#ffffff", "#e8e8e8", "#c9ccd3"],
};

export function makeTheme(): Blockly.Theme {
  const blockStyles: Record<string, Blockly.Theme.BlockStyle> = {};
  const categoryStyles: Record<string, Blockly.Theme.CategoryStyle> = {};
  for (const [name, [a, b, c]] of Object.entries(COLOURS)) {
    blockStyles[`${name}_block`] = { colourPrimary: a, colourSecondary: b, colourTertiary: c, hat: "" };
    blockStyles[`${name}_hat`] = { colourPrimary: a, colourSecondary: b, colourTertiary: c, hat: "cap" };
    categoryStyles[`${name}_category`] = { colour: a };
  }
  return new Blockly.Theme("lilina", blockStyles, categoryStyles, {
    workspaceBackgroundColour: "#fbfaf6",
    toolboxBackgroundColour: "#ffffff",
    toolboxForegroundColour: "#4a4f5c",
    flyoutBackgroundColour: "#f3f1ea",
    flyoutForegroundColour: "#4a4f5c",
    flyoutOpacity: 1,
    scrollbarColour: "#c5c8d0",
    insertionMarkerColour: "#000000",
    insertionMarkerOpacity: 0.2,
  });
}

// ---- palette ------------------------------------------------------------------------------------------

export const CALL_CATEGORY = "LA_CALLS";

/** The calls are not a list that stays: the blocks a person made are among them. */
export const TOOLBOX = {
  kind: "categoryToolbox",
  contents: SHELVES.map(({ key, look, contents }) => ({ kind: "category", name: T.palette[key], categorystyle: `${look}_category`, ...(key === "call" ? { custom: CALL_CATEGORY } : { contents }) })),
};

/** The director is in no scene: only what works without a place, looks and clones. */
export const DIRECTOR_TOOLBOX = {
  ...TOOLBOX,
  contents: TOOLBOX.contents.map((c) => ("contents" in c ? { ...c, contents: c.contents.filter((q) => !needsScene(q.type ?? "")) } : c)),
};

let defined = false;
export function defineBlocks(): void {
  if (defined) return;
  defined = true;
  Blockly.fieldRegistry.register("la_menu", MenuField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.fieldRegistry.register("la_num", NumberField as unknown as Blockly.fieldRegistry.RegistrableField);
  registerSourceBlocks();
  registerSumBlocks();
  registerFnNames();
  registerCurveBlocks();
  registerProcedureBlocks();
  registerSpawnBlocks();
  registerBoardBlocks();
  Blockly.common.defineBlocksWithJsonArray(DEFS);
}
