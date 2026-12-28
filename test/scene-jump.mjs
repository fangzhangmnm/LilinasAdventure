// The platform game with a title and rounds, put together from the app's own blocks: what scenes are for (scene.md, 27).
// Nothing in it cleans up after a round: leaving the scene does. Nor does anything look after the title: the game begins with it, and it has
// a camera of its own, wherever the round has gone. created 2026-12-27 by Claude Code
// `node test/scene-jump.mjs > jump.json` writes it as a project file the app can open.
import { blankCostume, freshHolder, freshSound, freshSprite, newProject } from "../src/starter.ts";
import { STARTER_ART } from "../src/starter-art.ts";
import { STARTER_SOUNDS } from "../src/starter-sounds.ts";
import { writeProject } from "../src/project.ts";

/** The first platform is under her feet; each one after it is somewhat higher. */
const FIRST = -150, LAYER = 70;

export function sceneJump() {
  let made = 0;
  const input = (v) => typeof v === "number" ? { shadow: { type: "la_number", id: `s${made++}`, fields: { NUM: v } } }
    : Array.isArray(v) ? { block: chain(v) } : { block: v };
  const b = (type, inputs = {}, fields = {}) => ({ type, id: `d${made++}`, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, input(v)])) });
  const chain = (list) => { for (let i = list.length - 2; i >= 0; i--) list[i].next = { block: list[i + 1] }; return list[0]; };
  const at = (x, y, list) => Object.assign(chain(list), { x, y });
  const op = (type, A, B) => b(type, { A, B });
  const VAR = (v) => ({ VAR: { id: v.id } });
  const get = (v) => b("data_get", {}, VAR(v)), set = (v, VALUE) => b("data_set", { VALUE }, VAR(v)), change = (v, VALUE) => b("data_change", { VALUE }, VAR(v));
  const max = (A, B) => b("op_fn2", { A, B }, { FN: "max" });
  const key = (KEY) => b("sensing_key", {}, { KEY }), when = (COND, ...DO) => b("control_if", { COND, DO });
  const to = (type, s) => b(type, {}, { TARGET: s.id });

  const p = newProject(), [lilina, hammer] = p.sprites, art = STARTER_ART.find((a) => a.name === "平台");
  const holder = (kind, name) => { const c = blankCostume("空"); p.costumes.push(c); return freshHolder(kind, name, c); };
  const title = holder("scene", "标题"), round = holder("scene", "一局"), blank = blankCostume("空");
  p.costumes.push(...art.costumes.map((c) => ({ ...c })), blank);
  const platform = freshSprite("平台", art.costumes.map((c) => c.id), [], { parentId: round.id, onStage: false });
  const layer = freshSprite("铺台阶的", [blank.id], [], { parentId: round.id });
  const [jump, over] = ["跳", "输了"].map((name) => freshSound(STARTER_SOUNDS.findIndex((q) => q.name === name)));
  p.sounds = [jump, over];
  const play = (q, how = "sound_play") => b(how, { SOUND: b("la_sound", {}, { SOUND: q.id }) });
  Object.assign(lilina, { x: 0, y: -100, parentId: round.id, soundIds: [jump.id, over.id] });
  Object.assign(hammer, { x: 0, y: 0, parentId: title.id, soundIds: [] });
  round.onStage = false;
  p.sprites = [platform, layer, lilina, hammer, title, round];
  p.openingSceneId = title.id;
  const variable = (name, shown, owner = null) => ({ id: `v-${name}`, name, value: 0, shown, spriteId: owner?.id ?? null });
  const record = variable("记录", true), best = variable("最高层", true), next = variable("下一个", false), speed = variable("速度", false, lilina);
  p.variables = [record, best, next, speed];

  // who is on stage is kept, like where they are: a round says at its beginning who waits in the box
  round.scripts.blocks = [at(40, 40, [b("event_flag"), to("scene_leave", platform), b("camera_goto", { X: 0, Y: 0 })])];
  hammer.scripts.blocks = [at(40, 40, [b("event_click"), to("scene_switch", round)])];
  lilina.scripts.blocks = [at(40, 40, [
    b("event_flag"), set(best, 0), set(speed, 0), b("motion_goto", { X: 0, Y: -100 }),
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
    ] }),
  ])];
  layer.scripts.blocks = [at(40, 40, [
    b("event_flag"), set(next, FIRST),
    b("control_forever", { DO: [b("control_waituntil", { COND: op("op_lt", get(next), op("op_add", b("camera_y"), 220)) }), to("control_clone", platform)] }),
  ])];
  platform.scripts.blocks = [at(40, 40, [
    b("control_startasclone"),
    b("motion_goto", { X: b("op_choose", { COND: op("op_equals", get(next), FIRST), A: 0, B: op("op_random", -200, 200) }), Y: get(next) }),
    change(next, op("op_random", 50, 90)),
    b("control_waituntil", { COND: op("op_lt", b("motion_y"), op("op_subtract", b("camera_y"), 220)) }), b("control_deleteclone"),
  ])];
  return p;
}
if (process.argv[1]?.endsWith("scene-jump.mjs")) process.stdout.write(writeProject(sceneJump()));
