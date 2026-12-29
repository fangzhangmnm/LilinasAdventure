// The blocks: words, shapes, colours, and the palette. What they do is in vm.ts.
// created 2026-12-25 by Claude Code
import * as Blockly from "blockly/core";
import { FN1, FN2, FN3 } from "./calc.ts";
import { registerFnNames } from "./fn-names.ts";
import { NAMES, onBoards, registerBoardBlocks } from "./board-blocks.ts";
import { PROCEDURE_CATEGORY, registerProcedureBlocks } from "./procedure-blocks.ts";
import { ANY_CATEGORY, BIRTH_VALUE, BOARD, CELL, NAME_BLOCK, NOTHING, needsScene } from "./project.ts";
import { registerSourceBlocks } from "./source-field.ts";
import { changeTarget, registerSpawnBlocks } from "./spawn-blocks.ts";
import { registerSumBlocks } from "./sum-blocks.ts";
import { T } from "./strings.ts";
import { readFraction } from "./values.ts";
import { MENU, SLOT } from "./vm.ts";

/** Menus that depend on the project; app.ts fills these in. `held` is what the block says now. */
export const menus = {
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
    const o = options as { menu: "sprites" | "stagers" | "scenes" | "costumes" | "messages" | "sounds" | "categories"; fixed?: [string, string][]; tail?: [string, string][]; retired?: [string, string][] };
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
    if (!make) { changeTarget(this.getSourceBlock(), String(item.getValue()), () => super.onItemSelected_(menu, item)); return; }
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
const variable: Json = { type: "field_variable", name: "VAR", variable: T.viewVariables };
/** On the block that names a variable: no menu. And the socket such a block goes into, to say which variable is meant (board-blocks.ts). */
const name: Json = { type: "la_name", name: "VAR", variable: T.viewVariables };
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
const fns = (table: object): Json => choice("FN", Object.keys(table).map((k): [string, string] => [k, k]));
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
  def("op_fn1", "math", "number", "%1 %2", [fns(FN1), value("A")]),
  def("op_fn2", "math", "number", "%1 %2 %3 %4", [fns(FN2), eol, value("A"), value("B")], { extensions: ["la_fn_names"] }),
  def("op_fn3", "math", "number", "%1 %2 %3 %4 %5", [fns(FN3), eol, value("A"), value("B"), value("C")], { extensions: ["la_fn_names"] }),
  def("op_choose", "math", "number", T.blocks.op_choose, [value("COND", "Boolean"), value("A"), value("B")]),
  def("op_sum", "math", "number", T.blocks.op_sum, [tile, eol, value("FROM"), value("TO"), value("EACH")], { mutator: "la_sum" }),
  def("op_product", "math", "number", T.blocks.op_product, [tile, eol, value("FROM"), value("TO"), value("EACH")], { mutator: "la_sum" }),
  def("op_index", "math", "number", "%1", [{ type: "field_label", name: "NAME", text: "" }], { mutator: "la_index" }),

  def(NAME_BLOCK, "data", "number", "%1", [name]),
  def("data_setcell", "data", "do", T.blocks.data_setcell, [cell, value("VALUE")]),
  def("data_changecell", "data", "do", T.blocks.data_changecell, [cell, value("VALUE")]),
  def("data_showcell", "data", "do", T.blocks.data_showcell, [cell]),
  def("data_hidecell", "data", "do", T.blocks.data_hidecell, [cell]),
  // these four pick the variable from a menu, and are not in the palette since 0.2.70: the four above take it as a block. Projects that have them go on as before
  def("data_set", "data", "do", T.blocks.data_set, [variable, value("VALUE")]),
  def("data_change", "data", "do", T.blocks.data_change, [variable, value("VALUE")]),
  def("data_show", "data", "do", T.blocks.data_show, [variable]),
  def("data_hide", "data", "do", T.blocks.data_hide, [variable]),
  // what is on it comes from the variables it keeps: board-blocks.ts
  { type: BOARD, message0: "", args0: [], inputsInline: true, style: "data_block", mutator: "la_board" },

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
  op_sum: ["FROM", "TO", "EACH"], op_product: ["FROM", "TO", "EACH"],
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

const n = (v: number): Json => ({ shadow: { type: "la_number", fields: { NUM: v } } });
const t = (v: string): Json => ({ shadow: { type: "la_text", fields: { TEXT: v } } });
const b = (type: string, inputs?: Record<string, Json>, fields?: Json): Json => ({ kind: "block", type, ...(inputs ? { inputs } : {}), ...(fields ? { fields } : {}) });
const category = (name: string, key: string, contents: Json[]): Json => ({ kind: "category", name, categorystyle: `${key}_category`, contents });

export const VARIABLE_CATEGORY = "LA_VARIABLES";
export const NEW_VARIABLE = "LA_NEW_VARIABLE";

export const TOOLBOX = {
  kind: "categoryToolbox",
  contents: [
    category(T.palette.motion, "motion", [
      b("motion_move", { STEPS: n(10) }), b("motion_turnright", { DEGREES: n(15) }), b("motion_turnleft", { DEGREES: n(15) }),
      b("motion_gototarget"), b("motion_goto", { X: n(0), Y: n(0) }), b("motion_glide", { SECS: n(1), X: n(0), Y: n(0) }),
      b("motion_point", { DIRECTION: n(90) }), b("motion_pointtowards"),
      b("motion_changex", { DX: n(10) }), b("motion_setx", { X: n(0) }), b("motion_changey", { DY: n(10) }), b("motion_sety", { Y: n(0) }),
      b("motion_rotationstyle"), b("motion_x"), b("motion_y"), b("motion_direction"),
    ]),
    category(T.palette.looks, "looks", [
      b("looks_sayfor", { TEXT: t(T.samples.hello), SECS: n(2) }), b("looks_say", { TEXT: t(T.samples.hello) }),
      b("looks_costume"), b("looks_nextcostume"),
      b("looks_changesize", { DELTA: n(10) }), b("looks_setsize", { SIZE: n(100) }),
      b("looks_show"), b("looks_hide"), b("looks_costumenumber"), b("looks_size"),
    ]),
    category(T.palette.sound, "sound", [
      b("sound_playuntildone", { SOUND: { shadow: { type: "la_sound" } } }), b("sound_play", { SOUND: { shadow: { type: "la_sound" } } }), b("sound_stopall"),
      b("sound_changeeffect", { VALUE: n(10) }), b("sound_seteffect", { VALUE: n(100) }), b("sound_cleareffects"),
      b("sound_changevolume", { VALUE: n(-10) }), b("sound_setvolume", { VALUE: n(100) }), b("sound_volume"),
    ]),
    category(T.palette.event, "event", [
      b("event_onstage"), b("event_key"), b("event_click"),
      b("event_received"), b("event_broadcast", { MESSAGE: { shadow: { type: "la_message" } } }), b("event_broadcastwait", { MESSAGE: { shadow: { type: "la_message" } } }),
      b("event_broadcastself", { MESSAGE: { shadow: { type: "la_message" } } }), b("event_waitreceived"),
      b("event_showmessages"), b("event_hidemessages"),
    ]),
    category(T.palette.control, "control", [
      b("control_wait", { SECS: n(1) }), b("control_repeat", { TIMES: n(10) }), b("control_forever"),
      b("control_if"), b("control_ifelse"), b("control_waituntil"), b("control_repeatuntil"), b("control_interruptible"), b("control_stop", undefined, { WHAT: "this" }), b("control_stop", undefined, { WHAT: "all" }),
      b("control_clone"), b("control_clonerelative", { X: n(0), Y: n(0) }), b("control_cloneabsolute", { X: n(0), Y: n(0) }), b("control_deleteclone"),
    ]),
    category(T.palette.scene, "scene", [b("scene_enter"), b("scene_leave"), b("scene_switch")]),
    category(T.palette.camera, "camera", [b("camera_goto", { X: n(0), Y: n(0) }), b("camera_follow"), b("camera_x"), b("camera_y")]),
    category(T.palette.sensing, "sensing", [
      b("sensing_touching"), b("sensing_touchingcategory"), b("sensing_key"), b("sensing_mousedown"), b("sensing_mousex"), b("sensing_mousey"),
    ]),
    category(T.palette.operator, "operator", [
      b("op_add", { A: n(0), B: n(0) }), b("op_subtract", { A: n(0), B: n(0) }), b("op_multiply", { A: n(0), B: n(0) }), b("op_divide", { A: n(0), B: n(1) }),
      b("op_random", { A: n(1), B: n(10) }),
      b("op_gt", { A: t(""), B: t("50") }), b("op_lt", { A: t(""), B: t("50") }), b("op_equals", { A: t(""), B: t("50") }),
      b("op_ge", { A: t(""), B: t("50") }), b("op_le", { A: t(""), B: t("50") }), b("op_ne", { A: t(""), B: t("50") }),
      b("op_and"), b("op_or"), b("op_not"),
      b("op_join", { A: t(T.samples.joinA), B: t(T.samples.joinB) }), b("op_mod", { A: n(10), B: n(3) }), b("op_round", { A: n(0) }),
      b("op_format", { [SLOT + T.samples.slot]: t(T.starter.lilina) }),
    ]),
    category(T.palette.math, "math", [
      b("op_power", { A: n(3), B: n(2) }), b("op_sqrt", { A: n(9) }), b("op_root", { A: n(8), B: n(3) }),
      b("op_abs", { A: n(-1) }), b("op_floor", { A: n(1.5) }), b("op_ceil", { A: n(1.5) }), b("op_negate", { A: n(1) }),
      b("op_fn1", { A: n(0) }), b("op_degrees", { A: n(90) }), b("op_constant"), b("op_log", { A: n(2), B: n(8) }),
      b("op_fn2", { A: n(1), B: n(2) }), b("op_fn3", { A: n(120), B: n(0), C: n(100) }),
      b("op_choose", { A: n(1), B: n(0) }),
      b("op_sum", { FROM: n(1), TO: n(10), EACH: n(1) }), b("op_product", { FROM: n(1), TO: n(10), EACH: n(2) }),
    ]),
    { kind: "category", name: T.palette.data, categorystyle: "data_category", custom: VARIABLE_CATEGORY },
    { kind: "category", name: T.palette.custom, categorystyle: "custom_category", custom: PROCEDURE_CATEGORY },
  ],
};

/** The director is in no scene: only what works without a place, looks and clones. */
export const DIRECTOR_TOOLBOX = {
  ...TOOLBOX,
  contents: TOOLBOX.contents
    .map((c) => ("contents" in c ? { ...c, contents: (c.contents as Json[]).filter((q) => !needsScene(String(q.type))) } : c))
    .filter((c) => !("contents" in c) || (c.contents as Json[]).length > 0),
};

/** A board to take, the variables that are on no board of these scripts, and what is done to a variable. Those on a board are taken from there. */
export function variableCategory(ws: Blockly.WorkspaceSvg): Blockly.utils.toolbox.FlyoutDefinition {
  const kept = onBoards(ws);
  return [
    { kind: "button", text: T.newVariable, callbackkey: NEW_VARIABLE },
    b(BOARD),
    ...ws.getVariableMap().getAllVariables().filter((v) => !kept.has(v.getId())).map((v) => b(NAME_BLOCK, undefined, { VAR: { id: v.getId() } })),
    b("data_setcell", { VALUE: t("0") }), b("data_changecell", { VALUE: n(1) }), b("data_showcell"), b("data_hidecell"),
  ] as unknown as Blockly.utils.toolbox.FlyoutDefinition;
}

let defined = false;
export function defineBlocks(): void {
  if (defined) return;
  defined = true;
  Blockly.fieldRegistry.register("la_menu", MenuField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.fieldRegistry.register("la_num", NumberField as unknown as Blockly.fieldRegistry.RegistrableField);
  registerSourceBlocks();
  registerSumBlocks();
  registerFnNames();
  registerProcedureBlocks();
  registerSpawnBlocks();
  registerBoardBlocks();
  Blockly.common.defineBlocksWithJsonArray(DEFS);
}
