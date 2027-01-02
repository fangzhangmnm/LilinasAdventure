// Writes two-rays.json, a work to open in the editor: A casts a ray, B comes nearer, A casts another one and reads both. Each of the two keeps what it found: 102, then 77, and 102 again.
// node experiments/outputs/make.mjs. created 2026-12-31 by Claude Code
import { writeFile } from "node:fs/promises";
import { crc32, deflateSync } from "node:zlib";
import { parseProject, writeProject } from "../../src/project.ts";
import { newProject } from "../../src/starter.ts";

/** 32 × 32 pixels of one colour; 3 units each make it 96 wide. */
function square(r, g, b) {
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(32, 0); head.writeUInt32BE(32, 4); head.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.from([0, ...Array.from({ length: 32 }, () => [r, g, b]).flat()]);
  return `data:image/png;base64,${Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.concat(Array(32).fill(row)))), chunk("IEND", Buffer.alloc(0))]).toString("base64")}`;
}
const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), text = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } });
const stack = (...bs) => { for (let i = bs.length - 2; i >= 0; i--) bs[i].next = { block: bs[i + 1] }; return bs[0]; };
let ids = 0;
const block = (type, inputs = {}, fields = {}, extraState) => ({ type, id: `w${ids++}`, fields, inputs, ...(extraState ? { extraState } : {}) });
const ray = (name) => block("sensing_raycast", { DIRECTION: num(90), LENGTH: num(200) }, { TARGET: "any", THEIRS: "any" }, { outs: Object.fromEntries(["hit", "distance", "x", "y", "actor"].map((q) => [q, `${name}-${q}`])) });
const out = (id, shadow = text("")) => ({ ...shadow, block: block("op_index", {}, {}, { index: id }) });
const set = (id, value) => block("data_setcell", { CELL: { block: block("data_get", {}, { VAR: { id } }) }, VALUE: value }), say = (value) => block("looks_say", { TEXT: value }), wait = (s) => block("control_wait", { SECS: num(s) });

const p = newProject(), [a, b] = p.sprites.filter((s) => s.kind === "sprite"), others = p.sprites.filter((s) => s.kind !== "sprite");
const costume = (id, name, ...rgb) => ({ id, name, image: square(...rgb), pixelated: true, unitsPerPixel: 3, shapes: [] });
const variables = [["one", "第一发 x"], ["two", "第二发 x"], ["again", "再读第一发 x"]].map(([id, name]) => ({ id, name, value: 0, shown: true, spriteId: null }));
const at = (s, id, name, x, blocks) => ({ ...s, id, name, x, y: 0, direction: 90, size: 100, rotationStyle: "none", costumeIds: [`${id}-square`], costumeId: `${id}-square`, soundIds: [], scripts: { languageVersion: 0, blocks } });
const A = at(a, "A", "A", 0, [
  { ...block("data_importboard", {}, { TITLE: "" }, { cells: variables.map((v) => v.id) }), x: 40, y: 40 },
  { ...stack(block("event_onstage"), ray("first"), { ...block("control_if", { COND: out("first-hit", {}), DO: { block: say(out("first-distance")) } }) }, set("one", out("first-x")), wait(1), ray("second"), set("two", out("second-x")), set("again", out("first-x")), say(out("first-distance"))), x: 40, y: 270 },
]);
const B = at(b, "B", "B", 150, [{ ...stack(block("event_onstage"), block("motion_goto", { X: num(150), Y: num(0) }), wait(0.5), block("motion_goto", { X: num(125), Y: num(0) })), x: 40, y: 40 }]);
const used = new Set(others.map((s) => s.costumeId));
const all = { ...p, sounds: [], sprites: [A, B, ...others], costumes: [costume("A-square", "A", 76, 151, 255), costume("B-square", "B", 255, 140, 26), ...p.costumes.filter((c) => used.has(c.id))], variables };
const written = writeProject(all);
parseProject(written, null);
await writeFile(new URL("two-rays.json", import.meta.url), written);
