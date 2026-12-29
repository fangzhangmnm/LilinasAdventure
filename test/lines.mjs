// Blocks side by side, on the real page with a mouse: npm run build first, then npm run lines. Pictures go to tmp/.
// created 2026-12-26 by Claude Code
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { serve } from "./server.mjs";
import { newProject } from "../src/starter.ts";
import { writeProject } from "../src/project.ts";

const { chromium } = createRequire(new URL("../../20260524 WeebPaint/package.json", import.meta.url.replace(/\.claude\/worktrees\/[^/]+\//, "")))("playwright");
await mkdir(new URL("../tmp", import.meta.url), { recursive: true });
const server = await serve(), browser = await chromium.launch({ args: ["--mute-audio"] });

let made = 0;
const num = (v) => ({ shadow: { type: "la_number", id: `s${made++}`, fields: { NUM: v } } });
const b = (id, type, inputs = {}, fields = {}) => ({ type, id, fields, inputs });
const move = (id, n = -5) => b(id, "motion_changex", { DX: num(n) }), face = (id) => b(id, "motion_point", { DIRECTION: num(-90) }), show = (id) => b(id, "looks_show"), stop = (id) => b(id, "control_stop", {}, { WHAT: "all" });
const loop = (id, lines) => b(id, "control_repeat", { TIMES: num(3), ...(lines ? { DO: { block: stack(lines) } } : {}) });
const key = (id, lines) => b(id, "control_if", { COND: { block: b(`${id}k`, "sensing_key", {}, { KEY: "a" }) }, ...(lines ? { DO: { block: stack(lines) } } : {}) });
/** What is in a mouth, to the right of its head. */
const beside = (lines) => { const top = stack(lines); top.extraState = { sameLine: true }; return { block: top }; };
const cond = (id) => ({ block: b(`${id}k`, "sensing_key", {}, { KEY: "a" }) });
const either = (id, yes, no) => b(id, "control_ifelse", { COND: cond(id), ...(yes ? { DO: yes } : {}), ...(no ? { ELSE: no } : {}) });
/** Each inner list is one line. */
function stack(lines) {
  const all = lines.flatMap((l) => l.map((q, i) => { if (i) q.extraState = { sameLine: true }; return q; }));
  for (let i = all.length - 2; i >= 0; i--) all[i].next = { block: all[i + 1] };
  return all[0];
}

try {
  const page = await browser.newPage({ locale: "zh-CN", viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/flyoutinflater/.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.stack));
  await page.goto(server.url);
  await page.waitForSelector("#app:not([inert])");
  await page.waitForTimeout(400);

  const saved = () => page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.endsWith(":project"))?.[1] ?? "null"));
  /** The scripts as lines of ids: what is saved. a[b] = b under the head of a, a(b) = to the right of it. */
  const text = async () => { await page.waitForTimeout(900); return (await saved()).sprites[0].scripts.blocks.map(words).join(" || "); };
  const is = async (want) => { const set = (t) => t.split(" || ").sort(); assert.deepEqual(set(await text()), set(want)); }; // which stack comes first says nothing
  function words(top) {
    let s = "";
    const mouth = (q) => (q?.block ? (q.block.extraState?.sameLine ? `(${words(q.block)})` : `[${words(q.block)}]`) : "");
    for (let q = top; q; q = q.next?.block) s += (q === top ? "" : q.extraState?.sameLine ? " " : " / ") + q.id + mouth(q.inputs?.DO) + (q.inputs?.ELSE ? ":" + mouth(q.inputs.ELSE) : "");
    return s;
  }
  const load = async (...tops) => {
    const p = newProject();
    p.sprites[0].scripts.blocks = tops.map(([x, y, lines]) => ({ ...stack(lines), x, y }));
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator("#open").click()]);
    await chooser.setFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(writeProject(p)) });
    await page.waitForTimeout(500);
    if (await page.locator("dialog[open] .btn").count()) await page.locator("dialog[open] .btn", { hasText: "直接换掉" }).click();
    await page.waitForTimeout(600);
  };
  const box = (id) => page.evaluate((q) => {
    const r = document.querySelector(`.blocklySvg > .blocklyWorkspace [data-id="${CSS.escape(q)}"] > .blocklyPath`).getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  }, id);
  /** Drags block `id` so that its corner lands on `to`; `look` while it is still held. */
  const drag = async (id, to, look, keys) => {
    const r = await box(id), from = { x: r.left + 6, y: r.top + 14 };
    if (keys) await page.keyboard.down(keys);
    await page.mouse.move(from.x, from.y); await page.mouse.down();
    await page.mouse.move(to.x + 6, to.y + 14, { steps: 12 });
    if (look) { await page.waitForTimeout(60); await look(); }
    await page.mouse.up();
    if (keys) await page.keyboard.up(keys);
    await page.waitForTimeout(300);
  };
  const near = (a, z, what, by = 2.5) => assert.ok(Math.abs(a - z) <= by, `${what}: ${a} is not ${z}`);
  const undo = async () => { await page.keyboard.press("Control+z"); await page.waitForTimeout(300); };

  for (const look of ["plain", "bars"]) { // without and with the bar that closes a loop
  const plain = look === "plain", shot = (n) => page.screenshot({ path: decodeURIComponent(new URL(`../tmp/lines-${look}-${n}.png`, import.meta.url).pathname) });
  await page.locator("#view").click(); await page.locator(`.pick[data-key="blocks"] [data-value="${plain ? "python" : "scratch"}"]`).click(); await page.locator(".view-window .close").click(); await page.waitForTimeout(300);

  // ---- laid out from a file ----
  await load(
    [40, 40, [[b("hat", "event_flag"), show("h2")],
      [move("a"), face("a2")], [b("i", "control_if", { COND: cond("i"), DO: beside([[move("i1"), face("i2"), show("i3")]]) })],
      [move("d"), face("e")], [loop("l", [[key("m", [[show("m1"), show("m2")]])], [b("p", "control_repeat", { TIMES: num(3), DO: beside([[move("p1"), show("p2")]]) })], [show("m3")]])],
      [show("z"), stop("x")]]],
    [640, 40, [[either("f1", beside([[move("f2"), face("f3")]]), beside([[face("f4")]]))], [either("g1", { block: stack([[move("g2")]]) }, beside([[face("g3"), show("g4")]]))],
      [either("h1", beside([[show("h3")]]), { block: stack([[face("h5"), show("h6")]]) })], [either("j1", { block: stack([[move("j2")]]) }, { block: stack([[move("j3")]]) })], [either("k1")]]],
  );
  await shot("mixed");
  {
    const ids = ["a", "a2", "i", "i1", "i2", "i3", "d", "l", "p", "p1", "p2", "m", "m3", "z", "f1", "f2", "f4", "g1", "g3", "h1", "h3", "h5"];
    const at = Object.fromEntries(await Promise.all(ids.map(async (q) => [q, await box(q)])));
    near(at.a2.left, at.a.right, "side by side"); near(at.a2.top, at.a.top, "level"); near(at.i1.top, at.i.top + 8, "level", 4); near(at.i3.top, at.i1.top, "level"); near(at.i3.left, at.i2.right, "side by side");
    for (const [head, last] of [[at.i, at.i3], [at.p, at.p2]]) {
      assert.ok(head.top < last.top - 5, "its colour goes over what it holds");
      if (plain) { near(head.right, last.right, "and not round it"); near(head.bottom, last.bottom, "and not under it", 9); } // 9: the tab
      else assert.ok(head.right > last.right && head.bottom > last.bottom, "and round it");
    }
    assert.ok(at.i.top >= at.a.bottom - 9 && at.d.top >= at.i.bottom - 9 && at.p.top >= at.m.bottom - 9 && at.m3.top >= at.p.bottom - 9 && at.z.top >= at.l.bottom - 9, "the next line is under it");
    assert.ok(at.f4.top >= at.f2.bottom && at.f1.bottom > at.f4.bottom - 9 && at.g3.right < at.g1.right);
    assert.ok(at.h1.right > at.h3.right - 1 && at.h5.top > at.h3.bottom && at.h5.left < at.h3.left);
  }
  // a tall one (a typeset fraction), on the left and on the right: the others are as tall, no holes
  const half = (x, y) => ({ block: b(`v${made++}`, "op_divide", { A: x, B: y }) }), tall = () => half(half(num(1), num(2)), num(3));
  await load([40, 40, [[b("t", "motion_changex", { DX: tall() }), show("u"), stop("w")]]], [40, 300, [[b("i", "control_if", { COND: cond("i"), DO: beside([[show("i1"), b("i2", "motion_changex", { DX: tall() })]]) })], [show("z")]]]);
  await shot("tall");
  { const [t, u, w, i, i1, i2, z] = await Promise.all(["t", "u", "w", "i", "i1", "i2", "z"].map(box)); near(u.bottom, t.bottom, "filled", 9); near(w.bottom, t.bottom, "filled", 9); near(i1.bottom, i2.bottom, "filled"); assert.ok(t.bottom - t.top > 45 && i.bottom > i2.bottom - 1 && z.top >= i.bottom - 9); }

  // ---- by hand: one next to another ----
  await load([40, 40, [[move("a")], [show("z")]]], [40, 400, [[face("b")]]]);
  let a = await box("a");
  await drag("b", { x: a.right + 8, y: a.top + 6 }, () => shot("hold"));
  await is("a b / z");
  near((await box("b")).left, (await box("a")).right, "snapped to the right"); near((await box("b")).top, (await box("a")).top, "level");
  await undo(); await is("a / z || b");
  await page.locator("#redo").click(); await is("a b / z");
  await drag("b", { x: (await box("a")).left + 4, y: (await box("a")).bottom }); await is("a / b / z"); // under it instead: the rest goes along
  await undo(); await is("a b / z");
  await drag("b", { x: 1100, y: 600 }); await is("a || b / z");
  await undo(); await is("a b / z");

  // ---- to the right of a head: inside it, and the mouth is gone; taken out, it is back ----
  await load([40, 40, [[key("i")], [show("z")]]], [40, 400, [[move("a"), face("b")]]], [500, 400, [[show("c")]]]);
  const open = await box("i");
  await drag("a", { x: open.right + 6, y: open.top + 5 }, () => shot("hold-head"));
  await is("i(a b) / z || c"); await shot("head");
  { const [i, bb, z] = await Promise.all(["i", "b", "z"].map(box)); assert.ok(i.bottom - i.top < open.bottom - open.top && i.right > bb.right - 1 && i.bottom > bb.bottom - 9 && i.top < bb.top - 5 && z.top >= i.bottom - 9); }
  await drag("c", { x: (await box("b")).right + 6, y: (await box("b")).top + 4 }); await is("i(a b c) / z");
  await drag("a", { x: 1100, y: 600 }); await is("i / z || a b c");
  { const i = await box("i"); near(i.bottom - i.top, open.bottom - open.top, "the mouth is back"); }
  await undo(); await is("i(a b c) / z");
  // the first one taken out by itself, and put into the mouth of the next
  await drag("a", { x: 1100, y: 600 }, null, "Control"); await is("i(b c) / z || a");
  await undo(); await is("i(a b c) / z");
  // what is there is one line: nothing goes under it, and nothing with a mouth goes in
  await load([40, 40, [[key("i")]]], [40, 400, [[move("a")], [face("b"), show("c")]]], [260, 400, [[key("m")]]], [40, 560, [[show("z")]]]);
  { const i = await box("i"); await drag("m", { x: i.right + 6, y: i.top + 5 }); await is("i || a / b c || m || z"); await undo(); }
  { const i = await box("i"); await drag("a", { x: i.right + 6, y: i.top + 5 }); await is("i(a b c) || m || z"); } // a stack is laid out on the line
  { const p = await box("b"); await drag("z", { x: p.left + 4, y: p.bottom + 4 }); await is("i(a b c) || m || z"); await undo(); }
  { const p = await box("b"); await drag("m", { x: p.left + 4, y: p.top + 4 }); await is("i(a b c) || m || z"); await undo(); }
  { const p = await box("b"); await drag("z", { x: p.left + 4, y: p.top + 4 }); await is("i(a z b c) || m"); }
  await undo(); await undo(); await is("i || a / b c || m || z");
  // into the mouth the old way
  await load([40, 40, [[key("i")]]], [40, 400, [[move("a")]]]);
  { const i = await box("i"); await drag("a", { x: i.left + 12, y: i.top + 38 }); } await is("i[a]");
  // a head put to the left of a stack takes it in
  await load([500, 300, [[move("a"), face("b")]]], [40, 40, [[key("i")]]]);
  { const [i, s] = [await box("i"), await box("a")]; await drag("i", { x: s.left - (i.right - i.left) - 4, y: s.top + 4 }, () => shot("hold-left")); }
  await is("i(a b)"); await undo(); await is("a b || i");

  // ---- a head always starts a line ----
  await load([40, 40, [[move("a"), face("b"), show("c")], [show("z")]]], [40, 400, [[key("i")]]]);
  await drag("i", { x: (await box("b")).left + 5, y: (await box("b")).top + 5 }, () => shot("hold-middle")); await is("a b c / z || i"); await undo();
  await drag("i", { x: (await box("c")).right + 5, y: (await box("c")).top + 5 }); await is("a b c / z || i"); await undo();
  await drag("i", { x: (await box("a")).left + 3, y: (await box("a")).bottom }); await is("a b c / i / z");
  await undo(); await is("a b c / z || i");

  // ---- if / else: each by itself ----
  await load([40, 40, [[either("f")], [show("z")]]], [40, 400, [[move("a")]]], [400, 400, [[face("b")]]]);
  const whole = await box("f");
  await drag("b", { x: whole.left + 90, y: whole.bottom - 62 }, () => shot("hold-else")); await is("f:(b) / z || a");
  await drag("a", { x: (await box("f")).left + 162, y: (await box("f")).top + 4 }); await is("f(a):(b) / z"); await shot("either");
  await drag("b", { x: 1000, y: 700 }); await is("f(a) / z || b");

  // ---- the rest of the hand ----
  await load([40, 40, [[move("a"), face("b"), show("c")], [show("z")]]], [500, 400, [[move("q")]]]);
  await page.mouse.click((await box("a")).left + 6, (await box("a")).top + 14); await page.keyboard.press("Delete"); await is("b c / z || q"); // the second one starts the line
  await undo(); await is("a b c / z || q");
  await page.mouse.click((await box("b")).left + 6, (await box("b")).top + 14); await page.keyboard.press("Control+c"); await page.keyboard.press("Control+v"); await page.waitForTimeout(900);
  assert.equal((await saved()).sprites[0].scripts.blocks.filter((q) => q.extraState).length, 0, "a copy stands alone"); await undo();
  { const [q, s] = [await box("q"), await box("a")]; await drag("q", { x: s.left - (q.right - q.left) - 4, y: s.top + 5 }); } await is("q a b c / z");
  // ---- several at once, copies, and giving up ----
  const tap = async (id, mod) => { const p = await box(id); if (mod) await page.keyboard.down(mod); await page.mouse.click(p.left + 6, p.top + 14); if (mod) await page.keyboard.up(mod); };
  await load([40, 40, [[move("a"), face("b"), show("c")], [show("z"), stop("x")]]], [40, 400, [[key("i")]]]);
  await tap("a", "Shift"); await tap("b", "Shift"); await drag("a", { x: 1100, y: 600 }); await is("a b || c / z x || i"); // c starts the line now
  await undo(); await is("a b c / z x || i");
  await page.keyboard.press("Escape"); await tap("b", "Shift"); await tap("z", "Shift");
  await drag("b", { x: 1000, y: 650 }); await is("a c / x || b || i || z"); // two that hang by themselves, both at once
  await undo(); await is("a b c / z x || i");
  await page.keyboard.press("Escape"); await tap("b"); await page.keyboard.press("Control+c"); await page.keyboard.press("Control+v"); await page.waitForTimeout(900);
  { const s = (await saved()).sprites[0].scripts.blocks.map(words); assert.equal(s.length, 3); assert.ok(s.every((w) => !w.startsWith("!"))); const top = (await saved()).sprites[0].scripts.blocks; assert.ok(top.every((q) => !q.extraState), "a copy stands alone"); assert.equal(top.filter((q) => q.type === "motion_direction" || q.next?.block?.extraState?.sameLine).length >= 2, true, "what was to the right of it still is"); }
  await undo(); await is("a b c / z x || i");
  { // dropped on the card of another sprite: that one gets a copy, and here everything is as it was, though the second one had started the line
    const c = await page.locator(".card", { hasText: "锤子" }).boundingBox();
    await drag("a", { x: c.x + c.width / 2, y: c.y + c.height / 2 }, null, "Control"); await is("a b c / z x || i");
    await drag("b", { x: c.x + c.width / 2, y: c.y + c.height / 2 }); await is("a b c / z x || i");
    const there = (await saved()).sprites[1].scripts.blocks;
    assert.deepEqual(there.map((q) => [q.type, !!q.extraState, q.next?.block?.extraState?.sameLine]), [["motion_changex", false, undefined], ["motion_point", false, true]]);
  }
  await load([40, 40, [[move("a"), face("b"), show("c")], [show("z")]]], [500, 400, [[move("q")]]]);
  await drag("q", { x: (await box("a")).left - ((await box("q")).right - (await box("q")).left) - 4, y: (await box("a")).top + 5 }); await is("q a b c / z");
  await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(600);
  await is("q a b c / z"); near((await box("c")).top, (await box("a")).top, "still level");
  }
  assert.deepEqual(errors, []);
  console.log("lines ok");
} finally { await browser.close(); server.close(); }
