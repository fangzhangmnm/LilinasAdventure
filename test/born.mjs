// For tests where a clone runs something else than its original. A stack under { type: "born" } is only for clones, and the other ones that begin on stage are only for the original, in every sprite that is cloned. Test the same actor_isclone predicate as in the editor.
// Claude Code · 2026-12-31. GPT-6 (minor version and variant unknown) · Codex · 2027-01-01.
import { walkBlocks } from "../src/project.ts";

/** `game`: a project, or as much of one as a Vm takes. It is changed, and comes back. */
export function withBorn(game) {
  const list = (s) => s.scripts.blocks, makes = (q, s) => [...walkBlocks(list(q))].filter((b) => /^control_clone/.test(b.type) && (b.fields?.TARGET === s.id || (b.fields?.TARGET === "_self_" && q === s)));
  const those = game.sprites.filter((s) => list(s).some((b) => b.type === "born") || game.sprites.some((q) => makes(q, s).length));
  game.variables = [...(game.variables ?? [])];
  for (const s of those) {
    const kid = `kid ${s.id}`; let n = 0;
    for (const top of list(s)) {
      if (top.type !== "born" && top.type !== "event_onstage" || !top.next) continue;
      const name = `${kid} ${n++}`;
      const clone = { type: "actor_isclone", id: name + " clone" };
      const cond = top.type === "born" ? clone : { type: "op_not", id: name + " not", inputs: { A: { block: clone } } };
      top.next = { block: { type: "control_if", id: name, inputs: { COND: { block: cond }, DO: top.next } } };
      top.type = "event_onstage";
    }
  }
  return game;
}
