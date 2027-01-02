// The blocks: words, shapes and colours. What they do is in vm.ts, which of them are in the palette and where in shelves.ts.
// created 2026-12-25 by Claude Code
import { ask } from "./dialogs.ts";
import { DATE_PARTS } from "./datetime.ts";
import { registerAiBlocks } from "./ai-blocks.ts";
import * as Blockly from "blockly/core";
import { ciphers, hashes, purposes } from "./information.ts";
import { CURVES, CURVE_BLOCK, EASE, FN_GROUPS, curvesOf, isCurve } from "./calc.ts";
import { registerBranchBlocks } from "./branch-blocks.ts";
import { PACE_LINE, changePace, isPaced, registerPaceBlocks } from "./pace-blocks.ts";
import { PAD_AXES, PAD_BUTTONS } from "./pad.ts";
import { registerLeds } from "./leds-field.ts";
import { BUTTONS, DIRECTIONS, GESTURES, HEART, LOUDNESS, PINS, SOUNDS } from "./microbit.ts";
import { EASES, EASE_WAYS } from "./graphics.ts";
import { CONVERSIONS, PHYSICAL, type PhysicalName } from "./quantities.ts";
import { registerIcons } from "./controls.ts";
import { changeCurve, registerCurveBlocks } from "./curve-blocks.ts";
import { registerSubsBlocks } from "./subs-blocks.ts";
import { registerMadeTables } from "./made-tables.ts";
import { registerFnNames } from "./fn-names.ts";
import { CONSTANT, NAMES, registerBoardBlocks, step } from "./board-blocks.ts";
import { registerProcedureBlocks } from "./procedure-blocks.ts";
import { ACTOR_READS, ANY_CATEGORY, AT, AXIS_NAME, BIRTH_VALUE, BOARD, BREAK, CELL, CONSTANT_BLOCK, CONSTANT_BOARD, DIRECTORS, FILLED, FOR, FOREACH, SUBS, HABITS, IF, IF_ITEM, IF_KEY, IF_POSITION, IF_ROLE, IMPORT_BOARD, MATRIX_FN, MATRIX_FN_NAMES, NAME_BLOCK, NOTHING, PACE, PACES, RANDOM_TABLE, RAY, RESHAPE, SCOPE, SEQUENCE, SWITCH, TABLE, TABULATE, WITH, needsScene } from "./project.ts";
import { PLOT_CLEAR, PLOT_STEP } from "./plot.ts";
import { registerPlotBlocks } from "./plot-blocks.ts";
import { STEP } from "./scope.ts";
import { registerScopeBlocks } from "./scope-blocks.ts";
import { registerOutputBlocks } from "./output-blocks.ts";
import { ASK, CHOOSE, CUBIC, EIGEN, FIT, FROM_POLAR, FUNCTION_TABLE, OFFSET, OFFSET_XY, QUADRATIC, RAYCAST, SUMMARY, SVD, TO_POLAR, UNIT } from "./outputs.ts";
import { registerNotes } from "./note-field.ts";
import { registerSourceBlocks } from "./source-field.ts";
import { EMPHASES } from "./looks.ts";
import { SUPPLIER_NAME } from "./palette.ts";
import { ORIGINS } from "./origins.ts";
import { ownFile } from "./own-files.ts";
import { styleOfScience } from "./both-blocks.ts";
import { type Item, STANDS, SUPPLIERS, type Shelf, originOf, standOfCurve, standOfFn } from "./shelves.ts";
import { changeTarget, registerSpawnBlocks } from "./spawn-blocks.ts";
import type { Mark } from "./dummy-looks.ts";
import { registerDummies } from "./dummies.ts";
import { registerForBlocks } from "./for-blocks.ts";
import { registerSumBlocks } from "./sum-blocks.ts";
import { OTHER, swapTo, withOthers, withSwaps } from "./swap-field.ts";
import { WAY } from "./swap-groups.ts";
import { SYSTEMS, SYSTEM_NAMES, TIMED, TIMED_BLOCK, goesByMenu, isTimed, timedOf } from "./timed.ts";
import { T } from "./strings.ts";
import { PACE_ASIDE } from "./drawer.ts";
import { TRUTH } from "./procedures.ts";
import { CHOICES, KEYWORDS, PICK, keyType, keywordsOf } from "./keywords.ts";
import { registerKeywords } from "./drawer.ts";
import { quietly } from "./procedure-blocks.ts";
import { registerTableBlocks, placeOf, typeNext } from "./table-blocks.ts";
import { isTypedIn, typeNextTo } from "./typed-sockets.ts";
import { readComplex, readFraction } from "./values.ts";
import { MENU, MIDDLE_C } from "./vm.ts";

/** What a function is called on its block, where that is not its name in files. A logarithm always says its base there. */
const FN_LABELS: Readonly<Record<string, string>> = { sin: T.sinRadians, sind: T.inDegrees("sin"), cosd: T.inDegrees("cos"), tand: T.inDegrees("tan"), log: "log10", gamma: "Γ", beta: "Β", besselj: "Bessel J" };
const wordOfWay = (type: string, way: string): string => (type === "control_forever" ? T.pace.alone[way]! : type === "op_bits" ? T.bitwise(way) : FN_LABELS[way] ?? way);
/** The functions that stand in one menu with this one. One that is not offered is there where a block has it. */
const likeIt = (type: string, held: string): [string, string][] => {
  const groups = FN_GROUPS[type]!, own = groups.find((g) => g.includes(held));
  return [...(own ?? groups[0]!), ...(own || !held ? [] : [held])].map((k) => [FN_LABELS[k] ?? k, k]);
};
/** Menus that depend on what is picked in them, or on the project; app.ts fills the latter in. `held` is what the block says now. */
export const menus = {
  zones: (held: string): [string, string][] => {
    const zones: [string, string][] = [["UTC", "UTC"], [T.newYork, "America/New_York"], [T.shanghai, "Asia/Shanghai"]];
    if (held && !zones.some(([, id]) => id === held)) zones.push([held, held]);
    return zones;
  },
  fn1: (held: string): [string, string][] => likeIt("op_fn1", held),
  fn2: (held: string): [string, string][] => likeIt("op_fn2", held),
  fn3: (held: string): [string, string][] => likeIt("op_fn3", held),
  curves: (held: string): [string, string][] => curvesOf(CURVES[isCurve(held) ? held : "relu"].field).map((k) => [T.curves[k].name, k]),
  timed: (held: string): [string, string][] => timedOf(TIMED[isTimed(held) ? held : "pid"].field).map((k) => [T.timed[k].name, k]),
  descendants: (): [string, string][] => [],
  nothing: (): [string, string][] => [],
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

const PAD: [string, string][] = [
  ...PAD_BUTTONS.map((k): [string, string] => [{ up: "↑", down: "↓", left: "←", right: "→" }[k as string] ?? k.toUpperCase(), k]), [T.menu.any, MENU.any],
];

/** A letter in a formula. It is no menu there: pressed, the block is chosen, and beside it stands which constant it is, and all the others (made-tables.ts). In words it is a menu as any other. */
class ConstantField extends Blockly.FieldDropdown {
  static override fromJson(options: object): ConstantField { return new ConstantField((options as { options: [string, string][] }).options); }
  override isClickable(): boolean { const b = this.getSourceBlock() as Blockly.BlockSvg | null; return super.isClickable() && !(b && !b.isInFlyout && b.getSvgRoot().classList.contains("la-paper")); }
  /** In a formula nothing opens at the letter, so no arrow either; on the shelf the corner is drawn by block-look.ts. */
  protected override createSVGArrow_(): void {}
  protected override createTextArrow_(): void {}
}
class MenuField extends Blockly.FieldDropdown {
  static override fromJson(options: object): MenuField {
    const o = options as { menu: "descendants" | "nothing" | "zones" | "fn1" | "fn2" | "fn3" | "curves" | "timed" | "sprites" | "stagers" | "scenes" | "costumes" | "messages" | "sounds" | "categories"; fixed?: [string, string][]; tail?: [string, string][]; retired?: [string, string][]; of?: string };
    const held = { value: "" };
    const Field = (options as { role?: boolean }).role ? RoleField : MenuField;
    const field = new Field(() => {
      const own = [...(o.fixed ?? []), ...menus[o.menu](held.value)], list = [...(o.of ? withOthers(o.of, held.value, own) : own), ...(o.retired ?? []).filter(([, v]) => v === held.value), ...(o.tail ?? [])];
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
  /** Of a block whose sockets, or whose colour, go by what is picked. */
  protected override doValueUpdate_(value: string): void {
    super.doValueUpdate_(value);
    const block = this.getSourceBlock();
    if (this.name === "FN" && block && (/^op_fn\d$/.test(block.type) || block.type === CURVE_BLOCK)) {
      const style = styleOfScience(block) ?? `${block.type === CURVE_BLOCK && isCurve(value) ? standOfCurve(value) : standOfFn(value)}_block`;
      if (block.getStyleName() !== style) block.setStyle(style);
    }
    (this.getSourceBlock() as (Blockly.Block & { reshape?: () => void }) | null)?.reshape?.();
  }
  /** In the list it can be told more fully which one it is. */
  protected override getText_(): string | null { const b = this.getSourceBlock(), way = b && WAY[b.type] === this.name ? this.getValue() : null; return way ? wordOfWay(b!.type, way) : super.getText_(); }
  protected override onItemSelected_(menu: Blockly.Menu, item: Blockly.MenuItem): void {
    const on = this.getSourceBlock(), picked = String(item.getValue());
    if (on && WAY[on.type] === this.name) { swapTo(on as Blockly.BlockSvg, picked.startsWith(OTHER) ? picked.slice(OTHER.length) : `${on.type}:${picked}`); return; }
    if (on?.type === "la_zone" && picked === MENU.otherZone) {
      void ask(T.enterZone, String(this.getValue())).then((zone) => {
        if (zone?.trim() && zone.trim() !== MENU.otherZone && !on.isDeadOrDying()) this.setValue(zone.trim());
      });
      return;
    }
    const make = { [MENU.newMessage]: menus.newMessage, [MENU.newCategory]: menus.newCategory }[String(item.getValue())];
    if (!make) {
      const block = this.getSourceBlock(), to = String(item.getValue()), pick = (): void => super.onItemSelected_(menu, item);
      (block && goesByMenu(block.type) ? changeCurve : isPaced(block) ? changePace : changeTarget)(block, to, pick);
      return;
    }
    void make().then((id) => {
      if (id !== null && !this.getSourceBlock()?.isDeadOrDying()) this.setValue(id);
    });
  }
}

/** Click to select the definition, drag the same name to read the matched instance. */
class RoleField extends MenuField {
  private dot = "●";
  showMark(mark: Mark | null): void {
    const dot = ["●", "○", "◉", "◎"][Math.min(3, mark && "spot" in mark ? mark.spot : 0)]!;
    if (dot !== this.dot) { this.dot = dot; this.forceRerender(); }
  }
  override initView(): void { super.initView(); this.getSvgRoot()?.classList.add("la-tile"); }
  protected override getDisplayText_(): string { return `${this.dot} ${super.getDisplayText_()}`; }
}

/** A number, or a fraction or a complex number that stays as it was typed: 7/7 is easier to tune than 1, and i is i. In a place of a table, left empty, it is taken away; Tab goes to the next place. */
class NumberField extends Blockly.FieldNumber {
  static override fromJson(options: object): NumberField { return new NumberField((options as { value: number }).value); }
  protected override doClassValidation_(value?: unknown): number | null {
    const kept = typeof value === "string" ? readFraction(value) ?? (this.getSourceBlock()?.type === "la_number" ? readComplex(value) : null) : null;
    return kept ? (kept.text as unknown as number) : super.doClassValidation_(value);
  }
  /** What it was when it was opened, and whether nothing is written in it now. */
  private opened: unknown = null;
  private emptied = false;
  private get place(): ReturnType<typeof placeOf> { const b = this.getSourceBlock(); return b?.type === "la_number" && !b.isShadow() ? placeOf(b) : null; }
  protected override showEditor_(e?: Event, quiet?: boolean): void { this.opened = this.getValue(); this.emptied = false; super.showEditor_(e, quiet); }
  protected override getValueFromEditorText_(text: string): unknown {
    this.emptied = !text.trim() && (this.place !== null || isTypedIn(this.getSourceBlock()));
    return this.emptied ? this.opened : super.getValueFromEditorText_(text);
  }
  override onFinishEditing_(value: unknown): void {
    super.onFinishEditing_(value);
    const b = this.getSourceBlock();
    if (this.emptied) queueMicrotask(() => { if (b && !b.isDeadOrDying()) step(() => b.dispose(false)); }); // when Blockly has cleared away what one types in
  }
  protected override onHtmlInputKeyDown_(e: KeyboardEvent): void {
    const { place } = this, own = this.getSourceBlock(), on = e.key === "Tab" && isTypedIn(own) ? own!.outputConnection!.targetBlock() as Blockly.BlockSvg : null;
    if (on) { const name = on.getInputWithBlock(own!)!.name; e.preventDefault(); e.stopPropagation(); Blockly.WidgetDiv.hide(); typeNextTo(on, name, e.shiftKey); return; }
    if (e.key !== "Tab" || !place) { super.onHtmlInputKeyDown_(e); return; }
    e.preventDefault(); e.stopPropagation();
    Blockly.WidgetDiv.hide();
    typeNext(place.table, place.at, e.shiftKey);
  }
}

type Json = Record<string, unknown>;
const value = (name: string, check?: string): Json => ({ type: "input_value", name, ...(check ? { check } : {}) });
const body = (name: string): Json => ({ type: "input_statement", name });
const eol: Json = { type: "input_dummy" };
const choice = (name: string, options: [string, string][]): Json => ({ type: "field_dropdown", name, options });
/** What there is more than one habit for: one of them is always picked, and there to be seen. */
const lifetime = choice("LIFE", [[T.temporary,"scene"], [T.lasting,"keep"]]);
const constantMenu = (name: string, options: [string, string][]): Json => ({ ...choice(name, options), type: "la_constant" });
const habits = (type: string): Json[] => Object.entries(HABITS[type] ?? {}).map(([f, all]) => choice(f, all.map((k) => [T.habits[f]![k]!, k])));
/** Where the letters of its keywords (keywords.ts) stand on a block. Those that are not placed by its words come after all of them. */
const marks = (type: string): Json[] => keywordsOf(type).map(([name]) => ({ type: "la_keymark", name }));
const menu = (name: string, kind: string, fixed: [string, string][] = [], tail: [string, string][] = [], retired: [string, string][] = []): Json => ({ type: "la_menu", name, menu: kind, fixed, tail, retired }); // retired: no longer offered, still shown where a block has it
/** The variable on the block that names one: no menu. And the socket such a block goes into, to say which variable is meant (board-blocks.ts). */
const name: Json = { type: "la_name", name: "VAR", variable: T.viewVariables, variableTypes: [""], defaultType: "" };
const constant: Json = { ...name, variableTypes: [CONSTANT], defaultType: CONSTANT };
const cell: Json = { type: "input_value", name: CELL, check: NAMES };

type Kind = "hat" | "do" | "end" | "number" | "boolean";
function def(type: string, stand: Look, kind: Kind, message: string, args: Json[] = [], more: Json = {}): Json {
  const shape: Json =
    kind === "hat" ? { nextStatement: null } :
    kind === "do" ? { previousStatement: null, nextStatement: null } :
    kind === "end" ? { previousStatement: null } :
    { output: kind === "boolean" ? "Boolean" : null };
  return { type, message0: message, args0: args, inputsInline: true, style: `${stand}_${kind === "hat" ? "hat" : "block"}`, ...shape, ...more };
}

/** What every round of a loop takes: pace-blocks.ts. First what the words before it stand on, so that a number fits in between; then where it is said, and the menu, which is in the drawer. */
const paces = (...first: (typeof PACES)[number][]): Json => menu(PACE, "nothing", [...first, ...PACES.filter((k) => !first.includes(k))].map((k): [string, string] => [T.pace.list[k]!, k]));
const pace: Json[] = [{ type: "input_dummy" }, { type: "input_dummy", name: PACE_LINE }, paces("none"), { type: "input_dummy", name: PACE_ASIDE }], paced: Json = { extensions: ["la_pace"] };
const flag: Json = { type: "field_image", src: ownFile("./assets/flag.svg"), width: 24, height: 24, alt: T.greenFlag };
const target = (...fixed: [string, string][]): Json => menu("TARGET", "sprites", fixed);
const message: Json = menu("MESSAGE", "messages", [], [[T.newMessage, MENU.newMessage]]);
const collisionCategory = (name: string): Json => menu(name, "categories", [[T.menu.any, ANY_CATEGORY]], [[T.newCategory, MENU.newCategory]]);
const anyone = target([T.menu.anyone, MENU.anyone]);
const effect = choice("EFFECT", [[T.menu.pitch, "pitch"], [T.menu.pan, "pan"]]);
const look = choice("LOOK", [[T.menu.ghost, "ghost"], [T.menu.brightness, "brightness"], [T.menu.hue, "hue"], [T.menu.saturation, "saturation"], [T.menu.stretch, "stretch"], [T.menu.pixelate, "pixelate"], [T.menu.mosaic, "mosaic"], [T.menu.whirl, "whirl"], [T.menu.fisheye, "fisheye"]]);
/** Colours of the family's library (20260730 ColorNames, Open Color): dark ones to write with, light ones to write on. In the file they are what they are, and not a name. */
const COLOURS_OF_SPEECH = (["#212529", "#ffffff", "#868e96", "#e03131", "#e8590c", "#fcc419", "#2f9e44", "#0c8599", "#1971c2", "#6741d9", "#f06595", "#ffe3e3", "#fff3bf", "#d3f9d8", "#d0ebff", "#e5dbff", "#ffdeeb"] as const).map((k): [string, string] => [T.speechColours[k], k]);
const stager: Json = menu("TARGET", "stagers", [[T.menu.stopMe, MENU.self], [T.menu.myScene, MENU.scene]]);
const MOUSE: [string, string] = [T.menu.mouse, MENU.mouse];

const tile: Json = { type: "la_tile", name: "INDEX", text: "" };
/** A dummy variable that was taken off the block that gives it: dummies.ts. */
const dummy: Json = { type: "la_dummy", name: "NAME" };
/** The animal of the scope that a button is of: plot-blocks.ts. */
const scopeMark: Json = { type: "la_scope_mark", name: "NAME" };
const BASES = (["2", "8", "16"] as const).map((k): [string, string] => [T.bases[k], k]);

/** What one asks a micro:bit about. */
const ofMicrobit = (name: string, all: readonly (keyof typeof T.microbit)[]): Json => choice(name, all.map((k) => [T.microbit[k], k]));

/** An octave down from middle C to an octave up, each with its number, its name and how it is sung. */
const NOTES = Array.from({ length: 25 }, (_, i): [string, string] => {
  const note = MIDDLE_C - 12 + i, [name, sung = ""] = (["C do", "C♯", "D re", "D♯", "E mi", "F fa", "F♯", "G sol", "G♯", "A la", "A♯", "B si"] as const)[note % 12]!.split(" ");
  return [`${note} ${name}${Math.floor(note / 12) - 1} ${sung}`.trim(), String(note)];
});

const DEFS: Json[] = [
  { type: "la_number", message0: "%1", args0: [{ type: "la_num", name: "NUM", value: 0 }], output: "Number", style: "value_block" },
  { type: "la_text", message0: "%1", args0: [{ type: "la_plain", name: "TEXT", text: "" }], output: "String", style: "value_block" },
  { type: TRUTH, message0: "%1", args0: [choice("IS", [[T.truth.true, "true"], [T.truth.false, "false"]])], output: "Boolean", style: "value_block", classes: "key_block" },

  // what stands in the socket of a keyword that is a choice: keywords.ts
  ...[...CHOICES].map(([name, all]): Json => ({ type: keyType(name), message0: "%1", args0: [choice(PICK, all.map((k) => [T.habits[name]![k]!, k]))], output: "String", style: "value_block", classes: "key_block" })),

  // what stands in the socket for a spawn argument: spawn-blocks.ts
  { type: BIRTH_VALUE, message0: "%1", args0: [{ type: "la_birth", name: "TEXT", text: "" }], output: "String", style: "value_block" },

  def("event_onstage", "lifecycle", "hat", T.blocks.event_onstage, [flag], { mutator: "la_onstage" }),
  def("event_key", "sensing", "hat", T.blocks.event_key, [choice("KEY", KEYS)]),
  def("event_click", "sensing", "hat", T.blocks.event_click),
  def("event_clickbutton", "sensing", "hat", T.blocks.event_clickbutton, [choice("BUTTON", [[T.menu.leftButton, "left"], [T.menu.middleButton, "middle"], [T.menu.rightButton, "right"]])]),
  def("event_pad", "sensing", "hat", T.blocks.event_pad, [choice("BUTTON", PAD)]),
  def("event_received", "message", "hat", T.blocks.event_received, [message], { mutator:"la_messagehat" }),
  def("event_broadcast", "message", "do", T.blocks.event_broadcast, [value("MESSAGE")], { mutator:"la_send" }),
  def("event_broadcastwait", "message", "do", T.blocks.event_broadcastwait, [value("MESSAGE")], { mutator:"la_send" }),
  // for the time being, until messages are gone over with scenes: scene.md, 5
  def("event_broadcastself", "message", "do", T.blocks.event_broadcastself, [value("MESSAGE")], { mutator:"la_send" }),
  def("event_waitreceived", "message", "do", T.blocks.event_waitreceived, [message]),
  def("event_showmessages", "message", "do", T.blocks.event_showmessages),
  def("event_hidemessages", "message", "do", T.blocks.event_hidemessages),
  { type: "la_message", message0: "%1", args0: [message], output: "String", style: "message_block" },

  def("motion_move", "motion", "do", T.blocks.motion_move, [value("STEPS")]),
  def("motion_turnright", "motion", "do", T.blocks.motion_turnright, [value("DEGREES")]),
  def("motion_turnleft", "motion", "do", T.blocks.motion_turnleft, [value("DEGREES")]),
  def("motion_goto", "motion", "do", T.blocks.motion_goto, [eol, value("X"), value("Y")]),
  def("motion_gototarget", "motion", "do", T.blocks.motion_gototarget, [target(MOUSE, [T.menu.randomPosition, MENU.random])]),
  def("motion_point", "motion", "do", T.blocks.motion_point, [value("DIRECTION")]),
  def("motion_pointtowards", "motion", "do", T.blocks.motion_pointtowards, [target(MOUSE)]),
  def("motion_pointxy", "motion", "do", T.blocks.motion_pointxy, [eol, value("X"), value("Y")]),
  def("motion_changex", "motion", "do", T.blocks.motion_changex, [value("DX")]),
  def("motion_setx", "motion", "do", T.blocks.motion_setx, [value("X")]),
  def("motion_changey", "motion", "do", T.blocks.motion_changey, [value("DY")]),
  def("motion_sety", "motion", "do", T.blocks.motion_sety, [value("Y")]),
  def("motion_goeswith", "motion", "do", T.blocks.motion_goeswith, [choice("WITH", [[T.menu.theScene, "scene"], [T.menu.theScreen, "screen"]])]),
  def("motion_rotationstyle", "motion", "do", T.blocks.motion_rotationstyle, [choice("STYLE", [[T.menu.leftRight, "left-right"], [T.menu.allAround, "all"], [T.menu.dontRotate, "none"]])]),
  def("motion_x", "motion", "number", T.blocks.motion_x),
  def("motion_y", "motion", "number", T.blocks.motion_y),
  def("motion_direction", "motion", "number", T.blocks.motion_direction),

  def("looks_sayfor", "talk", "do", T.blocks.looks_sayfor, [value("TEXT"), value("SECS")]),
  def("looks_say", "talk", "do", T.blocks.looks_say, [value("TEXT")]),
  def("looks_sayuntilclick", "talk", "do", T.blocks.looks_sayuntilclick, [value("TEXT")]),
  def(ASK, "talk", "do", T.blocks.looks_ask, [value("TEXT")], { mutator: "la_outputs" }),
  def(CHOOSE, "talk", "do", T.blocks.looks_choose, [value("TEXT")], { mutator: "la_choices" }),
  def("looks_think", "talk", "do", T.blocks.looks_think, [value("TEXT")]),
  def("looks_thinkfor", "talk", "do", T.blocks.looks_thinkfor, [value("TEXT"), value("SECS")]),
  def("looks_thinkuntilclick", "talk", "do", T.blocks.looks_thinkuntilclick, [value("TEXT")]),
  def("looks_speechway", "talk", "do", T.blocks.looks_speechway, [choice("WAY", [[T.menu.inBubble, "bubble"], [T.menu.inBox, "box"], [T.menu.onPage, "page"]])]),
  def("looks_newpage", "talk", "do", T.blocks.looks_newpage),
  def("looks_portrait", "talk", "do", T.blocks.looks_portrait, [menu("COSTUME", "costumes", [[T.menu.noPortrait, MENU.none]])]),
  def("looks_speechcolour", "talk", "do", T.blocks.looks_speechcolour, [choice("WHAT", [[T.menu.ink, "ink"], [T.menu.paper, "paper"]]), choice("COLOUR", COLOURS_OF_SPEECH)]),
  def("looks_changelook", "looks", "do", T.blocks.looks_changelook, [look, value("VALUE")]),
  def("looks_setlook", "looks", "do", T.blocks.looks_setlook, [look, value("VALUE")]),
  def("looks_clearlooks", "looks", "do", T.blocks.looks_clearlooks),
  def("looks_emphasize", "looks", "do", T.blocks.looks_emphasize, [choice("HOW", EMPHASES.map((k) => [T.emphases[k], k])), value("SECS")]),
  def("looks_costume", "looks", "do", T.blocks.looks_costume, [menu("COSTUME", "costumes")]),
  def("looks_nextcostume", "looks", "do", T.blocks.looks_nextcostume),
  def("looks_costumeby", "looks", "do", T.blocks.looks_costumeby, [value("COSTUME")]),
  // pictures are values: values.ts. What turns one into a table, and back, is no matter of the stage
  def("looks_wear", "looks", "do", T.blocks.looks_wear, [value("PICTURE")]),
  def("looks_costumepicture", "looks", "number", T.blocks.looks_costumepicture, [menu("COSTUME", "costumes")]),
  def("picture_oftable", "graphics", "number", T.blocks.picture_oftable, [value("TABLE")]),
  def("picture_aspng", "graphics", "number", T.blocks.picture_aspng, [value("PICTURE")]),
  def("picture_aslossy", "graphics", "number", T.blocks.picture_aslossy, [value("PICTURE"), choice("FORMAT", [["WebP", "webp"], ["JPEG", "jpeg"]])]),
  def("picture_pixels", "graphics", "number", T.blocks.picture_pixels, [value("PICTURE"), choice("AS", [[T.menu.inColour, "colour"], [T.menu.inGray, "gray"]])]),
  def("picture_size", "graphics", "number", T.blocks.picture_size, [value("PICTURE"), choice("SIDE", [[T.menu.width, "width"], [T.menu.height, "height"]])]),
  def("looks_changesize", "motion", "do", T.blocks.looks_changesize, [value("DELTA")]),
  def("looks_setsize", "motion", "do", T.blocks.looks_setsize, [value("SIZE")]),
  def("looks_show", "looks", "do", T.blocks.looks_show),
  def("looks_hide", "looks", "do", T.blocks.looks_hide),
  def("looks_costumename", "looks", "number", T.blocks.looks_costumename),
  def("looks_costumenumber", "looks", "number", T.blocks.looks_costumenumber),
  def("looks_size", "motion", "number", T.blocks.looks_size),

  def("sound_playuntildone", "sound", "do", T.blocks.sound_playuntildone, [value("SOUND")]),
  def("sound_play", "sound", "do", T.blocks.sound_play, [value("SOUND")]),
  def("sound_playloop", "sound", "do", T.blocks.sound_playloop, [value("SOUND")]),
  def("sound_playpitch", "sound", "do", T.blocks.sound_playpitch, [value("SOUND"), value("PITCH")]),
  def("sound_playnote", "sound", "do", T.blocks.sound_playnote, [value("SOUND"), value("NOTE")]),
  def("sound_rumble", "sound", "do", T.blocks.sound_rumble, [value("STRENGTH"), value("SECS")]),
  def("sound_stop", "sound", "do", T.blocks.sound_stop, [value("SOUND")]),
  def("sound_changeeffect", "sound", "do", T.blocks.sound_changeeffect, [effect, value("VALUE")]),
  def("sound_seteffect", "sound", "do", T.blocks.sound_seteffect, [effect, value("VALUE")]),
  def("sound_cleareffects", "sound", "do", T.blocks.sound_cleareffects),
  def("sound_changevolume", "sound", "do", T.blocks.sound_changevolume, [value("VALUE")]),
  def("sound_setvolume", "sound", "do", T.blocks.sound_setvolume, [value("VALUE")]),
  def("sound_volume", "sound", "number", T.blocks.sound_volume),
  { type: "la_sound", message0: "%1", args0: [menu("SOUND", "sounds")], output: "String", style: "sound_block" },
  { type: "la_note", message0: "%1", args0: [menu("NOTE", "nothing", NOTES)], output: "Number", style: "sound_block" },

  def("control_wait", "message", "do", T.blocks.control_wait, [value("SECS")]),
  def("control_waitframes", "message", "do", T.blocks.control_waitframes, [value("FRAMES")]),
  def("control_waitbeats", "message", "do", T.blocks.control_waitbeats, [value("BEATS")]),
  def("control_settempo", "message", "do", T.blocks.control_settempo, [value("TEMPO")]),
  def("control_tempo", "message", "number", T.blocks.control_tempo),
  def("control_beat", "message", "number", T.blocks.control_beat),
  def("control_repeat", "control", "do", T.blocks.control_repeat, [value("TIMES"), ...pace, body("DO")], paced),
  def("control_forever", "control", "end", T.blocks.control_forever, [eol, paces(), { type: "input_dummy", name: PACE_LINE }, body("DO")], paced),
  // their branches come and go: branch-blocks.ts.
  def(IF, "control", "do", T.blocks.control_if, [value("COND", "Boolean")], { mutator: "la_branches" }),
  def(IF_KEY, "control", "do", T.blocks.control_ifkey, [value("DICT"), value("KEY"), { type: "input_dummy", name: "FOUND" }], { mutator: "la_lookup" }),
  def(IF_ROLE, "control", "do", T.blocks.control_ifrole, [value("WHO"), { ...target(), role: true }, { type: "input_dummy", name: "FOUND" }], { mutator: "la_lookup" }),
  def(IF_POSITION, "control", "do", T.blocks.control_ifposition, [value("LIST"), value("VALUE"), { type: "input_dummy", name: "FOUND" }], { mutator: "la_lookup" }),
  def(IF_ITEM, "control", "do", T.blocks.control_ifitem, [value("LIST"), value("INDEX"), { type: "input_dummy", name: "FOUND" }], { mutator: "la_lookup" }),
  def(SWITCH, "control", "do", T.blocks.control_switch, [value("VALUE")], { mutator: "la_branches" }),
  def("control_interruptible", "message", "do", T.blocks.control_interruptible, [message, eol, body("DO")]),
  def("control_stopwatch", "message", "number", T.blocks.control_stopwatch, [value("RESET", "Boolean")]),
  def("control_stopscripts", "message", "end", T.blocks.control_stopscripts, [menu("WHO", "descendants", [[T.menu.stopMe, "self"]])]),
  def("control_waituntil", "message", "do", T.blocks.control_waituntil, [value("COND", "Boolean")]),
  def("control_while", "control", "do", T.blocks.control_while, [value("COND", "Boolean"), ...pace, body("DO")], paced),
  def("control_dountil", "control", "do", T.blocks.control_dountil, [...pace, body("DO"), value("COND", "Boolean")], paced),
  def(FOR, "control", "do", T.blocks.control_for, [...pace, body("DO")], { ...paced, mutator: "la_for" }),
  def(FOREACH, "control", "do", T.blocks.control_foreach, [value("LIST"), { type: "la_each", name: "INDEX", text: T.samples.each }, ...pace, body("DO")], { ...paced, mutator: "la_foreach" }),
  def(BREAK, "control", "end", T.blocks.control_break),
  def("control_stop", "control", "end", "%1", [menu("WHAT", "nothing", [[T.menu.exit, "this"]], [], [[T.menu.stopAll, "all"]])]),

  def("control_clone", "lifecycle", "do", T.blocks.control_clone, [target([T.menu.myself, MENU.self]), lifetime], { mutator: "la_spawn" }),
  def("control_clonerelative", "lifecycle", "do", T.blocks.control_clonerelative, [target([T.menu.myself, MENU.self]), eol, value("X"), value("Y"), lifetime], { mutator: "la_spawn" }),
  def("control_cloneabsolute", "lifecycle", "do", T.blocks.control_cloneabsolute, [target([T.menu.myself, MENU.self]), eol, value("X"), value("Y"), lifetime], { mutator: "la_spawn" }),
  def("actor_me", "lifecycle", "number", T.blocks.actor_me),
  ...ACTOR_READS.map((type) => def(type, "lifecycle", "number", T.blocks[type], [value("WHO")])),
  def("actor_clones", "lifecycle", "number", T.blocks.actor_clones, [target([T.menu.myself,MENU.self])]),
  def("actor_isclone", "lifecycle", "boolean", T.blocks.actor_isclone),

  // not in Scratch: scene.md
  def("scene_enter", "lifecycle", "do", T.blocks.scene_enter, [stager]),
  def("scene_leave", "lifecycle", "do", T.blocks.scene_leave, [stager]),
  def("scene_switch", "lifecycle", "end", T.blocks.scene_switch, [menu("TARGET", "scenes")]),

  def("camera_goto", "camera", "do", T.blocks.camera_goto, [eol, value("X"), value("Y")]),
  def("camera_gototarget", "camera", "do", T.blocks.camera_gototarget, [target()]),
  def("camera_follow", "camera", "do", T.blocks.camera_follow, [menu("TARGET", "sprites", [], [[T.menu.nobody, MENU.none]])]),
  def("camera_changezoom", "camera", "do", T.blocks.camera_changezoom, [value("VALUE")]),
  def("camera_setzoom", "camera", "do", T.blocks.camera_setzoom, [value("VALUE")]),
  def("camera_changeangle", "camera", "do", T.blocks.camera_changeangle, [value("VALUE")]),
  def("camera_setangle", "camera", "do", T.blocks.camera_setangle, [value("VALUE")]),
  def("camera_changelook", "camera", "do", T.blocks.camera_changelook, [look, value("VALUE")]),
  def("camera_setlook", "camera", "do", T.blocks.camera_setlook, [look, value("VALUE")]),
  def("camera_clearlooks", "camera", "do", T.blocks.camera_clearlooks),
  def("camera_x", "camera", "number", T.blocks.camera_x),
  def("camera_y", "camera", "number", T.blocks.camera_y),
  def("camera_zoom", "camera", "number", T.blocks.camera_zoom),
  def("camera_angle", "camera", "number", T.blocks.camera_angle),

  def("sensing_touching", "sensing", "boolean", T.blocks.sensing_touching, [target(MOUSE, [T.menu.edge, MENU.edge])]),
  def("control_iftouch", "sensing", "do", T.blocks.control_iftouch, [collisionCategory("MINE"), target(), collisionCategory("THEIRS"), { type:"input_dummy",name:"FOUND" }], {mutator:"la_lookup"}),
  def("sensing_touchingcategory", "sensing", "boolean", T.blocks.sensing_touchingcategory, [collisionCategory("MINE"), target(), collisionCategory("THEIRS")]),
  def("sensing_touchingxy", "sensing", "boolean", T.blocks.sensing_touchingxy, [value("X"), value("Y")]),
  // several outputs, in a row of their own: output-blocks.ts
  def(RAYCAST, "sensing", "do", T.blocks.sensing_raycast, [value("DIRECTION"), value("LENGTH"), anyone, collisionCategory("THEIRS")], { mutator: "la_outputs" }),
  def(RAY, "sensing", "number", T.blocks.sensing_ray, [value("DIRECTION"), value("LENGTH"), anyone, collisionCategory("THEIRS"), ...habits(RAY)]),
  def(OFFSET, "sensing", "do", T.blocks.sensing_offset, [target(MOUSE)], { mutator: "la_outputs" }),
  def(OFFSET_XY, "sensing", "do", T.blocks.sensing_offsetxy, [value("X"), value("Y")], { mutator: "la_outputs" }),
  def("motion_distance", "sensing", "number", T.blocks.motion_distance, [target(MOUSE), ...habits("motion_distance")]),
  def("motion_distancexy", "sensing", "number", T.blocks.motion_distancexy, [value("X"), value("Y"), ...habits("motion_distancexy")]),
  def("sensing_key", "sensing", "boolean", T.blocks.sensing_key, [choice("KEY", KEYS)]),
  def("sensing_mousedown", "sensing", "boolean", T.blocks.sensing_mousedown),
  def("sensing_mousex", "sensing", "number", T.blocks.sensing_mousex),
  def("sensing_mousey", "sensing", "number", T.blocks.sensing_mousey),

  def("sensing_pad", "sensing", "boolean", T.blocks.sensing_pad, [choice("BUTTON", PAD)]),
  def("sensing_axis", "sensing", "number", T.blocks.sensing_axis, [choice("AXIS", PAD_AXES.map((k) => [T.axes[k], k]))]),

  def("op_add", "logic", "number", "%1 + %2", [value("A"), value("B")]),
  def("op_subtract", "logic", "number", "%1 - %2", [value("A"), value("B")]),
  def("op_multiply", "logic", "number", "%1 × %2", [value("A"), value("B")]),
  def("op_divide", "logic", "number", "%1 ÷ %2", [value("A"), value("B")]),
  def("op_matmul", "linear", "number", T.blocks.op_matmul, [value("A"), value("B")]),
  def("op_dot", "linear", "number", T.blocks.op_dot, [value("A"), value("B"), ...marks("op_dot")]),
  def("op_cross", "linear", "number", T.blocks.op_cross, [value("A"), value("B")]),
  def("op_cross2", "linear", "number", T.blocks.op_cross2, [value("A"), value("B")]),
  def("op_kron", "linear", "number", T.blocks.op_kron, [value("A"), value("B")]),
  def("op_outer", "linear", "number", T.blocks.op_outer, [value("A"), value("B"), ...marks("op_outer")]),
  ...(["op_transpose", "op_adjoint", "op_inverse", "op_expm", "op_det", "op_trace", "op_norm", "op_normalize", "op_diagonal", "op_eigenvalues", "op_eigenvectors", "op_singularvalues", "op_leftsingular", "op_rightsingular"] as const).map((type) => def(type, "linear", "number", T.blocks[type], [value("A"), ...marks(type)])),
  def(MATRIX_FN, "linear", "number", "%1 %2", [menu("FN", "nothing", MATRIX_FN_NAMES.map((k) => [k, k])), value("A")]),
  def("op_linearsolve", "linear", "number", T.blocks.op_linearsolve, [value("A"), value("B")]),
  ...(["op_real", "op_imag", "op_modulus", "op_angle", "op_conj"] as const).map((type) => def(type, "functions", "number", T.blocks[type], [value("A"), ...marks(type)])),
  // its places come from its size: table-blocks.ts
  def(TABLE, "linear", "number", "", [], { mutator: "la_table" }),
  // the rest of their sockets, one for each axis: made-tables.ts
  def(FILLED, "linear", "number", T.blocks.op_filled, [value("VALUE")], { mutator: "la_axes" }),
  ...([TO_POLAR, FROM_POLAR] as const).map((type) => def(type, "functions", "do", T.blocks[type], [value("A"), value("B"), ...marks(type)], { mutator: "la_outputs" })),
  def(UNIT, "linear", "do", T.blocks.linear_unit, [value("A")], { mutator: "la_outputs" }),
  ...([SVD, EIGEN] as const).map((type) => def(type, "linear", "do", T.blocks[type], [value("A"), ...marks(type)], { mutator: "la_outputs" })),
  def(RESHAPE, "linear", "number", T.blocks.op_reshape, [value("A"), ...marks(RESHAPE)], { mutator: "la_axes" }),
  def(TABULATE, "linear", "number", T.blocks.op_tabulate, [value("EACH")], { mutator: "la_axes" }),
  def(RANDOM_TABLE, "linear", "number", T.blocks.op_randomtable, [choice("FN", [[T.menu.rand, "rand"], [T.menu.randn, "randn"]])], { mutator: "la_axes" }),
  def(AT, "linear", "number", T.blocks.op_at, [value("A")], { mutator: "la_indices" }),
  def(WITH, "linear", "number", T.blocks.op_with, [value("A")], { mutator: "la_indices" }),
  { type: "la_zone", message0: "%1", args0: [menu("ZONE", "zones", [], [[T.otherZone, MENU.otherZone]])], output: "String", style: "datetime_block" },
  def("datetime_now", "datetime", "number", T.blocks.datetime_now),
  def("datetime_zone", "datetime", "number", T.blocks.datetime_zone),
  def("datetime_parts", "datetime", "do", T.blocks.datetime_parts, [value("INSTANT"), value("ZONE")], { mutator: "la_outputs" }),
  def("datetime_format", "datetime", "number", T.blocks.datetime_format, [value("INSTANT"), value("ZONE")]),
  def("datetime_part", "datetime", "number", T.blocks.datetime_part, [value("INSTANT"), value("ZONE"), choice("PART", DATE_PARTS.map((k) => [T.outputs.datetime_parts![k]!, k]))]),
  def("game_seed", "chance", "do", T.blocks.game_seed, [value("A")]),
  def("game_unseed", "chance", "do", T.blocks.game_unseed),
  def("op_seed", "chance", "number", T.blocks.op_seed),
  def("op_encode64", "encoding", "number", T.blocks.op_encode64, [value("A")]),
  def("op_decode64", "encoding", "number", T.blocks.op_decode64, [value("A")]),
  def("op_sha256", "cryptography", "number", T.blocks.op_sha256, [value("A")]),
  def("op_sha256state", "cryptography", "number", T.blocks.op_sha256state, [value("A"), value("GROUP"), value("ROUND")]),
  def("crypto_hash", "cryptography", "do", T.blocks.crypto_hash, [choice("FN", hashes.map(k => [k, k])), value("A")], { mutator: "la_outputs" }),
  def("crypto_key", "cryptography", "do", T.blocks.crypto_key, [choice("FN", purposes.map(k => [k, k]))], { mutator: "la_outputs" }),
  def("crypto_sign", "cryptography", "do", T.blocks.crypto_sign, [value("A"), value("KEY")], { mutator: "la_outputs" }),
  def("crypto_verify", "cryptography", "do", T.blocks.crypto_verify, [value("A"), value("SIGNATURE"), value("KEY")], { mutator: "la_outputs" }),
  def("crypto_encrypt", "cryptography", "do", T.blocks.crypto_encrypt, [value("A"), value("KEY")], { mutator: "la_outputs" }),
  def("crypto_decrypt", "cryptography", "do", T.blocks.crypto_decrypt, [value("A"), value("KEY")], { mutator: "la_outputs" }),
  // which one is asked, with what; the key is for a person and not for the script: ai-blocks.ts
  def("ai_use", "ai", "do", T.blocks.ai_use, [choice("WHAT", [[T.aiUses.answer, "answer"], [T.aiUses.draw, "draw"]]), value("ADDRESS"), value("MODEL"), { type: "la_key", name: "KEY" }], { extensions: ["la_key"] }),
  def("ai_ask", "ai", "do", T.blocks.ai_ask, [value("TEXT")], { mutator: "la_outputs" }),
  def("ai_draw", "ai", "do", T.blocks.ai_draw, [value("TEXT")], { mutator: "la_outputs" }),
  def("op_weight", "learning", "number", T.blocks.op_weight, [cell]),
  def("op_squareloss", "learning", "number", T.blocks.op_squareloss, [value("A"), value("B")]),
  def("op_binaryloss", "learning", "number", T.blocks.op_binaryloss, [value("A"), value("B")]),
  def("op_gradient", "learning", "number", T.blocks.op_gradient, [value("LOSS"), cell]),
  def("ml_train", "learning", "do", T.blocks.ml_train, [value("LOSS"), value("RATE")], { mutator: "la_outputs" }),
  def("op_randomint", "logic", "number", T.blocks.op_randomint, [value("A"), value("B")]),
  def("op_randomreal", "logic", "number", T.blocks.op_randomreal, [value("A"), value("B")]),
  def("op_gt", "logic", "boolean", "%1 > %2", [value("A"), value("B")]),
  def("op_lt", "logic", "boolean", "%1 < %2", [value("A"), value("B")]),
  def("op_equals", "logic", "boolean", "%1 = %2", [value("A"), value("B")]),
  def("op_ge", "logic", "boolean", "%1 ≥ %2", [value("A"), value("B")]),
  def("op_le", "logic", "boolean", "%1 ≤ %2", [value("A"), value("B")]),
  def("op_ne", "logic", "boolean", "%1 ≠ %2", [value("A"), value("B")]),
  def("op_approx", "logic", "boolean", "%1 ≈ %2", [value("A"), value("B")]),
  def("op_and", "logic", "boolean", T.blocks.op_and, [value("A", "Boolean"), value("B", "Boolean")]),
  def("op_or", "logic", "boolean", T.blocks.op_or, [value("A", "Boolean"), value("B", "Boolean")]),
  def("op_not", "logic", "boolean", T.blocks.op_not, [value("A", "Boolean")]),
  def("op_gate", "logic", "boolean", "%1 %2 %3", [value("A", "Boolean"), menu("GATE", "nothing", ["xor", "nand", "nor", "xnor"].map((k) => [k, k])), value("B", "Boolean")]),
  def("op_length", "words", "number", T.blocks.op_length, [value("A")]),
  def("op_part", "words", "number", T.blocks.op_part, [value("A"), choice("SIDE", [[T.menu.firstPart, "first"], [T.menu.lastPart, "last"]]), value("B")]),
  def("op_substring", "words", "number", T.blocks.op_substring, [value("A"), value("B"), value("C")]),
  def("op_has", "words", "boolean", T.blocks.op_has, [value("A"), choice("HOW", [[T.menu.contains, "in"], [T.menu.startsWith, "start"], [T.menu.endsWith, "end"]]), value("B")]),
  def("op_find", "words", "number", T.blocks.op_find, [value("A"), value("B")]),
  def("op_count", "words", "number", T.blocks.op_count, [value("A"), value("B")]),
  def("op_replace", "words", "number", T.blocks.op_replace, [value("A"), value("B"), value("C")]),
  def("op_recase", "words", "number", T.blocks.op_recase, [value("A"), choice("HOW", [[T.menu.upper, "upper"], [T.menu.lower, "lower"], [T.menu.strip, "strip"]])]),
  def("op_join", "words", "number", T.blocks.op_join, [value("A"), value("B")]),
  def("op_format", "words", "number", T.blocks.op_format, [{ type: "la_source", name: "TEMPLATE", text: T.samples.template }], { extensions: ["la_slots"] }),
  def("op_mod", "logic", "number", T.blocks.op_mod, [value("A"), value("B")]),
  def("op_quotient", "logic", "number", T.blocks.op_quotient, [value("A"), value("B")]),
  def("op_round", "logic", "number", T.blocks.op_round, [value("A")]),

  def("op_power", "logic", "number", T.blocks.op_power, [value("A"), value("B")]),
  def("op_powereach", "logic", "number", T.blocks.op_powereach, [value("A"), value("B")]),
  def("op_sqrt", "functions", "number", T.blocks.op_sqrt, [value("A")]),
  def("op_root", "functions", "number", T.blocks.op_root, [value("A"), value("B")]),
  def("op_abs", "logic", "number", T.blocks.op_abs, [value("A")]),
  def("op_floor", "logic", "number", T.blocks.op_floor, [value("A")]),
  def("op_ceil", "logic", "number", T.blocks.op_ceil, [value("A")]),
  def("op_negate", "logic", "number", "- %1", [value("A")]),
  def("op_degrees", "functions", "number", "%1 °", [value("A")]),
  def("op_percent", "arithmetic", "number", "%1 %%", [value("A")]),
  def("op_roundto", "arithmetic", "number", T.blocks.op_roundto, [value("A"), value("B")]),
  def("op_dms", "arithmetic", "number", "%1 ° %2 ′ %3 ″", [value("A"), value("B"), value("C")]),
  def("op_todms", "arithmetic", "number", T.blocks.op_todms, [value("A")]),
  def("op_tobase", "encoding", "number", T.blocks.op_tobase, [value("A"), choice("FN", BASES)]),
  def("op_frombase", "encoding", "number", T.blocks.op_frombase, [choice("FN", BASES), value("A")]),
  def("op_bits", "encoding", "number", "%1 %2 %3", [value("A"), menu("FN", "nothing", ["and", "or", "xor", "xnor"].map((k) => [T.bitwise(k), k])), value("B")]),
  def("op_bitnot", "encoding", "number", `${T.bitwise("not")} %1`, [value("A")]),
  def("op_gradians", "functions", "number", "%1 gon", [value("A")]),
  def("op_fromradians", "functions", "number", T.blocks.op_fromradians, [value("A"), choice("FN", [["°", "degrees"], ["gon", "gradians"]])]),
  def("op_polar", "functions", "number", T.blocks.op_polar, [value("A"), value("B"), choice("FN", [["x", "x"], ["y", "y"]])]),
  def("op_factorial", "probability", "number", "%1 %2", [value("A"), choice("FN", [["!", "single"], ["!!", "double"]])]),
  def("op_choosing", "probability", "number", T.blocks.op_choosing, [value("A"), value("B"), choice("FN", [[T.menu.permutations, "permutations"], [T.menu.combinations, "combinations"]])]),
  def("op_normal", "probability", "number", T.blocks.op_normal, [choice("FN", [[T.menu.normalP, "P"], [T.menu.normalQ, "Q"], [T.menu.normalR, "R"]]), value("A")]),
  def(FUNCTION_TABLE, "higher", "do", T.blocks.math_table, [tile, eol, value("FROM"), value("TO"), value("STEP"), value("EACH")], { mutator: "la_sum_outputs" }),
  def(SEQUENCE, "higher", "number", T.blocks.op_sequence, [value("FIRST"), { type: "la_each", name: `${AXIS_NAME}number`, text: T.sequenceNumber }, { type: "la_each", name: `${AXIS_NAME}before`, text: T.sequenceBefore }, value("EACH"), value("COUNT")], { mutator: "la_sequence" }),
  def(QUADRATIC, "functions", "do", T.blocks.math_quadratic, [value("A"), value("B"), value("C"), ...marks(QUADRATIC)], { mutator: "la_outputs" }),
  def(CUBIC, "functions", "do", T.blocks.math_cubic, [value("A"), value("B"), value("C"), value("D"), ...marks(CUBIC)], { mutator: "la_outputs" }),
  def("op_polyroots", "functions", "number", T.blocks.op_polyroots, [value("A"), ...marks("op_polyroots")]),
  def("op_complexpolar", "functions", "number", T.blocks.op_complexpolar, [value("A"), value("B"), ...marks("op_complexpolar")]),
  def("op_complexharmonic", "higher", "number", T.blocks.op_complexharmonic, [eol, value("A"), value("B"), value("C"), value("D"), eol, ...marks("op_complexharmonic")]),
  def("op_spinharmonic", "higher", "number", T.blocks.op_spinharmonic, [eol, value("A"), value("B"), value("C"), value("D"), value("E"), eol, ...marks("op_spinharmonic")]),
  def(SUMMARY, "probability", "do", T.blocks.math_summary, [value("A"), ...marks(SUMMARY)], { mutator: "la_outputs" }),
  def(FIT, "probability", "do", T.blocks.math_fit, [value("X"), value("Y"), ...habits(FIT), { type: "la_keymark", name: "WAY" }], { mutator: "la_outputs" }),
  def("text_split", "words", "number", T.blocks.text_split, [value("TEXT"), value("BY")]),
  def("text_joinlist", "words", "number", T.blocks.text_joinlist, [value("LIST"), value("BY")]),
  def("op_realharmonic", "higher", "number", T.blocks.op_realharmonic, [eol, value("A"), value("B"), value("C"), value("D"), eol, ...marks("op_realharmonic")]),
  def("op_physical", "nature", "number", "%1", [constantMenu("FN", (Object.keys(PHYSICAL) as PhysicalName[]).map((k) => [`${T.physical[k]} ${PHYSICAL[k].slice(1).filter(Boolean).join(" ")}`, k]))]),
  def("op_unit", "nature", "number", "%1 %2", [value("A"), choice("FN", Object.entries(CONVERSIONS).map(([k, q]) => [`${T.units[q.from]} → ${T.units[q.to]}`, k]))]),
  def("op_log", "functions", "number", T.blocks.op_log, [value("A"), value("B")]),
  def("op_constant", "functions", "number", "%1", [choice("FN", [["π", "pi"], ["e", "e"], ["φ", "phi"], ["√2", "sqrt2"], ["γ", "euler_gamma"]])]),
  def("op_fn1", "logic", "number", "%1 %2", [menu("FN", "fn1"), value("A")]),
  def("op_fn2", "logic", "number", "%1 %2 %3 %4", [menu("FN", "fn2"), eol, value("A"), value("B")], { extensions: ["la_fn_names"] }),
  def("op_fn3", "logic", "number", "%1 %2 %3 %4 %5", [menu("FN", "fn3"), eol, value("A"), value("B"), value("C")], { extensions: ["la_fn_names"] }),
  def(CURVE_BLOCK, "nature", "number", "%1 %2", [menu("FN", "curves"), eol], { extensions: ["la_curve"] }),
  ...SYSTEM_NAMES.map((type) => def(type, "dynamics", "do", T.blocks[type], [...SYSTEMS[type].inputs.map((q) => value(q.name)), ...marks(type)], { mutator: "la_outputs" })),
  def(TIMED_BLOCK, "signals", "number", "%1 %2", [menu("FN", "timed"), eol], { extensions: ["la_curve"] }),
  def("debug_note", "debug", "do", T.blocks.debug_note, [{ type: "la_note_body", name: "TEXT" }], { mutator: "la_note_size" }),
  { type: SCOPE, message0: "", args0: [], inputsInline: true, style: "debug_block", mutator: "la_scope" },
  def(PLOT_STEP, "debug", "do", T.blocks.plot_step, [scopeMark, value(STEP)], { mutator: "la_plot_step" }),
  def(PLOT_CLEAR, "debug", "do", T.blocks.plot_clear, [scopeMark], { mutator: "la_plot_button" }),
  def("op_remap", "graphics", "number", T.blocks.op_remap, [choice("FN", [["remap", "remap"], [T.menu.remapClamped, "clamped"]]), eol, value("A"), value("B"), value("C"), value("D"), value("E")]),
  def(EASE, "graphics", "number", T.blocks.op_ease, [choice("FN", EASES.map((k) => [k, k])), choice("WAY", EASE_WAYS.map((k) => [T.easeWays[k], k])), value("A")]),
  def("op_noise1", "graphics", "number", T.blocks.op_noise1, [eol, value("A")]),
  def("op_noise", "graphics", "number", T.blocks.op_noise, [eol, value("A"), value("B")]),
  def("op_noise3", "graphics", "number", T.blocks.op_noise3, [eol, value("A"), value("B"), value("C")]),
  def("op_noise4", "graphics", "number", T.blocks.op_noise4, [eol, value("A"), value("B"), value("C"), value("D")]),
  def("op_choose", "logic", "number", T.blocks.op_choose, [value("COND", "Boolean"), value("A"), value("B")]),
  def("op_sum", "higher", "number", T.blocks.op_sum, [tile, eol, value("FROM"), value("TO"), value("EACH")], { mutator: "la_sum" }),
  def("op_product", "higher", "number", T.blocks.op_product, [tile, eol, value("FROM"), value("TO"), value("EACH")], { mutator: "la_sum" }),
  def("op_integral", "higher", "number", T.blocks.op_integral, [tile, eol, value("FROM"), value("TO"), value("EACH")], { mutator: "la_sum" }),
  def("op_derivative", "higher", "number", T.blocks.op_derivative, [tile, eol, value("AT"), value("EACH")], { mutator: "la_sum" }),
  def("op_solve", "higher", "number", T.blocks.op_solve, [tile, eol, value("AT"), value("EACH")], { mutator: "la_sum" }),
  def(SUBS, "arithmetic", "number", T.blocks.op_subs, [value("BODY")], { mutator: "la_subs" }),
  def("op_index", "higher", "number", "%1", [dummy], { mutator: "la_index", style: "higher_dummy" }),

  def("microbit_whenbutton", "microbit", "hat", T.blocks.microbit_whenbutton, [ofMicrobit("BUTTON", BUTTONS)]),
  def("microbit_button", "microbit", "boolean", T.blocks.microbit_button, [ofMicrobit("BUTTON", BUTTONS)]),
  def("microbit_whengesture", "microbit", "hat", T.blocks.microbit_whengesture, [ofMicrobit("GESTURE", GESTURES)]),
  def("microbit_show", "microbit", "do", T.blocks.microbit_show, [value("LEDS")]),
  def("microbit_text", "microbit", "do", T.blocks.microbit_text, [value("TEXT")]),
  def("microbit_clear", "microbit", "do", T.blocks.microbit_clear),
  def("microbit_whentilted", "microbit", "hat", T.blocks.microbit_whentilted, [ofMicrobit("DIRECTION", ["any", ...DIRECTIONS])]),
  def("microbit_tilted", "microbit", "boolean", T.blocks.microbit_tilted, [ofMicrobit("DIRECTION", ["any", ...DIRECTIONS])]),
  def("microbit_tilt", "microbit", "number", T.blocks.microbit_tilt, [ofMicrobit("DIRECTION", DIRECTIONS)]),
  def("microbit_whenpin", "microbit", "hat", T.blocks.microbit_whenpin, [choice("PIN", PINS.map((p) => [p, p]))]),
  def("microbit_whensound", "microbit", "hat", T.blocks.microbit_whensound, [ofMicrobit("LOUDNESS", LOUDNESS)]),
  def("microbit_loudness", "microbit", "number", T.blocks.microbit_loudness),
  def("microbit_playsound", "microbit", "do", T.blocks.microbit_playsound, [ofMicrobit("EFFECT", SOUNDS)]),
  def("microbit_playsounduntildone", "microbit", "do", T.blocks.microbit_playsounduntildone, [ofMicrobit("EFFECT", SOUNDS)]),
  def("microbit_playtone", "microbit", "do", T.blocks.microbit_playtone, [value("NOTE"), value("SECS")]),
  def("microbit_stopsounds", "microbit", "do", T.blocks.microbit_stopsounds),
  { type: "la_leds", message0: "%1", args0: [{ type: "la_ledlights", name: "LEDS", leds: HEART }], output: "String", style: "value_block" },

  def(NAME_BLOCK, "state", "number", "%1", [name]),
  def(CONSTANT_BLOCK, "constant", "number", "%1", [constant]),
  def("data_setcell", "state", "do", T.blocks.data_setcell, [cell, value("VALUE")]),
  def("data_changecell", "state", "do", T.blocks.data_changecell, [cell, value("VALUE")]),
  def("dict_empty", "state", "number", T.blocks.dict_empty),
  def("dict_set", "state", "do", T.blocks.dict_set, [cell, value("KEY"), value("VALUE")]),
  def("dict_length", "state", "number", T.blocks.dict_length, [value("DICT")]),
  def("dict_item", "state", "number", T.blocks.dict_item, [value("DICT"), value("KEY")]),
  def("dict_delete", "state", "do", T.blocks.dict_delete, [cell, value("KEY")]),
  def("list_empty", "state", "number", T.blocks.list_empty),
  def("list_add", "state", "do", T.blocks.list_add, [value("VALUE"), cell]),
  def("list_length", "state", "number", T.blocks.list_length, [value("LIST")]),
  def("list_contains", "state", "boolean", T.blocks.list_contains, [value("LIST"), value("VALUE")]),
  def("list_position", "state", "number", T.blocks.list_position, [value("LIST"), value("VALUE")]),
  def("list_item", "state", "number", T.blocks.list_item, [value("LIST"), value("INDEX")]),
  def("list_insert", "state", "do", T.blocks.list_insert, [cell, value("INDEX"), value("VALUE")]),
  def("list_replace", "state", "do", T.blocks.list_replace, [cell, value("INDEX"), value("VALUE")]),
  def("list_delete", "state", "do", T.blocks.list_delete, [cell, value("INDEX")]),
  def("list_removecurrent", "state", "do", T.blocks.list_removecurrent, [value("ITEM")]),
  def("data_showcell", "state", "do", T.blocks.data_showcell, [cell]),
  def("data_hidecell", "state", "do", T.blocks.data_hidecell, [cell]),
  // what is on it comes from the variables it keeps: board-blocks.ts
  { type: BOARD, message0: "", args0: [], inputsInline: true, style: "state_block", mutator: "la_board" },
  { type: CONSTANT_BOARD, message0: "", args0: [], inputsInline: true, style: "constant_block", mutator: "la_board" },
  { type: IMPORT_BOARD, message0: "", args0: [], inputsInline: true, style: "shared_block", mutator: "la_board" },

  // the words on these come from the definition: procedure-blocks.ts
  def("procedures_definition", "custom", "hat", "", [], { mutator: "la_definition" }),
  def("procedures_receive", "custom", "hat", "", [], { mutator: "la_definition" }),
  def("procedures_tell", "custom", "do", "", [], { mutator: "la_call" }),
  def("procedures_can", "custom", "boolean", "", [], { mutator: "la_call" }),
  def("procedures_call", "custom", "do", "", [], { mutator: "la_call" }),
  def("procedures_return", "custom", "end", "", [], { mutator: "la_call" }),
  def("procedures_tailcall", "custom", "end", "", [], { mutator: "la_call" }),
  def("procedures_action", "custom", "number", "", [], { mutator: "la_action" }),
  def("procedures_callaction", "custom", "do", "", [], { mutator: "la_call_action" }),
  def("procedures_do", "control", "do", "", [], { mutator: "la_do" }),
  def("argument_reporter_string_number", "custom", "number", "%1", [dummy], { mutator: "la_param", style: "custom_dummy" }),
  def("argument_reporter_boolean", "custom", "boolean", "%1", [dummy], { mutator: "la_param", style: "custom_dummy" }),
];

/** Parameters that can start a new line of their block (param-lines.ts): the words in front of each of them are taken hold of.
    Not the signs of arithmetic, and not the words inside one phrase ("a 除以 b 的余数"). */
export const NAMED: Readonly<Record<string, readonly string[] | "all">> = {
  [SUBS]: "all",
  motion_goto: ["X", "Y"], camera_goto: ["X", "Y"], motion_pointxy: ["X", "Y"], control_clone: "all", control_clonerelative: "all", control_cloneabsolute: "all",
  op_and: ["B"], op_or: ["B"], op_join: ["B"], op_choose: ["A", "B"], op_fn2: ["A", "B"], op_fn3: ["A", "B", "C"],
  op_sum: ["FROM", "TO", "EACH"], op_product: ["FROM", "TO", "EACH"], op_integral: ["FROM", "TO", "EACH"], op_derivative: ["AT", "EACH"], math_table: ["FROM", "TO", "STEP", "EACH"], op_sequence: ["EACH", "COUNT"], math_fit: ["Y"], op_realharmonic: ["A", "B", "C", "D"], op_complexharmonic: ["A", "B", "C", "D"], op_spinharmonic: ["A", "B", "C", "D", "E"], op_remap: ["A", "B", "C", "D", "E"], op_noise1: ["A", "B", "C"], op_noise: ["A", "B", "C", "D"], op_noise3: ["A", "B", "C", "D", "E"], op_noise4: ["A", "B", "C", "D", "E", "F"], motion_distancexy: ["X", "Y"], [OFFSET_XY]: ["X", "Y"], op_solve: ["AT", "EACH"], [CURVE_BLOCK]: "all", [TIMED_BLOCK]: "all", ...Object.fromEntries(SYSTEM_NAMES.map((type) => [type, "all" as const])),
  procedures_call: "all", procedures_tell: "all", procedures_return: "all", procedures_tailcall: "all", procedures_callaction: "all", procedures_do: "all",
};

export const KNOWN_BLOCKS: ReadonlySet<string> = new Set(DEFS.map((d) => d.type as string));

/** What is not at a stand of its own: the names and the boards of shared variables and of constants (board-blocks.ts). */
const COLOURS = { ...STANDS, shared: ORIGINS.shared.colour, constant: ORIGINS.constant.colour, value: "#ffffff" } as const;
type Look = keyof typeof COLOURS;

export function makeTheme(): Blockly.Theme {
  const blockStyles: Record<string, Blockly.Theme.BlockStyle> = {};
  const categoryStyles: Record<string, Blockly.Theme.CategoryStyle> = {};
  for (const [name, colour] of Object.entries(COLOURS)) {
    const light = originOf(`${name}_block`)?.light, darker = (by: number): string => Blockly.utils.colour.blend("#000000", colour, by)!;
    const look = { colourPrimary: colour, colourSecondary: darker(0.1), colourTertiary: light?.edge ?? darker(name === "value" ? 0.2 : 0.26) }, dummy = originOf(`${name}_dummy`)?.colour;
    if (dummy) blockStyles[`${name}_dummy`] = { ...look, colourPrimary: dummy, hat: "" };
    blockStyles[`${name}_block`] = { ...look, hat: "" };
    blockStyles[`${name}_hat`] = { ...look, hat: "cap" };
    categoryStyles[`${name}_category`] = { colour };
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

export const OWN_CATEGORY = "LA_OWN";

/** A name over nothing is left out. */
const stand = ({ key, contents }: Shelf, keep: (q: Item) => boolean): object => ({
  kind: "category", name: T.stands[key], categorystyle: `${key}_category`, ...(contents.some((q) => q.kind === "own") ? { custom: OWN_CATEGORY } : { contents: contents.filter(keep).map((q) => (q.inputs ? { ...q, inputs: Object.fromEntries(Object.entries(q.inputs).filter(([, v]) => !v.block || keep(v.block as Item))) } : q)).filter((q, i, all) => q.kind !== "label" || (all[i + 1] ?? q).kind !== "label") }),
});
const toolbox = (keep: (q: Item) => boolean): { kind: string; contents: object[] } => ({
  kind: "categoryToolbox", contents: SUPPLIERS.flatMap((s) => {
    const stands = s.stands.filter((q) => { const real = q.contents.filter((c) => c.type || c.kind === "own"); return !real.length || real.some(keep); }), alone = !s.ours && stands.length === 1;
    return stands.length ? [{ kind: SUPPLIER_NAME, supplier: s.key, name: T.suppliers[s.key], short: T.shortSuppliers[s.key], folds: !s.ours && !alone, alone }, ...stands.map((q) => ({ ...stand(q, keep), alone }))] : [];
  }),
});
/** The blocks a person made are not a list that stays. */
export const TOOLBOX = toolbox((q) => q.type !== DIRECTORS);
/** The director is in no scene: only what works without a place, looks and clones. A stand with nothing left on it but what is planned is not there. */
export const DIRECTOR_TOOLBOX = toolbox((q) => !needsScene(q.type ?? ""));

/** The picture of its engine in front of each block that comes with one: origins.ts. Not on one that is a menu and nothing else, which stands in a socket of such a block. */
function withEngine(d: Json): Json {
  const args = d.args0 as Json[], bare = d.message0 === "%1" && args[0]?.type === "la_menu", engine = bare ? undefined : originOf(String(d.style))?.engine;
  return engine ? led(d, { type: "la_icon", icon: engine }) : d;
}
/** The letters that its words have no place for, and the sockets. */
function withKeywords(d: Json): Json {
  const args = d.args0 as Json[], more = marks(String(d.type)).filter((m) => !args.some((a) => a.type === m.type && a.name === m.name));
  return String(d.type) in KEYWORDS ? { ...d, message0: [d.message0, ...more.map((_, i) => `%${args.length + 1 + i}`)].join(" "), args0: [...args, ...more], extensions: [...((d.extensions as string[] | undefined) ?? []), "la_keywords"] } : d;
}
/** With that in front of all else. */
const led = (d: Json, by: Json): Json => ({ ...d, message0: `%1 ${String(d.message0).replace(/%(\d+)/g, (_, i: string) => `%${Number(i) + 1}`)}`, args0: [by, ...(d.args0 as Json[])] });
/** The blocks at which a script always waits, or may. A loop has the clock while its rounds take anything: pace-blocks.ts. */
const WAITS: ReadonlySet<string> = new Set(["control_wait", "control_waitframes", "control_waitbeats", "control_waituntil", "event_waitreceived", "event_broadcastwait", "sound_playuntildone",
  "looks_sayfor", "looks_sayuntilclick", "looks_thinkfor", "looks_thinkuntilclick", ASK, CHOOSE, "ai_ask", "ai_draw", "microbit_text", "microbit_playsounduntildone", "microbit_playtone", ...ciphers]);
const withClock = (d: Json): Json => (WAITS.has(String(d.type)) ? led(d, { type: "la_sign", icon: "clock" }) : d);

let defined = false;
export function defineBlocks(): void {
  if (defined) return;
  defined = true;
  Blockly.fieldRegistry.register("la_constant", ConstantField as unknown as Blockly.fieldRegistry.RegistrableField);
  registerKeywords(quietly);
  Blockly.fieldRegistry.register("la_menu", MenuField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.fieldRegistry.register("la_num", NumberField as unknown as Blockly.fieldRegistry.RegistrableField);
  registerNotes();
  registerSourceBlocks();
  registerIcons();
  registerDummies();
  registerSumBlocks();
  registerSubsBlocks();
  registerTableBlocks();
  registerMadeTables();
  registerForBlocks();
  registerOutputBlocks();
  registerFnNames();
  registerCurveBlocks();
  registerProcedureBlocks();
  registerSpawnBlocks();
  registerBoardBlocks();
  registerBranchBlocks();
  registerPaceBlocks();
  registerScopeBlocks();
  registerPlotBlocks();
  registerAiBlocks();
  registerLeds();
  Blockly.common.defineBlocksWithJsonArray(withSwaps(DEFS, wordOfWay).map(withClock).map(withEngine).map(withKeywords));
}
