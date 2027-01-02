// What is in the palette, and where: suppliers, each with its stands, each with rows of blocks that can take each other's place. As the owner said it on
// 2026-12-29 (ai-docs/talk/20261229-palette.md); ai-docs/golden shows the whole of it and its generator says when that and this are not the same.
// A stand has a colour, and a block has the colour of the stand it is at home in, wherever else it is shown. The colour says where a block comes from,
// so of ours each stand has one of its own, and all of the sciences are one grey. What was a stand by itself and is now part of one has its name over it there.
// `soon`: thought of and not made. It is there to be seen, and cannot be taken out, found by typing or saved.
// No Blockly in here: what the blocks are is in block-defs.ts. The blocks a person made come in where `own` stands (procedure-blocks.ts).
// created 2026-12-29 by Claude Opus 5.6 · Claude Code, out of block-defs.ts
import { CURVES, CURVE_BLOCK, EASE, type CurveName, curvesOf } from "./calc.ts";
import { HEART } from "./microbit.ts";
import { DUMMIES, ORIGINS, type Origin } from "./origins.ts";
import { CALL_ACTION, DO, WITH } from "./procedures.ts";
import { ACTOR_READS, BOARD, BREAK, CONSTANT_BOARD, FOR, FOREACH, IF, IF_ITEM, IF_KEY, IF_POSITION, IF_ROLE, IMPORT_BOARD, INDEX_BLOCK, RAY, SCOPE, SEQUENCE, SUBS, SWITCH, TABLE, WHERE, WHERE_NAME } from "./project.ts";
import { ASK, CHOOSE, CUBIC, EIGEN, FIT, FROM_POLAR, FUNCTION_TABLE, OFFSET, OFFSET_XY, QUADRATIC, RAYCAST, SUMMARY, SVD, TO_POLAR, UNIT } from "./outputs.ts";
import { LANGUAGE, T } from "./strings.ts";
import type { Packs } from "./block-packs.ts";
import { FIELDS, SYSTEMS, SYSTEM_NAMES, TIMED_BLOCK, timedOf } from "./timed.ts";
import { SLOT } from "./vm.ts";

type Json = Record<string, unknown>;
export interface Item { kind: "block" | "label" | "button" | "own"; type?: string; inputs?: Record<string, Json>; fields?: Json; extraState?: Json; text?: string; callbackkey?: string; "web-class"?: string }
export interface Shelf { key: Stand; contents: Item[] }
/** `ours`: what everything is made with. Its stands are always there to be pressed; those of the others are folded up until somebody wants them (palette.ts), and one with a single stand is that stand. */
export interface Supplier { key: keyof typeof T.suppliers; ours?: true; stands: Shelf[] }

/** Of which origin a stand is (origins.ts). Stands of one origin have one colour and stay stands of their own. */
const HOME = {
  motion: "motion", talk: "talk", looks: "looks", camera: "camera", sound: "sound", sensing: "sensing",
  lifecycle: "event", control: "control", state: "variable", logic: "operator", words: "words", message: "event", custom: "custom", debug: "debug",
  arithmetic: "science", functions: "science", higher: "science", linear: "science", probability: "science", nature: "science", dynamics: "science",
  signals: "science", encoding: "information", cryptography: "information", chance: "information", datetime: "information", graphics: "graphics", learning: "learning", ai: "ai", microbit: "embedded",
} as const satisfies Record<string, keyof typeof ORIGINS>;
export type Stand = keyof typeof HOME;
/** The colour of each stand. */
export const STANDS = Object.fromEntries(Object.entries(HOME).map(([stand, origin]) => [stand, ORIGINS[origin].colour])) as Record<Stand, string>;
/** The origin of a block, by the name of its style: that of its stand, or of an origin that has no stand. Not of what is typed into. */
export function originOf(style: string): Origin | undefined {
  const [, name = style, as] = /^(.*)_(block|hat|dummy)$/.exec(style) ?? [];
  return (as === "dummy" ? DUMMIES : ORIGINS)[(HOME[name as Stand] ?? name) as keyof typeof ORIGINS];
}

export const SOON = "LA_SOON";
export type Soon = keyof typeof T.soon;
const soon = (key: Soon): Item => ({ kind: "button", text: T.soon[key], callbackkey: SOON, "web-class": `la-soon la-soon-${key}` });
/** Which one it is, if it is one of those. */
export const soonOf = (q: Item): string | undefined => (q.callbackkey === SOON ? /la-soon-(\w+)/.exec(q["web-class"]!)![1] : undefined);

const n = (v: number): Json => ({ shadow: { type: "la_number", fields: { NUM: v } } });
/** A complex number to begin with. */
const z: Json = { shadow: { type: "la_number", fields: { NUM: "3+4i" } } };
const t = (v: string): Json => ({ shadow: { type: "la_text", fields: { TEXT: v } } });
const b = (type: string, inputs?: Record<string, Json>, fields?: Json, extraState?: Json): Item => ({ kind: "block", type, ...(inputs ? { inputs } : {}), ...(fields ? { fields } : {}), ...(extraState ? { extraState } : {}) });
const fn = (type: string, FN: string, ...x: number[]): Item => b(type, Object.fromEntries(x.map((v, i) => ["ABC"[i]!, n(v)])), { FN });
/** Its sockets come with what is picked: curve-blocks.ts. */
const curve = (FN: CurveName): Item => b(CURVE_BLOCK, undefined, { FN });
const heading = (text: string): Item => ({ kind: "label", text, "web-class": "la-section" });
const broadcast = (type: string): Item => b(type, { MESSAGE: { shadow: { type: "la_message" } } });
const dateInputs = () => ({ INSTANT: n(1798812000), ZONE: { shadow: { type: "la_zone", fields: { ZONE: "UTC" } } } });
const play = (type: string): Item => b(type, { SOUND: { shadow: { type: "la_sound" } } });

/** Small ones that stand side by side, as many as there is room for. */
export const ABREAST: readonly (readonly string[])[] = [["op_add", "op_subtract", "op_multiply", "op_divide"], ["op_gt", "op_lt", "op_equals", "op_ge", "op_le", "op_ne", "op_approx"]];
/** The same, and in the lists of the others they are as they were: each is a block of its own there. By what is picked on it, where that says what it is (keyOf in swap-groups.ts). */
export const BESIDE: readonly (readonly string[])[] = [...["sind cosd tand", "sin cos tan", "arcsin arccos arctan", "sinh cosh tanh", "erf erfc"].map((q) => q.split(" ").map((k) => `op_fn1:${k}`)), ["op_real", "op_imag"], ["control_forever:frame", "control_forever:beat"]];
const arithmetic = [b("op_add", { A: n(0), B: n(0) }), b("op_subtract", { A: n(0), B: n(0) }), b("op_multiply", { A: n(0), B: n(0) }), b("op_divide", { A: n(0), B: n(1) })];
const compare = ABREAST[1]!.map((type) => b(type, { A: t(""), B: t("50") }));
const rounding = [b("op_round", { A: n(2.7) }), b("op_floor", { A: n(2.7) }), b("op_ceil", { A: n(2.7) }), fn("op_fn1", "trunc", 2.7)];
const powers = ["op_power", "op_powereach"].map((type) => b(type, { A: n(3), B: n(2) }));
const table = (shape: readonly number[]): Item => ({ ...b(TABLE), extraState: { shape } });
const mod = b("op_mod", { A: n(10), B: n(3) }), quotient = b("op_quotient", { A: n(10), B: n(3) }), abs = b("op_abs", { A: n(-1) }), sign = fn("op_fn1", "sign", -3);
const random = b("op_randomint", { A: n(1), B: n(10) }), randomReal = b("op_randomreal", { A: n(0), B: n(1) });
/** A round takes nothing. */
const atOnce = { PACE: "none" };
/** The one of the sciences, of what the basic language has as well. */
const ofScience = (q: Item): Item => ({ ...q, extraState: { ...q.extraState, science: true } });
/** The letter with this id, over a number that stays when it is pulled out. */
const letter = (v: number): Json => ({ ...n(v), block: { type: INDEX_BLOCK, extraState: { index: "x" } } });
/** One that goes through numbers, with its letter in use. Each copy has an id of its own: sum-blocks.ts. */
const through = (type: string, inputs: Record<string, Json>): Item => b(type, { ...inputs, EACH: letter(1) }, undefined, { index: "x", number: 1 });
const S = T.sections;
/** At the end of the blocks a person made. */
export const WITH_OWN: readonly Item[] = [b(CALL_ACTION, { [WITH + 1]: t("") }, undefined, { gives: 1 })];

declare const LILINA_BUILT: boolean;
const core: Supplier[] = [
  { key: "stage", ours: true, stands: [
    { key: "motion", contents: [
      b("motion_move", { STEPS: n(10) }), b("motion_turnright", { DEGREES: n(15) }), b("motion_turnleft", { DEGREES: n(15) }),
      b("motion_gototarget"), b("motion_goto", { X: n(0), Y: n(0) }),
      b("motion_point", { DIRECTION: n(90) }), b("motion_pointtowards"), b("motion_pointxy", { X: n(0), Y: n(0) }),
      b("motion_changex", { DX: n(10) }), b("motion_changey", { DY: n(10) }), b("motion_setx", { X: n(0) }), b("motion_sety", { Y: n(0) }),
      b("looks_changesize", { DELTA: n(10) }), b("looks_setsize", { SIZE: n(100) }), b("motion_rotationstyle"), b("motion_goeswith"),
      b("motion_x"), b("motion_y"), b("motion_direction"), b("looks_size"),
    ] },
    { key: "talk", contents: [
      b("looks_say", { TEXT: t(T.samples.hello) }), b("looks_sayfor", { TEXT: t(T.samples.hello), SECS: n(2) }), b("looks_sayuntilclick", { TEXT: t(T.samples.hello) }), 
      b("looks_think", { TEXT: t(T.samples.thought) }), b("looks_thinkfor", { TEXT: t(T.samples.thought), SECS: n(2) }), b("looks_thinkuntilclick", { TEXT: t(T.samples.thought) }),
      b("looks_speechway", undefined, { WAY: "box" }), b("looks_newpage"), b("looks_portrait"), b("looks_speechcolour"), b(ASK, { TEXT: t(T.samples.askName) }), { ...b(CHOOSE, { TEXT: t(T.samples.askWhere), CASE_1: t(T.samples.forest), CASE_2: t(T.samples.sea) }), extraState: { cases: ["1", "2"] } },
    ] },
    { key: "looks", contents: [b("looks_show"), b("looks_hide"), b("looks_costume"), b("looks_nextcostume"), b("looks_costumeby", { COSTUME: t("1") }), b("looks_costumenumber"), b("looks_costumename"), b("looks_wear", { PICTURE: { block: { type: "picture_oftable" } } }), b("looks_costumepicture"),
      b("looks_changelook", { VALUE: n(10) }), b("looks_setlook", { VALUE: n(50) }), b("looks_clearlooks"), b("looks_emphasize", { SECS: n(0.4) }), soon("pen"), soon("shaders")] },
    // the two hats are only here for the time being
    { key: "sensing", contents: [
      heading(S.touch), b("sensing_touching"), b("sensing_touchingcategory"), b("control_iftouch"), b("sensing_touchingxy", { X: n(0), Y: n(0) }), b(OFFSET), b(OFFSET_XY, { X: n(0), Y: n(0) }), b("motion_distance"), b("motion_distancexy", { X: n(0), Y: n(0) }),
      b(RAYCAST, { DIRECTION: n(90), LENGTH: n(100) }), b(RAY, { DIRECTION: n(90), LENGTH: n(100) }),
      heading(S.input),
      b("event_key"), b("event_pad"), b("event_click"), b("event_clickbutton", undefined, { BUTTON: "right" }),
      b("sensing_key"), b("sensing_mousedown"), b("sensing_mousex"), b("sensing_mousey"), b("sensing_pad"), b("sensing_axis"),
    ] },
    { key: "camera", contents: [b("camera_goto", { X: n(0), Y: n(0) }), b("camera_gototarget"), b("camera_follow"),
      b("camera_changezoom", { VALUE: n(10) }), b("camera_setzoom", { VALUE: n(100) }), b("camera_changeangle", { VALUE: n(15) }), b("camera_setangle", { VALUE: n(0) }),
      b("camera_changelook", { VALUE: n(-10) }, { LOOK: "saturation" }), b("camera_setlook", { VALUE: n(-100) }, { LOOK: "saturation" }), b("camera_clearlooks"),
      b("camera_x"), b("camera_y"), b("camera_zoom"), b("camera_angle")] },
    { key: "sound", contents: [
      play("sound_play"), play("sound_playuntildone"), play("sound_playloop"), b("sound_playpitch", { SOUND: { shadow: { type: "la_sound" } }, PITCH: n(20) }), b("sound_playnote", { SOUND: { shadow: { type: "la_sound" } }, NOTE: { shadow: { type: "la_note", fields: { NOTE: "60" } } } }), play("sound_stop"),
      b("sound_changeeffect", { VALUE: n(10) }), b("sound_seteffect", { VALUE: n(100) }), b("sound_cleareffects"),
      b("sound_changevolume", { VALUE: n(-10) }), b("sound_setvolume", { VALUE: n(100) }), b("sound_volume"), b("sound_rumble", { STRENGTH: n(100), SECS: n(0.2) }),
    ] },
  ] },
  { key: "basic", ours: true, stands: [
    { key: "lifecycle", contents: [
      b("event_onstage"),
      ...["scene", "keep"].flatMap(LIFE => [heading(LIFE === "keep" ? T.lasting : T.temporary),
        b("control_clone", undefined, { LIFE }), b("control_clonerelative", { X: n(0), Y: n(0) }, { LIFE }), b("control_cloneabsolute", { X: n(0), Y: n(0) }, { LIFE })]),
      b("actor_isclone"), b("actor_clones"),
      b("scene_enter"), b("scene_leave"), b("scene_switch"), b("actor_me"), ...ACTOR_READS.map((type) => b(type)),
    ] },
    { key: "control", contents: [
      b(IF), { ...b(IF), extraState: { default: true } }, { ...b(SWITCH, { VALUE: t(""), CASE_1: t("1"), CASE_2: t("2") }), extraState: { cases: ["1", "2"] } },
      b(IF_ITEM, { INDEX: n(0) }), b(IF_POSITION, { VALUE: t(T.samples.apple) }), b(IF_KEY, { KEY: t(T.sampleKey) }), b(IF_ROLE),
      b("control_forever", undefined, { PACE: "frame" }), b("control_forever", undefined, { PACE: "beat" }), b("control_repeat", { TIMES: n(10) }, atOnce), b("control_while", undefined, atOnce), b("control_dountil", undefined, atOnce), b(FOR, undefined, atOnce), { ...b(FOR, undefined, atOnce), extraState: { axes: ["i", "j"] } }, b(FOREACH, undefined, atOnce), b(BREAK),
      b(DO), b("control_stop", undefined, { WHAT: "this" }),
    ] },
    { key: "state", contents: [
      b(BOARD), b(IMPORT_BOARD), b(CONSTANT_BOARD),
      b("data_setcell", { VALUE: t("0") }), b("data_changecell", { VALUE: n(1) }),
      b("data_showcell"), b("data_hidecell"),
      heading(S.lists), b("list_empty"), b("list_add", { VALUE: t(T.samples.apple) }), b("list_length"), b("list_contains", { VALUE: t(T.samples.apple) }), b("list_item", { INDEX: n(0) }), b("list_position", { VALUE: t(T.samples.apple) }),
      b("list_insert", { INDEX: n(0), VALUE: t(T.samples.pear) }), b("list_replace", { INDEX: n(0), VALUE: t(T.samples.pear) }), b("list_delete", { INDEX: n(0) }), b("list_removecurrent"),
      heading(S.dicts), b("dict_empty"), b("dict_set", { KEY: t(T.sampleKey), VALUE: t("0") }), b("dict_length"), b("dict_item", { KEY: t(T.sampleKey) }), b("dict_delete", { KEY: t(T.sampleKey) }),
    ] },
    { key: "logic", contents: [
      ...arithmetic, b("op_negate", { A: n(1) }), ...powers, mod, quotient,
      ...compare, b("op_and"), b("op_or"), b("op_not"), b("op_gate", undefined, { GATE: "xor" }), b("op_choose", { A: n(1), B: n(0) }),
      ...rounding, fn("op_fn2", "min", 5, 8), fn("op_fn3", "clamp", 120, 0, 100), abs, sign, random, randomReal,
    ] },
    { key: "words", contents: [
      b("op_join", { A: t(T.samples.joinA), B: t(T.samples.joinB) }), b("op_format", { [SLOT + T.samples.slot]: t(T.starter.lilina) }), b("op_length", { A: t(T.samples.hello) }), b("op_part", { A: t(T.samples.hello), B: n(1) }), b("op_substring", { A: t(T.samples.hello), B: n(1), C: n(2) }),
      b("op_has", { A: t(T.samples.pie), B: t(T.samples.apple) }), b("op_find", { A: t(T.samples.pie), B: t(T.samples.apple) }), b("op_count", { A: t(T.samples.pie), B: t(T.samples.apple) }),
      b("op_replace", { A: t(T.samples.pie), B: t(T.samples.apple), C: t(T.samples.pear) }), b("op_recase", { A: t("Hello") }), b("text_split", { TEXT: t(`${T.samples.apple},${T.samples.pear}`), BY: t(",") }), b("text_joinlist", { BY: t(",") }),
    ] },
    { key: "message", contents: [
      b("control_wait", { SECS: n(1) }), b("control_waitframes", { FRAMES: n(1) }), b("control_waitbeats", { BEATS: n(1) }), b("control_waituntil"), b("event_waitreceived"), b("control_interruptible"),
      b("control_beat"), b("control_tempo"), b("control_settempo", { TEMPO: n(120) }),
      b("event_received"), broadcast("event_broadcast"), broadcast("event_broadcastwait"), broadcast("event_broadcastself"),
      b("event_showmessages"), b("event_hidemessages"), b("control_stopwatch"), b("control_stopscripts", undefined, { WHO: "self" }),
    ] },
    { key: "custom", contents: [{ kind: "own" }, ...WITH_OWN] },
    { key: "debug", contents: [
      b("debug_note"), b(SCOPE),
    ] },
  ] },
];
// The browser receives these as data, so an exported editor can leave entire suppliers behind.
const extras: Supplier[] = typeof LILINA_BUILT !== "undefined" ? (globalThis as { LILINA_PACKS?: Packs }).LILINA_PACKS![LANGUAGE] : [
  { key: "science", stands: [
    { key: "arithmetic", contents: [
      ...[...arithmetic, abs, sign].map(ofScience),
      { ...b(SUBS, { BODY: { ...n(0), block: { type: "op_power", extraState: { science: true }, inputs: { A: letter(0), B: n(2) } } }, [`${WHERE}x`]: n(3) }, { [`${WHERE_NAME}x`]: "x" }), extraState: { where: ["x"] } },
      b("op_percent", { A: n(50) }),
      ...rounding.map(ofScience), b("op_roundto", { A: n(3.14159), B: n(2) }), ofScience(mod), ofScience(quotient), fn("op_fn2", "gcd", 12, 18),
      b("op_dms", { A: n(12), B: n(30), C: n(0) }), b("op_todms", { A: n(12.5) }),
    ] },
    { key: "functions", contents: [
      heading(S.algebra), b("op_sqrt", { A: n(9) }), b("op_root", { A: n(8), B: n(3) }), ...powers.map(ofScience),
      fn("op_fn1", "exp", 1), b("op_log", { A: n(2), B: n(8) }), b("op_constant"), b(QUADRATIC, { A: n(1), B: n(-3), C: n(2) }), b(CUBIC, { A: n(1), B: n(-6), C: n(11), D: n(-6) }), b("op_polyroots"),
      heading(S.trigonometry), ...["sind", "cosd", "tand"].map((k) => fn("op_fn1", k, 0)), ...["sin", "cos", "tan", "arcsin", "arccos", "arctan", "sinh", "cosh", "tanh"].map((k) => fn("op_fn1", k, 1)), b("op_degrees", { A: n(90) }), b("op_gradians", { A: n(100) }), b("op_fromradians", { A: n(1) }),
      fn("op_fn2", "atan2", 4, 3), fn("op_fn3", "hypot", 3, 4, 12), b(TO_POLAR, { A: n(3), B: n(4) }), b(FROM_POLAR, { A: n(5), B: n(1) }), b("op_polar", { A: n(5), B: n(1) }),
      heading(S.complex), b("la_number", undefined, { NUM: "i" }), b("op_real", { A: z }), b("op_imag", { A: z }), b("op_modulus", { A: z }), b("op_angle", { A: z }), b("op_conj", { A: z }), b("op_complexpolar", { A: n(5), B: n(1) }),
    ] },
    { key: "higher", contents: [
      heading(S.calculus), through("op_sum", { FROM: n(1), TO: n(10) }), through("op_product", { FROM: n(1), TO: n(10) }),
      through("op_integral", { FROM: n(0), TO: n(1) }), through("op_derivative", { AT: n(1) }), through("op_solve", { AT: n(1) }), through(FUNCTION_TABLE, { FROM: n(1), TO: n(20), STEP: n(1) }), b(SEQUENCE, { FIRST: n(1), EACH: { ...n(1), block: { type: "op_multiply", extraState: { science: true }, inputs: { A: letter(0), B: n(2) } } }, COUNT: n(10) }, undefined, { axes: ["x", "n"] }),
      heading(S.special), fn("op_fn1", "gamma", 5), fn("op_fn1", "erf", 1), fn("op_fn1", "erfc", 1), fn("op_fn2", "beta", 2, 3), fn("op_fn2", "besselj", 0, 1), b("op_realharmonic", { A: n(2), B: n(0), C: n(0), D: n(0) }), b("op_complexharmonic", { A: n(2), B: n(0), C: n(0), D: n(0) }), b("op_spinharmonic", { A: n(-2), B: n(2), C: n(2), D: n(0), E: n(0) }),
    ] },
    { key: "linear", contents: [
      heading(S.matrices), table([2, 2]), table([3]), b("op_at"), b("op_with"), b("op_reshape"),
      heading(S.made), b("op_filled", { VALUE: n(0) }), b("op_tabulate", { EACH: n(0) }), b("op_randomtable"), b("op_diagonal"),
      heading(S.products), b("op_matmul"), b("op_dot"), b("op_cross"), b("op_cross2"), b("op_kron"), b("op_outer"),
      heading(S.ofMatrix), b("op_transpose"), b("op_adjoint"), b("op_inverse"), b("op_linearsolve"), b("op_det"), b("op_trace"), b(UNIT), b("op_norm"), b("op_normalize"), ...["op_power", "op_powereach"].map((type) => ofScience(b(type, { B: n(2) }))), b("op_expm"), b("op_matrixfn", undefined, { FN: "sqrtm" }),
      heading(S.spectrum), b(SVD), b(EIGEN), b("op_eigenvalues"), b("op_eigenvectors"), b("op_singularvalues"), b("op_leftsingular"), b("op_rightsingular"),
      heading(S.tensors), soon("tensors"),
    ] },
    { key: "probability", contents: [
      heading(S.counting), b("op_factorial", { A: n(5) }), b("op_choosing", { A: n(5), B: n(2) }),
      heading(S.statistics), b(SUMMARY), b(FIT), b("op_normal", { A: n(1) }),
    ] },
    { key: "nature", contents: [
      b("op_physical"), b("op_unit", { A: n(1) }),
      ...(["neuron", "physiology", "biochemistry", "finance", "mechanics", "materials", "ecology"] as const)
        .map((field) => curve(field === "neuron" ? "relu" : curvesOf(field)[0]!)),
    ] },
    { key: "dynamics", contents: [
      ...SYSTEM_NAMES.map((type) => b(type, Object.fromEntries(SYSTEMS[type].inputs.map((q) => [q.name, n(q.start as number)])))),
    ] },
    { key: "signals", contents: [
      ...FIELDS.map((field) => b(TIMED_BLOCK, undefined, { FN: timedOf(field)[0]! })),
    ] },
  ] },
  // of machines, where the sciences are of numbers and of nature
  { key: "information", stands: [
    { key: "encoding", contents: [
      b("op_tobase", { A: n(255) }, { FN: "16" }), b("op_frombase", { A: t("FF") }, { FN: "16" }), b("op_bits", { A: n(12), B: n(10) }, { FN: "and" }), b("op_bitnot", { A: n(0) }),
      b("op_encode64", { A: t("abc") }), b("op_decode64", { A: t("YWJj") }),
    ] },
    { key: "cryptography", contents: [
      b("op_sha256", { A: t("abc") }), b("op_sha256state", { A: t("abc"), GROUP: n(1), ROUND: n(1) }),
      b("crypto_hash", { A: t("abc") }, { FN: "SHA-256" }), b("crypto_key", undefined, { FN: "RSA-PSS" }),
      b("crypto_sign", { A: t("abc"), KEY: t("") }), b("crypto_verify", { A: t("abc"), SIGNATURE: t(""), KEY: t("") }),
      b("crypto_encrypt", { A: t("abc"), KEY: t("") }), b("crypto_decrypt", { A: t(""), KEY: t("") }),
    ] },
    { key: "datetime", contents: [
      b("datetime_now"), b("datetime_zone"), b("datetime_parts", dateInputs()), b("datetime_format", dateInputs()), b("datetime_part", dateInputs(), { PART: "hour" }),
    ] },
    { key: "chance", contents: [
      random, randomReal, b("game_seed", { A: n(42) }), b("op_seed"), b("game_unseed"),
    ] },
  ] },
  // the owner, 2026-12-31: whoever makes an engine by hand will put a lot in here
  { key: "graphics", stands: [
    { key: "graphics", contents: [
      fn("op_fn3", "lerp", 2, 8, 0.5), fn("op_fn2", "step", 0, 0.5), fn("op_fn2", "pingpong", 3, 2),
      b("op_remap", { A: n(75), B: n(60), C: n(90), D: n(0), E: n(100) }, { FN: "remap" }), b(EASE, { A: n(0.5) }, { FN: "quad", WAY: "out" }), b("op_noise", { A: n(0.5), B: n(0) }), b("op_noise1", { A: n(0.5) }), b("op_noise3", { A: n(0.5), B: n(0), C: n(0) }), b("op_noise4", { A: n(0.5), B: n(0), C: n(0), D: n(0) }),
      heading(S.pictures), b("picture_oftable"), b("picture_aslossy", { PICTURE: { block: { type: "looks_costumepicture" } } }), b("picture_aspng", { PICTURE: { block: { type: "looks_costumepicture" } } }), b("picture_pixels", { PICTURE: { block: { type: "looks_costumepicture" } } }), b("picture_size", { PICTURE: { block: { type: "looks_costumepicture" } } }),
    ] },
  ] },
  { key: "learning", stands: [
    { key: "learning", contents: [
      curve("relu"), b("op_weight"), b("op_squareloss", { A: n(0.8), B: n(1) }), b("op_binaryloss", { A: n(2), B: n(1) }),
      b("op_gradient"), b("ml_train", { RATE: n(0.1) }),
    ] },
  ] },
  // not learning: nothing is trained here, a big model made by others is asked
  { key: "ai", stands: [{ key: "ai", contents: [
      b("ai_use", { ADDRESS: t("https://api.openai.com/v1"), MODEL: t("") }, { WHAT: "answer" }), b("ai_ask", { TEXT: t(T.samples.question) }), b("ai_draw", { TEXT: t(T.samples.drawing) }), soon("ai"),
    ] }] },
  // a stand for each board. The blocks and their order are those of Scratch's own extension
  { key: "embedded", stands: [{ key: "microbit", contents: [
      b("microbit_whenbutton"), b("microbit_button"), b("microbit_whengesture"),
      b("microbit_show", { LEDS: { shadow: { type: "la_leds", fields: { LEDS: HEART } } } }), b("microbit_text", { TEXT: t("Hello!") }), b("microbit_clear"),
      b("microbit_whentilted"), b("microbit_tilted"), b("microbit_tilt"), b("microbit_whenpin"),
      b("microbit_whensound"), b("microbit_loudness"), b("microbit_playsound"), b("microbit_playsounduntildone"), b("microbit_playtone", { NOTE: { shadow: { type: "la_note", fields: { NOTE: "60" } } }, SECS: n(0.5) }), b("microbit_stopsounds"), soon("embedded"),
    ] }] },
];
export const SUPPLIERS: readonly Supplier[] = [...core, ...extras];
export const SHELVES: readonly Shelf[] = SUPPLIERS.flatMap((s) => s.stands);

/** Where the curves of a field are at home: what a neural network is made of is of the learning. Those of one menu are of one field. */
export const standOfCurve = (FN: CurveName): Stand => (CURVES[FN].field === "neuron" ? "learning" : "nature");
/** Where the functions of op_fn1, op_fn2 and op_fn3 are at home. Those of one menu are all in one place. Of what the sciences have as well: the one that is not theirs. */
export function standOfFn(FN: string): Stand {
  if (["trunc", "fract", "round", "min", "max", "clamp", "sign"].includes(FN)) return "logic";
  if (["gcd", "lcm"].includes(FN)) return "arithmetic";
  if (["exp", "ln", "log"].includes(FN)) return "functions";
  if (["lerp", "step", "smoothstep", "pingpong"].includes(FN)) return "graphics";
  if (["gamma", "erf", "erfc", "beta", "besselj"].includes(FN)) return "higher";
  return "functions";
}

const ofSciences = new Set<string>(SUPPLIERS.find((q) => q.key === "science")?.stands.map((q) => q.key) ?? []), typesOf = (science: boolean): Set<string> => new Set(SUPPLIERS.flatMap((q) => ((q.key === "science") === science ? q.stands : [])).flatMap((q) => q.contents.flatMap((c) => c.type ?? [])));
const onlyThere = typesOf(true);
for (const type of typesOf(false)) onlyThere.delete(type);
type Like = { type: string; fields?: Record<string, unknown>; extraState?: unknown; inputs?: unknown };
/** Whether it is of the sciences, by what is written of it. */
export const isOfScience = (q: Like): boolean => !!(q.extraState as { science?: true } | undefined)?.science || (/^op_fn\d$/.test(q.type) ? ofSciences.has(standOfFn(String(q.fields?.FN))) : onlyThere.has(q.type));
const sampled = new Set(SHELVES.flatMap((s) => s.contents.flatMap((q) => (q.inputs ? [q.type!] : []))));
/** As it is taken from the palette: what is in one of the sciences is there as an example, and stays there. The usual numbers of a formula of some field are no example. */
export function withoutSample<Q extends Like>(q: Q): Q {
  if (!isOfScience(q) || !sampled.has(q.type)) return q;
  const { inputs: _, ...rest } = q;
  return rest as Q;
}
