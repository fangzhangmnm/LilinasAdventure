// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// Build with node tools/learning-example.mjs after scripts/build.sh. The example is a normal, editable project.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { newProject } from "../src/starter.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { singleFile } from "../src/single-file.ts";
import { APP_NS } from "../src/ids.ts";
import "../own-files.js";

export function example() {
  const p = newProject(), [girl, hammer] = p.sprites;
  girl.y = -35; hammer.y = 53;
  const vars = new Map();
  function board(sprite, title, x, y, values, shared = false) {
    const cells = [];
    for (const [name, value] of Object.entries(values)) {
      const id = crypto.randomUUID();
      vars.set(name, id);
      cells.push(id);
      p.variables.push({ id, name, value, shown: ["误差²", "验签"].includes(name), spriteId: shared ? null : sprite.id });
    }
    return { type: shared ? "data_importboard" : "data_board", fields: { TITLE: title }, x, y, extraState: { cells } };
  }
  const block = (type, inputs = {}, fields = {}) => ({ type, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([name, v]) =>
    [name, typeof v === "number" ? { shadow: { type: "la_number", fields: { NUM: v } } } :
      typeof v === "string" ? { shadow: { type: "la_text", fields: { TEXT: v } } } : { block: v }])) });
  const stack = (...nodes) => nodes.reduceRight((next, n) => ({ ...n, next: { block: next } }));
  const script = (x, y, ...nodes) => ({ ...stack(block("event_onstage"), ...nodes), x, y });
  const get = name => block("data_get", {}, { VAR: { id: vars.get(name) } });
  const set = (name, VALUE) => block("data_setcell", { CELL: get(name), VALUE });
  /** Its one output goes by `id`; what comes after it reads that. */
  const gives = (id, name, node) => ({ ...node, extraState: { outs: { [name]: id } } }), out = index => ({ type: "op_index", extraState: { index } });
  const weight = name => block("op_weight", { CELL: get(name) });
  const mul = (A, B) => block("op_multiply", { A, B });
  const hidden = () => block("op_curve", { x: mul(weight("w"), get("输入")) }, { FN: "tanh" });
  const loss = A => block("op_squareloss", { A, B: get("目标") });
  const target = board(girl, "按住舞台左右移动", 390, 520, { "目标": 0.55 }, true);
  const parameters = board(girl, "两层网络", 32, 520, { "输入": 1, w: -0.35, v: 1, "隐藏层": 0, "预测": 0, "误差²": 0, "学习率": 0.035 });
  girl.scripts.blocks = [target, parameters, script(32, 24, block("control_forever", { EVERY: 1, DO: stack(
    block("control_if", { COND: block("sensing_mousedown"), DO: set("目标", block("op_divide", { A: block("sensing_mousex"), B: 260 })) }),
    gives("loss", "loss", block("ml_train", { LOSS: loss(mul(weight("v"), hidden())), RATE: get("学习率") })),
    set("隐藏层", hidden()), set("预测", mul(get("v"), get("隐藏层"))), set("误差²", loss(get("预测"))),
    block("motion_setx", { X: mul(205, get("预测")) })
  ) }, { PACE: "frame" }))];
  const keys = board(hammer, "签名和验签", 32, 625, { "消息": "莉莉娜", "摘要": "", "系统摘要": "", "一致": false, "公钥": "", "签名": "", "验签": false });
  hammer.scripts.blocks = [{ ...structuredClone(target), x: 485, y: 625 }, keys, script(32, 24, block("control_forever", { EVERY: 1, DO: block("motion_setx", { X: mul(205, get("目标")) }) }, { PACE: "frame" })),
    script(32, 210, set("摘要", block("op_sha256", { A: get("消息") })),
      gives("digest", "digest", block("crypto_hash", { A: get("消息") }, { FN: "SHA-256" })), set("系统摘要", out("digest")),
      set("一致", block("op_equals", { A: get("摘要"), B: get("系统摘要") })),
      gives("key", "publicKey", block("crypto_key", {}, { FN: "RSA-PSS" })), set("公钥", out("key")),
      gives("signature", "signature", block("crypto_sign", { A: get("消息"), KEY: out("key") })), set("签名", out("signature")),
      gives("valid", "valid", block("crypto_verify", { A: get("消息"), SIGNATURE: out("signature"), KEY: out("key") })), set("验签", out("valid"))),
    { ...block("op_sha256state", { A: get("消息"), GROUP: 1, ROUND: 1 }), x: 460, y: 805 }];
  return parseProject(writeProject(p));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = new Map(), html = await readFile("index.html", "utf8"), app = html.match(/src="(\.\/dist\/lilinas-adventure-[^"]+\.mjs)"/)[1];
  const types = { html: "text/html", svg: "image/svg+xml", png: "image/png", css: "text/css", js: "text/javascript", mjs: "text/javascript", webmanifest: "application/manifest+json" };
  for (const file of [...globalThis.LILINA_FILES, app]) {
    let bytes = await readFile(file);
    // A separate namespace keeps this offline example apart from other copies of the editor.
    if (file === app) {
      const source = bytes.toString().replaceAll(APP_NS, APP_NS + "-learning");
      const slot = (await import("../src/version.ts")).APP_VERSION;
      bytes = `const demoSlot = "${APP_NS}-learning:project:${slot}";
try { if (localStorage.getItem(demoSlot) === null) localStorage.setItem(demoSlot, document.getElementById("example").textContent); } catch {}
` + source;
    }
    files.set(file, new Blob([bytes], { type: types[file.split(".").pop()] ?? "text/plain" }));
  }
  const json = writeProject(example());
  const page = await singleFile({ title: "莉莉娜 · 追锤子学位置", about: "GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）", files, entry: "./index.html", data: { id: "example", json } });
  await mkdir("tmp", { recursive: true });
  await writeFile("tmp/追锤子学位置.html", page);
  await writeFile("tmp/追锤子学位置.json", json);
}
