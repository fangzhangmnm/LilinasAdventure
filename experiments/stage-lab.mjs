// 莉莉娜 · 五秒追击。构建后运行 node experiments/stage-lab.mjs tmp/stage 即得作品和离线试玩页。
// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import "../own-files.js";
import { newProject } from "../src/starter.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { singleFile } from "../src/single-file.ts";
import { b, get, key, set, stack, when } from "./actor-ref/work.mjs";

const at = (x, y, top) => Object.assign(top, { x, y });
const flag = (...body) => stack(b("event_onstage"), ...body);
const loop = (...body) => b("control_forever", { DO: stack(...body) }, { PACE: "frame" });
const stop = (WHO) => b("control_stopscripts", {}, { WHO });
const imports = (...cells) => at(42, 40, b("data_importboard", {}, {}, { extraState: { cells } }));
const change = (id) => b("data_changecell", { CELL: get(id), VALUE: 1 });
export function chase() {
  const p = newProject(), [girl, hammer, scene] = p.sprites;
  p.variables = Object.entries({ time: "秒", jumps: "起跳", aim: "瞄准 x", timeout: "到时提示" })
    .map(([id, name]) => ({ id, name, spriteId: null, value: 0, shown: id !== "timeout" }));
  girl.scripts.blocks = [
    imports("jumps"),
    at(42, 305, stack(b("event_click"), change("jumps"), b("motion_changey", { DY: 48 }),
      b("control_wait", { SECS: 0.45 }), b("motion_changey", { DY: -48 }))),
    at(42, 605, key("f", b("motion_goto", { X: 3400, Y: 2200 }))),
    at(42, 755, key("r", b("motion_gototarget", {}, { TARGET: "_random_" }),
      when(b("sensing_touching", {}, { TARGET: "_edge_" }), b("looks_sayfor", { TEXT: "擦边了！", SECS: 1 })))),
  ];
  scene.scripts.blocks = [
    imports("time", "aim", "jumps", "timeout"),
    at(42, 410, flag(set("jumps", 0), set("timeout", 0), set("aim", 0),
      loop(set("time", b("control_stopwatch", { RESET: b("sensing_key", {}, { KEY: "space" }) })),
        when(b("sensing_mousedown"), set("aim", b("sensing_mousex")))))),
    at(42, 1050, key("s", stop("tree"))),
  ];
  hammer.scripts.blocks = [
    imports("time", "timeout"),
    at(42, 340, flag(loop(
      when(b("op_ge", { A: get("time"), B: 5 }), change("timeout"), b("looks_say", { TEXT: "时间到！" }), stop("self")),
      when(b("op_gt", { A: b("motion_distance", {}, { TARGET: girl.id }), B: 95 }),
        b("motion_pointtowards", {}, { TARGET: girl.id }), b("motion_move", { STEPS: 1 }))))),
    at(42, 950, key("t", b("looks_sayfor", { TEXT: get("time"), SECS: 1 }))),
  ];
  return parseProject(writeProject(p), null);
}

/** The editor and a real project, in their own local slot. Nothing on the website enables the trial. */
export async function trialPage(p = chase()) {
  const entry = "./index.html", read = (name) => readFile(new URL("../" + name, import.meta.url));
  const source = (await read(entry)).toString();
  const program = source.match(/src="(\.\/dist\/lilinas-adventure-.*?\.mjs)"/)[1];
  const files = new Map();
  for (const name of [...globalThis.LILINA_FILES, program]) {
    const type = ({ svg: "image/svg+xml", png: "image/png", css: "text/css", html: "text/html", cur: "image/x-icon", webmanifest: "application/manifest+json" })[name.split(".").pop()] ?? "text/plain";
    files.set(name, new Blob([await read(name)], { type }));
  }
  const css = `
#trial-keys { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px; margin-top:6px; }
#trial-keys button { display:flex; align-items:center; justify-content:space-between; gap:4px; min-height:34px; padding:4px 8px; border-radius:9px; color:#253b54; font-size:13px; text-align:left; font-weight:600; border:1px solid #c8d4e2; background:#f4f7fa; }
#trial-keys button:active { background:#dbe8fd; }
#trial-keys kbd { padding:2px 5px; border:1px solid #ccd5de; color:#52667a; background:white; border-radius:4px; font:12px system-ui; }
@container (max-width:400px) { #trial-keys kbd { display:none; } }
body.play #trial-keys { display:none; }`;
  files.set("./styles.css", new Blob([files.get("./styles.css"), css], { type: "text/css" }));
  return singleFile({ title: "莉莉娜 · 五秒追击 · 摆放与试玩", about: "GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）",
    files, entry, data: { id: "stage-trial", json: writeProject(p) } });
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const stem = process.argv[2] ?? "tmp/stage", p = chase();
  await writeFile(stem + ".json", writeProject(p));
  await writeFile(stem + ".html", await trialPage(p));
}
