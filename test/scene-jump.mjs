// The platform game with a title and rounds, put together from the app's own blocks: what scenes are for (scene.md, 27).
// Nothing in it cleans up after a round: leaving the scene does. Nor does anything look after the title: the game begins with it, and it has
// a camera of its own, wherever the round has gone. Whoever lays the platforms says where each of them is and how wide: a platform knows
// nothing of the ones before it. created 2026-12-27 by Claude Code
// `node test/scene-jump.mjs > jump.json` writes it as a project file the app can open.
import { blankCostume, freshHolder, freshSound, freshSprite, newProject } from "../src/starter.ts";
import { STARTER_ART } from "../src/starter-art.ts";
import { STARTER_SOUNDS } from "../src/starter-sounds.ts";
import { freshOuts } from "../src/outputs.ts";
import { GIVE, isSpawn, writeProject } from "../src/project.ts";

/** The first platform is under her feet; each one after it is somewhat higher. */
const FIRST = -150, LAYER = 70;

export function sceneJump() {
  let made = 0;
  const input = (v) => typeof v === "number" ? { shadow: { type: "la_number", id: `s${made++}`, fields: { NUM: v } } }
    : Array.isArray(v) ? { block: chain(v) } : { block: v };
  const b = (type, inputs = {}, fields = {}) => ({ type, id: `d${made++}`, fields, ...(isSpawn(type) ? { extraState: { outs: freshOuts(type) } } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, input(v)])) });
  const chain = (list) => { for (let i = list.length - 2; i >= 0; i--) list[i].next = { block: list[i + 1] }; return list[0]; };
  const at = (x, y, list) => Object.assign(chain(list), { x, y });
  const op = (type, A, B) => b(type, { A, B });
  const VAR = (v) => ({ VAR: { id: v.id } });
  const get = (v) => b("data_get", {}, VAR(v)), set = (v, VALUE) => b("data_setcell", { CELL: get(v), VALUE }), change = (v, VALUE) => b("data_changecell", { CELL: get(v), VALUE });
  const max = (A, B) => b("op_fn2", { A, B }, { FN: "max" });
  const key = (KEY) => b("sensing_key", {}, { KEY }), when = (COND, ...DO) => b("control_if", { COND, DO });
  const to = (type, s) => b(type, {}, { TARGET: s.id });

  const p = newProject(), [lilina, hammer, title, app] = p.sprites, art = STARTER_ART.find((a) => a.name === "平台");
  const [blank, own] = [blankCostume("空"), blankCostume("空")], round = freshHolder("scene", "一局", own, "#e8657f");
  title.name = "标题"; // the scene a new project has
  p.costumes.push(...art.costumes.map((c) => ({ ...c })), blank, own);
  const platform = freshSprite("平台", round.id, art.costumes.map((c) => c.id), [], { onStage: false });
  const layer = freshSprite("铺台阶的", round.id, [blank.id], []);
  const [jump, over] = ["跳", "输了"].map((name) => freshSound(STARTER_SOUNDS.findIndex((q) => q.name === name)));
  p.sounds = [jump, over];
  const play = (q, how = "sound_play") => b(how, { SOUND: b("la_sound", {}, { SOUND: q.id }) });
  Object.assign(lilina, { x: 0, y: -100, parentId: round.id, soundIds: [jump.id, over.id] });
  Object.assign(hammer, { x: 0, y: 0, soundIds: [] });
  round.onStage = false;
  p.sprites = [platform, layer, lilina, hammer, title, round, app];
  const variable = (name, shown, owner = null) => ({ id: `v-${name}`, name, value: 0, shown, spriteId: owner?.id ?? null });
  const record = variable("记录", true), best = variable("最高层", true), next = variable("下一个", false), speed = variable("速度", false, lilina);
  p.variables = [record, best, next, speed];

  // who is on stage is kept, like where they are: a round says at its beginning who waits in the box
  round.scripts.blocks = [at(40, 40, [b("event_onstage"), to("scene_leave", platform), b("camera_goto", { X: 0, Y: 0 })])];
  hammer.scripts.blocks = [at(40, 40, [b("event_click"), to("scene_switch", round)])];
  lilina.scripts.blocks = [at(40, 40, [
    b("event_onstage"), set(best, 0), set(speed, 0), b("motion_goto", { X: 0, Y: -100 }),
    b("control_forever", { DO: [
      change(speed, -1), b("motion_changey", { DY: get(speed) }),
      when(key("left"), b("motion_point", { DIRECTION: -90 }), b("motion_changex", { DX: -6 })),
      when(key("right"), b("motion_point", { DIRECTION: 90 }), b("motion_changex", { DX: 6 })),
      when(op("op_gt", b("motion_x"), 250), b("motion_setx", { X: -250 })),
      when(op("op_lt", b("motion_x"), -250), b("motion_setx", { X: 250 })),
      when(op("op_and", op("op_lt", get(speed), 0), b("sensing_touching", {}, { TARGET: platform.id })),
        set(speed, 20), play(jump), set(best, max(get(best), b("op_round", { A: op("op_divide", op("op_subtract", b("motion_y"), FIRST), LAYER) })))),
      when(op("op_gt", b("motion_y"), b("camera_y")), b("camera_goto", { X: 0, Y: b("motion_y") })),
      // the sound is the scene's and would stop with it, so it is waited for
      when(op("op_lt", b("motion_y"), op("op_subtract", b("camera_y"), 220)),
        set(record, max(get(record), get(best))), play(over, "sound_playuntildone"), to("scene_switch", title)),
    ] }, { PACE: "frame" }),
  ])];
  layer.scripts.blocks = [at(40, 40, [
    b("event_onstage"), b("control_cloneabsolute", { X: 0, Y: FIRST, GIVE_width: 100 }, { TARGET: platform.id }), set(next, FIRST),
    b("control_forever", { DO: [
      change(next, op("op_randomint", 50, 90)), b("control_waituntil", { COND: op("op_lt", get(next), op("op_add", b("camera_y"), 220)) }),
      b("control_cloneabsolute", { X: op("op_randomint", -200, 200), Y: get(next), [GIVE + "width"]: op("op_randomint", 75, 100) }, { TARGET: platform.id }),
    ] }, { PACE: "frame" }),
  ])];
  platform.scripts.blocks = [at(40, 40, [
    { ...b("event_onstage", {}, { BIRTH_width: "宽" }), extraState: { birth: ["width"] } },
    b("looks_setsize", { SIZE: { ...b("op_index"), extraState: { index: "width" } } }),
    b("control_waituntil", { COND: op("op_lt", b("motion_y"), op("op_subtract", b("camera_y"), 220)) }), b("scene_leave", {}, { TARGET: "_self_" }),
  ])];
  for (const s of p.sprites) { // everyone's own variables are on a board
    const cells = p.variables.filter((v) => v.spriteId === s.id).map((v) => v.id);
    if (cells.length) s.scripts.blocks.push({ type: "data_board", id: `d${made++}`, x: 700, y: 40, fields: { TITLE: "" }, extraState: { cells } });
    const used = JSON.stringify(s.scripts.blocks), shared = p.variables.filter((v) => v.spriteId === null && used.includes(`"${v.id}"`)).map((v) => v.id); // and the shared ones that are used are imported
    if (shared.length) s.scripts.blocks.push({ type: "data_importboard", id: `d${made++}`, x: 700, y: 260, fields: { TITLE: "" }, extraState: { cells: shared } });
  }
  return p;
}
if (process.argv[1]?.endsWith("scene-jump.mjs")) process.stdout.write(writeProject(sceneJump()));
