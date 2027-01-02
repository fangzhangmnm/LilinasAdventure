// Which blocks can take each other's place, as the owner grouped them on 2026-12-29 (ai-docs/talk/20261229-palette.md). Said once, here: the palette shows a group
// as one block, and the word on it opens the list of the others (swap-field.ts). No Blockly in here. How an "if" and a "switch"
// become each other is in branch-swap.ts; their branches are added and taken away on the block itself.
// A block goes by its type; where a menu on it says what it is, by that as well: "op_fn1:trunc".
// created 2026-12-29 by Claude Code
import { ACTOR_READS, MATRIX_FN, MATRIX_FN_NAMES, PACE, PACES } from "./project.ts";
import { ABREAST } from "./shelves.ts";

/** The menu that says which one it is. */
export const WAY: Readonly<Record<string, string>> = { op_fn1: "FN", op_fn2: "FN", op_fn3: "FN", op_gate: "GATE", op_bits: "FN", [MATRIX_FN]: "FN", control_forever: PACE };
export const keyOf = (type: string, field: (name: string) => unknown): string => (WAY[type] ? `${type}:${String(field(WAY[type]!))}` : type);
export const typeOf = (key: string): string => key.split(":")[0]!;
export const wayOf = (key: string): string | undefined => key.split(":")[1];

const GROUPS: readonly (readonly string[])[] = [
  ...ABREAST,
  ["looks_say", "looks_sayfor", "looks_sayuntilclick", "looks_think", "looks_thinkfor", "looks_thinkuntilclick"],
  ["looks_speechway", "looks_portrait", "looks_speechcolour", "looks_newpage"],
  ["motion_turnright", "motion_turnleft"], ["motion_gototarget", "motion_goto"], ["motion_point", "motion_pointtowards", "motion_pointxy"],
  ["motion_changex", "motion_changey", "motion_setx", "motion_sety"], ["looks_changesize", "looks_setsize"], ["motion_x", "motion_y", "motion_direction", "looks_size"], ["motion_distance", "motion_distancexy"], ["sensing_offset", "sensing_offsetxy"],
  ACTOR_READS, ["looks_costumenumber", "looks_costumename"],
  ["looks_show", "looks_hide"], ["looks_costume", "looks_nextcostume", "looks_costumeby"], ["picture_aslossy", "picture_aspng"],
  ["looks_changelook", "looks_setlook"],
  ["sensing_touching", "sensing_touchingcategory", "sensing_touchingxy"], ["camera_goto", "camera_gototarget"], ["camera_changezoom", "camera_setzoom", "camera_changeangle", "camera_setangle"], ["camera_changelook", "camera_setlook"], ["camera_x", "camera_y", "camera_zoom", "camera_angle"],
  ["event_key", "event_pad"], ["event_click", "event_clickbutton"], ["sensing_key", "sensing_mousedown", "sensing_pad"], ["sensing_mousex", "sensing_mousey", "sensing_axis"],
  ["sound_play", "sound_playuntildone", "sound_playloop", "sound_playpitch", "sound_playnote"], ["microbit_playsound", "microbit_playsounduntildone"], ["sound_changeeffect", "sound_seteffect"], ["sound_changevolume", "sound_setvolume"],
  ["control_if", "control_switch"], [...PACES.map((q) => `control_forever:${q}`), "control_repeat", "control_while", "control_dountil", "control_for"],
  ["data_setcell", "data_changecell"], ["data_showcell", "data_hidecell"],
  ["op_mod", "op_quotient"], ["op_and", "op_or", "op_gate:xor", "op_gate:nand", "op_gate:nor", "op_gate:xnor"],
  ["op_round", "op_floor", "op_ceil", "op_fn1:trunc", "op_fn1:fract"], ["op_fn2:min", "op_fn2:max", "op_fn3:min", "op_fn3:max", "op_fn3:clamp"], ["op_abs", "op_fn1:sign"],
  ["op_randomint", "op_randomreal"], ["op_part", "op_substring"], ["op_find", "op_count"],
  ["control_clone", "control_clonerelative", "control_cloneabsolute"], ["scene_enter", "scene_leave"],
  ["control_wait", "control_waitframes", "control_waitbeats", "control_waituntil", "event_waitreceived"], ["event_broadcast", "event_broadcastwait", "event_broadcastself"], ["event_showmessages", "event_hidemessages"], ["control_beat", "control_tempo"],
  ["op_dms", "op_todms"], ["op_tobase", "op_frombase"], ["op_bits:and", "op_bits:or", "op_bits:xor", "op_bits:xnor", "op_bitnot"],
  ["op_sqrt", "op_root"], ["op_fn1:exp", "op_fn1:ln", "op_fn1:log", "op_log"],
  ["op_degrees", "op_gradians", "op_fromradians"], ["op_fn2:atan2", "op_fn2:hypot", "op_fn3:hypot"],
  ["op_sum", "op_product"], ["op_realharmonic", "op_complexharmonic", "op_spinharmonic"], ["op_matmul", "op_dot", "op_cross", "op_cross2", "op_kron", "op_outer"], ["op_transpose", "op_adjoint", "op_inverse", "op_det", "op_trace", "op_norm", "op_normalize"], ["op_expm", ...MATRIX_FN_NAMES.map((k) => `${MATRIX_FN}:${k}`)], ["op_power", "op_powereach"], ["op_eigenvalues", "op_eigenvectors", "op_singularvalues", "op_leftsingular", "op_rightsingular"], ["op_real", "op_imag", "op_modulus", "op_angle", "op_conj"], ["op_fn2:step", "op_fn3:lerp", "op_fn3:smoothstep"], ["op_noise1", "op_noise", "op_noise3", "op_noise4"],
];
/** Those it can be changed into, itself among them; none when it stands alone. */
export const groupOf = (key: string): readonly string[] | undefined => GROUPS.find((g) => g.includes(key));
/** Every one of a type that is in a group. */
export const keysOf = (type: string): string[] => GROUPS.flat().filter((k) => typeOf(k) === type);
export const grouped = (type: string): boolean => GROUPS.some((g) => g.some((k) => typeOf(k) === type));

/** What an input means, where its name does not say it: what is in it goes to the input that means the same. Not to the one that happens to be in the same place. */
const MEANS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  op_log: { A: "base", B: "A" },
  "op_fn2:atan2": { A: "y", B: "x" }, "op_fn2:hypot": { A: "x", B: "y" }, "op_fn3:hypot": { A: "x", B: "y", C: "z" },
  "op_fn3:clamp": { B: "least", C: "most" },
  "op_fn2:step": { A: "edge", B: "x" }, "op_fn3:smoothstep": { A: "edge", B: "end", C: "x" }, "op_fn3:lerp": { A: "from", B: "to", C: "share" },
  op_part: { B: "how many" }, op_spinharmonic: { A: "spin", B: "A", C: "B", D: "C", E: "D" },
  op_noise1: { B: "layers", C: "hurst" }, op_noise: { B: "y", C: "layers", D: "hurst" }, op_noise3: { B: "y", C: "z", D: "layers", E: "hurst" }, op_noise4: { B: "y", C: "z", D: "w", E: "layers", F: "hurst" },
};
export const meaningOf = (key: string, input: string): string => MEANS[key]?.[input] ?? input;

/** Numbers on different scales: 20 is so much higher, and also a very low note. */
const UNLIKE = [["PITCH", "NOTE"]] as const;
const unlike = (a: string, b: string): boolean => UNLIKE.some((q) => q.some((x) => x === a) && q.some((x) => x === b));

/** From the inputs of one to those of another: name to name. When each has a single value and they are called differently, it is that. */
export function carryOver(from: string, has: readonly string[], to: string, takes: readonly string[], value: (type: string, input: string) => boolean): Map<string, string> {
  const map = new Map(has.flatMap((a): [string, string][] => { const b = takes.find((q) => meaningOf(to, q) === meaningOf(from, a)); return b === undefined ? [] : [[a, b]]; }));
  const left = has.filter((q) => value(typeOf(from), q)), right = takes.filter((q) => value(typeOf(to), q));
  if (left.length === 1 && right.length === 1 && !map.has(left[0]!) && !unlike(left[0]!, right[0]!)) map.set(left[0]!, right[0]!);
  return map;
}
