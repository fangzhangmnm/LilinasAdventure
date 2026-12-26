// The real page in a headless browser, driven by hand-like drags and taps: build a script, run it, reload, save.
// npm run build first. Screenshots go to tmp/. Playwright is borrowed from the sibling WeebPaint. created 2026-12-25 by Claude Code
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { serve } from "./server.mjs";
import { doodleJump } from "./doodle-jump.mjs";
import { writeProject } from "../src/project.ts";

const { chromium } = createRequire(new URL("../../20260524 WeebPaint/package.json", import.meta.url))("playwright");
await mkdir(new URL("../tmp", import.meta.url), { recursive: true });
const server = await serve();
const browser = await chromium.launch({ args: ["--mute-audio"] });
const HARMLESS = /\[category\]\[flyoutinflater\]/; // Blockly looks for an inflater for the variables heading, then carries on

async function open(viewport, touch) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2, acceptDownloads: true,
    ...(touch ? { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1" } : {}) }); // how an iPad introduces itself
  const page = await context.newPage();
  await page.addInitScript(() => { // what the page plays, and when it ends by itself or is cut off
    const start = AudioBufferSourceNode.prototype.start;
    window.heard = [];
    AudioBufferSourceNode.prototype.start = function (...a) {
      const h = { seconds: this.buffer.duration, rate: this.playbackRate.value, state: this.context.state, ended: false };
      window.heard.push(h);
      this.addEventListener("ended", () => { h.ended = true; });
      return start.apply(this, a);
    };
  });
  const errors = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !HARMLESS.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForSelector(".blocklyFlyout .blocklyDraggable");
  await page.waitForSelector("#app:not([inert])");
  await page.waitForTimeout(400);
  const cdp = await context.newCDPSession(page);
  const at = (x, y) => [{ x, y, id: 1 }];
  const finger = {
    async drag(from, to) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(from.x, from.y) });
      for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12) }); await page.waitForTimeout(12); }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(250);
    },
    async press(p, ms = 40) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(p.x, p.y) });
      await page.waitForTimeout(ms);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(120);
    },
  };
  const mouse = {
    async drag(from, to) { await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x, to.y, { steps: 12 }); await page.mouse.up(); await page.waitForTimeout(250); },
    async press(p, ms = 40) { await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); await page.waitForTimeout(120); },
  };
  const hand = touch ? finger : mouse;
  /** A press with some length to it; Playwright's own tap() has none and Chromium does not always turn it into a click. */
  const tap = async (locator) => { const r = await locator.boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }, 60); };
  /** A spot on the coloured part of a block, near its top left corner. */
  const grip = (type, where) => page.evaluate(([t, w]) => {
    const path = document.querySelector(`${w} .${t} > .blocklyPath`);
    if (!path) return null;
    const r = path.getBoundingClientRect();
    return { x: r.x + 5, y: r.y + 14, left: r.x, top: r.y, right: r.right, bottom: r.bottom };
  }, [type, where]);
  const category = async (name) => { await page.locator(".blocklyToolboxCategory", { hasText: name }).click(); await page.waitForTimeout(700); };
  /** Drag a palette block so that its top left corner lands on `spot`. */
  const take = async (cat, type, spot) => {
    await category(cat);
    let g = await grip(type, ".blocklyFlyout");
    assert.ok(g, `palette block ${type}`);
    if (g.bottom > viewport.height) { // further down the palette
      await page.mouse.move(g.x + 60, viewport.height - 200);
      await page.mouse.wheel(0, g.bottom - viewport.height + 120);
      await page.waitForTimeout(300);
      g = await grip(type, ".blocklyFlyout");
    }
    await hand.drag(g, { x: spot.x + (g.x - g.left), y: spot.y + (g.y - g.top) });
  };
  const onCode = (type) => grip(type, ".blocklySvg > .blocklyWorkspace");
  const pos = (name) => page.locator(".card", { hasText: name }).locator("small").textContent().then((t) => t.match(/-?\d+/g).map(Number));
  const saved = () => page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.endsWith(":project"))?.[1] ?? "null"));
  const openText = async (body) => {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator("#open").click()]);
    await chooser.setFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(body) });
    await page.waitForTimeout(800);
  };
  return { context, page, errors, hand, tap, take, onCode, category, pos, saved, grip, openText };
}

try {
  // ---- hands on the page before the project is there: nothing happens, nothing breaks ----
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => { // the sounds take a while to read
      const decode = BaseAudioContext.prototype.decodeAudioData;
      BaseAudioContext.prototype.decodeAudioData = async function (...a) { await new Promise((r) => { window.goOn = r; setTimeout(r, 3000); }); return decode.apply(this, a); };
    });
    await page.goto(server.url);
    await page.waitForSelector(".blocklyFlyout .blocklyDraggable");
    await page.waitForFunction(() => window.goOn);
    for (const id of ["stage", "flag", "stop", "save"]) {
      const r = await page.locator(`#${id}`).boundingBox();
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 3 });
      await page.mouse.down(); await page.mouse.up();
    }
    await page.keyboard.press("ArrowLeft");
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    assert.deepEqual(errors, []);
    await page.waitForSelector("#app:not([inert])");
    await page.locator("#stage").hover();
    await page.locator("#flag").click();
    assert.deepEqual(errors, []);
    await page.close();
  }

  // ---- iPad mini on its side, with a finger ----
  {
    const u = await open({ width: 1133, height: 744 }, true);
    const { page, hand, tap, take, onCode, pos, saved } = u;
    assert.equal(await page.title(), "Lilina's Adventure");
    assert.deepEqual(await pos("莉莉娜"), [-80, 0]);

    // one block, tapped: she moves
    await take("运动", "motion_move", { x: 420, y: 200 });
    assert.ok(await onCode("motion_move"), "block landed on the workspace");
    assert.equal(await page.locator("#hint").textContent(), "");
    await hand.press(await onCode("motion_move"));
    assert.deepEqual(await pos("莉莉娜"), [-70, 0], "one tap = 10 steps");

    // a tap in the palette runs it too
    const turn = await u.grip("motion_move", ".blocklyFlyout");
    await hand.press(turn);
    assert.deepEqual(await pos("莉莉娜"), [-60, 0], "palette block runs");

    // the number, through the keypad
    const field = await page.locator(".blocklySvg > .blocklyWorkspace .blocklyDraggable .blocklyDraggable").first().boundingBox();
    await hand.press({ x: field.x + field.width / 2, y: field.y + field.height / 2 });
    await page.waitForSelector("dialog .numpad");
    await page.screenshot({ path: "tmp/keypad.png" });
    for (const k of ["2", "5"]) await tap(page.locator(".numpad .btn", { hasText: k }));
    await tap(page.locator("dialog .btn.main"));
    await page.waitForTimeout(200);
    await hand.press(await onCode("motion_move"));
    assert.deepEqual(await pos("莉莉娜"), [-35, 0], "25 steps after editing the number");

    // and as a fraction, which stays as it was typed
    await hand.press({ x: field.x + field.width / 2, y: field.y + field.height / 2 });
    await page.waitForSelector("dialog .numpad");
    for (const k of ["5", "0", "/", "1", "0"]) await tap(page.locator(".numpad .btn").filter({ hasText: new RegExp(`^${k}$`) }));
    assert.equal(await page.locator("dialog input").inputValue(), "50/10");
    await page.screenshot({ path: "tmp/keypad.png" });
    await tap(page.locator("dialog .btn.main"));
    await page.waitForTimeout(900);
    assert.equal((await saved()).sprites[0].scripts.blocks[0].inputs.STEPS.shadow.fields.NUM, "50/10");
    await hand.press(await onCode("motion_move"));
    assert.deepEqual(await pos("莉莉娜"), [-30, 0], "50/10 = 5 steps");
    await hand.press({ x: field.x + field.width / 2, y: field.y + field.height / 2 });
    await page.waitForSelector("dialog .numpad");
    for (const k of ["2", "5"]) await tap(page.locator(".numpad .btn", { hasText: k }));
    await tap(page.locator("dialog .btn.main"));
    await page.waitForTimeout(200);

    // flag + forever: snap together, run, glow, stop
    let m = await onCode("motion_move");
    await take("控制", "control_repeat", { x: 420, y: 330 });
    m = await onCode("control_repeat");
    assert.ok(m, "loop on the workspace");
    const move = await onCode("motion_move");
    await hand.drag(move, { x: m.left + 12 + (move.x - move.left), y: m.top + 34 + (move.y - move.top) });
    await take("事件", "event_flag", { x: m.left, y: m.top - 40 });
    await page.waitForTimeout(700);
    let p = await saved();
    let tree = p.sprites[0].scripts.blocks;
    assert.equal(tree.length, 1, "everything is one stack");
    assert.equal(tree[0].type, "event_flag");
    assert.equal(tree[0].next.block.type, "control_repeat");
    assert.equal(tree[0].next.block.inputs.DO.block.type, "motion_move");
    await tap(page.locator("#flag"));
    await page.waitForTimeout(150);
    assert.ok(await page.locator(".la-running").count(), "running stack is lit");
    await page.screenshot({ path: "tmp/running.png" });
    await page.waitForTimeout(700);
    assert.equal(await page.locator(".la-running").count(), 0);
    assert.deepEqual(await pos("莉莉娜"), [220, 0], "10 x 25 more");

    // drag her by hand; switch to the hammer and back
    const s = await page.locator("#stage").boundingBox();
    const at = (x, y) => ({ x: s.x + (x / 480 + 0.5) * s.width, y: s.y + (0.5 - y / 360) * s.height });
    await hand.drag(at(220, 0), at(-100, -60));
    await page.waitForTimeout(700); // right after a quick drag Chromium swallows a tap as part of the fling
    const [hx, hy] = await pos("莉莉娜");
    assert.ok(Math.abs(hx + 100) <= 2 && Math.abs(hy + 60) <= 2, `dragged to ${hx} ${hy}`);
    await tap(page.locator(".card", { hasText: "锤子" }));
    await page.waitForTimeout(300);
    assert.equal(await onCode("motion_move"), null, "the hammer has its own scripts");
    await take("外观", "looks_nextcostume", { x: 420, y: 200 });
    await take("事件", "event_click", { x: 420, y: 162 });
    await hand.press(at(110, 10));
    await page.waitForTimeout(700);
    p = await saved();
    assert.equal(p.sprites[1].scripts.blocks.length, 1);
    assert.notEqual(p.sprites[1].costumeId, p.sprites[1].costumeIds[0], "tapping the hammer swung it");
    await tap(page.locator(".card", { hasText: "莉莉娜" }));
    await page.waitForTimeout(300);
    assert.ok(await onCode("motion_move"), "her scripts are back");

    // enlarged stage with on-screen keys
    await tap(page.locator("#big"));
    await page.waitForTimeout(200);
    await page.screenshot({ path: "tmp/play.png" });
    await tap(page.locator("#big"));

    // all of it is still there after a reload
    const before = await saved();
    await page.reload();
    await page.waitForSelector(".blocklySvg > .blocklyWorkspace .blocklyDraggable");
    await page.waitForTimeout(500);
    assert.deepEqual(await pos("莉莉娜"), [hx, hy]);
    assert.deepEqual((await saved()).sprites, before.sprites);
    await page.screenshot({ path: "tmp/ipad.png" });
    assert.deepEqual(u.errors, []);
    await u.context.close();
  }

  // ---- PC, mouse and keyboard ----
  {
    const u = await open({ width: 1440, height: 860 }, false);
    const { page, hand, take, onCode, pos, saved, openText } = u;
    // when left key pressed: point left, move
    await take("事件", "event_key", { x: 520, y: 200 });
    const key = await onCode("event_key");
    const menu = await page.locator(".blocklySvg > .blocklyWorkspace .blocklyDropdownText, .blocklySvg > .blocklyWorkspace .blocklyDropdownField").first().boundingBox();
    await hand.press({ x: menu.x + menu.width / 2, y: menu.y + menu.height / 2 });
    await page.locator(".blocklyMenuItem", { hasText: "←" }).click();
    await take("运动", "motion_changex", { x: key.left, y: key.bottom - 5 });
    await page.keyboard.down("ArrowLeft");
    await page.waitForTimeout(60);
    await page.keyboard.up("ArrowLeft");
    await page.waitForTimeout(100);
    assert.deepEqual(await pos("莉莉娜"), [-70, 0], "left key ran the script once");
    await page.keyboard.down("ArrowLeft");
    await page.waitForTimeout(900);
    await page.keyboard.up("ArrowLeft");
    assert.ok((await pos("莉莉娜"))[0] > 0, "a held key repeats");

    // a variable, shared by both sprites, that cannot be deleted from under the other one
    await u.category("变量");
    await page.locator(".blocklyFlyoutButton").click();
    await page.keyboard.type("分数");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    await take("变量", "data_change", { x: 520, y: 420 });
    await hand.press(await onCode("data_change"));
    await page.waitForTimeout(700);
    assert.equal((await saved()).variables[0].value, 1);
    await page.locator(".card", { hasText: "锤子" }).click();
    await take("变量", "data_set", { x: 520, y: 300 });
    const v = await onCode("data_set");
    const vf = await page.locator(".blocklySvg > .blocklyWorkspace .blocklyDropdownField, .blocklySvg > .blocklyWorkspace .blocklyDropdownText").first().boundingBox();
    assert.ok(v && vf);
    await hand.press({ x: vf.x + vf.width / 2, y: vf.y + vf.height / 2 });
    await page.locator(".blocklyMenuItem", { hasText: "删除变量" }).click();
    await page.waitForTimeout(600);
    if (await page.locator("dialog[open]").count()) { await page.locator("dialog .btn.main").click(); await page.waitForTimeout(600); }
    assert.match(await page.locator("#toast").textContent(), /莉莉娜.*分数/);
    assert.equal((await saved()).variables.length, 1);
    assert.ok(await onCode("data_set"), "the block came back");
    await page.screenshot({ path: "tmp/pc.png" });

    // a file, out and in again
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#save").click()]);
    assert.match(download.suggestedFilename(), /^lilinas-adventure-\d{8}-\d{4}\.json$/);
    const text = await readFile(await download.path(), "utf8");
    await page.locator("#new").click();
    await page.locator("dialog .btn.danger").click();
    await page.waitForTimeout(800);
    assert.equal((await saved()).variables.length, 0);
    await openText(text);
    assert.deepEqual((await saved()).sprites, JSON.parse(text).sprites);
    await openText(text.replace('"formatVersion":"1.', '"formatVersion":"2.'));
    assert.match(await page.locator("dialog[open]").textContent(), /打不开/);
    await page.locator("dialog .btn").click();

    // a save that cannot be read is left alone
    const keyName = await page.evaluate(() => Object.keys(localStorage).find((k) => k.endsWith(":project")));
    await page.goto("about:blank");
    await page.goto(server.url);
    await page.evaluate((k) => localStorage.setItem(k, "{broken"), keyName);
    await page.evaluate(() => { window.onpagehide = null; });
    await page.reload();
    await page.waitForSelector("#bar-slot");
    await take("运动", "motion_move", { x: 520, y: 200 });
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), keyName), "{broken");
    assert.deepEqual(u.errors, []);
    await u.context.close();
  }
  // ---- sprites, pictures, own variables, frame rate, an old file, a clone explosion, a whole game ----
  {
    const u = await open({ width: 820, height: 1180 }, true);
    const { page, tap, take, onCode, hand, saved, openText } = u;
    const choosePictures = async (press, files) => { const [c] = await Promise.all([page.waitForEvent("filechooser"), press()]); await c.setFiles(files); await page.waitForTimeout(600); };
    const wide = Buffer.from(await page.evaluate(() => { // red on the left half, blue on the right
      const c = Object.assign(document.createElement("canvas"), { width: 1200, height: 600 }), g = c.getContext("2d");
      g.fillStyle = "#f00"; g.fillRect(0, 0, 600, 600); g.fillStyle = "#00f"; g.fillRect(600, 0, 600, 600);
      return c.toDataURL("image/png").split(",")[1];
    }), "base64");
    const leftmost = (png) => page.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); const g = Object.assign(document.createElement("canvas"), { width: i.width, height: i.height }).getContext("2d"); g.drawImage(i, 0, 0); return [i.width, i.height, ...g.getImageData(1, 1, 1, 1).data.slice(0, 3)]; }, png);

    await tap(page.locator(".card.add"));
    await page.waitForTimeout(150);
    await page.screenshot({ path: "tmp/add-sprite.png" });
    await tap(page.locator(".gallery .btn", { hasText: "平台" }));
    await page.waitForTimeout(700);
    let p = await saved();
    assert.deepEqual(p.sprites.map((s) => s.name), ["莉莉娜", "锤子", "平台"]);
    assert.equal(await page.locator(".card.on span").textContent(), "平台");

    await tap(page.locator(".card.add"));
    await choosePictures(() => tap(page.locator("dialog .btn.main")), [{ name: "旗子.png", mimeType: "image/png", buffer: wide }, { name: "坏的.png", mimeType: "image/png", buffer: Buffer.from("no") }]);
    assert.match(await page.locator("#toast").textContent(), /坏的.*没有加/);
    await page.waitForTimeout(600);
    p = await saved();
    const flag = () => saved().then((q) => q.costumes.find((c) => c.name === "旗子"));
    assert.equal(p.sprites[3].name, "旗子");
    assert.equal((await flag()).unitsPerPixel, 0.25);
    assert.deepEqual(await leftmost((await flag()).png), [480, 240, 255, 0, 0]);
    await tap(page.locator(".card.on"));
    await page.waitForTimeout(200);
    await tap(page.locator('dialog [title="左右翻过来"]'));
    await page.waitForTimeout(700);
    assert.deepEqual(await leftmost((await flag()).png), [480, 240, 0, 0, 255]);
    await tap(page.locator("dialog .costume .btn", { hasText: "1 格 =" }));
    await page.waitForSelector(".numpad");
    await tap(page.locator(".numpad .btn", { hasText: "1" }).first());
    await tap(page.locator("dialog.ask .btn.main"));
    await page.waitForTimeout(700);
    assert.equal((await flag()).unitsPerPixel, 1);
    await choosePictures(() => tap(page.locator("dialog .btn", { hasText: "加造型" })), [{ name: "二.png", mimeType: "image/png", buffer: wide }]);
    await page.locator("dialog .field").fill("大旗");
    await page.waitForTimeout(700);
    await page.screenshot({ path: "tmp/edit-sprite.png" });
    await tap(page.locator("dialog .sheet-row .btn.main"));
    await page.waitForTimeout(700);
    p = await saved();
    assert.equal(p.sprites[3].name, "大旗");
    assert.equal(p.sprites[3].costumeIds.length, 2);

    // a sprite without a picture; the first picture it gets is put on
    await tap(page.locator(".card.add"));
    await tap(page.locator(".gallery .btn", { hasText: "空角色" }));
    await page.waitForTimeout(700);
    assert.equal(await page.locator(".card.on span").textContent(), "空角色");
    assert.equal(await page.locator(".card.on img.blank").count(), 1);
    await page.screenshot({ path: "tmp/blank.png" });
    await tap(page.locator(".card.on"));
    await page.waitForTimeout(200);
    await page.screenshot({ path: "tmp/blank-sheet.png" });
    await choosePictures(() => tap(page.locator("dialog .btn", { hasText: "加造型" })), [{ name: "画.png", mimeType: "image/png", buffer: wide }]);
    assert.equal(await page.locator(".card.on img.blank").count(), 0);
    await tap(page.locator("dialog .btn.danger", { hasText: "删除角色" }));
    await page.waitForTimeout(150);
    await tap(page.locator("dialog .btn.danger", { hasText: "删除角色" }).last());
    await page.waitForTimeout(500);
    await tap(page.locator(".card", { hasText: "大旗" }));
    await page.waitForTimeout(400);

    // a variable of its own; the others do not see it, and it goes with the sprite
    await u.category("变量");
    await tap(page.locator(".blocklyFlyoutButton"));
    await page.keyboard.type("速度");
    await tap(page.locator("dialog .option").nth(1));
    await page.screenshot({ path: "tmp/variable.png" });
    await tap(page.locator("dialog .btn.main"));
    await page.waitForTimeout(700);
    assert.equal((await saved()).variables[0].spriteId, p.sprites[3].id);
    assert.ok(await u.grip("data_set", ".blocklyFlyout"));
    await tap(page.locator(".card", { hasText: "平台" }));
    await u.category("变量");
    assert.equal(await u.grip("data_set", ".blocklyFlyout"), null, "another sprite does not see it");
    await tap(page.locator(".card", { hasText: "大旗" }));
    await page.waitForTimeout(400);
    await tap(page.locator(".card", { hasText: "大旗" }));
    await tap(page.locator("dialog .btn.danger", { hasText: "删除角色" }));
    await page.waitForTimeout(150);
    await tap(page.locator("dialog .btn.danger", { hasText: "删除角色" }).last());
    await page.waitForTimeout(800);
    p = await saved();
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.deepEqual([p.sprites.length, p.variables.length, p.costumes.some((c) => c.name === "二")], [3, 0, false]);

    // the frame rate is in the project
    await tap(page.locator("#fps"));
    await tap(page.locator("dialog .btn", { hasText: "60" }));
    await page.waitForTimeout(700);
    assert.equal((await saved()).framesPerSecond, 60);
    assert.equal(await page.locator("#fps").textContent(), "60 帧");

    // a message with a name of its own, sent from one sprite to another
    await tap(page.locator(".card", { hasText: "锤子" }));
    await take("事件", "event_received", { x: 420, y: 500 });
    const heard = await onCode("event_received");
    const pick = async (index, text) => { const r = await page.locator(".blocklySvg > .blocklyWorkspace .blocklyDropdownField, .blocklySvg > .blocklyWorkspace .blocklyDropdownText").nth(index).boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); await page.waitForTimeout(200); await tap(page.locator(".blocklyMenuItem", { hasText: text })); await page.waitForTimeout(200); };
    await pick(0, "新消息…");
    await page.keyboard.type("开始");
    await tap(page.locator("dialog.ask .btn.main"));
    await take("外观", "looks_hide", { x: heard.left, y: heard.bottom - 5 });
    await page.waitForTimeout(700);
    await tap(page.locator(".card", { hasText: "莉莉娜" }));
    await take("事件", "event_broadcast", { x: 420, y: 500 });
    await page.waitForTimeout(700);
    p = await saved();
    await page.screenshot({ path: "tmp/message.png" });
    const sent = p.sprites[0].scripts.blocks[0].inputs.MESSAGE.shadow.fields.MESSAGE;
    assert.deepEqual(p.messages.map((m) => m.name), ["消息1", "开始"]);
    assert.equal(sent, p.messages[0].id, "the palette block has a message of this project");
    await pick(0, "开始");
    await hand.press(await onCode("event_broadcast"));
    await page.waitForTimeout(800);
    p = await saved();
    assert.equal(p.sprites[1].visible, false, "the hammer heard it");
    assert.deepEqual(p.messages.map((m) => m.name), ["开始"], "the unused name is gone");

    // sounds: one comes with every sprite; add a built-in one and a file, listen, rename; a block that uses one keeps it
    const chooseFiles = async (files) => { const [c] = await Promise.all([page.waitForEvent("filechooser"), tap(page.locator("dialog").last().locator(".btn.main"))]); await c.setFiles(files); await page.waitForTimeout(600); };
    const plays = () => page.evaluate(() => window.heard);
    const second = Buffer.alloc(44 + 16000); // half a second of silence, 16 bit, 16 kHz
    second.write("RIFF", 0); second.writeUInt32LE(36 + 16000, 4); second.write("WAVEfmt ", 8); second.writeUInt32LE(16, 16); second.writeUInt16LE(1, 20); second.writeUInt16LE(1, 22);
    second.writeUInt32LE(16000, 24); second.writeUInt32LE(32000, 28); second.writeUInt16LE(2, 32); second.writeUInt16LE(16, 34); second.write("data", 36); second.writeUInt32LE(16000, 40);
    await tap(page.locator(".card", { hasText: "莉莉娜" }));
    await page.waitForTimeout(300);
    await page.locator(".costume.sound").first().scrollIntoViewIfNeeded();
    assert.equal(await page.locator(".costume.sound").count(), 1);
    await tap(page.locator("dialog .btn", { hasText: "加声音" }));
    await page.waitForTimeout(200);
    await page.screenshot({ path: "tmp/add-sound.png" });
    const before = (await plays()).length;
    await tap(page.locator("dialog").last().locator(".costume.sound", { hasText: "跳" }).locator(".btn").first());
    await page.waitForTimeout(400);
    assert.deepEqual((await plays()).slice(before).map((h) => [h.state, h.ended]), [["running", true]], "listened to");
    await tap(page.locator("dialog").last().locator(".costume.sound", { hasText: "跳" }).locator(".btn", { hasText: "加上" }));
    await page.waitForTimeout(400);
    await tap(page.locator("dialog .btn", { hasText: "加声音" }));
    await chooseFiles([{ name: "半秒.wav", mimeType: "audio/wav", buffer: second }, { name: "坏的.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("no") }]);
    assert.match(await page.locator("#toast").textContent(), /坏的.*没有加/);
    await tap(page.locator(".costume.sound", { hasText: "半秒" }).locator('[title="改名"]'));
    await page.keyboard.type("门铃");
    await tap(page.locator("dialog.ask .btn.main"));
    await page.waitForTimeout(700);
    await page.screenshot({ path: "tmp/sounds.png" });
    p = await saved();
    const own = () => saved().then((q) => q.sprites[0].soundIds.map((id) => q.sounds.find((c) => c.id === id).name));
    assert.deepEqual(await own(), ["啵", "跳", "门铃"]);
    assert.equal(p.sounds.find((q) => q.name === "门铃").data, `data:audio/wav;base64,${second.toString("base64")}`, "the file as it was");
    await tap(page.locator("dialog .sheet-row .btn.main"));

    // play until done, then hide: hidden only once it has ended
    await take("声音", "sound_playuntildone", { x: 420, y: 640 });
    const ring = await onCode("sound_playuntildone");
    const box = await page.locator(".sound_playuntildone .blocklyDropdownField, .sound_playuntildone .blocklyDropdownText").last().boundingBox();
    await hand.press({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
    await page.waitForTimeout(200);
    assert.deepEqual(await page.locator(".blocklyMenuItem").allTextContents(), ["啵", "跳", "门铃"]);
    await tap(page.locator(".blocklyMenuItem", { hasText: "门铃" }));
    await take("外观", "looks_hide", { x: ring.left, y: ring.bottom - 5 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: "tmp/sound-blocks.png" });
    const started = (await plays()).length;
    await hand.press(await onCode("sound_playuntildone"));
    await page.waitForTimeout(50);
    assert.deepEqual((await plays()).slice(started).map((h) => [Number(h.seconds.toFixed(3)), h.state, h.ended]), [[0.5, "running", false]]);
    assert.ok(await page.locator(".la-running").count(), "waiting for the end");
    await page.waitForTimeout(1300);
    p = await saved();
    assert.equal(p.sprites[0].visible, false);
    assert.equal(await page.locator(".la-running").count(), 0);

    // used by a block: stays. The palette follows the sprite that is open
    await tap(page.locator(".card", { hasText: "莉莉娜" }));
    await page.waitForTimeout(300);
    await page.locator(".costume.sound").last().scrollIntoViewIfNeeded();
    await tap(page.locator(".costume.sound", { hasText: "门铃" }).locator('[title="删除"]'));
    assert.match(await page.locator("#toast").textContent(), /门铃.*没有删/);
    await tap(page.locator(".costume.sound", { hasText: "啵" }).locator('[title="删除"]'));
    await page.waitForTimeout(700);
    assert.deepEqual(await own(), ["跳", "门铃"]);
    await tap(page.locator("dialog .sheet-row .btn.main"));
    await u.category("声音");
    assert.match(await page.locator(".blocklyFlyout .sound_play").first().textContent(), /跳/);

    // a sound this device cannot play is kept, and says so
    const strange = await saved();
    strange.sounds.find((q) => q.name === "跳").data = "data:audio/x-strange;base64,AAAA";
    await openText(JSON.stringify(strange));
    if (await page.locator("dialog[open]").count()) { await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(800); }
    await tap(page.locator(".card", { hasText: "莉莉娜" }));
    await page.waitForTimeout(300);
    assert.match(await page.locator(".costume.sound", { hasText: "跳" }).textContent(), /放不了/);
    assert.equal(await page.locator(".costume.sound", { hasText: "跳" }).locator(".btn").first().isDisabled(), true);
    await tap(page.locator("dialog .sheet-row .btn.main"));
    await page.waitForTimeout(600);
    assert.ok((await saved()).sounds.some((q) => q.data === "data:audio/x-strange;base64,AAAA"));

    // clones without end: the page asks instead of freezing
    await tap(page.locator(".card", { hasText: "平台" }));
    await take("控制", "control_startasclone", { x: 420, y: 500 });
    const top = await onCode("control_startasclone");
    for (const _ of [1, 2]) await take("控制", "control_clone", { x: top.left, y: top.bottom - 5 });
    await page.waitForTimeout(600);
    const tree = (await saved()).sprites[2].scripts.blocks;
    assert.deepEqual([tree.length, tree[0].next.block.type, tree[0].next.block.next.block.type], [1, "control_clone", "control_clone"]);
    await hand.press(await u.grip("control_clone", ".blocklyFlyout"));
    await page.waitForSelector("#bar-slow", { timeout: 60000 });
    await page.screenshot({ path: "tmp/slow.png" });
    await page.locator("#bar-slow .btn", { hasText: "全部停下" }).click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#bar-slow").count(), 0);

    // a file from 0.1.x: opens, and asks before the old pictures are swapped
    const old = await saved();
    old.formatVersion = "1.0.0"; delete old.framesPerSecond; delete old.camera; delete old.messages; delete old.sounds;
    for (const s of old.sprites) { s.scripts.blocks = []; delete s.soundIds; delete s.volume; } // there was no broadcasting then
    for (const c of old.costumes) { c.png = `data:image/png;base64,${wide.toString("base64")}`; delete c.unitsPerPixel; c.faces = "left"; }
    await tap(page.locator("#new")); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700);
    const fresh = await saved();
    await openText(JSON.stringify(old));
    assert.match(await page.locator("dialog[open]").textContent(), /换成新画吗/);
    await page.screenshot({ path: "tmp/old-art.png" });
    await tap(page.locator("dialog .btn.main"));
    await page.waitForTimeout(900);
    p = await saved();
    assert.deepEqual(p.costumes.slice(0, fresh.costumes.length), fresh.costumes);
    assert.deepEqual([p.formatVersion, p.framesPerSecond], ["1.4.0", 30]);

    // Doodle Jump, opened from a file and played on the screen keys
    await openText(writeProject(doodleJump()));
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page.screenshot({ path: "tmp/jump-blocks.png" });
    const file = await saved();
    await tap(page.locator("#big"));
    await tap(page.locator("#flag"));
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "tmp/jump.png" });
    assert.ok(await page.evaluate(() => window.heard.length) > 2, "she can be heard jumping");
    assert.ok(file.variables.length === 3);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  }
  // ---- written blocks: a formula and text with holes, once with a finger and once with a mouse ----
  for (const touch of [true, false]) {
    const u = await open({ width: 1133, height: 744 }, touch);
    const { page, tap, take, onCode, hand, saved } = u;
    const WS = ".blocklySvg > .blocklyWorkspace", face = (type) => page.locator(`${WS} .${type} > .blocklyField, ${WS} .${type} > g.blocklyEditableField`).first();
    const say = async (type) => { await hand.press(await onCode(type)); const t = await page.locator(".answer").textContent(); await page.waitForTimeout(50); return t; };
    const write = async (type, text) => { await tap(face(type)); await page.waitForSelector("dialog textarea"); await page.locator("dialog textarea").fill(text); };
    const ok = async () => { await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(400); };
    const slots = async (i = 0) => Object.fromEntries(Object.entries((await saved()).sprites[0].scripts.blocks[i].inputs).map(([k, v]) => [k, v.block?.type ?? Object.values(v.shadow.fields)[0]]));

    await take("运算", "op_formula", { x: 420, y: 200 });
    await page.waitForSelector(`${WS} .op_formula .la-math text`);
    assert.equal(await say("op_formula"), "2");
    await write("op_formula", "1/2x");
    assert.equal(await page.locator("dialog .btn.main").isDisabled(), true); assert.match(await page.locator("dialog .note.wrong").textContent(), /除到哪里/);
    await page.screenshot({ path: `tmp/formula-sheet-${touch ? "touch" : "mouse"}.png` });
    await page.locator("dialog textarea").fill("10B-A");
    await ok();
    await page.waitForTimeout(500);
    assert.deepEqual(await slots(), { SLOT_B: 3, SLOT_A: 1 }, "each letter keeps what was typed for it");
    assert.equal(await say("op_formula"), "29");

    // a block in a socket that goes away is put next to it; undo puts it back, redo takes it out again
    const p = await saved();
    p.variables = [{ id: "v", name: "金币", value: "abc", shown: true, spriteId: null }];
    p.sprites[0].scripts.blocks = [{ type: "op_formula", id: "f", x: 60, y: 60, fields: { TEX: "A+B" }, inputs: { SLOT_A: { shadow: { type: "la_number", fields: { NUM: 0 } }, block: { type: "data_get", id: "g", fields: { VAR: { id: "v" } } } }, SLOT_B: { shadow: { type: "la_number", fields: { NUM: 5 } } } } }];
    await u.openText(JSON.stringify(p));
    await page.locator("dialog .btn.danger").click(); // there were blocks
    await page.waitForTimeout(500);
    await write("op_formula", "2C"); await ok(); await page.waitForTimeout(700);
    assert.equal((await saved()).sprites[0].scripts.blocks.length, 2); assert.deepEqual(await slots(), { SLOT_C: 0 });
    await page.screenshot({ path: `tmp/formula-out-${touch ? "touch" : "mouse"}.png` });
    await tap(page.locator("#undo")); await page.waitForTimeout(900);
    assert.equal((await saved()).sprites[0].scripts.blocks.length, 1); assert.deepEqual(await slots(), { SLOT_A: "data_get", SLOT_B: 5 });
    await tap(page.locator("#redo")); await page.waitForTimeout(900);
    assert.equal((await saved()).sprites[0].scripts.blocks.length, 2); assert.deepEqual(await slots(), { SLOT_C: 0 });
    await tap(page.locator("#undo")); await page.waitForTimeout(900);

    // words where a number should be: 0, and a notice that finds the block
    assert.equal(await say("op_formula"), "5");
    assert.match(await page.locator("#bar-warn").textContent(), /A 接到的是文字“abc”/);
    assert.equal(await page.locator(`${WS} .op_formula.la-warned`).count(), 1);
    await page.screenshot({ path: `tmp/warning-${touch ? "touch" : "mouse"}.png` });
    await tap(page.locator("#bar-warn .btn").first()); assert.equal(await page.locator("#bar-warn").count(), 1);
    await tap(page.locator("#bar-warn .btn").last()); assert.equal(await page.locator("#bar-warn").count(), 0);

    // the same block after a reload, copied, and in another sprite
    const before = (await saved()).sprites[0].scripts;
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForSelector(`${WS} .op_formula .la-math text`);
    assert.deepEqual((await saved()).sprites[0].scripts, before);
    if (!touch) {
      await hand.press(await onCode("op_formula"));
      await page.keyboard.press("Control+c"); await page.keyboard.press("Control+v"); await page.waitForTimeout(900);
      assert.equal((await saved()).sprites[0].scripts.blocks.length, 2); assert.deepEqual(await slots(1), await slots(0));
      await page.locator(".card", { hasText: "锤子" }).click(); await page.waitForTimeout(300);
      await hand.press({ x: 600, y: 650 });
      await page.keyboard.press("Control+v"); await page.waitForTimeout(900);
      assert.deepEqual(Object.keys((await saved()).sprites[1].scripts.blocks[0].inputs), ["SLOT_A", "SLOT_B"]);
    }

    // text with holes
    await tap(page.locator("#new")); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700);
    await take("运算", "op_format", { x: 420, y: 200 });
    assert.equal(await say("op_format"), "你好，莉莉娜！");
    await write("op_format", "{名字}有 {} 枚"); await ok(); await page.waitForTimeout(500);
    assert.deepEqual(await slots(), { SLOT_名字: "莉莉娜", "SLOT_#1": "" });
    assert.equal(await say("op_format"), "莉莉娜有  枚");
    assert.deepEqual(u.errors, []);
    await u.context.close();
  }
  for (const [name, w, h] of [["phone", 390, 844], ["phone-wide", 844, 390], ["ipad-tall", 744, 1133]]) {
    const u = await open({ width: w, height: h }, true);
    await u.page.screenshot({ path: `tmp/${name}.png` });
    await u.tap(u.page.locator("#big")); await u.page.waitForTimeout(200);
    await u.page.screenshot({ path: `tmp/${name}-play.png` });
    assert.equal(await u.page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} does not scroll sideways`);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  }
  console.log("smoke ok");
} finally { await browser.close(); server.close(); }
