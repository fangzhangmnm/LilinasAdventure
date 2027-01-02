// 只生成一次。node experiments/clone-check.mjs 只生成一次.json
// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { b, stack } from "./actor-ref/work.mjs";

export function cloneCheck() {
  const p = newProject(), [lilina] = p.sprites;
  p.sprites = p.sprites.filter((s) => s === lilina || s.kind !== "sprite");
  const branch = b("control_if", {
    COND: b("actor_isclone"),
    DO: stack(b("motion_changex", { DX: 160 }), b("looks_say", { TEXT: "克隆体" })),
    ELSE: stack(b("control_clone", {}, { TARGET: "_self_" }), b("looks_say", { TEXT: "本体" })),
  }, {}, { extraState: { cases: [], default: true } });
  lilina.scripts.blocks = [stack(b("event_onstage", {}, {}, { x: 52, y: 52 }), branch)];
  return p;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) writeFileSync(process.argv[2], writeProject(cloneCheck()));
