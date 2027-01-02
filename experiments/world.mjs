// GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
import { sceneJump } from "../test/scene-jump.mjs";
import { b, at, stack, get, set } from "./hand-over/work.mjs";

export const when = (COND, ...body) => b("control_if", { COND, DO: stack(...body) });
export const send = (type, args = {}) => b(type, { MESSAGE: b("la_message", {}, { MESSAGE: "land" }), ...args });
export const change = (key, VALUE = 1) => b("data_changecell", { CELL: get(key), VALUE });
export const pop = (p) => b("sound_play", { SOUND: b("la_sound", {}, { SOUND: p.sounds[0].id }) });
export const hat = () => b("event_received", {}, { MESSAGE: "land" });
export const enter = () => b("event_onstage");
export const go = (X, Y) => b("motion_goto", { X, Y });
export const touch = (s) => b("sensing_touching", {}, { TARGET: s.id });
export const board = (cells, shared = false, x = 580, y = 40) => at(x, y, b(shared ? "data_importboard" : "data_board", {}, shared ? {} : { TITLE: "" }, { cells }));
export const cell = (id, name, spriteId = null, value = 0, shown = false) => ({ id, name, spriteId, value, shown });
export function base() {
  const p = sceneJump(), [tile, layer, girl, hammer, title, round] = p.sprites;
  p.messages = [{ id: "land", name: "落地" }];
  for (const s of p.sprites) s.scripts.blocks = [];
  tile.soundIds = [p.sounds[0].id];
  girl.soundIds = [p.sounds[1].id];
  p.variables = [cell("score", "本局最高层", null, 0, true), cell("jumps", "起跳次数", null, 0, true)];
  return { p, tile, layer, girl, hammer, title, round };
}
// The platform rechecks contact after the sender has already changed size.
export function late(wait) {
  const { p, tile, layer, girl, hammer, round } = base();
  hammer.scripts.blocks = [at(40,40,stack(b("event_click"), b("scene_switch", {}, { TARGET: round.id })))];
  layer.scripts.blocks = [at(40,40,stack(enter(), ...[0,150].map(X => b("control_cloneabsolute",{ X,Y:-150 },{ TARGET:tile.id }))))];
  girl.scripts.blocks = [at(40,40,stack(enter(), go(0,-132), b("looks_setsize",{SIZE:100}), b("control_waitframes",{FRAMES:2}),
    when(touch(tile), change("jumps"), send(wait ? "event_broadcastwait" : "event_broadcast"), b("looks_setsize",{SIZE:5})))), board(["jumps"],true)];
  tile.scripts.blocks = [at(40,40,stack(hat(), b("control_waitframes",{FRAMES:1}), when(touch(girl),pop(p),change("score")))), board(["score"],true)];
  return p;
}
