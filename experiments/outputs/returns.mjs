// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// node experiments/outputs/returns.mjs tmp/returns.json
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { at, b, call, game, gap, param, stack, word } from "../hand-over/work.mjs";
import { answer, implementation } from "./declarations.mjs";
import { parseProject, writeProject } from "../../src/project.ts";

// The flag reaches the early return and continues at the caller. Clicking Lilina deliberately misses it.
export function returns() {
  const walk = (steps) => call("walk", { steps: String(steps) });
  const def = implementation("walk", [word("试走"), gap("steps", "步数", "number")],
    [gap("x", "位置", "number"), gap("edge", "碰到边界", "boolean")],
    b("motion_changex", { DX: param("steps") }),
    b("control_if", { COND: b("op_gt", { A: param("steps"), B: 0 }),
      DO: answer("walk", { x: b("motion_x"), edge: b("op_ge", { A: b("motion_x"), B: 240 }) }) }),
    b("looks_say", { TEXT: "走到末尾，漏答了。" }));
  const p = game([
    at(28, 24, def),
    at(28, 345, stack(b("event_onstage"), b("motion_setx", { X: 0 }), walk(3), b("motion_changex", { DX: 4 }),
      b("looks_say", { TEXT: b("op_join", { A: "x = ", B: b("motion_x") }) }))),
    at(355, 345, stack(b("event_click"), walk(0))),
  ]);
  p.sprites[1].x = 170;
  return parseProject(writeProject(p));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) writeFileSync(process.argv[2], writeProject(returns()));
