// The blocks: words, shapes, colours, and the palette. What they do is in vm.ts.
// created 2026-12-25 by Claude Code
import * as Blockly from "blockly/core";
import { FN1, FN2, FN3 } from "./calc.ts";
import { registerFnNames } from "./fn-names.ts";
import { PROCEDURE_CATEGORY, registerProcedureBlocks } from "./procedure-blocks.ts";
import { ANY_CATEGORY, BIRTH_VALUE, NOTHING, needsScene } from "./project.ts";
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
  ["空格", "space"], ["↑", "up"], ["↓", "down"], ["←", "left"], ["→", "right"], ["任意", MENU.any],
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
const variable: Json = { type: "field_variable", name: "VAR", variable: "变量" };

type Kind = "hat" | "do" | "end" | "number" | "boolean";
function def(type: string, category: string, kind: Kind, message: string, args: Json[] = [], more: Json = {}): Json {
  const shape: Json =
    kind === "hat" ? { nextStatement: null } :
    kind === "do" ? { previousStatement: null, nextStatement: null } :
    kind === "end" ? { previousStatement: null } :
    { output: kind === "boolean" ? "Boolean" : null };
  return { type, message0: message, args0: args, inputsInline: true, style: `${category}_${kind === "hat" ? "hat" : "block"}`, ...shape, ...more };
}

const flag: Json = { type: "field_image", src: "./assets/flag.svg", width: 24, height: 24, alt: "绿旗" };
const target = (...fixed: [string, string][]): Json => menu("TARGET", "sprites", fixed);
const message: Json = menu("MESSAGE", "messages", [], [[T.newMessage, MENU.newMessage]]);
const collisionCategory = (name: string): Json => menu(name, "categories", [["任意", ANY_CATEGORY]], [[T.newCategory, MENU.newCategory]]);
const effect = choice("EFFECT", [["音调", "pitch"], ["左右平衡", "pan"]]);
const fns = (table: object): Json => choice("FN", Object.keys(table).map((k): [string, string] => [k, k]));
const stager: Json = menu("TARGET", "stagers", [["自己", MENU.self], ["我所在的场景", MENU.scene]]);
const MOUSE: [string, string] = ["鼠标指针", MENU.mouse];

const tile: Json = { type: "la_tile", name: "INDEX", text: "i" };

const DEFS: Json[] = [
  { type: "la_number", message0: "%1", args0: [{ type: "la_num", name: "NUM", value: 0 }], output: "Number", style: "value_block" },
  { type: "la_text", message0: "%1", args0: [{ type: "field_input", name: "TEXT", text: "" }], output: "String", style: "value_block" },

  // what stands in the socket for a variable given at birth: spawn-blocks.ts
  { type: BIRTH_VALUE, message0: "%1", args0: [{ type: "la_birth", name: "TEXT", text: "" }], output: "String", style: "value_block" },

  def("event_onstage", "event", "hat", "%1 当我上场时", [flag]),
  // these two are not in the palette since 0.2.66: the one above is both. Projects that have them go on as before
  def("event_flag", "event", "hat", "%1 当场景开始时", [flag]),
  def("control_startasclone", "control", "hat", "当作为克隆体启动时"),
  def("event_key", "event", "hat", "当按下 %1 键", [choice("KEY", KEYS)]),
  def("event_click", "event", "hat", "当角色被点击"),
  def("event_received", "event", "hat", "当接收到 %1", [message]),
  def("event_broadcast", "event", "do", "广播 %1", [value("MESSAGE")]),
  def("event_broadcastwait", "event", "do", "广播 %1 并等待", [value("MESSAGE")]),
  // for the time being, until messages are gone over with scenes: scene.md, 5
  def("event_broadcastself", "event", "do", "广播 %1 给自己", [value("MESSAGE")]),
  def("event_waitreceived", "event", "do", "等待广播 %1", [message]),
  def("event_showmessages", "event", "do", "显示广播"),
  def("event_hidemessages", "event", "do", "隐藏广播"),
  { type: "la_message", message0: "%1", args0: [message], output: "String", style: "event_block" },

  def("motion_move", "motion", "do", "移动 %1 步", [value("STEPS")]),
  def("motion_turnright", "motion", "do", "右转 ↻ %1 度", [value("DEGREES")]),
  def("motion_turnleft", "motion", "do", "左转 ↺ %1 度", [value("DEGREES")]),
  def("motion_goto", "motion", "do", "移到 %1 x: %2 y: %3", [eol, value("X"), value("Y")]),
  def("motion_gototarget", "motion", "do", "移到 %1", [target(["随机位置", MENU.random], MOUSE)]),
  def("motion_glide", "motion", "do", "在 %1 秒内滑行到 %2 x: %3 y: %4", [value("SECS"), eol, value("X"), value("Y")]),
  def("motion_point", "motion", "do", "面向 %1 方向", [value("DIRECTION")]),
  def("motion_pointtowards", "motion", "do", "面向 %1", [target(MOUSE)]),
  def("motion_changex", "motion", "do", "将 x 坐标增加 %1", [value("DX")]),
  def("motion_setx", "motion", "do", "将 x 坐标设为 %1", [value("X")]),
  def("motion_changey", "motion", "do", "将 y 坐标增加 %1", [value("DY")]),
  def("motion_sety", "motion", "do", "将 y 坐标设为 %1", [value("Y")]),
  // not in the palette since 0.2.19; projects that have it go on as before
  def("motion_bounce", "motion", "do", "碰到边缘就反弹"),
  def("motion_rotationstyle", "motion", "do", "将旋转方式设为 %1", [choice("STYLE", [["左右翻转", "left-right"], ["任意旋转", "all"], ["不旋转", "none"]])]),
  def("motion_x", "motion", "number", "x 坐标"),
  def("motion_y", "motion", "number", "y 坐标"),
  def("motion_direction", "motion", "number", "方向"),

  def("looks_sayfor", "looks", "do", "说 %1 %2 秒", [value("TEXT"), value("SECS")]),
  def("looks_say", "looks", "do", "说 %1", [value("TEXT")]),
  def("looks_costume", "looks", "do", "换成 %1 造型", [menu("COSTUME", "costumes")]),
  def("looks_nextcostume", "looks", "do", "下一个造型"),
  def("looks_changesize", "looks", "do", "将大小增加 %1", [value("DELTA")]),
  def("looks_setsize", "looks", "do", "将大小设为 %1 %%", [value("SIZE")]),
  def("looks_show", "looks", "do", "显示"),
  def("looks_hide", "looks", "do", "隐藏"),
  def("looks_costumenumber", "looks", "number", "造型编号"),
  def("looks_size", "looks", "number", "大小"),

  def("sound_playuntildone", "sound", "do", "播放声音 %1 等待播完", [value("SOUND")]),
  def("sound_play", "sound", "do", "播放声音 %1", [value("SOUND")]),
  def("sound_stopall", "sound", "do", "停止所有声音"),
  def("sound_changeeffect", "sound", "do", "将 %1 音效增加 %2", [effect, value("VALUE")]),
  def("sound_seteffect", "sound", "do", "将 %1 音效设为 %2", [effect, value("VALUE")]),
  def("sound_cleareffects", "sound", "do", "清除音效"),
  def("sound_changevolume", "sound", "do", "将音量增加 %1", [value("VALUE")]),
  def("sound_setvolume", "sound", "do", "将音量设为 %1 %%", [value("VALUE")]),
  def("sound_volume", "sound", "number", "音量"),
  { type: "la_sound", message0: "%1", args0: [menu("SOUND", "sounds")], output: "String", style: "sound_block" },

  def("control_wait", "control", "do", "等待 %1 秒", [value("SECS")]),
  def("control_repeat", "control", "do", "重复执行 %1 次 %2 %3", [value("TIMES"), eol, body("DO")]),
  def("control_forever", "control", "end", "重复执行 %1 %2", [eol, body("DO")]),
  def("control_if", "control", "do", "如果 %1 那么 %2 %3", [value("COND", "Boolean"), eol, body("DO")]),
  def("control_ifelse", "control", "do", "如果 %1 那么 %2 %3 否则 %4 %5", [value("COND", "Boolean"), eol, body("DO"), eol, body("ELSE")]),
  def("control_interruptible", "control", "do", "可以被 %1 打断 %2 %3", [message, eol, body("DO")]),
  def("control_waituntil", "control", "do", "等待 %1", [value("COND", "Boolean")]),
  def("control_repeatuntil", "control", "do", "重复执行直到 %1 %2 %3", [value("COND", "Boolean"), eol, body("DO")]),
  def("control_stop", "control", "end", "%1", [choice("WHAT", [["停止全部脚本", "all"], ["退出", "this"]])]),

  def("control_clone", "control", "do", "生成 %1 在我的位置", [target(["自己", MENU.self])], { mutator: "la_spawn" }),
  def("control_clonerelative", "control", "do", "生成 %1 相对我的位置 %2 x: %3 y: %4", [target(["自己", MENU.self]), eol, value("X"), value("Y")], { mutator: "la_spawn" }),
  def("control_cloneabsolute", "control", "do", "生成 %1 绝对坐标 %2 x: %3 y: %4", [target(["自己", MENU.self]), eol, value("X"), value("Y")], { mutator: "la_spawn" }),
  def("control_deleteclone", "control", "end", "删除此克隆体"),

  // not in Scratch: scene.md
  def("scene_enter", "scene", "do", "让 %1 上场", [stager]),
  def("scene_leave", "scene", "do", "让 %1 下场", [stager]),
  def("scene_switch", "scene", "end", "现在演的换成 %1", [menu("TARGET", "scenes")]),

  def("camera_goto", "camera", "do", "摄像机移到 %1 x: %2 y: %3", [eol, value("X"), value("Y")]),
  def("camera_follow", "camera", "do", "摄像机跟随 %1", [menu("TARGET", "sprites", [], [["谁也不跟", MENU.none]])]),
  def("camera_x", "camera", "number", "摄像机的 x 坐标"),
  def("camera_y", "camera", "number", "摄像机的 y 坐标"),

  def("sensing_touching", "sensing", "boolean", "碰到 %1 ?", [menu("TARGET", "sprites", [MOUSE], [], [["舞台边缘", MENU.edge]])]),
  def("sensing_touchingcategory", "sensing", "boolean", "我的 %1 碰到 %2 的 %3 ?", [collisionCategory("MINE"), target(), collisionCategory("THEIRS")]),
  def("sensing_key", "sensing", "boolean", "按下 %1 键?", [choice("KEY", KEYS)]),
  def("sensing_mousedown", "sensing", "boolean", "按下鼠标?"),
  def("sensing_mousex", "sensing", "number", "鼠标的 x 坐标"),
  def("sensing_mousey", "sensing", "number", "鼠标的 y 坐标"),

  def("op_add", "operator", "number", "%1 + %2", [value("A"), value("B")]),
  def("op_subtract", "operator", "number", "%1 - %2", [value("A"), value("B")]),
  def("op_multiply", "operator", "number", "%1 × %2", [value("A"), value("B")]),
  def("op_divide", "operator", "number", "%1 ÷ %2", [value("A"), value("B")]),
  def("op_random", "operator", "number", "在 %1 和 %2 之间取随机数", [value("A"), value("B")]),
  def("op_gt", "operator", "boolean", "%1 > %2", [value("A"), value("B")]),
  def("op_lt", "operator", "boolean", "%1 < %2", [value("A"), value("B")]),
  def("op_equals", "operator", "boolean", "%1 = %2", [value("A"), value("B")]),
  def("op_ge", "operator", "boolean", "%1 ≥ %2", [value("A"), value("B")]),
  def("op_le", "operator", "boolean", "%1 ≤ %2", [value("A"), value("B")]),
  def("op_ne", "operator", "boolean", "%1 ≠ %2", [value("A"), value("B")]),
  def("op_and", "operator", "boolean", "%1 与 %2", [value("A", "Boolean"), value("B", "Boolean")]),
  def("op_or", "operator", "boolean", "%1 或 %2", [value("A", "Boolean"), value("B", "Boolean")]),
  def("op_not", "operator", "boolean", "%1 不成立", [value("A", "Boolean")]),
  def("op_join", "operator", "number", "连接 %1 和 %2", [value("A"), value("B")]),
  def("op_format", "operator", "number", "文字 %1", [{ type: "la_source", name: "TEMPLATE", text: "你好，{名字}！" }], { extensions: ["la_slots"] }),
  def("op_mod", "operator", "number", "%1 除以 %2 的余数", [value("A"), value("B")]),
  def("op_round", "operator", "number", "四舍五入 %1", [value("A")]),

  def("op_power", "math", "number", "%1 的 %2 次方", [value("A"), value("B")]),
  def("op_sqrt", "math", "number", "平方根 %1", [value("A")]),
  def("op_root", "math", "number", "%1 的 %2 次方根", [value("A"), value("B")]),
  def("op_abs", "math", "number", "绝对值 %1", [value("A")]),
  def("op_floor", "math", "number", "向下取整 %1", [value("A")]),
  def("op_ceil", "math", "number", "向上取整 %1", [value("A")]),
  def("op_negate", "math", "number", "- %1", [value("A")]),
  def("op_degrees", "math", "number", "%1 °", [value("A")]),
  def("op_log", "math", "number", "以 %1 为底 %2 的对数", [value("A"), value("B")]),
  def("op_constant", "math", "number", "%1", [choice("FN", [["π", "pi"], ["e", "e"]])]),
  def("op_fn1", "math", "number", "%1 %2", [fns(FN1), value("A")]),
  def("op_fn2", "math", "number", "%1 %2 %3 %4", [fns(FN2), eol, value("A"), value("B")], { extensions: ["la_fn_names"] }),
  def("op_fn3", "math", "number", "%1 %2 %3 %4 %5", [fns(FN3), eol, value("A"), value("B"), value("C")], { extensions: ["la_fn_names"] }),
  def("op_choose", "math", "number", "如果 %1 那么 %2 否则 %3", [value("COND", "Boolean"), value("A"), value("B")]),
  def("op_sum", "math", "number", "∑ %1 %2 从 %3 到 %4 每次加 %5", [tile, eol, value("FROM"), value("TO"), value("EACH")], { mutator: "la_sum" }),
  def("op_product", "math", "number", "∏ %1 %2 从 %3 到 %4 每次乘 %5", [tile, eol, value("FROM"), value("TO"), value("EACH")], { mutator: "la_sum" }),
  def("op_index", "math", "number", "%1", [{ type: "field_label", name: "NAME", text: "" }], { mutator: "la_index" }),

  def("data_get", "data", "number", "%1", [variable]),
  def("data_set", "data", "do", "将 %1 设为 %2", [variable, value("VALUE")]),
  def("data_change", "data", "do", "将 %1 增加 %2", [variable, value("VALUE")]),
  def("data_show", "data", "do", "显示变量 %1", [variable]),
  def("data_hide", "data", "do", "隐藏变量 %1", [variable]),

  // the words on these come from the definition: procedure-blocks.ts
  def("procedures_definition", "custom", "hat", "", [], { mutator: "la_definition" }),
  def("procedures_call", "custom", "do", "", [], { mutator: "la_call" }),
  def("procedures_tailcall", "custom", "end", "", [], { mutator: "la_call" }),
  def("procedures_do", "custom", "do", "", [], { mutator: "la_do" }),
  def("argument_reporter_string_number", "custom", "number", "%1", [{ type: "field_label", name: "NAME", text: "" }], { mutator: "la_param" }),
  def("argument_reporter_boolean", "custom", "boolean", "%1", [{ type: "field_label", name: "NAME", text: "" }], { mutator: "la_param" }),
];

/** Other names to find a block by when typing (block-finder.ts), separated by commas: for blocks with nothing but signs on them,
    and the names the mathematics has in code. */
export const ALSO_KNOWN: Readonly<Record<string, string>> = {
  event_onstage: "当绿旗被点击, 当场景开始时, 当作为克隆体启动时, 当我出生时, when flag clicked, when scene starts, when I start as a clone, when I come on stage, start, on start",
  event_flag: "当绿旗被点击, when flag clicked, when scene starts", event_key: "when key pressed", event_click: "when this sprite clicked", event_received: "when I receive",
  event_broadcast: "broadcast", event_broadcastwait: "broadcast and wait", event_broadcastself: "broadcast to myself, send to self", event_waitreceived: "wait for broadcast, wait until I receive, wait for message", event_showmessages: "show broadcasts, show messages", event_hidemessages: "hide broadcasts, hide messages",
  motion_move: "move steps", motion_turnright: "turn right", motion_turnleft: "turn left", motion_goto: "go to x y", motion_gototarget: "go to",
  motion_glide: "glide to x y", motion_point: "point in direction", motion_pointtowards: "point towards",
  motion_changex: "change x by", motion_setx: "set x to", motion_changey: "change y by", motion_sety: "set y to",
  motion_bounce: "bounce, if on edge bounce", motion_rotationstyle: "set rotation style, rotation style", motion_x: "x position", motion_y: "y position", motion_direction: "direction",
  looks_sayfor: "say for seconds", looks_say: "say", looks_costume: "switch costume to, costume", looks_nextcostume: "next costume",
  looks_changesize: "change size by", looks_setsize: "set size to", looks_show: "show", looks_hide: "hide", looks_costumenumber: "costume number", looks_size: "size",
  sound_playuntildone: "play sound until done", sound_play: "start sound, play sound", sound_stopall: "stop all sounds",
  sound_changeeffect: "change effect by, change pitch effect by, change pan effect by", sound_seteffect: "set effect to, set pitch effect to, set pan effect to", sound_cleareffects: "clear sound effects",
  sound_changevolume: "change volume by", sound_setvolume: "set volume to", sound_volume: "volume",
  control_wait: "wait seconds", control_repeat: "repeat, for, loop", control_forever: "forever, while true, loop", control_if: "if, if then", control_ifelse: "if else, if then else",
  control_waituntil: "wait until", control_repeatuntil: "repeat until, while", control_interruptible: "打断, 直到收到, 异常, interrupt, abort, cancel, until I receive, try, catch", control_stop: "停止这个脚本, 返回, stop, stop this script, exit, return",
  control_startasclone: "when I start as a clone", control_clone: "克隆, create clone of, clone, spawn", control_clonerelative: "克隆, clone, spawn relative, spawn at offset", control_cloneabsolute: "克隆, clone, spawn absolute, spawn at x y", control_deleteclone: "delete this clone",
  scene_enter: "出现, 进场, enter, come on stage, start scene, load scene", scene_leave: "退场, leave, exit, go off stage, end scene, unload scene", scene_switch: "换到, 换场景, 切换场景, 跳转, switch scene, change scene, go to scene",
  camera_goto: "camera go to x y", camera_follow: "camera follow", camera_x: "camera x", camera_y: "camera y",
  sensing_touching: "touching", sensing_touchingcategory: "touching category", sensing_key: "key pressed", sensing_mousedown: "mouse down", sensing_mousex: "mouse x", sensing_mousey: "mouse y",
  op_add: "加, add, plus", op_subtract: "减, subtract, minus", op_multiply: "乘, multiply, times", op_divide: "除, divide", op_negate: "负, negate, minus", op_degrees: "角度, degrees",
  op_gt: "大于, greater than", op_lt: "小于, less than", op_equals: "等于, equals", op_ge: "大于等于, greater or equal", op_le: "小于等于, less or equal", op_ne: "不等于, not equal",
  op_and: "and", op_or: "or", op_not: "not", op_random: "pick random, random", op_join: "join", op_mod: "mod, %", op_round: "round", op_format: "格式化字符串, format",
  op_power: "pow, ^, power", op_sqrt: "sqrt, square root", op_root: "root", op_abs: "abs, absolute value", op_floor: "floor", op_ceil: "ceil, ceiling", op_log: "log",
  op_choose: "if then else, choose, ?:, b?a:b, 三元, 条件, ternary", op_sum: "求和, sum", op_product: "求积, product",
  data_set: "set, set variable to", data_change: "change, change variable by", data_show: "show variable", data_hide: "hide variable",
  procedures_do: "局部变量, 起名字, 分组, do, begin, block, let, group",
  procedures_tailcall: "执行并退出, 跳转, goto, tail call, return",
};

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
    category("运动", "motion", [
      b("motion_move", { STEPS: n(10) }), b("motion_turnright", { DEGREES: n(15) }), b("motion_turnleft", { DEGREES: n(15) }),
      b("motion_gototarget"), b("motion_goto", { X: n(0), Y: n(0) }), b("motion_glide", { SECS: n(1), X: n(0), Y: n(0) }),
      b("motion_point", { DIRECTION: n(90) }), b("motion_pointtowards"),
      b("motion_changex", { DX: n(10) }), b("motion_setx", { X: n(0) }), b("motion_changey", { DY: n(10) }), b("motion_sety", { Y: n(0) }),
      b("motion_rotationstyle"), b("motion_x"), b("motion_y"), b("motion_direction"),
    ]),
    category("外观", "looks", [
      b("looks_sayfor", { TEXT: t("你好！"), SECS: n(2) }), b("looks_say", { TEXT: t("你好！") }),
      b("looks_costume"), b("looks_nextcostume"),
      b("looks_changesize", { DELTA: n(10) }), b("looks_setsize", { SIZE: n(100) }),
      b("looks_show"), b("looks_hide"), b("looks_costumenumber"), b("looks_size"),
    ]),
    category("声音", "sound", [
      b("sound_playuntildone", { SOUND: { shadow: { type: "la_sound" } } }), b("sound_play", { SOUND: { shadow: { type: "la_sound" } } }), b("sound_stopall"),
      b("sound_changeeffect", { VALUE: n(10) }), b("sound_seteffect", { VALUE: n(100) }), b("sound_cleareffects"),
      b("sound_changevolume", { VALUE: n(-10) }), b("sound_setvolume", { VALUE: n(100) }), b("sound_volume"),
    ]),
    category("事件", "event", [
      b("event_onstage"), b("event_key"), b("event_click"),
      b("event_received"), b("event_broadcast", { MESSAGE: { shadow: { type: "la_message" } } }), b("event_broadcastwait", { MESSAGE: { shadow: { type: "la_message" } } }),
      b("event_broadcastself", { MESSAGE: { shadow: { type: "la_message" } } }), b("event_waitreceived"),
      b("event_showmessages"), b("event_hidemessages"),
    ]),
    category("控制", "control", [
      b("control_wait", { SECS: n(1) }), b("control_repeat", { TIMES: n(10) }), b("control_forever"),
      b("control_if"), b("control_ifelse"), b("control_waituntil"), b("control_repeatuntil"), b("control_interruptible"), b("control_stop", undefined, { WHAT: "this" }), b("control_stop", undefined, { WHAT: "all" }),
      b("control_clone"), b("control_clonerelative", { X: n(0), Y: n(0) }), b("control_cloneabsolute", { X: n(0), Y: n(0) }), b("control_deleteclone"),
    ]),
    category("场景", "scene", [b("scene_enter"), b("scene_leave"), b("scene_switch")]),
    category("摄像机", "camera", [b("camera_goto", { X: n(0), Y: n(0) }), b("camera_follow"), b("camera_x"), b("camera_y")]),
    category("侦测", "sensing", [
      b("sensing_touching"), b("sensing_touchingcategory"), b("sensing_key"), b("sensing_mousedown"), b("sensing_mousex"), b("sensing_mousey"),
    ]),
    category("运算", "operator", [
      b("op_add", { A: n(0), B: n(0) }), b("op_subtract", { A: n(0), B: n(0) }), b("op_multiply", { A: n(0), B: n(0) }), b("op_divide", { A: n(0), B: n(1) }),
      b("op_random", { A: n(1), B: n(10) }),
      b("op_gt", { A: t(""), B: t("50") }), b("op_lt", { A: t(""), B: t("50") }), b("op_equals", { A: t(""), B: t("50") }),
      b("op_ge", { A: t(""), B: t("50") }), b("op_le", { A: t(""), B: t("50") }), b("op_ne", { A: t(""), B: t("50") }),
      b("op_and"), b("op_or"), b("op_not"),
      b("op_join", { A: t("莉莉"), B: t("娜") }), b("op_mod", { A: n(10), B: n(3) }), b("op_round", { A: n(0) }),
      b("op_format", { [`${SLOT}名字`]: t("莉莉娜") }),
    ]),
    category("数学", "math", [
      b("op_power", { A: n(3), B: n(2) }), b("op_sqrt", { A: n(9) }), b("op_root", { A: n(8), B: n(3) }),
      b("op_abs", { A: n(-1) }), b("op_floor", { A: n(1.5) }), b("op_ceil", { A: n(1.5) }), b("op_negate", { A: n(1) }),
      b("op_fn1", { A: n(0) }), b("op_degrees", { A: n(90) }), b("op_constant"), b("op_log", { A: n(2), B: n(8) }),
      b("op_fn2", { A: n(1), B: n(2) }), b("op_fn3", { A: n(120), B: n(0), C: n(100) }),
      b("op_choose", { A: n(1), B: n(0) }),
      b("op_sum", { FROM: n(1), TO: n(10), EACH: n(1) }), b("op_product", { FROM: n(1), TO: n(10), EACH: n(2) }),
    ]),
    { kind: "category", name: "变量", categorystyle: "data_category", custom: VARIABLE_CATEGORY },
    { kind: "category", name: "自制积木", categorystyle: "custom_category", custom: PROCEDURE_CATEGORY },
  ],
};

/** The director is in no scene: only what works without a place, looks and clones. */
export const DIRECTOR_TOOLBOX = {
  ...TOOLBOX,
  contents: TOOLBOX.contents
    .map((c) => ("contents" in c ? { ...c, contents: (c.contents as Json[]).filter((q) => !needsScene(String(q.type))) } : c))
    .filter((c) => !("contents" in c) || (c.contents as Json[]).length > 0),
};

export function variableCategory(ws: Blockly.WorkspaceSvg): Blockly.utils.toolbox.FlyoutDefinition {
  const items: Json[] = [{ kind: "button", text: T.newVariable, callbackkey: NEW_VARIABLE }];
  const all = ws.getVariableMap().getAllVariables();
  const first = all[0];
  if (first) {
    const VAR = { VAR: { id: first.getId() } };
    for (const v of all) items.push(b("data_get", undefined, { VAR: { id: v.getId() } }));
    items.push(b("data_set", { VALUE: t("0") }, VAR), b("data_change", { VALUE: n(1) }, VAR), b("data_show", undefined, VAR), b("data_hide", undefined, VAR));
  }
  return items as unknown as Blockly.utils.toolbox.FlyoutDefinition;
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
  Blockly.common.defineBlocksWithJsonArray(DEFS);
}
