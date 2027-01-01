// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// node experiments/outputs/declarations.mjs path.json
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { at, b, call, define, game, gap, param, stack, word } from "../hand-over/work.mjs";
import { parseProject, writeProject } from "../../src/project.ts";

export const answer = (id, values = {}) => ({ ...call(id, values), type: "procedures_return" });
export const implementation = (id, parts, outputs, ...body) => {
  const d = define(id, parts, ...body);
  if (outputs.length) d.extraState.outputs = outputs;
  return d;
};
export const forward = () => implementation("forward", [word("向前"), gap("steps", "步数", "number")],
  [gap("after", "走后的位置", "number"), gap("edge", "碰到边界", "boolean")],
  b("motion_changex", { DX: param("steps") }),
  answer("forward", { after: b("motion_x"), edge: b("op_ge", { A: b("motion_x"), B: 240 }) }));
const advance = (on) => implementation("frame", [word("推进一帧")], [gap("exit", "是否退出本表", "boolean")],
  answer("frame", { exit: b("op_equals", { A: 1, B: on ? 1 : 0 }) }));
export function declarations() {
  const p = game([
    at(32, 28, forward()),
    at(32, 260, stack(b("event_onstage"), call("forward", { steps: "3" }))),
    at(32, 430, advance(true)),
    at(32, 600, define("height", [word("设置高度"), gap("height-y", "高度", "number")], b("motion_sety", { Y: param("height-y") }))),
  ]);
  p.sprites[1].scripts.blocks.push(at(32, 32, advance(false)));
  return p;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const text = writeProject(declarations());
  parseProject(text);
  writeFileSync(process.argv[2], text);
}
