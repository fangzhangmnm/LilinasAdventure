// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// node experiments/outputs/conditional.mjs tmp/条件点名.json
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { onStage, copyParam, at, b, game, gap, get, param, stack, word } from "../hand-over/work.mjs";
import { piece, receive, spawn, tell } from "./commands.mjs";
import { parseProject, writeProject } from "../../src/project.ts";

export const hit = (...body) => receive("hit", [word("挨打"), gap("damage", "伤害", "number")], ...body);
export function attempt(condition, who, damage, miss, role) {
  const block = tell("hit", who, { damage });
  block.extraState.condition = condition;
  if (condition === "is") block.fields.TARGET = role;
  if (miss) { block.extraState.otherwise = true; block.inputs.ELSE = { block: miss }; }
  return block;
}
const say = (TEXT) => b("looks_say", { TEXT });
const report = (name) => say(b("op_join", { A: name, B: param("damage") }));
export function conditional() {
  const p = game([]), [maker, slime] = p.sprites, [green, wood] = slime.costumeIds;
  Object.assign(maker, { x: -72, y: -108 });
  Object.assign(slime, { name: "史莱姆", onStage: false, costumeIds: [green], costumeId: green });
  const box = { ...slime, id: "crate", name: "木箱", costumeIds: [wood], costumeId: wood, soundIds: [], scripts: { ...slime.scripts, blocks: [] } };
  p.sprites.splice(2, 0, box);
  const paint = (s, png) => Object.assign(p.costumes.find((c) => c.id === s.costumeId), { name: s.name, image: "data:image/png;base64," + png });
  paint(slime, "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAAn0lEQVR4nGNgGAxATNPrPwxTx7Cd0/7f/v+BcgNhhmW+2Ua6YcjewoZJNgjkChAGeQ0Zw8SJMhibQTA+NgzyPk5D0Q3DZxBRhsIMJMUwnAYiuw49jIgRxzCUJgbC0tf/7j4wJmQgTB2GgTDDYAZiDScchqO4EGYosusowRgGEnIlQdchGyhS0YQqQQYGm4EcjiABSjDWtEgJJqqgGBQAAA4qWsaKUrCeAAAAAElFTkSuQmCC");
  paint(box, "iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAAnklEQVR4nGNgoAUQ0/T6Tw2MYuDuu29R8Ls5rv//32nFi5HVYzUQRod0LAUbSAgj68FqIMggEK621CMKI+vBMBBkI0gRzDt7kozAfBANwzA+TA3MYJBenAYia0A2BJccQQPxGYrNMBCboAuxGYDNMKINxGYotnAdOAOJ8TLRBtIkUqiabKiWsKme9WhaOIAwsldxYWT1GAZStYClJgAAY932xiq2Ew4AAAAASUVORK5CYII=");
  p.variables = [{ id: "serial", name: "编号", value: "", spriteId: slime.id, shown: false }];
  const make = (s, id, x, name) => {
    const block = spawn(s.id, id, x);
    block.inputs.Y.shadow.fields.NUM = s === box ? -36 : 36;
    if (name) block.inputs.GIVE_serial = { shadow: b("la_birthvalue", {}, { TEXT: name }) };
    return block;
  };
  maker.scripts.blocks = [at(30, 32, stack(b("event_onstage"),
    make(slime, "seven", -160, "七号"), make(slime, "eight", -8, "八号"), make(box, "box", 144),
    b("control_waitframes", { FRAMES: 1 }),
    attempt("is", piece("eight"), "10", undefined, slime.id),
    attempt("is", piece("box"), "10", say("木箱不是史莱姆"), slime.id),
    attempt("try", piece("box"), "10", say("没接到"))))];
  slime.scripts.blocks = [
    at(30, 32, hit(report(b("op_join", { A: get("serial"), B: "  −" })), b("motion_changey", { DY: param("damage") }))),
    at(30, 226, stack(onStage({ serial: "编号" }), copyParam("serial"), say(get("serial")))),
    at(30, 380, b("data_board", {}, { TITLE: "" }, { cells: ["serial"] }))];
  box.scripts.blocks = [at(30, 32, hit(report("木箱  −"), b("motion_changey", { DY: param("damage") })))];
  return p;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const text = writeProject(conditional());
  parseProject(text);
  writeFileSync(process.argv[2], text);
}
