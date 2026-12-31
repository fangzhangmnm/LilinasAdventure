// For tests where a clone runs something else than its original. A stack under { type: "born" } is only for clones, and the other ones that begin on stage are only for the original, in every sprite that is cloned. It is done as somebody
// does it in the app: a variable of the sprite's own that whoever makes a clone gives a value to. created 2026-12-31 by Claude Code
import { walkBlocks } from "../src/project.ts";

const number = (NUM, id) => ({ type: "la_number", id, fields: { NUM } });
/** `game`: a project, or as much of one as a Vm takes. It is changed, and comes back. */
export function withBorn(game) {
  const list = (s) => s.scripts.blocks, makes = (q, s) => [...walkBlocks(list(q))].filter((b) => /^control_clone/.test(b.type) && (b.fields?.TARGET === s.id || (b.fields?.TARGET === "_self_" && q === s)));
  const those = game.sprites.filter((s) => list(s).some((b) => b.type === "born") || game.sprites.some((q) => makes(q, s).length));
  game.variables = [...(game.variables ?? [])];
  for (const s of those) {
    const kid = `kid ${s.id}`; let n = 0;
    game.variables.push({ id: kid, name: kid, value: 0, shown: false, spriteId: s.id, atBirth: true });
    for (const top of list(s)) {
      if (top.type !== "born" && top.type !== "event_onstage" || !top.next) continue;
      const name = `${kid} ${n++}`;
      top.next = { block: { type: "control_if", id: name, inputs: { COND: { block: { type: "op_equals", id: `${name} =`, inputs: { A: { block: { type: "data_get", id: `${name} v`, fields: { VAR: { id: kid } } } }, B: { block: number(top.type === "born" ? 1 : 0, `${name} n`) } } } }, DO: top.next } } };
      top.type = "event_onstage";
    }
    for (const q of game.sprites) for (const b of makes(q, s)) (b.inputs ??= {})[`GIVE_${kid}`] = { block: number(1, `${b.id} born`) };
  }
  return game;
}
