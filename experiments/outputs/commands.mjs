// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// node experiments/outputs/commands.mjs path.json
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { onStage, copyParam, at, b, call, define, game, gap, get, param, stack, word } from "../hand-over/work.mjs";
import { parseProject, writeProject } from "../../src/project.ts";

export const receive = (id, parts, ...body) => stack(b("procedures_receive", {}, {}, { id, parts }), ...body);
export const can = (procedure, WHO) => b("procedures_can", { WHO }, {}, { procedure });
export const tell = (procedure, WHO, args = {}) => b("procedures_tell", { WHO, ...Object.fromEntries(Object.entries(args).map(([k, v]) => ["ARG_" + k, v])) }, {}, { procedure });
export const piece = (index) => b("op_index", {}, {}, { index });
export const spawn = (TARGET, actor, X) => b("control_cloneabsolute", { X, Y: -72 }, { TARGET }, { outs: { actor } });
export const height = () => [word("设置高度"), gap("h", "高度", "number")];

export function commands() {
  const p = game([]), [maker, spike] = p.sprites;
  Object.assign(maker, { x: 0, y: -144, size: 70 });
  Object.assign(spike, { name: "地刺", onStage: false });
  const art = p.costumes.find((c) => c.id === spike.costumeId);
  Object.assign(art, { name: "地刺", pixelated: true, unitsPerPixel: 3,
    image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAAlklEQVR4nGNgIAIoK1r/B2Fi1BIFqGogyKD//7//j5l7hzqGUtVAmGEwA70SF1JmKMzAhU9/Um4gsuuQDSTbUGTXUWwguuvQDSTZUHTXUWQgNtfBDCTLUGyuI9tAXK7DZSBBQ3G5jiwD8bkOn4E4DQUJYjOILANhxROlGOHVi55UwWBDYQbeTdEEC4BoUjBMD9xAansZAMFWJZculSbdAAAAAElFTkSuQmCC" });
  p.variables = [{ id: "serial", name: "序号", spriteId: spike.id, value: 0, shown: false }];
  const born = (id, x, number) => {
    const block = spawn(spike.id, id, x);
    block.inputs.GIVE_serial = { shadow: b("la_birthvalue", {}, { TEXT: String(number) }) };
    return block;
  };
  maker.scripts.blocks = [at(36, 32, stack(b("event_onstage"),
    born("seven", -96, 7), born("eight", 96, 8),
    b("control_if", { COND: can("height", piece("eight")), DO: tell("height", piece("eight"), { h: "24" }) })))];
  spike.scripts.blocks = [
    at(36, 32, receive("height", height(), call("move", { y: param("h") }))),
    at(36, 184, define("move", [word("移到高度"), gap("y", "高度", "number")], b("motion_sety", { Y: param("y") }))),
    at(36, 336, stack(onStage({ serial: "序号" }), copyParam("serial"), b("looks_say", { TEXT: b("op_join", { A: get("serial"), B: b("op_join", { A: " 号 · y = ", B: b("motion_y") }) }) }))),
    at(36, 480, b("data_board", {}, { TITLE: "" }, { cells: ["serial"] })),
  ];
  return p;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const text = writeProject(commands());
  parseProject(text);
  writeFileSync(process.argv[2], text);
}
