// Doodle Jump, put together from the app's own blocks: proof that the blocks are enough. The well-trodden Scratch way:
// gravity on a speed variable, platforms as clones, a camera that only goes up. A platform tells its clones apart from itself by a variable that whoever makes one gives a value to. created 2026-12-25 by Claude Code
// `node test/doodle-jump.mjs > jump.json` writes it as a project file the app can open.
import { freshSound, freshSprite, newProject } from "../src/starter.ts";
import { STARTER_ART } from "../src/starter-art.ts";
import { STARTER_SOUNDS } from "../src/starter-sounds.ts";
import { freshOuts } from "../src/outputs.ts";
import { isSpawn, writeProject } from "../src/project.ts";

export function doodleJump() {
  let made = 0;
  const input = (v) => typeof v === "number" ? { shadow: { type: "la_number", id: `s${made++}`, fields: { NUM: v } } }
    : typeof v === "string" ? { shadow: { type: "la_text", id: `s${made++}`, fields: { TEXT: v } } }
    : Array.isArray(v) ? { block: chain(v) } : { block: v };
  const b = (type, inputs = {}, fields = {}) => ({ type, id: `d${made++}`, fields, ...(isSpawn(type) ? { extraState: { outs: freshOuts(type) } } : {}), inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, input(v)])) });
  const chain = (list) => { for (let i = list.length - 2; i >= 0; i--) list[i].next = { block: list[i + 1] }; return list[0]; };
  const at = (x, y, list) => Object.assign(chain(list), { x, y });
  const op = (type, A, B) => b(type, { A, B });
  const VAR = (v) => ({ VAR: { id: v.id } });
  const get = (v) => b("data_get", {}, VAR(v)), set = (v, VALUE) => b("data_setcell", { CELL: get(v), VALUE }), change = (v, VALUE) => b("data_changecell", { CELL: get(v), VALUE });
  const key = (KEY) => b("sensing_key", {}, { KEY });

  const p = newProject(), lilina = p.sprites[0], holders = p.sprites.filter((s) => s.kind !== "sprite"); // one scene, where both of them are, and the app
  const [art] = STARTER_ART.filter((a) => a.name === "平台");
  const platform = freshSprite("平台", lilina.parentId, art.costumes.map((c) => c.id), []);
  const [jump, over] = ["跳", "输了"].map((name) => freshSound(STARTER_SOUNDS.findIndex((q) => q.name === name)));
  p.sounds = [jump, over];
  lilina.soundIds = [jump.id, over.id];
  const play = (q, how = "sound_play") => b(how, { SOUND: b("la_sound", {}, { SOUND: q.id }) });
  p.costumes = [...[...STARTER_ART[0].costumes, ...art.costumes].map((c) => ({ ...c })), ...p.costumes.filter((c) => holders.some((s) => s.costumeId === c.id))];
  p.sprites = [platform, lilina, ...holders];
  Object.assign(lilina, { x: 0, y: -100 });
  Object.assign(platform, { x: 0, y: -150 });
  const speed = { id: "v-speed", name: "速度", value: 0, shown: false, spriteId: lilina.id };
  const next = { id: "v-next", name: "下一个", value: 0, shown: false, spriteId: platform.id };
  const score = { id: "v-score", name: "分数", value: 0, shown: true, spriteId: null };
  const kid = { id: "v-kid", name: "是克隆体", value: 0, shown: false, spriteId: platform.id, atBirth: true };
  p.variables = [score, speed, next, kid];

  lilina.scripts.blocks = [at(40, 40, [
    b("event_onstage"), set(speed, 0), set(score, 0), b("motion_goto", { X: 0, Y: -100 }), b("camera_goto", { X: 0, Y: 0 }),
    b("control_forever", { EVERY: 1, DO: [
      change(speed, -1), b("motion_changey", { DY: get(speed) }),
      b("control_if", { COND: key("left"), DO: [b("motion_point", { DIRECTION: -90 }), b("motion_changex", { DX: -6 })] }),
      b("control_if", { COND: key("right"), DO: [b("motion_point", { DIRECTION: 90 }), b("motion_changex", { DX: 6 })] }),
      b("control_if", { COND: op("op_gt", b("motion_x"), 250), DO: [b("motion_setx", { X: -250 })] }),
      b("control_if", { COND: op("op_lt", b("motion_x"), -250), DO: [b("motion_setx", { X: 250 })] }),
      b("control_if", { COND: op("op_and", op("op_lt", get(speed), 0), b("sensing_touching", {}, { TARGET: platform.id })), DO: [set(speed, 20), play(jump)] }),
      b("control_if", { COND: op("op_gt", b("motion_y"), b("camera_y")), DO: [b("camera_goto", { X: 0, Y: b("motion_y") }), set(score, b("op_round", { A: b("camera_y") }))] }),
      b("control_if", { COND: op("op_lt", b("motion_y"), op("op_subtract", b("camera_y"), 220)), DO: [b("looks_say", { TEXT: "再来！" }), play(over, "sound_playuntildone"), b("control_stop", {}, { WHAT: "all" })] }),
    ] }, { PACE: "frame" }),
  ])];
  const another = () => b("control_clone", { [`GIVE_${kid.id}`]: b("la_number", {}, { NUM: 1 }) }, { TARGET: "_self_" });
  platform.scripts.blocks = [
    at(40, 40, [b("event_onstage"), Object.assign(b("control_if", {
      COND: op("op_equals", get(kid), 1),
      DO: [b("looks_show"), b("control_waituntil", { COND: op("op_lt", b("motion_y"), op("op_subtract", b("camera_y"), 220)) }), b("control_deleteclone")],
      ELSE: [
        b("looks_hide"), set(next, -150), b("motion_goto", { X: 0, Y: -150 }), another(),
        b("control_forever", { EVERY: 1, DO: [
          b("control_while", { COND: op("op_le", get(next), op("op_add", b("camera_y"), 220)), DO: [
            change(next, op("op_randomint", 50, 90)), b("motion_goto", { X: op("op_randomint", -200, 200), Y: get(next) }), another(),
          ] }, { PACE: "none" }),
        ] }, { PACE: "frame" }),
      ],
    }), { extraState: { default: true } })]),
  ];
  for (const s of p.sprites) { // everyone's own variables are on a board
    const cells = p.variables.filter((v) => v.spriteId === s.id).map((v) => v.id);
    if (cells.length) s.scripts.blocks.push({ type: "data_board", id: `d${made++}`, x: 700, y: 40, fields: { TITLE: "" }, extraState: { cells } });
    const used = JSON.stringify(s.scripts.blocks), shared = p.variables.filter((v) => v.spriteId === null && used.includes(`"${v.id}"`)).map((v) => v.id); // and the shared ones that are used are imported
    if (shared.length) s.scripts.blocks.push({ type: "data_importboard", id: `d${made++}`, x: 700, y: 260, fields: { TITLE: "" }, extraState: { cells: shared } });
  }
  return p;
}
if (process.argv[1]?.endsWith("doodle-jump.mjs")) process.stdout.write(writeProject(doodleJump()));
