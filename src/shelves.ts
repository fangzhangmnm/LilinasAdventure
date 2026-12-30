// What is in the palette and in which part of it. The parts, and what is in them, are those of ai-docs/golden (registry.mjs): by what a block is for and what
// it needs of the program around it. ai-docs/golden/手册.gen.mjs reads this file and says when the two are not the same. The same block may be in several parts.
// Only this list: what the blocks are is in block-defs.ts. No Blockly in here. The blocks a person made are added by procedure-blocks.ts.
// created 2026-12-29 by Claude Opus 5.6 · Claude Code, out of block-defs.ts
import { CURVE_BLOCK, type CurveName, curvesOf } from "./calc.ts";
import { DO } from "./procedures.ts";
import { BOARD, CONSTANT_BOARD, IMPORT_BOARD } from "./project.ts";
import { T } from "./strings.ts";
import { SLOT } from "./vm.ts";

type Json = Record<string, unknown>;
export interface Item { kind: "block" | "label"; type?: string; inputs?: Record<string, Json>; fields?: Json; text?: string; "web-class"?: string }
/** `look`: whose colour it has in the list on the left (COLOURS in block-defs.ts). */
export interface Shelf { key: keyof typeof T.palette; look: string; contents: Item[] }

const n = (v: number): Json => ({ shadow: { type: "la_number", fields: { NUM: v } } });
const t = (v: string): Json => ({ shadow: { type: "la_text", fields: { TEXT: v } } });
const b = (type: string, inputs?: Record<string, Json>, fields?: Json): Item => ({ kind: "block", type, ...(inputs ? { inputs } : {}), ...(fields ? { fields } : {}) });
const fn = (type: string, FN: string, ...x: number[]): Item => b(type, Object.fromEntries(x.map((v, i) => ["ABC"[i]!, n(v)])), { FN });
/** Its sockets come with what is picked: curve-blocks.ts. */
const curve = (FN: CurveName): Item => b(CURVE_BLOCK, undefined, { FN });
const heading = (text: string): Item => ({ kind: "label", text, "web-class": "la-section" });
const broadcast = (type: string): Item => b(type, { MESSAGE: { shadow: { type: "la_message" } } });
const play = (type: string): Item => b(type, { SOUND: { shadow: { type: "la_sound" } } });

const exit = b("control_stop", undefined, { WHAT: "this" });
const arithmetic = [b("op_add", { A: n(0), B: n(0) }), b("op_subtract", { A: n(0), B: n(0) }), b("op_multiply", { A: n(0), B: n(0) }), b("op_divide", { A: n(0), B: n(1) })];
const compare = ["op_gt", "op_lt", "op_equals", "op_ge", "op_le", "op_ne"].map((type) => b(type, { A: t(""), B: t("50") }));
const S = T.sections;

export const SHELVES: readonly Shelf[] = [
  { key: "core", look: "control", contents: [
    b("control_repeat", { TIMES: n(10) }), b("control_forever"), b("control_repeatuntil"),
    b("control_if"), b("control_ifelse"), b("op_choose", { A: n(1), B: n(0) }),
    b(DO), exit, b("control_stop", undefined, { WHAT: "all" }),
  ] },
  { key: "value", look: "data", contents: [
    b(BOARD), b(IMPORT_BOARD), b(CONSTANT_BOARD),
    b("data_setcell", { VALUE: t("0") }), b("data_changecell", { VALUE: n(1) }),
    ...arithmetic, ...compare, b("op_and"), b("op_or"), b("op_not"),
    b("op_join", { A: t(T.samples.joinA), B: t(T.samples.joinB) }), b("op_format", { [SLOT + T.samples.slot]: t(T.starter.lilina) }),
  ] },
  { key: "math", look: "math", contents: [
    heading(S.numbers), ...arithmetic,
    b("op_round", { A: n(2.7) }), b("op_floor", { A: n(2.7) }), b("op_ceil", { A: n(2.7) }), fn("op_fn1", "trunc", 2.7),
    b("op_negate", { A: n(1) }), b("op_abs", { A: n(-1) }), fn("op_fn1", "sign", -3), b("op_mod", { A: n(10), B: n(3) }),
    fn("op_fn2", "min", 5, 8), fn("op_fn3", "clamp", 120, 0, 100),
    heading(S.algebra), b("op_power", { A: n(3), B: n(2) }), b("op_sqrt", { A: n(9) }), b("op_root", { A: n(8), B: n(3) }), fn("op_fn1", "exp", 1), b("op_log", { A: n(2), B: n(8) }),
    heading(S.constants), b("op_constant"), b("op_degrees", { A: n(90) }),
    heading(S.trigonometry), fn("op_fn1", "sin", 0), fn("op_fn1", "sinh", 0.5),
    heading(S.vectors), fn("op_fn2", "atan2", 4, 3), fn("op_fn3", "hypot", 3, 4, 12),
    heading(S.numerics), fn("op_fn3", "lerp", 2, 8, 0.5), fn("op_fn2", "step", 0, 0.5),
    heading(S.series), b("op_sum", { FROM: n(1), TO: n(10), EACH: n(1) }), b("op_product", { FROM: n(1), TO: n(10), EACH: n(2) }),
    ...(["neuron", "physiology", "biochemistry", "finance", "mechanics", "materials", "ecology"] as const)
      .flatMap((field) => [heading(S[field]), curve(field === "neuron" ? "relu" : curvesOf(field)[0]!)]),
  ] },
  { key: "call", look: "event", contents: [
    b(DO), exit,
    b("control_wait", { SECS: n(1) }), b("control_waituntil"), b("event_waitreceived"),
    b("event_received"), broadcast("event_broadcast"), broadcast("event_broadcastwait"), broadcast("event_broadcastself"),
    b("control_interruptible"), b("op_random", { A: n(1), B: n(10) }),
  ] },
  { key: "stage", look: "motion", contents: [
    b("event_onstage"),
    b("looks_say", { TEXT: t(T.samples.hello) }), b("looks_sayfor", { TEXT: t(T.samples.hello), SECS: n(2) }),
    b("motion_move", { STEPS: n(10) }), b("motion_turnright", { DEGREES: n(15) }), b("motion_turnleft", { DEGREES: n(15) }),
    b("motion_gototarget"), b("motion_goto", { X: n(0), Y: n(0) }), b("motion_glide", { SECS: n(1), X: n(0), Y: n(0) }),
    b("motion_point", { DIRECTION: n(90) }), b("motion_pointtowards"),
    b("motion_changex", { DX: n(10) }), b("motion_changey", { DY: n(10) }), b("motion_setx", { X: n(0) }), b("motion_sety", { Y: n(0) }),
    b("motion_rotationstyle"), b("motion_x"), b("motion_y"), b("motion_direction"), b("looks_size"), b("looks_costumenumber"),
    b("looks_show"), b("looks_hide"), b("looks_costume"), b("looks_nextcostume"),
    b("looks_changesize", { DELTA: n(10) }), b("looks_setsize", { SIZE: n(100) }),
    b("sensing_touching"), b("sensing_touchingcategory"),
    b("control_clone"), b("control_clonerelative", { X: n(0), Y: n(0) }), b("control_cloneabsolute", { X: n(0), Y: n(0) }), b("control_deleteclone"),
    b("scene_enter"), b("scene_leave"), b("scene_switch"),
    b("camera_goto", { X: n(0), Y: n(0) }), b("camera_follow"), b("camera_x"), b("camera_y"),
    ...arithmetic,
  ] },
  { key: "input", look: "sensing", contents: [
    b("event_key"), b("event_click"), b("sensing_key"), b("sensing_mousedown"), b("sensing_mousex"), b("sensing_mousey"),
  ] },
  { key: "sound", look: "sound", contents: [
    play("sound_play"), play("sound_playuntildone"), b("sound_stopall"),
    b("sound_changeeffect", { VALUE: n(10) }), b("sound_seteffect", { VALUE: n(100) }), b("sound_cleareffects"),
    b("sound_changevolume", { VALUE: n(-10) }), b("sound_setvolume", { VALUE: n(100) }), b("sound_volume"),
  ] },
  { key: "watch", look: "constant", contents: [
    b("data_showcell"), b("data_hidecell"), b("event_showmessages"), b("event_hidemessages"),
  ] },
];
