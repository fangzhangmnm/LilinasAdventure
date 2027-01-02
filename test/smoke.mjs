// The real page in a headless browser, driven by hand-like drags and taps: build a script, run it, reload, save.
// npm run smoke -- --list shows the parts, npm run smoke -- copy math runs those two, npm run smoke runs them all (ai-docs/20261226-test-tiers.md).
// npm run build first. Screenshots go to tmp/. Playwright is borrowed from the sibling WeebPaint. created 2026-12-25 by Claude Code
import { get, work, xOf } from "../experiments/actor-ref/work.mjs";
import { callOutputId } from "../src/procedures.ts";
import { commands } from "../experiments/outputs/commands.mjs";
import { conditional } from "../experiments/outputs/conditional.mjs";
import { declarations } from "../experiments/outputs/declarations.mjs";
import { cloneCheck } from "../experiments/clone-check.mjs";
import { clocks, placing } from "./stage-lab.mjs";
import { twoBirths } from "../experiments/outputs/spawn.mjs";
import { work as chaseWork } from "../experiments/lists/chase.mjs";
import { work as dictionaryWork } from "../experiments/lists/dictionary.mjs";
import { work as twoLists } from "../experiments/lists/work.mjs";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer as createHttp } from "node:http";
import { createRequire } from "node:module";
import { gunzipSync } from "node:zlib";
import { serve } from "./server.mjs";
import { launcher, run } from "./parts.mjs";
import { doodleJump } from "./doodle-jump.mjs";
import { sceneJump } from "./scene-jump.mjs";
import { walkBlocks, writeProject } from "../src/project.ts";
import { SHELVES } from "../src/shelves.ts";
import { ANIMALS } from "../src/dummy-looks.ts";
import { newProject } from "../src/starter.ts";
import { tabulate } from "../src/tensor/index.ts";
import { groupOf, keysOf } from "../src/swap-groups.ts";

const { chromium } = createRequire(new URL("../../20260524 WeebPaint/package.json", import.meta.url.replace(/\.claude\/worktrees\/[^/]+\//, "")))("playwright");
await mkdir(new URL("../tmp", import.meta.url), { recursive: true });
const server = await serve();
const GROUP = (type) => groupOf(keysOf(type)[0]);
const parts = [];
const part = (name, body) => parts.push({ name, body });
const both = (name, body) => { for (const touch of [true, false]) part(`${name}-${touch ? "touch" : "mouse"}`, () => body(touch)); };
/** The sheet beside the block that is chosen (options.ts): `option` presses a button on it, `reads` says what is on one. */
function sheetOf(page, hand) {
  const sheet = page.locator(".option-sheet"), press = async (r) => { await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); await page.waitForTimeout(350); };
  const choose = async (id) => { if (await sheet.count() && (await sheet.getAttribute("data-of")) === id) return; const r = await page.locator(`.blocklySvg > .blocklyWorkspace [data-id="${id}"] > .blocklyPath`).first().boundingBox(); await hand.press({ x: r.x + 3, y: r.y + r.height / 2 }); await page.waitForTimeout(700); };
  return { sheet, choose, option: async (id, name) => { await choose(id); await press(await sheet.locator(`.opt-${name}`).boundingBox()); }, reads: async (id, name) => { await choose(id); return (await sheet.locator(`.opt-${name}`).textContent()).replace(/[\u00a0\u3000]/g, " ").trim(); } };
}
/** The drawer of a block (drawer.ts): `open` chooses the block, `pick` takes the n-th word of a choice in it, `now` says which one it is. */
function drawerOf(page, hand) {
  const key = (id, name) => page.locator(`.blocklySvg > .blocklyWorkspace [data-id="${id}"] > .key_${name}`).first(), middle = async (q) => { const r = await q.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const open = async (id) => { const r = await page.locator(`.blocklySvg > .blocklyWorkspace [data-id="${id}"] > .blocklyPath`).first().boundingBox(); await hand.press({ x: r.x + 3, y: r.y + Math.min(20, r.height / 2) }); await page.waitForTimeout(700); }, list = page.locator(".blocklyDropDownDiv .blocklyMenuItem");
  return { open, key, middle, list, now: async (id, name) => (await key(id, name).textContent()).trim(), pick: async (id, name, n) => { await open(id); await hand.press(await middle(key(id, name))); await list.first().waitFor(); await list.nth(n).click(); await page.waitForTimeout(500); } };
}
const launch = launcher(() => chromium.launch({ args: ["--mute-audio"] }));
const HARMLESS = /\[category\]\[flyoutinflater\]/; // Blockly looks for an inflater for the variables heading, then carries on

/** The board that says which shared variables these scripts import; they use none that is not on one. */
const imports = (y, ...cells) => ({ type: "data_importboard", id: "imports", x: 60, y, extraState: { cells } });

/** `url`: the page; the one that is being worked on when none is given. `locale`: what the browser says its person reads; the words follow it until one is chosen. */
async function open(viewport, touch, locale = "zh-CN", url = server.url) {
  const browser = await launch();
  const context = await browser.newContext({ locale, viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2, acceptDownloads: true,
    ...(touch ? { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1" } : {}) }); // how an iPad introduces itself
  const page = await context.newPage();
  await page.addInitScript(() => { // the spots in these tests are for a stage on the right
    if (location.protocol === "about:") return;
    const key = "lilinas-adventure-7c1e5b0f42a94d63:view"; if (!localStorage.getItem(key)) localStorage.setItem(key, '{"stage":"right"}');
  });
  await page.addInitScript(() => { // what the page plays, and when it ends by itself or is cut off
    const start = AudioBufferSourceNode.prototype.start;
    window.heard = [];
    AudioBufferSourceNode.prototype.start = function (...a) {
      const h = { seconds: this.buffer.duration, rate: this.playbackRate.value, state: this.context.state, ended: false, loop: this.loop && [this.loopStart, this.loopEnd], at: a[1] };
      window.heard.push(h);
      this.addEventListener("ended", () => { h.ended = true; });
      return start.apply(this, a);
    };
  });
  const errors = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !HARMLESS.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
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
  /** Picks something up and puts it down: a finger stays on it for a moment first, or it would scroll. `path` moves it along, `look` is called before letting go. */
  hand.carry = async (from, path, look = async () => {}) => {
    const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const move = async (to) => {
      for (let i = 1; i <= 12; i++) { const q = at(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12); if (touch) await send("touchMove", q); else await page.mouse.move(q[0].x, q[0].y); await page.waitForTimeout(12); }
      from = to;
    };
    if (touch) { await send("touchStart", at(from.x, from.y)); await page.waitForTimeout(400); } else { await page.mouse.move(from.x, from.y); await page.mouse.down(); }
    await path(move);
    await look();
    if (touch) await page.waitForTimeout(150); // let go of, not thrown: the next tap would only stop what still rolls
    if (touch) await send("touchEnd", []); else await page.mouse.up();
    await page.waitForTimeout(250);
  };
  hand.twice = async (p) => { await hand.press(p); await hand.press(p); };
  /** Runs what is there, and opens the bubble it answers with, if that is a table: all there is to see of it is in the window. */
  hand.look = async (p) => { await hand.twice(p); const said = page.locator(".answer"); await said.waitFor({ timeout: 2500 }).catch(() => {}); if (!(await page.locator(".answer.opens").count())) return; const r = await said.boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); };
  /** A press with some length to it; Playwright's own tap() has none and Chromium does not always turn it into a click. */
  const tap = async (locator) => {
    const scrolled = await locator.evaluate((e) => { // the box of sprites is short, the tabs are narrow; what is out of sight is scrolled to first, as a person would
      const l = e.closest("#sprites, #scenes, #page"); if (!l) return false;
      const r = e.getBoundingClientRect(), b = l.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (y - 8 > b.top && y + 8 < b.bottom && x - 8 > b.left && x + 8 < b.right) return false;
      e.scrollIntoView({ block: "center", inline: "center" }); return true;
    });
    if (scrolled) await page.waitForTimeout(600); // a finger that comes sooner only stops the scrolling
    const r = await locator.boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }, 60);
  };
  /** One row of the menu. */
  const menu = async (id) => { await tap(page.locator("#main-menu")); await tap(page.locator(`.menu-item[data-id="${id}"]`)); };
  /** What is done in the window about the stage; it is shut again. */
  const sight = async (act) => {
    await tap(page.locator("#sight")); const box = page.locator('.view-window[data-window="sight"]');
    await act(); await tap(box.locator(".close"));
  };
  /** Picks one of the looks, where it is chosen. */
  const look = async (key, value) => {
    const pick = () => tap(page.locator(`.pick[data-key="${key}"] [data-value="${value}"]`));
    if (["language", "stage"].includes(key)) { await menu("settings"); await pick(); await tap(page.locator("dialog .btn.main")); return; }
    await tap(page.locator("#view")); await pick(); await tap(page.locator('.view-window[data-window="view"] .close'));
  };
  /** A spot on the coloured part of a block, near its top left corner. */
  const grip = (type, where, nth = 0) => page.evaluate(([t, w, n]) => {
    const path = document.querySelectorAll(`${w} .${t} > .blocklyPath`)[n];
    if (!path) return null;
    const r = path.getBoundingClientRect();
    return { x: r.x + 5, y: r.y + 14, left: r.x, top: r.y, right: r.right, bottom: r.bottom };
  }, [type, where, nth]);
  /** The supplier of a stand that is folded up is opened first. */
  const category = async (name) => {
    const one = page.locator(".blocklyToolboxCategory", { hasText: name });
    if (!(await one.isVisible())) { await one.evaluate((e) => { let q = e.closest(".inside"); while (!q.classList.contains("supplier")) q = q.previousElementSibling; q.click(); }); await page.waitForTimeout(700); }
    await one.click(); await page.waitForTimeout(700);
  };
  /** One that is behind another of its group is brought to the front, from the list on the one in front. */
  const into = async (type, nth) => {
    const spot = await page.evaluate(([t, n]) => {
      const own = document.querySelectorAll(`.blocklyFlyout .${t} > .blocklyPath`)[n].parentElement;
      if (!own.classList.contains("la-behind")) return null;
      const r = own.querySelector(".blocklyPath").getBoundingClientRect();
      const front = [...document.querySelectorAll(".blocklyFlyout .blocklyBlockCanvas > .blocklyDraggable:not(.la-behind)")].find((e) => { const q = e.querySelector(".blocklyPath").getBoundingClientRect(); return Math.hypot(q.x - r.x, q.y - r.y) < 1; });
      const field = front.querySelector(":scope > .la-swap") ?? front.querySelector(":scope > .blocklyDropdownField"), f = field.getBoundingClientRect();
      return { x: f.x + f.width / 2, y: f.y + f.height / 2 };
    }, [type, nth]);
    if (!spot) return;
    await hand.press(spot);
    const group = GROUP(type), key = group.findLastIndex((k) => k.split(":")[0] === type);
    await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem").nth(key));
    await page.waitForTimeout(150);
    assert.ok(await page.evaluate(([t, n]) => !document.querySelectorAll(`.blocklyFlyout .${t} > .blocklyPath`)[n].parentElement.classList.contains("la-behind"), [type, nth]), `${type} is in front now`);
  };
  /** Drag a palette block so that its top left corner lands on `spot`. `nth`: which one of that type, from the top. */
  const take = async (cat, type, spot, nth = 0) => {
    await category(cat);
    let g = await grip(type, ".blocklyFlyout", nth);
    assert.ok(g, `palette block ${type}`);
    for (let i = 0; g.bottom > viewport.height - 24 && i < 8; i++) { // clear of the scrollbar under it; further down the palette; on a touch page the wheel goes only half as far
      await page.mouse.move(g.x + 60, viewport.height - 200);
      await page.mouse.wheel(0, g.bottom - viewport.height + 120);
      await page.waitForTimeout(300);
      g = await grip(type, ".blocklyFlyout", nth);
    }
    await into(type, nth);
    g = await grip(type, ".blocklyFlyout", nth);
    await hand.drag(g, { x: spot.x + (g.x - g.left), y: spot.y + (g.y - g.top) });
  };
  const onCode = (type) => grip(type, ".blocklySvg > .blocklyWorkspace");
  /** One of the pages of whoever is open: "scripts", "looks" or "sounds". */
  const turn = async (to) => { await tap(page.locator(`#pages [data-tab="${to}"]`)); };
  /** A page of this sprite beside its scripts. */
  const edit = async (name, to = "looks") => { if (!(await page.locator(".card.on", { hasText: name }).count())) await tap(page.locator(".card", { hasText: name })); await turn(to); };
  const pos = (name) => page.locator(".card", { hasText: name }).locator("small").textContent().then((t) => t.match(/-?\d+/g).map(Number));
  const saved = () => page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.endsWith(":project") || k.endsWith(":project:dev"))?.[1] ?? "null"));
  const openText = async (body) => {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), menu("open")]);
    await chooser.setFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(body) });
    await page.waitForTimeout(800);
  };
  /** What is taken of the sciences comes without its example. Puts that into every one of this type that has nothing in it. */
  const sample = async (...types) => {
    await page.waitForTimeout(700);
    const p = await saved();
    for (const s of p.sprites) for (const b of walkBlocks(s.scripts.blocks)) {
      const item = types.includes(b.type) && SHELVES.flatMap((q) => q.contents).find((q) => q.type === b.type && q.inputs && Object.entries(q.fields ?? {}).every(([k, v]) => k.startsWith("NAME_") || b.fields?.[k] === v));
      if (!item) continue;
      const ids = (x) => [x?.index, ...(x?.where ?? []), ...(x?.axes ?? [])].filter(Boolean), to = ids(b.extraState);
      b.inputs = { ...b.inputs, ...JSON.parse(ids(item.extraState).reduce((t, id, i) => t.replaceAll(`"${id}"`, `"${to[i]}"`).replaceAll(`_${id}"`, `_${to[i]}"`), JSON.stringify(item.inputs))) };
    }
    await openText(JSON.stringify(p));
    const sure = page.locator("dialog[open] .btn.danger"); if (await sure.count()) await tap(sure);
    await page.waitForTimeout(900);
  };
  /** The stage as the place where things are put ("editor"), or as the player sees it ("game"). */
  const stageView = (view) => tap(page.locator(`#tabs [data-value="${view}"]`));
  return { stageView, sight, menu, turn, context, page, errors, hand, tap, edit, look, take, sample, onCode, category, pos, saved, grip, openText };
}

// Every part is on its own: it has its own browser and shares nothing with the others, so any of them can run alone.
// both() runs once with a finger and once with a mouse, as name-touch and name-mouse.
  // ---- hands on the page before the project is there: nothing happens, nothing breaks ----
  part("early", async () => {
    const page = await (await launch()).newPage({ viewport: { width: 1440, height: 860 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => { // the sounds take a while to read
      const decode = BaseAudioContext.prototype.decodeAudioData;
      BaseAudioContext.prototype.decodeAudioData = async function (...a) { await new Promise((r) => { window.goOn = r; setTimeout(r, 3000); }); return decode.apply(this, a); };
    });
    await page.goto(server.url);
    await page.waitForSelector(".blocklyFlyout .blocklyDraggable");
    await page.waitForFunction(() => window.goOn);
    for (const id of ["stage", "flag", "stop", "main-menu"]) {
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
  });

  both("shelftop", async (touch) => { // over the palette: the field to find a block in; in its place: what was found, or all stands
    const u = await open({ width: 1280, height: 860 }, touch), { page } = u, how = touch ? "touch" : "mouse";
    const field = page.locator(".shelf-top input"), all = page.locator(".all-stands"), sheet = page.locator(".shelf-sheet.all"), rows = page.locator(".shelf-sheet .finder-row");
    const box = (q) => q.boundingBox(), palette = await page.evaluate(() => { const r = document.querySelector(".blocklyFlyout").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, bottom: r.bottom }; });
    const top = await box(page.locator(".shelf-top"));
    const shelves = await box(page.locator(".blocklyToolbox"));
    assert.ok(Math.abs(top.x - shelves.x) < 1 && Math.abs(top.x + top.width - palette.x - palette.width) < 1, "the bar is as wide as the list and the palette");
    for (const q of [shelves, palette]) assert.ok(Math.abs(top.y + top.height - q.y) < 1, `both begin right under it: ${q.y}`);
    assert.ok(Math.abs(shelves.y + shelves.height - palette.bottom) < 1, "and end together");
    assert.ok(palette.bottom <= 861, `the palette ends where the page does: ${palette.bottom}`);
    assert.ok(await page.locator(".blocklyToolbox").evaluate((e) => e.scrollWidth <= e.clientWidth), "no name makes the list wider than it is");
    await page.screenshot({ path: `tmp/shelftop-${how}.png` });
    await u.tap(all); const open_ = await box(sheet);
    assert.ok(Math.abs(open_.width - palette.width) < 1 && Math.abs(open_.x - palette.x) < 1, "in the place of the palette");
    assert.equal(await sheet.locator(".stand").count(), await page.locator(".blocklyToolboxCategory").count(), "every stand is there");
    await page.screenshot({ path: `tmp/shelftop-${how}-all.png` });
    await sheet.locator(".stand", { hasText: "密码学" }).scrollIntoViewIfNeeded();
    await u.tap(sheet.locator(".stand", { hasText: "密码学" })); await page.waitForTimeout(700);
    assert.equal(await sheet.isVisible(), false); assert.equal(await page.locator(".supplier.on").count(), 1, "the supplier of it is lit, and still folded up");
    assert.equal(await page.evaluate(() => [...document.querySelectorAll(".blocklyToolboxSelected")].map((e) => e.textContent.trim()).join()), "密码学");
    await u.tap(all); await u.tap(all); assert.equal(await sheet.isVisible(), false, "a second press shuts it");
    await u.tap(all); await u.category("动作"); assert.equal(await sheet.isVisible(), false, "so does a stand in the list");
    // finding
    const before = await page.locator(".blocklySvg > .blocklyWorkspace .blocklyDraggable").count(), count = () => page.locator(".blocklySvg > .blocklyWorkspace .blocklyDraggable").count();
    await u.tap(field); await page.keyboard.type("面向"); await page.waitForTimeout(200);
    assert.ok(await rows.count() > 1); await page.screenshot({ path: `tmp/shelftop-${how}-found.png` });
    const r = await box(rows.first());
    if (touch) await u.hand.press({ x: r.x + 20, y: r.y + 12 });
    else { await u.hand.carry({ x: r.x + 20, y: r.y + 12 }, async (to) => { await to({ x: palette.x + 60, y: 500 }); await page.screenshot({ path: "tmp/shelftop-mouse-drag.png" }); await to({ x: 560, y: 560 }); }); }
    await page.waitForTimeout(300); assert.ok(await count() > before, "it is in the scripts");
    assert.equal(await field.evaluate((e) => e === document.activeElement), false, "the keys belong to the game again");
    assert.ok(await rows.count() > 1, "what was found stays, for another");
    await u.tap(page.locator(".card", { hasText: "锤子" })); await page.waitForTimeout(400); assert.ok(await rows.count() > 0, "of another sprite as well");
    await u.tap(page.locator(".shelf-top .clear")); assert.equal(await rows.count() === 0 || !(await rows.first().isVisible()), true);
    await page.keyboard.type("重复"); await page.keyboard.press("Escape"); assert.equal(await field.inputValue(), ""); await page.keyboard.press("Escape");
    assert.equal(await field.evaluate((e) => e === document.activeElement), false);
    // wider
    const e = await box(page.locator(".palette-edge")); await u.hand.drag({ x: e.x + 6, y: 430 }, { x: e.x + 130, y: 430 }); await u.tap(all); await page.waitForTimeout(300);
    assert.ok((await box(sheet)).width > palette.width + 60, "as wide as the palette is"); await page.screenshot({ path: `tmp/shelftop-${how}-wide.png` });
    assert.deepEqual(u.errors, []); await u.context.close();
  });

  /** The project of this page as one HTML file that is only to be played. */
  const exportPlay = async ({ page, tap, menu }, name) => {
    await menu("take-away");
    await page.locator("dialog .take-name input").fill(name);
    const button = page.locator("dialog .btn.main:enabled", { hasText: /只能玩|Only to play/ });
    await button.waitFor();
    const [d] = await Promise.all([page.waitForEvent("download"), tap(button)]);
    return { name: d.suggestedFilename(), html: await readFile(await d.path(), "utf8") };
  };

  const exportEditor = async ({ page, tap, menu }) => {
    await menu("backup");
    const button = page.locator("dialog .btn.main:enabled", { hasText: "编辑器" });
    await button.waitFor();
    const [d] = await Promise.all([page.waitForEvent("download"), tap(button)]);
    return { name: d.suggestedFilename(), html: await readFile(await d.path(), "utf8") };
  };

  // ---- big models: the network is shut until somebody opens it, the key goes to its own place and into no file ----
  /** One that knows one key, says back what it was asked, and draws a red square. `heard`: what came, `hold`: it does not answer until this is called. */
  const model = async () => {
    const heard = [], PNG = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP4z8AARAwQCgAf7gP9i18U1AAAAABJRU5ErkJggg==", it = { heard, slow: false };
    const server = createHttp((req, res) => {
      const say = (status, body) => { res.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-private-network": "true" }); res.end(JSON.stringify(body)); };
      if (req.method === "OPTIONS") { say(200, {}); return; }
      let body = "";
      req.on("data", (d) => { body += d; }).on("end", () => {
        const asked = JSON.parse(body), one = { path: req.url, key: req.headers.authorization, asked, cut: false };
        heard.push(one); res.on("close", () => { if (!res.writableEnded) one.cut = true; });
        if (it.slow) return;
        if (one.key !== "Bearer sk-right") { say(401, { error: { message: "Incorrect API key" } }); return; }
        if (req.url === "/v1/images/generations") { say(200, { data: [{ b64_json: PNG }] }); return; }
        const { content } = asked.messages[0];
        say(200, { choices: [{ message: { role: "assistant", content: typeof content === "string" ? `听见：${content}` : `看见：${content[1].image_url.url.slice(0, 15)}` } }] });
      });
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    server.unref();
    return Object.assign(it, { address: `http://127.0.0.1:${server.address().port}/v1`, close: () => { server.closeAllConnections(); server.close(); } });
  };
  both("ask", async (touch) => { // the player is asked something: in the bubble, in the box and on the page, each in its own way; in the game, in the editor and in what is only to be played
    const how = touch ? "touch" : "mouse", u = await open(touch ? { width: 1180, height: 820 } : { width: 1440, height: 860 }, touch), { page, tap, saved, openText } = u; page.setDefaultTimeout(5000);
    const p = newProject(), she = p.sprites.find((s) => s.name === "莉莉娜"), words = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } }), out = (index) => ({ block: { type: "op_index", extraState: { index } } });
    const chain = ([first, ...rest]) => (rest.length ? { ...first, next: { block: chain(rest) } } : first), way = (WAY) => ({ type: "looks_speechway", fields: { WAY } }), ask = (TEXT, o) => ({ type: "looks_ask", id: `Q${o}`, extraState: { outs: { answer: o } }, inputs: { TEXT: words(TEXT) } });
    const set = (id, VALUE) => ({ type: "data_setcell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id } } } }, VALUE } });
    she.scripts.blocks = [chain([{ type: "event_onstage", x: 40, y: 40 }, ask("你叫什么名字？", "a"), set("name", out("a")), way("box"), ask("第一个数是多少？", "b"), way("page"), { type: "looks_say", inputs: { TEXT: words("从前有一座山。") } }, ask("第二个数是多少？", "c"), set("sum", { block: { type: "op_add", inputs: { A: out("b"), B: out("c") } } }), { type: "looks_say", inputs: { TEXT: out("a") } }]),
      { type: "data_board", x: 420, y: 320, fields: { TITLE: "" }, extraState: { cells: ["name", "sum"] } }];
    p.variables = ["name", "sum"].map((id) => ({ id, name: id, value: "", shown: true, spriteId: she.id }));
    /** The field is over the one that is drawn: what is typed is on the canvas in the same place. */
    const play = async (at, go, shots, press) => {
      const field = at.locator(".ask-box input"), shot = (name) => at.screenshot({ path: `tmp/ask-${shots}-${name}-${how}.png` }), type = async (text) => { if (touch) await press(field); await at.keyboard.type(text); await at.waitForTimeout(150); };
      await go(); await field.waitFor(); await shot("bubble-empty"); assert.equal(await at.evaluate(() => document.activeElement?.closest(".ask-box") !== null), true, "what is typed is for this at once");
      await type("莉莉娜"); await shot("bubble"); await at.keyboard.press("Enter"); await at.waitForTimeout(200);
      assert.equal(await field.inputValue(), ""); await type("3"); await shot("box"); await press(at.locator(".ask-box button")); await at.waitForTimeout(200);
      await type("4"); await shot("page"); await at.keyboard.press("Enter"); await at.waitForTimeout(300); assert.equal(await field.isVisible(), false); await shot("done");
    };
    await openText(writeProject(p)); await u.stageView("game"); const value = async (id) => (await saved()).variables.find((v) => v.id === id).value;
    await play(page, () => tap(page.locator("#flag")), "game", tap); await page.waitForTimeout(600); assert.deepEqual([await value("name"), await value("sum")], ["莉莉娜", 7]);
    // where things are put in place it is asked as well, and stopping takes it away
    await u.stageView("editor"); await tap(page.locator("#flag")); await page.locator(".ask-box input").waitFor(); await page.screenshot({ path: `tmp/ask-editor-${how}.png` });
    await tap(page.locator("#stop")); await page.waitForTimeout(300); assert.equal(await page.locator(".ask-box input").isVisible(), false); assert.deepEqual(u.errors, []);
    // only to be played
    const { html } = await exportPlay(u, "问"), at = new URL(`../tmp/play-ask-${how}.html`, import.meta.url); await writeFile(at, html);
    const only = await u.context.newPage(), errors = []; only.on("pageerror", (e) => errors.push(e.message)); await u.page.close(); await only.bringToFront(); await only.goto(at.href); await only.waitForSelector("#cover:not([hidden])");
    const press = (l) => (touch ? l.tap() : l.click()); await play(only, () => press(only.locator("#cover")), "only", press); assert.deepEqual(errors, []);
  });
  both("choose", async (touch) => { // the player picks: small bubbles, a column in the middle, lines on the page; and the block, whose branches come and go over its row of outputs
    const how = touch ? "touch" : "mouse", u = await open(touch ? { width: 1180, height: 820 } : { width: 1440, height: 860 }, touch), { page, hand, tap, take, saved, openText } = u; page.setDefaultTimeout(5000);
    const p = newProject(), she = p.sprites.find((s) => s.name === "莉莉娜"), words = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } }), out = (index) => ({ block: { type: "op_index", extraState: { index } } });
    const chain = ([first, ...rest]) => (rest.length ? { ...first, next: { block: chain(rest) } } : first), way = (WAY) => ({ type: "looks_speechway", fields: { WAY } }), cell = (id) => ({ block: { type: "data_get", fields: { VAR: { id } } } }), add = (id, B) => ({ type: "data_setcell", inputs: { CELL: cell(id), VALUE: { block: { type: "op_join", inputs: { A: cell(id), B } } } } });
    const choose = (TEXT, o, items) => ({ type: "looks_choose", id: `C${o}`, extraState: { cases: items.map((_, i) => `${i}`), outs: { choice: o } }, inputs: { TEXT: words(TEXT), ...Object.fromEntries(items.flatMap((q, i) => [[`CASE_${i}`, words(q)], [`DO_${i}`, { block: add("went", words(`${o}${i}`)) }]])) } });
    she.scripts.blocks = [chain([{ type: "event_onstage", x: 40, y: 40 }, choose("去哪里？", "a", ["森林", "海边", "一直待在这里，哪里都不去"]), add("one", out("a")), way("box"), choose("带上什么？", "b", ["锤子", "地图"]), add("one", out("b")), way("page"), { type: "looks_say", inputs: { TEXT: words("天快黑了。") } }, choose("怎么办？", "c", ["生火", "回家", "接着走"]), add("one", out("c"))]),
      { type: "data_board", x: 520, y: 320, fields: { TITLE: "" }, extraState: { cells: ["went", "one"] } }];
    p.variables = ["went", "one"].map((id) => ({ id, name: id, value: "", shown: false, spriteId: she.id })); await openText(writeProject(p));
    const value = async (id) => (await saved()).variables.find((v) => v.id === id).value, both = async (to) => { for (let i = 0; i < 30 && (await value("one")) !== to[1]; i++) await page.waitForTimeout(100); assert.deepEqual([await value("went"), await value("one")], to); };
    /** On the stage, in its units, from its top left corner. */
    const spot = async (at, x, y) => { const r = await at.locator("#stage").boundingBox(); return { x: r.x + (x * r.width) / 480, y: r.y + (y * r.height) / 360 }; }, over = async (at, x, y) => { const q = await spot(at, x, y); if (!touch) await at.mouse.move(q.x, q.y); await at.waitForTimeout(200); return q; };
    const shot = (name) => page.locator("#stage").screenshot({ path: `tmp/choose-${name}-${how}.png` });
    await u.stageView("game"); await tap(page.locator("#flag")); await page.waitForTimeout(400); await shot("bubble-before");
    await hand.press(await spot(page, 20, 340)); await page.waitForTimeout(200); await shot("bubble"); // beside them nothing is picked
    const pick = async (x, y, name) => { const q = await over(page, x, y); await shot(name); await hand.press(q); await page.waitForTimeout(200); };
    await pick(345, 73, "bubble-over");
    await pick(240, 108, "box"); await pick(240, 158, "page"); await shot("page-after"); await both(["a1b0c1", "海边锤子回家"]); // while it runs nothing is saved
    // in the editor too, and there the press moves nothing
    await u.stageView("editor"); const stood = await u.pos("莉莉娜"); await tap(page.locator("#flag")); await page.waitForTimeout(400); await shot("editor"); await hand.press(await spot(page, 345, 30)); await page.waitForTimeout(200); await tap(page.locator("#stop")); await both(["a1b0c1a0", "海边锤子回家森林"]); assert.deepEqual(await u.pos("莉莉娜"), stood);

    // the block: the plus asks nothing, a branch that is taken away takes what was in it out, and the output stays the same one all the while
    const fresh = newProject(); fresh.sprites.forEach((q) => { q.scripts.blocks = []; }); await openText(writeProject(fresh)); { const sure = page.locator("dialog[open] .btn.danger"); if (await sure.count()) await tap(sure); } await page.waitForTimeout(700);
    const WS = ".blocklySvg > .blocklyWorkspace", own = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, sign = (q, n = 0) => tap(page.locator(`${WS} .looks_choose > .la-control`, { hasText: q }).nth(n)), middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    await take("对话", "looks_choose", { x: 480, y: 160 }); let [b] = await own(); const { choice } = b.extraState.outs; assert.deepEqual([b.extraState.cases.length, typeof choice, b.inputs.CASE_1.shadow.fields.TEXT], [2, "string", "森林"]);
    await take("对话", "looks_say", { x: 520, y: 520 }); await hand.drag(await middle(page.locator(`${WS} .looks_choose > .la-tile`)), await middle(page.locator(`${WS} .looks_say .la_text`)));
    await sign("＋"); [b] = await own(); assert.equal(b.extraState.cases.length, 3); assert.equal(b.extraState.outs.choice, choice); await page.screenshot({ path: `tmp/choose-block-${how}.png` });
    await sign("−", 0); [b] = await own(); assert.deepEqual([b.extraState.cases.length, b.extraState.outs.choice, b.inputs.CASE_1], [2, choice, undefined]);
    await tap(page.locator("#undo")); [b] = await own(); assert.deepEqual([b.extraState.cases.length, b.extraState.outs.choice, b.inputs.CASE_1.shadow.fields.TEXT], [3, choice, "森林"]);
    { const all = [...walkBlocks(await own())]; assert.equal(all.find((q) => q.type === "op_index").extraState.index, choice); }
    await page.reload(); await page.waitForSelector("#app:not([inert])"); [b] = await own(); assert.equal(b.extraState.outs.choice, choice); assert.equal(await page.locator(`${WS} .looks_choose > .la-tile`).count(), 1); assert.deepEqual(u.errors, []);
  });
  both("ai", async (touch) => {
    const ai = await model(), how = touch ? "touch" : "mouse", u = await open(touch ? { width: 1180, height: 820 } : { width: 1440, height: 860 }, touch), { page, tap, saved, openText } = u;
    page.setDefaultTimeout(5000);
    const p = newProject(), she = p.sprites.find((s) => s.name === "莉莉娜"), words = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } }), out = (index) => ({ block: { type: "op_index", extraState: { index } } });
    const chain = ([first, ...rest]) => (rest.length ? { ...first, next: { block: chain(rest) } } : first), use = (WHAT, id) => ({ type: "ai_use", id, fields: { WHAT }, inputs: { ADDRESS: words(ai.address), MODEL: words("m") } });
    she.scripts.blocks = [chain([{ type: "event_onstage", x: 40, y: 40 }, use("answer", "A"), use("draw", "D"), { type: "ai_ask", id: "Q", extraState: { outs: { answer: "a" } }, inputs: { TEXT: words("你好") } }, { type: "looks_say", inputs: { TEXT: out("a") } },
      { type: "data_setcell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id: "said" } } } }, VALUE: out("a") } },
      { type: "ai_draw", id: "P", extraState: { outs: { picture: "p" } }, inputs: { TEXT: words("红的") } }, { type: "looks_wear", inputs: { PICTURE: out("p") } },
      { type: "ai_ask", id: "L", extraState: { outs: { answer: "l" } }, inputs: { TEXT: words("这是什么"), PICTURE: out("p") } }, { type: "data_setcell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id: "seen" } } } }, VALUE: out("l") } }]),
    { type: "data_board", x: 420, y: 320, fields: { TITLE: "" }, extraState: { cells: ["said", "seen"] } }];
    p.variables = ["said", "seen"].map((id) => ({ id, name: id, value: "", shown: false, spriteId: she.id }));
    await openText(writeProject(p));
    const text = (v) => saved().then((q) => q.variables.find((o) => o.id === v).value), until = async (v, to) => { for (let i = 0; i < 40 && (await text(v)) !== to; i++) await page.waitForTimeout(100); assert.equal(await text(v), to); };
    const guard = page.locator("#guard"), flag = page.locator("#flag"), place = (id) => page.locator(`.blocklySvg > .blocklyWorkspace [data-id="${id}"] > .la-control`), isOpen = async () => /open/.test(await guard.getAttribute("class")), red = async () => /wrong/.test(await guard.getAttribute("class"));
    const ok = () => tap(page.locator("dialog .btn.main")), turnNet = async (on) => { await tap(guard); await tap(page.locator(`#safe-net [data-value="${on}"]`)); await ok(); };
    await page.waitForTimeout(600); await page.screenshot({ path: `tmp/ai-blocks-${how}.png` });

    // shut: nothing leaves
    assert.deepEqual([await isOpen(), await red()], [false, false]);
    await tap(flag); await page.locator("#guard.wrong").waitFor(); await page.screenshot({ path: `tmp/ai-shut-${how}.png` });
    assert.equal(ai.heard.length, 0); assert.equal(await page.locator("dialog[open], .bar").count(), 0, "nothing asks"); assert.match(await page.locator("#says").textContent(), /网络关着.*安全/);
    await tap(guard); assert.match(await page.locator("dialog .safe.wrong").textContent(), new RegExp(new URL(ai.address).origin)); await page.screenshot({ path: `tmp/ai-safety-${how}.png` });
    await tap(page.locator('#safe-net [data-value="true"]')); await ok(); assert.deepEqual([await isOpen(), await red()], [true, false]);

    // open and without a key: it is asked, and says no
    u.errors.length = 0; await tap(flag); await page.waitForTimeout(800);
    assert.deepEqual(ai.heard.map((q) => q.key), [undefined, undefined], "and without a picture there is nothing to show it"); await page.screenshot({ path: `tmp/ai-nokey-${how}.png` });
    assert.ok(u.errors.every((e) => /401/.test(e)), u.errors.join("\n")); u.errors.length = 0; // the browser says that by itself

    // the key, on the block; both blocks are of the same place
    assert.deepEqual(await Promise.all(["A", "D"].map((id) => place(id).textContent())), ["没填", "没填"]);
    await tap(place("A")); await page.locator("dialog input").fill("sk right"); await page.screenshot({ path: `tmp/ai-key-${how}.png` });
    await tap(page.locator("dialog .btn.main")); assert.equal(await page.locator("dialog[open]").count(), 1, "with a space in it that is none");
    await page.locator("dialog input").fill(" sk-right "); await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(200);
    assert.deepEqual(await Promise.all(["A", "D"].map((id) => place(id).textContent())), ["填了", "填了"]);
    ai.heard.length = 0; await tap(flag); await until("seen", "看见：data:image/jpeg"); await until("said", "听见：你好");
    assert.deepEqual(ai.heard.map((q) => [q.path, q.key]), [["/v1/chat/completions", "Bearer sk-right"], ["/v1/images/generations", "Bearer sk-right"], ["/v1/chat/completions", "Bearer sk-right"]]);
    await page.screenshot({ path: `tmp/ai-done-${how}.png` });
    assert.doesNotMatch(JSON.stringify(await saved()), /sk-right/); assert.equal(await page.evaluate(() => Object.entries(localStorage).filter(([, v]) => v.includes("sk-right")).length), 1);
    await tap(guard); await page.screenshot({ path: `tmp/ai-been-${how}.png` }); assert.deepEqual(await page.locator("dialog .key-row > span").allTextContents(), [new URL(ai.address).origin]); assert.match(await page.locator("dialog .been").textContent(), new RegExp(`${new URL(ai.address).origin}5 次`)); await ok(); assert.equal(await isOpen(), true);

    // the same page again: it is as it was. One that is waited for is cut off by shutting the network, and by stopping
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(600); assert.equal(await isOpen(), true); assert.equal(await place("A").textContent(), "填了");
    ai.slow = true; ai.heard.length = 0; await tap(flag); await page.waitForTimeout(400); assert.equal(ai.heard.length, 1); await tap(page.locator("#stop")); await page.waitForTimeout(300); assert.equal(ai.heard[0].cut, true);
    await tap(flag); await page.waitForTimeout(400); await turnNet(false); await page.waitForTimeout(300); assert.equal(ai.heard[1].cut, true); assert.equal(await isOpen(), false); assert.equal(ai.heard.length, 2, "nothing more goes");
    // another project: shut
    await turnNet(true); assert.equal(await isOpen(), true); await u.menu("new"); await tap(page.locator("dialog .btn.danger")); await page.waitForTimeout(500); assert.equal(await isOpen(), false);
    // a key that is there can be seen to be there, without what is in it, and removed
    await tap(guard); await tap(page.locator("dialog .key-row .danger")); assert.equal(await page.locator("dialog .key-row").count(), 0); await ok(); assert.equal(await page.evaluate(() => Object.values(localStorage).filter((v) => v.includes("sk-right")).length), 0);
    await page.locator(".blocklyToolboxCategory", { hasText: "AI" }).click(); await page.waitForTimeout(700); await page.screenshot({ path: `tmp/ai-palette-${how}.png` });
    assert.deepEqual(u.errors, []);

    // only to be played, from the disk: shut every time, and the key is typed there
    ai.slow = false; ai.heard.length = 0; await openText(writeProject(p));
    const { html } = await exportPlay(u, "AI"), at = new URL(`../tmp/play-ai-${how}.html`, import.meta.url); await writeFile(at, html);
    assert.doesNotMatch(html, /sk-right/);
    const play = await u.context.newPage(), errors = []; play.on("pageerror", (e) => errors.push(e.message)); await u.page.close(); await play.bringToFront();
    await play.goto(at.href); await play.waitForSelector("#cover:not([hidden])"); await play.waitForTimeout(300); await play.screenshot({ path: `tmp/play-ai-cover-${how}.png` });
    const press = (l) => (touch ? l.tap() : l.click());
    await press(play.locator("#cover")); await play.waitForTimeout(500); assert.equal(ai.heard.length, 0); assert.match(await play.locator("#net").getAttribute("class"), /wrong/); await play.screenshot({ path: `tmp/play-ai-shut-${how}.png` });
    await press(play.locator("#net")); assert.deepEqual(await play.locator("dialog h3").allTextContents(), [new URL(ai.address).origin]); await play.locator("dialog input").fill("sk-right"); await play.screenshot({ path: `tmp/play-ai-net-${how}.png` });
    await press(play.locator("dialog .btn.main")); await press(play.locator("#again")); await play.waitForTimeout(1200);
    assert.deepEqual(ai.heard.map((q) => q.key), ["Bearer sk-right", "Bearer sk-right", "Bearer sk-right"]); await play.screenshot({ path: `tmp/play-ai-${how}.png` }); assert.deepEqual(errors, []);
    ai.close(); await u.context.close();
  });

  // ---- a micro:bit that is made up: the button and its window, the lights on the block, the scripts, and the same in the player. An iPad has no way to it ----
  both("microbit", async (touch) => {
    const how = touch ? "touch" : "mouse", u = await open(touch ? { width: 1180, height: 820 } : { width: 1440, height: 860 }, touch), { page, tap, saved, openText } = u;
    page.setDefaultTimeout(5000);
    /** What a page finds when it looks for Bluetooth: one micro:bit, which says how it is ten times a second. */
    const made = () => {
      const wire = window.wire = { told: [], is: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], answer: null, silent: false }, d = new EventTarget();
      const part = (more) => Object.assign(new EventTarget(), more), speaks = part({ startNotifications: async () => { setInterval(() => { if (!d.gatt.connected || wire.silent) return; speaks.value = new DataView(Uint8Array.from(wire.is).buffer); speaks.dispatchEvent(new Event("characteristicvaluechanged")); }, 30); } }), hears = part({ writeValueWithResponse: async (b) => { wire.told.push([...b]); } });
      Object.assign(d, { name: "BBC micro:bit [zogap]", gatt: { connected: false, async connect() { this.connected = true; return this; }, disconnect() { this.connected = false; d.dispatchEvent(new Event("gattserverdisconnected")); }, getPrimaryService: async () => ({ getCharacteristic: async (id) => (id.startsWith("5261da01") ? speaks : hears) }) } });
      wire.device = d;
      Object.defineProperty(Navigator.prototype, "bluetooth", { configurable: true, get: () => ({ requestDevice: async () => { if (wire.answer) throw new DOMException("no", wire.answer); return d; } }) });
    };
    const words = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } }), n = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), count = (DX) => ({ block: { type: "data_changecell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id: "c" } } } }, VALUE: n(DX) } } });
    const p = newProject(), she = p.sprites.find((s) => s.name === "莉莉娜"), heart = "0101010101100010101000100";
    she.scripts.blocks = [
      { type: "event_onstage", x: 40, y: 40, next: { block: { type: "microbit_show", id: "S", inputs: { LEDS: { shadow: { type: "la_leds", id: "L", fields: { LEDS: heart } } } }, next: { block: { type: "microbit_text", inputs: { TEXT: words("Hello!") }, next: { block: { type: "microbit_clear" } } } } } } },
      { type: "microbit_whenbutton", x: 40, y: 260, fields: { BUTTON: "A" }, next: count(1) }, { type: "microbit_whentilted", x: 40, y: 380, fields: { DIRECTION: "left" }, next: count(10) },
      { type: "microbit_tilt", x: 320, y: 260, fields: { DIRECTION: "left" } }, { type: "microbit_whensound", x: 40, y: 500, fields: { LOUDNESS: "loud" }, next: { block: { type: "microbit_playsounduntildone", fields: { EFFECT: "giggle" }, next: count(100) } } }, { type: "microbit_button", x: 320, y: 330, fields: { BUTTON: "any" } },
      { type: "data_board", id: "B", x: 320, y: 400, fields: { TITLE: "" }, extraState: { cells: ["c"] } },
    ];
    p.variables = [{ id: "c", name: "次数", value: 0, shown: true, spriteId: she.id }];
    const button = page.locator("#guard"), connected = async () => /open/.test(await button.getAttribute("class")), board = async (on = true) => { await tap(button); await tap(page.locator(`#safe-microbit [data-value="${on}"]`)); }, ok = () => tap(page.locator("dialog .btn.main").last()), flag = page.locator("#flag"), main = page.locator("dialog .btn.main").last(), value = async () => Number(/次数\D*(-?\d+)/.exec(await page.locator('.blocklySvg > .blocklyWorkspace [data-id="B"]').textContent())?.[1]), until = async (to) => { for (let i = 0; i < 30 && (await value()) !== to; i++) await page.waitForTimeout(100); await page.waitForTimeout(600); assert.equal(await value(), to); };
    await openText(writeProject(p)); await page.waitForTimeout(500); await page.screenshot({ path: `tmp/microbit-blocks-${how}.png` });

    // no way to it: the rest of the project runs, and it is said
    await page.evaluate(() => Object.defineProperty(Navigator.prototype, "bluetooth", { configurable: true, get: () => undefined }));
    await tap(flag); await page.locator("#guard.wrong").waitFor(); assert.equal(await page.locator("dialog[open], .bar").count(), 0, "nothing asks"); await page.screenshot({ path: `tmp/microbit-none-${how}.png` });

    // one that can: from the beginning of the page
    await page.addInitScript(made); await page.reload(); await page.waitForSelector("#app:not([inert])"); await button.waitFor(); await page.waitForTimeout(500);
    await page.evaluate(() => { wire.answer = "NotFoundError"; });
    await board(); await page.screenshot({ path: `tmp/microbit-steps-${how}.png` }); assert.equal(await page.locator("dialog li").count(), 4); assert.match(await page.locator("dialog li a").first().getAttribute("href"), /assets\/microbit\/lilina-microbit-v2\.hex$/);
    await tap(main); await page.waitForTimeout(100); assert.equal(await page.locator("dialog .wrong").count(), 0, "picking none is no trouble");
    await page.evaluate(() => { wire.answer = "NetworkError"; }); await tap(main); await page.locator("dialog .wrong").waitFor(); await page.screenshot({ path: `tmp/microbit-failed-${how}.png` });
    await page.evaluate(() => { wire.answer = null; }); await tap(main); await page.locator("dialog .senses").waitFor(); assert.equal(await connected(), true);
    await page.evaluate(() => { wire.is = [254, 208, 0, 0, 1, 0, 0, 0, 0, 0]; }); // 30.4 degrees to the left, with A pressed
    await page.waitForFunction(() => /A ●/.test(document.querySelector("dialog .senses").textContent)); assert.match(await page.locator("dialog .senses").textContent(), /左 30°/); await page.screenshot({ path: `tmp/microbit-there-${how}.png` });
    await page.evaluate(() => { wire.is = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 76, 65, 1, 90, 0, 0]; }); await page.waitForFunction(() => /声音响度 90/.test(document.querySelector("dialog .senses").textContent)); assert.deepEqual(await page.evaluate(() => wire.told), [[0x90, 1]], "the microphone, for there is a block of it"); // our program
    await page.evaluate(() => { wire.is = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; }); await page.waitForTimeout(200); await tap(main); await ok(); await page.waitForTimeout(200); assert.equal(await value(), 0, "not while a window is open");

    // the scripts
    await page.evaluate(() => { wire.told = []; }); await tap(flag); await page.waitForTimeout(400);
    assert.deepEqual(await page.evaluate(() => wire.told.at(-1)), [0x81, ...Buffer.from("Hello!")]);
    const press = async (is) => { await page.evaluate((to) => { wire.is = to; }, is); await page.waitForTimeout(200); };
    await press([0, 0, 0, 0, 1, 0, 0, 0, 0, 0]); await until(1);
    await press([254, 208, 0, 0, 0, 0, 0, 0, 0, 0]); await until(11);
    await press([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 76, 65, 1, 250, 1, 0]); const [what, as, which] = await page.evaluate(() => wire.told.findLast((q) => q[0] > 0x90)); assert.deepEqual([what, which], [0x91, 0]); await until(11);
    await press([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 76, 65, 1, 0, 0, as]); await until(111); await page.screenshot({ path: `tmp/microbit-runs-${how}.png` });

    // the lights on the block: one on, and a way over three of them is one step to take back
    const lights = page.locator('.blocklySvg > .blocklyWorkspace [data-id="L"] .la-leds'), leds = async () => { const q = (await saved()).sprites.find((s) => s.id === she.id).scripts.blocks.find((b) => b.type === "event_onstage").next.block.inputs.LEDS; return (q.block ?? q.shadow).fields.LEDS; }, lit = async (to) => { for (let i = 0; i < 20 && (await leds()) !== to; i++) await page.waitForTimeout(100); assert.equal(await leds(), to); };
    await tap(lights); await page.locator(".leds button").first().waitFor(); await page.waitForTimeout(300); await page.screenshot({ path: `tmp/microbit-leds-${how}.png` }); assert.equal(await page.locator(".leds button").evaluateAll((l) => new Set([...l.map((q) => getComputedStyle(q).backgroundColor), getComputedStyle(document.querySelector(".blocklyDropDownDiv")).backgroundColor]).size), 3, "on, off and what is behind them");
    await tap(page.locator(".leds button").first()); await lit(`1${heart.slice(1)}`);
    const mid = async (i) => { const r = await page.locator(".leds button").nth(i).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, from = await mid(20), to = await mid(22);
    await u.hand.drag(from, to);
    await lit(`1${heart.slice(1, 20)}11100`);
    await page.keyboard.press("Escape"); await page.waitForTimeout(300); await tap(page.locator("#undo:visible, #undo-here:visible").first()); await lit(`1${heart.slice(1)}`);

    // it goes away by itself, and that is said
    await page.evaluate(() => wire.device.gatt.disconnect()); await page.waitForTimeout(200); assert.equal(await connected(), false);
    await board(); await tap(main); await page.locator("dialog .senses").waitFor(); await ok(); await ok(); assert.equal(await connected(), true);
    await u.menu("new"); await tap(page.locator("dialog .btn.danger")); await page.waitForTimeout(500); assert.equal(await connected(), false, "another project: shut"); await openText(writeProject(p)); await page.waitForTimeout(500);
    await page.locator(".blocklyToolboxCategory", { hasText: "micro:bit" }).click(); await page.waitForTimeout(700); await page.screenshot({ path: `tmp/microbit-palette-${how}.png` });
    assert.deepEqual(u.errors, []);

    // only to be played, from the disk
    const { html } = await exportPlay(u, "板子"), at = new URL(`../tmp/play-microbit-${how}.html`, import.meta.url); await writeFile(at, html);
    const play = await u.context.newPage(), errors = []; play.on("pageerror", (e) => errors.push(e.message)); await play.addInitScript(made); await u.page.close(); await play.bringToFront();
    await play.goto(at.href); await play.waitForSelector("#cover:not([hidden])"); const hit = (l) => (touch ? l.tap() : l.click());
    await hit(play.locator("#cover")); await play.waitForTimeout(400); assert.match(await play.locator("#microbit").getAttribute("class"), /wrong/); await play.screenshot({ path: `tmp/play-microbit-none-${how}.png` });
    await hit(play.locator("#microbit")); await hit(play.locator("dialog .btn.main")); await play.locator("dialog .senses").waitFor(); await play.screenshot({ path: `tmp/play-microbit-${how}.png` }); await hit(play.locator("dialog .btn.main"));
    await hit(play.locator("#again")); await play.waitForTimeout(400); assert.equal((await play.evaluate(() => wire.told.at(-1)))[0], 0x81); assert.deepEqual(errors, []);
    await u.context.close();
  });

  // ---- a project saved as one file only to be played: from the disk, and in a frame on somebody else's site, as on itch ----
  part("player", async () => {
    // a sound, then right and left move her; the space bar counts
    const p = newProject(), lilina = p.sprites.find((s) => s.name === "莉莉娜"), n = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    const go = (KEY, DX) => ({ type: "control_if", inputs: { COND: { block: { type: "sensing_key", fields: { KEY } } }, DO: { block: { type: "motion_changex", inputs: { DX: n(DX) } } } } });
    lilina.scripts.blocks = [
      { type: "event_onstage", x: 40, y: 40, next: { block: { type: "sound_play", inputs: { SOUND: { shadow: { type: "la_sound", fields: { SOUND: lilina.soundIds[0] } } } }, next: { block: { type: "motion_setx", inputs: { X: n(0) }, next: { block: { type: "control_forever", fields: { PACE: "frame" }, inputs: { DO: { block: { ...go("right", 6), next: { block: go("left", -6) } } } } } } } } } } },
      { type: "event_key", x: 40, y: 400, fields: { KEY: "space" }, next: { block: { type: "data_changecell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id: "count" } } } }, VALUE: n(1) } } } },
      { type: "data_board", x: 40, y: 560, fields: { TITLE: "" }, extraState: { cells: ["count"] } },
    ];
    p.variables = [{ id: "count", name: "次数", value: 0, shown: true, spriteId: lilina.id }];
    const u = await open({ width: 1440, height: 860 }, false);
    await u.openText(writeProject(p));
    await u.menu("take-away");
    await u.page.locator("dialog .btn.main:enabled").nth(1).waitFor();
    await u.page.waitForTimeout(200);
    await u.page.screenshot({ path: "tmp/export.png" });
    assert.equal(await u.page.evaluate(() => document.activeElement.tagName), "BUTTON", "no keyboard on a tablet until the name is touched");
    await u.page.keyboard.press("Escape");
    const { name, html } = await exportPlay(u, "跑步 <1>");
    assert.match(name, /^跑步 1-\d{8}-\d{4}\.html$/);
    assert.ok(html.length < 450e3, `${html.length}`);
    assert.doesNotMatch(html, /data-file="\.\/index\.html"/, "no editor in it");
    const inside = JSON.parse(/<script type="application\/json" id="lilinas-adventure-project">([\s\S]*?)<\/script>/.exec(html)[1]);
    assert.deepEqual(inside.sprites.find((s) => s.id === lilina.id).scripts.blocks.length, 3);
    assert.deepEqual(u.errors, []);

    const at = new URL("../tmp/play.html", import.meta.url), site = await serve(), browser = await launch();
    await writeFile(at, html);
    /** A page with the game in it, whoever's it is; what it asks of the network and of the device's storage is written down. */
    const visit = async (url, more = {}) => {
      const context = await browser.newContext({ locale: "zh-CN", viewport: { width: 960, height: 720 }, deviceScaleFactor: 2, ...more }), page = await context.newPage(), errors = [], asked = [];
      page.on("console", (m) => { if (["error", "warning"].includes(m.type())) errors.push(m.text()); });
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (r) => { if (!/^(?:data|blob):/.test(r.url())) asked.push(r.url()); });
      await page.addInitScript(() => {
        window.stored = [];
        for (const what of ["localStorage", "sessionStorage", "indexedDB", "caches", "cookieStore"]) Object.defineProperty(window, what, { get() { stored.push(what); throw new DOMException("no", "SecurityError"); } });
        const start = AudioBufferSourceNode.prototype.start;
        window.heard = [];
        AudioBufferSourceNode.prototype.start = function (...a) { heard.push(this.context.state); return start.apply(this, a); };
      });
      await page.goto(url);
      const game = page.frames().at(-1);
      await game.waitForSelector("#cover:not([hidden])");
      await page.waitForTimeout(300);
      /** Where she is: the middle of what differs from the empty stage. */
      const picture = () => game.evaluate(() => document.querySelector("#stage").toDataURL());
      const box = async () => { const r = await game.locator("#stage").boundingBox(); assert.ok(Math.abs(r.width / r.height - 4 / 3) < 0.02, `${r.width} × ${r.height}`); return r; };
      return { page, game, errors, asked, picture, box };
    };

    const disk = await visit(at.href);
    assert.deepEqual(disk.asked, [at.href], "nothing asked of the network");
    assert.equal(await disk.page.title(), "跑步 <1>");
    assert.equal(await disk.game.locator("#cover").innerText().then((t) => t.replace(/\s+/g, " ")), "跑步 <1> 点一下开始");
    await disk.page.screenshot({ path: "tmp/play-cover.png" });
    const first = await disk.picture();
    await disk.page.keyboard.down("ArrowRight"); await disk.page.waitForTimeout(300); await disk.page.keyboard.up("ArrowRight");
    assert.equal(await disk.picture(), first, "not before the first press");
    await disk.game.locator("#cover").click();
    await disk.page.waitForTimeout(300);
    assert.deepEqual(await disk.game.evaluate(() => heard), ["running"], "it can be heard");
    await disk.page.keyboard.down("ArrowRight"); await disk.page.waitForTimeout(300); await disk.page.keyboard.up("ArrowRight");
    const moved = await disk.picture();
    assert.notEqual(moved, first);
    await disk.page.keyboard.press("Space"); await disk.page.waitForTimeout(200);
    assert.notEqual(await disk.picture(), moved, "the count on the stage");
    await disk.page.screenshot({ path: "tmp/play.png" });
    await disk.game.locator("#again").click();
    await disk.page.waitForTimeout(300);
    assert.equal(await disk.game.evaluate(() => heard.length), 2, "from the start");
    for (const [width, height] of [[960, 720], [1400, 500], [400, 800], [320, 240]]) {
      await disk.page.setViewportSize({ width, height });
      await disk.page.waitForTimeout(150);
      const r = await disk.box();
      assert.ok(r.x >= -0.5 && r.y >= -0.5 && r.x + r.width <= width + 0.5 && r.y + r.height <= height + 0.5 && (Math.abs(r.width - width) < 2 || Math.abs(r.height - height) < 2), `as big as it can be in ${width} × ${height}`);
      assert.ok(Math.abs(await disk.game.evaluate(() => document.querySelector("#stage").width) - r.width * 2) < 3, "sharp");
    }
    assert.deepEqual(await disk.game.evaluate(() => stored), [], "nothing of the storage");
    assert.deepEqual(disk.errors, []);

    // somebody else's page, longer than the window, and a frame that may do nothing but run scripts
    site.newer.set("game.html", html).set("host.html", `<body style="height: 4000px"><p>itch</p><iframe src="${site.siteUrl}game.html" sandbox="allow-scripts" style="width: 640px; height: 480px"></iframe>`);
    const host = await visit(`${site.url}host.html`);
    await host.game.locator("#cover").click();
    await host.page.waitForTimeout(300);
    assert.deepEqual(await host.game.evaluate(() => heard), ["running"]);
    const still = await host.picture();
    for (const key of ["ArrowDown", "Space", "ArrowRight"]) { await host.page.keyboard.down(key); await host.page.waitForTimeout(250); await host.page.keyboard.up(key); }
    assert.notEqual(await host.picture(), still);
    assert.equal(await host.page.evaluate(() => scrollY), 0, "the page around it stays where it is");
    assert.deepEqual(await host.game.evaluate(() => stored), []);
    assert.deepEqual(host.errors, []);

    // a finger has the keys on the screen; upright they are under the stage, a telephone on its side has them beside it
    for (const [what, width, height] of [["ipad", 1133, 744], ["phone", 390, 750], ["side", 750, 340]]) {
      const t = await visit(at.href, { viewport: { width, height }, hasTouch: true, isMobile: true });
      await t.game.locator("#cover").tap();
      await t.page.waitForTimeout(300);
      const was = await t.picture(), key = await t.game.locator('#pad [data-key="right"]').boundingBox(), stage = await t.box();
      for (const k of await t.game.locator("#pad button").all()) {
        const r = await k.boundingBox();
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height, `${what}: a key is off the screen`);
        assert.ok(r.y >= stage.y + stage.height || r.x >= stage.x + stage.width || r.x + r.width <= stage.x, `${what}: a key is on the stage`);
      }
      const cdp = await t.page.context().newCDPSession(t.page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: key.x + key.width / 2, y: key.y + key.height / 2 }] });
      await t.page.waitForTimeout(300);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      assert.notEqual(await t.picture(), was, what);
      await t.page.screenshot({ path: `tmp/play-${what}.png` });
      assert.deepEqual(t.errors, []);
    }

    // the whole screen, and back; in the frame above, which may not have it, there is no button for it
    assert.equal(await host.game.locator("#full").isVisible(), false);
    const wide = await visit(at.href), full = wide.game.locator("#full"), taken = () => wide.game.evaluate(() => document.fullscreenElement === document.documentElement);
    await full.click(); await wide.page.waitForTimeout(500);
    assert.equal(await taken(), true); assert.equal(await full.getAttribute("aria-pressed"), "true");
    await wide.game.locator("#cover").click(); await wide.page.keyboard.press("Space"); await wide.page.waitForTimeout(200);
    assert.equal(await taken(), true, "the space bar is the game's");
    await wide.box(); await wide.page.screenshot({ path: "tmp/play-full.png" });
    await full.click(); await wide.page.waitForTimeout(500);
    assert.equal(await taken(), false); assert.equal(await full.getAttribute("aria-pressed"), "false");
    assert.deepEqual(wide.errors, []);

    // an iPhone has no whole screen for a page: no button, and how to be rid of the address bar, if the page is at an address
    const iphone = { viewport: { width: 390, height: 750 }, hasTouch: true, isMobile: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1" };
    for (const [url, said] of [["https://play.test/", true], [at.href, false]]) {
      const context = await browser.newContext({ locale: "zh-CN", deviceScaleFactor: 2, ...iphone }), page = await context.newPage();
      await page.addInitScript(() => Object.defineProperty(Document.prototype, "fullscreenEnabled", { get: () => false }));
      await page.route("https://play.test/", (r) => r.fulfill({ contentType: "text/html", body: html }));
      await page.goto(url);
      await page.locator("#cover").waitFor();
      assert.equal(await page.locator("#full").isVisible(), false);
      assert.equal(await page.locator("#home").isVisible(), said, url);
      await page.screenshot({ path: `tmp/play-iphone-${said}.png` });
      await context.close();
    }

    // without a project, or with one that is none, it says so
    for (const [text, said] of [["", "这一页里没有作品"], ["{}", "打不开"]]) {
      const page = await browser.newPage({ locale: "zh-CN" });
      await writeFile(at, html.replace(/(id="lilinas-adventure-project">)[\s\S]*?(<\/script>)/, (_, a, b) => a + text + b));
      await page.goto(at.href);
      await page.locator("#broken").waitFor();
      assert.match(await page.locator("body").innerText(), new RegExp(said));
    }
    site.close();
  });

  // ---- the editor saved as one file, opened from the disk without a network ----
  part("frozen", async () => {
    const online = await open({ width: 1440, height: 860 }, false);
    await online.take("动作", "motion_move", { x: 420, y: 200 });
    await online.page.waitForTimeout(700);
    const { name, html } = await exportEditor(online);
    assert.match(name, /^莉莉娜的大冒险编辑器-v[\d.]+-[\d-]+\.html$/);
    assert.doesNotMatch(html, /savedWith/, "no project in it");
    await online.page.screenshot({ path: "tmp/export.png" });
    assert.deepEqual(online.errors, []);

    const at = new URL("../tmp/frozen-editor.html", import.meta.url);
    await writeFile(at, html);
    const u = await open({ width: 1440, height: 860 }, false, "zh-CN", at.href), { page } = u, asked = [];
    await page.context().setOffline(true);
    page.on("request", (r) => { if (!/^(?:data|blob):/.test(r.url()) && r.url() !== at.href) asked.push(r.url()); });
    await page.reload();
    await page.waitForSelector("#app:not([inert])");
    await page.waitForTimeout(400);
    assert.equal(await page.locator("#version").textContent(), name.match(/v[\d.]+/)[0]);
    assert.equal(await page.title(), "莉莉娜的大冒险");
    assert.ok(await page.evaluate(() => [...document.images].every((i) => i.complete && i.naturalWidth)), "the pictures on the page");
    await u.look("stage", "right");
    await u.take("动作", "motion_move", { x: 420, y: 200 });
    await u.hand.twice(await u.onCode("motion_move"));
    assert.deepEqual(await u.pos("莉莉娜"), [-70, 0], "blocks run");
    await u.category("声音");
    await u.hand.twice(await u.grip("sound_play", ".blocklyFlyout"));
    assert.equal(await page.evaluate(() => window.heard.length), 1, "it can be heard");
    await page.waitForTimeout(700);
    await page.screenshot({ path: "tmp/frozen.png" });
    const slots = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(":project")));
    assert.deepEqual(slots.map((k) => k.split(":project:")[1]), [name.match(/v[\d.]+-[\d-]+/)[0]], "its own slot, not that of another version on the same disk");
    await page.reload();
    await page.waitForSelector("#app:not([inert])");
    assert.ok(await u.onCode("motion_move"), "autosaved");

    // save, start anew, open again
    const [d] = await Promise.all([page.waitForEvent("download"), u.menu("save")]), text = await readFile(await d.path(), "utf8");
    await u.menu("new");
    await u.tap(page.locator("dialog .btn.danger"));
    await page.waitForTimeout(400);
    assert.equal(await u.onCode("motion_move"), null);
    await u.openText(text);
    assert.ok(await u.onCode("motion_move"), "opened again");

    await u.menu("about");
    assert.equal(await page.locator("dialog .btn").count(), 0, "no looking for updates");
    await page.keyboard.press("Escape");
    assert.equal((await exportEditor(u)).html, html, "it makes the same file again");
    assert.match((await exportPlay(u, "甲/乙")).html, /<title>甲\/乙<\/title>[\s\S]*id="lilinas-adventure-project">\{/, "and one only to be played");
    assert.deepEqual(asked, [], "nothing asked of the network");
    assert.deepEqual(u.errors, []);
    await online.context.close();
  });

  part("collection", async () => {
    const u = await open({ width: 1133, height: 744 }, true);
    const { page, context, menu, tap } = u;
    const first = newProject(), other = newProject();
    first.sprites[0].scripts.blocks = [{ type: "event_onstage", x: 20, y: 20 }];
    other.sprites[0].scripts.blocks = [{ type: "datetime_now", x: 20, y: 20 }];
    await u.openText(writeProject(first));
    await menu("take-away");
    await page.locator(".take-name input").fill("同名");
    await page.locator(".take-options summary").last().click();
    const optional = page.locator(".pack-choices input"), info = page.locator('.pack-choices input[value="information"]');
    for (const box of await optional.all()) await box.uncheck();
    await page.locator(".take-options summary").first().click();
    const add = async () => {
      const [picker] = await Promise.all([page.waitForEvent("filechooser"), page.locator(".add-game").click()]);
      await picker.setFiles([{ name: "坏.json", mimeType: "application/json", buffer: Buffer.from("{broken") },
        { name: "同名.json", mimeType: "application/json", buffer: Buffer.from(writeProject(other)) }]);
      await page.locator(".extra-game").waitFor();
      assert.ok(await info.isChecked() && await info.isDisabled());
      assert.match(await page.locator(".add-error").textContent(), /坏/);
    };
    await add();
    await page.locator(".extra-game button").click();
    assert.ok(!await info.isChecked() && !await info.isDisabled());
    await add();
    await page.screenshot({ path: "tmp/collection-export.png" });
    const download = async () => {
      const [file] = await Promise.all([page.waitForEvent("download"), page.locator("dialog .take button").first().click()]);
      return readFile(await file.path(), "utf8");
    };
    const html = await download(), packed = gunzipSync(Buffer.from(/data-file="\.\/dist\/block-packs\.js"[^>]*>([^<]+)/.exec(html)[1], "base64")).toString();
    assert.match(packed, /datetime_now/);
    assert.doesNotMatch(packed, /ai_draw|microbit_show|op_sqrt/);
    assert.equal(html.match(/data-file="\.\/index.html"/g).length, 1);
    const at = new URL("../tmp/collection.html", import.meta.url);
    await writeFile(at, html);
    await context.setOffline(true);
    await page.goto(at.href);
    const edit = async () => {
      await page.waitForSelector("#edit:visible");
      assert.equal(await page.evaluate(() => singleFile.files.size), 4);
      await tap(page.locator("#edit"));
      await page.waitForSelector("#app:not([inert])");
      assert.equal(await page.title(), "同名");
    };
    const change = async (number) => {
      const choice = page.locator("dialog[open] button", { hasText: number + " · 同名" });
      await Promise.all([page.waitForEvent("load"), choice.click()]);
      await page.waitForSelector("#cover:visible");
      assert.ok(page.url().endsWith("#game-" + number));
    };
    const block = type => page.locator(".blocklySvg > .blocklyWorkspace ." + type);
    await page.waitForSelector("#cover:visible");
    await page.locator("#switch-game").click();
    await change(2); await edit();
    await block("datetime_now").first().waitFor({ state: "attached" });
    assert.equal(await page.locator(".blocklyFlyout .ai_draw").count(), 0);
    await page.keyboard.press("Tab");
    await page.locator(".finder input").fill("microbit_show");
    assert.equal(await page.locator(".finder-row").count(), 0);
    await page.keyboard.press("Escape");
    await menu("new"); await tap(page.locator("dialog[open] .btn.danger"));
    await menu("games"); await change(1); await edit();
    await block("event_onstage").first().waitFor({ state: "attached" });
    await menu("games"); await change(2); await edit();
    assert.equal(await block("datetime_now").count(), 0, "the second draft stayed empty");
    await menu("restore"); await tap(page.locator("dialog[open] .btn.danger"));
    await block("datetime_now").first().waitFor({ state: "attached" });
    await menu("take-away");
    assert.equal(await optional.count(), 1, "the exported palette stays slim");
    await page.locator(".take-options summary").first().click();
    await page.getByText("加入其余原作").click();
    assert.equal((await download()).match(/id="lilinas-example-/g).length, 2);
    assert.deepEqual(u.errors, []);
    await context.close();
  });

  part("editable", async () => {
    const u = await open({ width: 1280, height: 840 }, true);
    const { page, menu, tap, context } = u;
    const p = newProject(), s = p.sprites.find((q) => q.name === "莉莉娜");
    s.scripts.blocks = [0, 3000].map((x) => ({ type: "event_onstage", x, y: 20 }));
    await u.openText(writeProject(p));
    const take = async (first) => {
      await menu("take-away");
      const name = page.locator(".take-name input"), pad = page.locator(".take-pad input");
      if (first) { await name.fill("同名"); await pad.uncheck(); }
      assert.equal(await pad.isChecked(), false);
      assert.equal(await name.inputValue(), "同名");
      const button = page.locator("dialog .take button").first();
      assert.equal(await button.textContent(), "导出可编辑游戏");
      await page.waitForSelector("dialog .take:first-of-type button:enabled");
      const [d] = await Promise.all([page.waitForEvent("download"), tap(button)]);
      return readFile(await d.path(), "utf8");
    };
    const html = await take(true);
    const file = new URL("../tmp/editable.html", import.meta.url);
    await writeFile(file, html);
    await context.setOffline(true);
    const enter = async (play) => {
      await page.goto(file.href);
      await page.waitForSelector("#edit:visible");
      assert.equal(await page.locator("#pad").isVisible(), false);
      assert.equal(await page.evaluate(() => singleFile.files.has("./index.html")), false);
      assert.equal(await page.locator("#blockly").count(), 0);
      if (play) {
        await tap(page.locator("#cover"));
        await tap(page.locator("#full"));
        await page.waitForFunction(() => !!document.fullscreenElement);
      }
      await tap(page.locator("#edit"));
      await page.waitForSelector("#app:not([inert])");
      assert.equal(await page.evaluate(() => singleFile.files.has("./index.html")), true);
    };
    await enter(true);
    const [fileSaved] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Meta+s")]);
    assert.equal(JSON.parse(await readFile(await fileSaved.path(), "utf8")).sprites.find(q => q.name === "莉莉娜").scripts.blocks.length, 2);
    const status = page.locator("#bar-save");
    assert.ok((await status.textContent()).includes(fileSaved.suggestedFilename()));
    await page.evaluate(() => {
      Object.defineProperties(navigator, {
        maxTouchPoints: { configurable: true, value: 5 },
        canShare: { configurable: true, value: () => true },
        share: { configurable: true, value: async () => { throw new DOMException("cancel", "AbortError"); } },
      });
    });
    await page.keyboard.press("Meta+s");
    assert.equal(await status.textContent(), "已取消保存");
    await page.evaluate(() => { delete navigator.maxTouchPoints; delete navigator.share; delete navigator.canShare; });
    const hats = page.locator(".blocklySvg > .blocklyWorkspace .event_onstage");
    assert.equal(await hats.count(), 2);
    await tap(page.locator(".block-map button"));
    await page.waitForSelector(".block-map canvas:visible");
    assert.match(await page.locator(".block-map button").textContent(), /2 块/);
    const map = await page.locator(".block-map canvas").boundingBox();
    for (const rel of [.95, .05]) {
      await page.touchscreen.tap(map.x + map.width * rel, map.y + map.height / 2);
      await page.waitForTimeout(350);
      assert.equal(await hats.filter({ visible: true }).count(), 1);
      assert.equal(await hats.nth(rel > .5 ? 1 : 0).isVisible(), true);
    }
    await menu("new");
    await tap(page.locator("dialog[open] .btn.danger"));
    await page.waitForTimeout(800);
    assert.equal(await hats.count(), 0);
    const copy = await take(false);
    const id = (text) => text.match(/id="(lilinas-example-[^"]+)"/)[1];
    assert.notEqual(id(html), id(copy));
    assert.equal(JSON.parse(copy.match(/<script type="application\/json"[^>]*>(.*?)<\/script>/s)[1]).sprites.flatMap((q) => q.scripts.blocks).length, 0);
    await enter(false);
    assert.equal(await hats.count(), 0);
    await menu("restore"); await page.keyboard.press("Escape"); await page.waitForTimeout(250);
    assert.equal(await hats.count(), 0);
    await menu("restore");
    const [beforeReset] = await Promise.all([page.waitForEvent("download"),tap(page.locator("dialog[open] .sheet-row button").first())]);
    assert.equal(JSON.parse(await readFile(await beforeReset.path(),"utf8")).sprites.flatMap(q=>q.scripts.blocks).length,0);
    await hats.first().waitFor({ state: "attached" });
    await enter(false);
    assert.equal(await hats.count(), 2);
    await writeFile(file, copy);
    await enter(false);
    assert.equal(await hats.count(), 0);
    assert.deepEqual(u.errors, []);
    await context.close();
  });

  // The same editor at the same address can be packaged with different examples.
  part("example", async () => {
    const { EXAMPLE_PREFIX } = await import("../src/ids.ts");
    const u = await open({ width: 1440, height: 860 }, false);
    const { html } = await exportEditor(u);
    await u.context.close();
    const file = new URL("../tmp/example-slot.html", import.meta.url);
    const pack = async (name) => {
      const json = writeProject(chaseWork()).replaceAll("<", "\\u003c");
      await writeFile(file, html.replace("<body>", () => `<body><script type="application/json" id="${EXAMPLE_PREFIX}${name}">${json}</script>`));
    };
    await pack("one");
    const editor = await open({ width: 1440, height: 860 }, false, "zh-CN", file.href);
    const { page, menu, tap } = editor;
    const hats = page.locator(".blocklySvg > .blocklyWorkspace .event_onstage");
    // This script starts at x=2960, beyond the initial view. Navigate to it before checking visibility.
    const showHat = async () => {
      await hats.first().waitFor({ state: "attached" });
      await tap(page.locator(".block-map button"));
      const map = await page.locator(".block-map canvas").boundingBox();
      await page.mouse.click(map.x + map.width * .81, map.y + map.height * .38);
      await hats.first().waitFor({ timeout: 5000 });
    };
    await showHat();
    await menu("new");
    const sure = page.locator("dialog[open] .btn.danger");
    if (await sure.count()) await tap(sure);
    await page.waitForTimeout(800);
    assert.equal(await hats.count(), 0);
    const reload = async () => { await page.reload(); await page.waitForSelector("#app:not([inert])"); };
    await pack("two"); await reload();
    await showHat();
    await pack("one"); await reload();
    assert.equal(await hats.count(), 0);
    assert.deepEqual(editor.errors, []);
    await editor.context.close();
  });

  // GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
  // A fresh editor with cached CSS lost the card's touch-action rule for ten minutes on /dev/.
  part("devcache", async () => {
    const worker = await readFile(new URL("../service-worker.js", import.meta.url));
    let action = "auto";
    const site = createHttp((req,res) => {
      const send = (mime,body,ttl=0) => {
        res.writeHead(200,{"Content-Type":mime,"Cache-Control":"max-age="+ttl});
        res.end(body);
      };
      switch(req.url) {
        case "/dev/service-worker.js": return send("text/javascript",worker);
        case "/dev/own-files.js": return send("text/javascript",'self.LILINA_FILES=["./styles.css","./index.html"];');
        case "/dev/styles.css": return send("text/css",".card { touch-action: "+action+" }",600);
        case "/dev/dist/lilinas-adventure-test.mjs": return send("text/javascript","");
        case "/dev/": case "/dev/index.html": return send("text/html",
          '<link rel="stylesheet" href="./styles.css"><div class="card">'+action+'</div><script type="module" src="./dist/lilinas-adventure-test.mjs"></script>',600);
        default: res.writeHead(404);res.end();
      }
    });
    await new Promise(resolve=>site.listen(0,"127.0.0.1",resolve));
    const context = await (await launch()).newContext();
    try {
      const page = await context.newPage();
      const card = () => page.locator(".card").evaluate(e=>getComputedStyle(e).touchAction);
      await page.goto("http://127.0.0.1:"+site.address().port+"/dev/");
      await page.evaluate(async()=>{ await navigator.serviceWorker.register("./service-worker.js"); await navigator.serviceWorker.ready; });
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
      await page.reload();
      assert.equal(await card(),"auto");
      action = "none";
      const next = await context.newPage();
      await next.goto(page.url());
      assert.equal(await next.locator(".card").textContent(),"none","an ordinary new visit must not open an expired entry page");
      await next.close();
      await page.reload();
      assert.equal(await card(),"none","the new touch rule is in force before the HTTP cache expires");
      await context.setOffline(true);
      await page.reload();
      assert.equal(await card(),"none","offline still has the new touch rule");
    } finally { await context.close(); site.close(); }
  });

  // ---- the site moves on while this version is still what opens: it can be saved first ----
  part("update", async () => {
    const site = await serve(), files = ({ page }) => page.evaluate(async () => (await (await caches.open("lilinas-adventure-kept")).keys()).map((r) => new URL(r.url).pathname));
    try {
      const u = await open({ width: 1440, height: 860 }, false, "zh-CN", site.siteUrl), { page, tap } = u, bar = page.locator("#bar-update");
      await page.evaluate(() => navigator.serviceWorker.ready);
      const kept = async (name) => { for (let i = 0; i < 60; i++) { const f = await files(u); if (f.length && f.length === await page.evaluate(() => LILINA_FILES.length + 1) && f.every((p) => p.includes(name))) return f.length; await page.waitForTimeout(400); } throw new Error(`no set of ${name} is kept`); };
      const index = await readFile(new URL("../index.html", import.meta.url), "utf8"), program = index.match(/dist\/lilinas-adventure-[a-z0-9]+\.mjs/)[0];
      await kept(program.split("/")[1]);
      await u.take("动作", "motion_move", { x: 420, y: 200 });
      await page.waitForTimeout(700);

      const next = program.replace(/-[a-z0-9]+\.mjs/, "-next.mjs");
      site.newer.set("index.html", index.replace(program, next)).set(next, `${await readFile(new URL(`../${program}`, import.meta.url), "utf8")}\n//`).set("styles.css", `${await readFile(new URL("../styles.css", import.meta.url), "utf8")}/* newer */`);
      await page.reload();
      await bar.waitFor();
      await page.waitForTimeout(1000); // by now the new files are over the old ones
      assert.match(await page.evaluate(() => document.querySelector("script[type=module]").src), new RegExp(program), "still this version");
      assert.match(await bar.innerText(), /有新版本/);
      const other = await page.context().newPage(); // a second tab gets the new version and keeps that, while this one is still open
      await other.goto(site.siteUrl);
      await other.waitForFunction((n) => document.querySelector("script[type=module]")?.src.endsWith(n), next);
      for (let i = 0; !(await files(u)).some((p) => p.includes("-next.mjs/LICENSE")); i++) { assert.ok(i < 60, "the new one is kept too"); await page.waitForTimeout(400); }
      await page.waitForTimeout(500);
      await other.close();
      await page.bringToFront();
      const downloads = [];
      page.on("download", (d) => downloads.push(d));
      await tap(bar.locator(".btn").first());
      await page.waitForFunction(() => document.querySelector("#toast").classList.contains("on"));
      await page.waitForTimeout(500);
      assert.match(await page.locator("#toast").textContent(), /^存成了 [^ ]+\.json, [^ ]+\.html$/);
      assert.deepEqual(downloads.map((d) => d.suggestedFilename().split(".").pop()), ["json", "html"]);
      const [project, editor] = await Promise.all(downloads.map(async (d) => readFile(await d.path(), "utf8")));
      assert.equal(JSON.parse(project).sprites[0].scripts.blocks[0].type, "motion_move");
      assert.ok(editor.includes(program) && !editor.includes(next));
      const styles = gunzipSync(Buffer.from(/data-file="\.\/styles\.css"[^>]*>([^<]+)/.exec(editor)[1], "base64")).toString();
      assert.doesNotMatch(styles, /newer/, "all of it is this version");
      await page.screenshot({ path: "tmp/update.png" });

      await tap(bar.locator(".btn").last());
      await page.waitForFunction((n) => document.querySelector("script[type=module]")?.src.endsWith(n), next);
      await page.waitForSelector("#app:not([inert])");
      assert.match(await page.evaluate(async () => (await (await fetch("./styles.css")).text())), /newer/, "with its own styles");
      assert.ok(await u.onCode("motion_move"), "the project came along");
      await kept(next.split("/")[1]); // that one and no other
      assert.deepEqual(u.errors, []);
    } finally { site.close(); }
  });

  // ---- iPad mini on its side, with a finger ----
  part("ipad", async () => {
    const u = await open({ width: 1133, height: 744 }, true);
    const { page, hand, tap, take, onCode, pos, saved } = u;
    assert.equal(await page.title(), "莉莉娜的大冒险");
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /Lilina|Adventure/i);
    assert.deepEqual(await pos("莉莉娜"), [-80, 0]);

    // one block, double-tapped: she moves
    await take("动作", "motion_move", { x: 420, y: 200 });
    assert.ok(await onCode("motion_move"), "block landed on the workspace");
    assert.equal(await page.locator("#hint").textContent(), "");
    await hand.twice(await onCode("motion_move"));
    assert.deepEqual(await pos("莉莉娜"), [-70, 0], "a double tap = 10 steps");

    // a double tap in the palette runs it too
    const turn = await u.grip("motion_move", ".blocklyFlyout");
    await hand.twice(turn);
    assert.deepEqual(await pos("莉莉娜"), [-60, 0], "palette block runs");

    // the number, through the keypad
    const field = await page.locator(".blocklySvg > .blocklyWorkspace .blocklyDraggable .blocklyDraggable").first().boundingBox();
    await hand.press({ x: field.x + field.width / 2, y: field.y + field.height / 2 });
    await page.waitForSelector("dialog .numpad");
    await page.screenshot({ path: "tmp/keypad.png" });
    for (const k of ["2", "5"]) await tap(page.locator(".numpad .btn", { hasText: k }));
    await tap(page.locator("dialog .btn.main"));
    await page.waitForTimeout(200);
    await hand.twice(await onCode("motion_move"));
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
    await hand.twice(await onCode("motion_move"));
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
    await take("生命周期", "event_onstage", { x: m.left, y: m.top - 40 });
    await page.waitForTimeout(700);
    let p = await saved();
    let tree = p.sprites[0].scripts.blocks;
    assert.equal(tree.length, 1, "everything is one stack");
    assert.equal(tree[0].type, "event_onstage");
    assert.equal(tree[0].next.block.type, "control_repeat");
    assert.equal(tree[0].next.block.inputs.DO.block.type, "motion_move");
    assert.equal(tree[0].next.block.fields.PACE, "none"); // all ten at once would be over before one sees it
    { const r = await page.locator(".blocklySvg > .blocklyWorkspace .control_repeat > .blocklyPath").first().boundingBox(); await hand.press({ x: r.x + 4, y: r.y + 20 }); } await page.waitForTimeout(700); await tap(page.locator(".blocklySvg > .blocklyWorkspace .control_repeat > .blocklyDropdownField:not(.la-swap)").first());
    await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: "每一帧" })); await page.waitForTimeout(300);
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
    await u.stageView("editor"); // the flag went over to the game
    await hand.drag(at(220, 0), at(-100, -60));
    await page.waitForTimeout(700); // right after a quick drag Chromium swallows a tap as part of the fling
    const [hx, hy] = await pos("莉莉娜");
    assert.ok(Math.abs(hx + 100) <= 2 && Math.abs(hy + 60) <= 2, `dragged to ${hx} ${hy}`);
    await tap(page.locator(".card", { hasText: "锤子" }));
    await page.waitForTimeout(300);
    assert.equal(await onCode("motion_move"), null, "the hammer has its own scripts");
    await take("外观", "looks_nextcostume", { x: 420, y: 200 });
    await take("侦测", "event_click", { x: 420, y: 162 });
    await page.waitForTimeout(700); // as above
    await u.stageView("game");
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
    const taken = () => page.evaluate(() => document.fullscreenElement === document.documentElement);
    await tap(page.locator("#full")); await page.waitForTimeout(500);
    assert.equal(await taken(), true, "the whole screen");
    await page.screenshot({ path: "tmp/play-full-editor.png" });
    await tap(page.locator("#big")); await page.waitForTimeout(500);
    assert.equal(await taken(), false, "small again, and out of the whole screen");
    assert.equal(await page.locator("#full").isVisible(), false);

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
  });

  // ---- finding a block by typing ----
  part("find", async () => {
    const u = await open({ width: 1440, height: 860 }, false);
    const { page, hand, take, onCode, saved, errors } = u;
    const input = page.locator(".finder input"), rows = page.locator(".finder-row"), blocks = async () => (await page.waitForTimeout(700), (await saved())?.sprites[0].scripts.blocks ?? []);
    assert.match(await page.locator("#hint").textContent(), /Tab/);
    // Tab, letters, Enter: it hangs on the mouse until the next press
    await page.mouse.move(600, 200);
    await page.keyboard.press("Tab");
    await page.waitForSelector(".finder");
    assert.ok(await rows.count() > 90, "everything is there to begin with");
    await page.screenshot({ path: "tmp/find-all.png" });
    await page.keyboard.type("重复次");
    await page.screenshot({ path: "tmp/find.png" });
    assert.match(await rows.first().textContent(), /重复.*次/);
    await page.keyboard.press("Enter");
    assert.equal(await page.locator(".finder").count(), 0);
    await page.mouse.move(560, 260, { steps: 5 });
    await page.screenshot({ path: "tmp/find-carry.png" });
    await hand.press({ x: 560, y: 260 });
    const loop = await onCode("control_repeat");
    assert.ok(loop && Math.abs(loop.left - 560) < 25 && Math.abs(loop.top - 260) < 30, `put down at the mouse: ${JSON.stringify(loop)}`);
    // straight out of the list, into the loop; a wheel on the way changes nothing
    // the middle button moves the scripts, on a block as well, and nothing else
    {
      const kept = await blocks(), g = await onCode("control_repeat");
      await page.mouse.move(g.x, g.y); await page.mouse.down({ button: "middle" }); await page.mouse.move(g.x + 90, g.y + 60, { steps: 5 }); await page.mouse.up({ button: "middle" });
      const now = await onCode("control_repeat");
      assert.ok(Math.abs(now.left - g.left - 90) < 2 && Math.abs(now.top - g.top - 60) < 2, `moved along: ${JSON.stringify([g, now])}`);
      await page.mouse.move(g.x + 200, g.y + 200);
      assert.equal((await onCode("control_repeat")).left, now.left, "let go");
      await page.mouse.move(700, 500); await page.mouse.down({ button: "middle" }); await page.mouse.move(610, 440, { steps: 5 }); await page.mouse.up({ button: "middle" });
      assert.ok(Math.abs((await onCode("control_repeat")).left - g.left) < 2);
      assert.deepEqual(await blocks(), kept);
      assert.equal(await page.locator(".finder").count(), 0);
    }
    await page.mouse.click(700, 500, { button: "right" });
    await page.screenshot({ path: "tmp/find-menu.png" });
    await page.locator(".blocklyContextMenu .blocklyMenuItem").first().click();
    await page.waitForSelector(".finder");
    await page.keyboard.type("移动");
    const r = await rows.first().boundingBox();
    await hand.drag({ x: r.x + 20, y: r.y + 14 }, { x: loop.left + 24, y: loop.top + 46 });
    let tree = await blocks();
    assert.equal(tree.length, 1);
    assert.equal(tree[0].inputs.DO.block.type, "motion_move");
    // English, and the letters of the Chinese words; the way Scratch users type them
    await page.mouse.move(700, 500);
    for (const [typed, first] of [["repeat", /重复.*次/], ["chongfu", /重复/], ["if", /如果/], ["ruguo", /如果/], ["ydcz", /移到.*锤子/]]) {
      await page.keyboard.press("Tab"); await page.waitForSelector(".finder");
      await page.keyboard.type(typed);
      assert.match(await rows.first().textContent(), first, typed);
      if (typed === "chongfu") await page.screenshot({ path: "tmp/find-pinyin.png" });
      await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
    }
    // a click on the row, then a click where it goes; what is picked in the menu comes along, also in the grey block in a slot
    await page.keyboard.down("Shift"); await page.mouse.click(700, 500); await page.keyboard.up("Shift");
    await page.keyboard.type("锤子");
    assert.ok((await rows.allTextContents()).some((t) => t.includes("生成")));
    await rows.filter({ hasText: "碰到" }).first().click();
    await page.mouse.move(800, 600, { steps: 4 });
    await hand.press({ x: 800, y: 600 });
    tree = await blocks();
    assert.equal(tree.find((b) => b.type === "sensing_touching").fields.TARGET, JSON.parse(JSON.stringify((await saved()).sprites[1].id)));
    // one undo takes it away again; Escape throws away what hangs on the mouse
    await page.locator("#undo").click();
    assert.equal((await blocks()).length, 1);
    await page.mouse.move(700, 500);
    await page.keyboard.press("Tab"); await page.keyboard.type("sin"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
    await page.mouse.move(720, 520); await page.keyboard.press("Escape");
    assert.equal((await blocks()).length, 1);
    assert.equal(await onCode("op_fn1"), null);
    // the press that puts it down does nothing else: over the sprite cards the scripts of the other sprite stay closed
    await page.mouse.move(700, 500);
    await page.keyboard.press("Tab"); await page.keyboard.type("max"); await page.keyboard.press("Enter");
    await page.locator(".card", { hasText: "锤子" }).click();
    assert.equal(await page.locator(".card.on span").textContent(), "莉莉娜");
    await page.waitForTimeout(200);
    await page.locator("#undo").click();
    // a variable, by its name: the block that names it, and no other, since nothing has a menu of variables; no mouse over the scripts: it lands in the window's place
    await take("变量", "data_importboard", { x: 520, y: 480 }); { const r = await page.locator(".blocklySvg > .blocklyWorkspace .data_importboard > .la-sign").first().boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); }
    await page.waitForTimeout(300); await page.keyboard.type("分数"); await page.keyboard.press("Enter"); await page.waitForTimeout(400);
    await page.locator("#stage").hover();
    await page.keyboard.press("Tab"); await page.keyboard.type("分数");
    { const has = (await rows.allTextContents()).map((q) => q.includes("分数")); assert.deepEqual([has.slice(0, 4), has.slice(4).includes(true)], [[true, true, true, true], false], "variable, the two that divide (分数线), and screen anchoring (分数), before those that have the two only apart from each other"); }
    assert.equal(await rows.filter({hasText:"跟着屏幕"}).count(), 1);
    assert.equal(await rows.filter({hasText:"分数线"}).count(), 2); assert.equal(await rows.first().textContent(), "分数", "the variable first");
    await page.keyboard.press("Escape"); assert.equal(await input.inputValue(), "");
    await page.keyboard.type("赋值"); await page.keyboard.press("Enter"); await page.waitForTimeout(500);
    assert.ok((await blocks()).some((b) => b.type === "data_setcell"));
    // Tab is a letter's neighbour, not a key of the game; no window while the stage is enlarged
    await page.locator("#big").click(); await page.keyboard.press("Tab"); assert.equal(await page.locator(".finder").count(), 0); await page.locator("#big").click();
    // nothing found, and a press elsewhere closes it
    await page.keyboard.press("Tab"); await page.keyboard.type("没有这块");
    assert.equal(await rows.count(), 0); await page.keyboard.press("Enter");
    await page.mouse.click(600, 700); assert.equal(await page.locator(".finder").count(), 0);
    assert.deepEqual(errors, []);
    await u.context.close();
  });
  // ---- copying as in Scratch, several blocks at once, another sprite ----
  both("instead", async (touch) => {
    const u = await open({ width: 1366, height: 1024 }, touch);
    const { page, hand, tap, saved, errors, openText } = u;
    const q = await (async () => { const [d] = await Promise.all([page.waitForEvent("download"), u.menu("save")]); return JSON.parse(await readFile(await d.path(), "utf8")); })(), n = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), move = (id, x) => ({ type: "motion_move", id, inputs: { STEPS: n(x) } });
    q.sprites[0].scripts = { languageVersion: 0, blocks: [
      { type: "event_onstage", id: "hat", x: 40, y: 40, next: { block: { type: "control_repeat", fields: { PACE: "frame" }, id: "loop", inputs: { TIMES: n(7), DO: { block: move("in", 3) } }, next: { block: move("after", 4) } } } },
      { type: "motion_move", id: "outer", x: 40, y: 330, inputs: { STEPS: { ...n(1), block: { type: "op_round", id: "value", inputs: { A: { ...n(0), block: { type: "op_fn2", id: "angle", fields: { FN: "atan2" }, inputs: { A: n(8), B: n(6) } } } } } } } },
    ] };
    await openText(JSON.stringify(q));
    if (await page.locator("dialog[open]").count()) await tap(page.locator("dialog .btn.danger"));
    await page.waitForTimeout(700);
    const field = (id) => page.evaluate((i) => { const b = document.querySelector(`.blocklySvg > .blocklyWorkspace [data-id="${i}"]`), r = (b.querySelector(":scope > .la-swap") ?? b.querySelector(":scope > .blocklyDropdownField")).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, id);
    const swap = async (id, text) => { await hand.press(await field(id)); const items = page.locator(".blocklyDropDownDiv .blocklyMenuItem"); await items.first().waitFor(); const said = await items.allTextContents(); await tap(items.filter({ hasText: text }).first()); await page.waitForTimeout(150); return said; };
    const scripts = async () => { await page.waitForTimeout(750); return (await saved()).sprites[0].scripts.blocks.filter((b) => !/board$/.test(b.type)); };
    await u.take("动作", "motion_move", { x: 700, y: 700 }); // nothing is saved before something is changed
    const before = await scripts();

    // a loop into another one: what is in it, before it and after it stays; the count has no place there
    const loops = await swap("loop", /^重复，直到/); assert.equal(loops.length, 9, loops.join());
    let loop = (await scripts())[0].next.block;
    assert.equal(loop.type, "control_dountil"); assert.equal(loop.id, "loop"); assert.equal(loop.inputs.DO.block.id, "in"); assert.equal(loop.next.block.id, "after"); assert.equal(loop.inputs.TIMES, undefined);
    await page.screenshot({ path: `tmp/instead-loop-${touch ? "touch" : "mouse"}.png` });
    await tap(page.locator("#undo")); assert.deepEqual(await scripts(), before, "one undo");

    // nothing can follow the one without an end: what did is put next to it
    await swap("loop", "一直重复");
    let all = await scripts(); loop = all.find((b) => b.id === "hat").next.block;
    assert.equal(loop.type, "control_forever"); assert.equal(loop.next, undefined); assert.equal(all.find((b) => b.id === "after").inputs.STEPS.shadow.fields.NUM, 4);
    await tap(page.locator("#undo")); assert.deepEqual(await scripts(), before);

    // a value stays where it is a part of something, and keeps its own; x stays x, wherever its socket is
    const values = await swap("value", "向下取整"); assert.ok(values.some((t) => /trunc/.test(t)) && values.length === 5, values.join());
    await swap("angle", /^hypot$/);
    const outer = (await scripts()).find((b) => b.id === "outer"), value = outer.inputs.STEPS.block, inner = value.inputs.A.block;
    assert.equal(value.type, "op_floor"); assert.equal(inner.fields.FN, "hypot"); assert.deepEqual([inner.inputs.A.shadow.fields.NUM, inner.inputs.B.shadow.fields.NUM], [6, 8]);
    await swap("value", "trunc");
    assert.equal((await scripts()).find((b) => b.id === "outer").inputs.STEPS.block.type, "op_fn1");

    // an "if" that asks what one thing is, as a "switch" over it
    await u.take("控制", "control_if", { x: 700, y: 420 });
    const made = (await scripts()).find((b) => b.type === "control_if"); assert.equal((await swap(made.id, "看")).length, 2);
    const pickOne = (await scripts()).find((b) => b.id === made.id); assert.equal(pickOne.type, "control_switch"); assert.equal(pickOne.extraState.cases.length, 1);
    await page.screenshot({ path: `tmp/instead-if-${touch ? "touch" : "mouse"}.png` });

    // in the palette: one of them is shown, and another can be
    await u.category("运算");
    const shown = (t) => page.evaluate((k) => { const b = document.querySelector(`.blocklyFlyout .${k}`); return !!b && !b.classList.contains("la-behind"); }, t);
    assert.deepEqual([await shown("op_round"), await shown("op_floor")], [true, false]);
    await u.take("运算", "op_floor", { x: 520, y: 600 });
    assert.deepEqual([await shown("op_round"), await shown("op_floor")], [false, true]);
    assert.ok((await scripts()).some((b) => b.type === "op_floor"));
    assert.deepEqual(errors, []);
  });
  part("copy", async () => {
    const u = await open({ width: 1440, height: 860 }, false);
    const { page, hand, look, saved, errors, openText } = u;
    const WS = ".blocklySvg > .blocklyWorkspace";
    await page.locator("#flag").click(); await page.waitForTimeout(700); // anything, so that there is something saved
    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    const stack = (...list) => list.reduceRight((next, b) => ({ ...b, ...(next ? { next: { block: next } } : {}) }), null);
    const load = async (blocks, variables = [], messages) => {
      const q = JSON.parse(await (async () => { const [d] = await Promise.all([page.waitForEvent("download"), u.menu("save")]); return readFile(await d.path(), "utf8"); })());
      q.sprites[0].scripts = { languageVersion: 0, blocks }; q.sprites[1].scripts = { languageVersion: 0, blocks: [] }; q.variables = variables; if (messages) q.messages = messages;
      await openText(JSON.stringify(q));
      if (await page.locator("dialog[open]").count()) await page.locator("dialog .btn.danger").click();
      await page.waitForTimeout(700);
      return q;
    };
    const steps = [["A", 1], ["B", 2], ["C", 3], ["D", 4]].map(([id, n]) => ({ id, type: "motion_move", inputs: { STEPS: num(n) } }));
    const grip = (id) => page.evaluate((i) => { const r = document.querySelector(`.blocklySvg > .blocklyWorkspace [data-id="${i}"] > .blocklyPath`).getBoundingClientRect(); return { x: r.x + 5, y: r.y + 14, left: r.x, top: r.y, right: r.right, bottom: r.bottom }; }, id);
    /** Without the boards. */
    const tree = async (sprite = 0) => { await page.waitForTimeout(750); return (await saved()).sprites[sprite].scripts.blocks.filter((b) => b.type !== "data_board" && b.type !== "data_importboard"); };
    const shape = (blocks) => blocks.map((b) => { const out = []; for (let c = b; c; c = c.next?.block) out.push(c.inputs?.STEPS?.shadow.fields.NUM ?? c.type); return out.join(","); }).sort();
    const pick = async (...ids) => { await page.keyboard.down("Shift"); for (const i of ids) await hand.press(await grip(i)); await page.keyboard.up("Shift"); };
    const menu = async (id, text) => { const g = await grip(id); await page.mouse.click(g.x, g.y, { button: "right" }); await page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: text }).click(); await page.waitForTimeout(80); };

    // duplicate: with what is below, on the mouse, and the next press puts it down; Escape and one undo take it away
    await load([{ ...stack(...steps), x: 60, y: 60 }]);
    await menu("B", "复制");
    await page.mouse.move(900, 500, { steps: 5 });
    await page.screenshot({ path: "tmp/duplicate.png" });
    await hand.press({ x: 900, y: 500 });
    assert.deepEqual(shape(await tree()), ["1,2,3,4", "2,3,4"]);
    await page.locator("#undo").click();
    assert.deepEqual(shape(await tree()), ["1,2,3,4"]);
    await menu("B", "复制"); await page.mouse.move(900, 500); await page.keyboard.press("Escape");
    assert.deepEqual(shape(await tree()), ["1,2,3,4"]);

    // Ctrl+D is the same by key, for one block and for several; held down it is one copy, and with nothing chosen nothing
    await hand.press(await grip("B"));
    await page.keyboard.down("Control"); await page.keyboard.down("d"); await page.keyboard.down("d"); await page.keyboard.up("d"); await page.keyboard.up("Control");
    await page.mouse.move(900, 500, { steps: 5 }); await hand.press({ x: 900, y: 500 });
    assert.deepEqual(shape(await tree()), ["1,2,3,4", "2,3,4"]);
    await page.locator("#undo").click();
    assert.deepEqual(shape(await tree()), ["1,2,3,4"]);
    await pick("B", "D");
    await page.keyboard.press("Control+d"); await page.mouse.move(900, 500, { steps: 5 }); await hand.press({ x: 900, y: 500 });
    assert.deepEqual(shape(await tree()), ["1,2,3,4", "2", "4"]);
    await page.locator("#undo").click();
    await page.keyboard.press("Escape");
    await hand.press({ x: 900, y: 600 }); await page.keyboard.press("Control+d"); await page.mouse.move(900, 500); await hand.press({ x: 900, y: 500 });
    assert.deepEqual(shape(await tree()), ["1,2,3,4"]);

    await load([{ ...stack(...steps), x: 160, y: 60 }]); // the view has moved by now, and at 60 the edge of the palette lies over them

    // Ctrl and a drag takes one block out, as in Scratch
    const b = await grip("B");
    await page.keyboard.down("Control"); await hand.drag(b, { x: 900, y: 300 }); await page.keyboard.up("Control");
    assert.deepEqual(shape(await tree()), ["1,3,4", "2"]);
    await page.locator("#undo").click();
    assert.deepEqual(shape(await tree()), ["1,2,3,4"]);

    // two in the middle: they come out together, the stack closes; one undo
    await pick("B", "C");
    await page.screenshot({ path: "tmp/picked.png" });
    await hand.drag(await grip("C"), { x: 900, y: 400 });
    assert.deepEqual(shape(await tree()), ["1,4", "2,3"]);
    await page.locator("#undo").click();
    assert.deepEqual(shape(await tree()), ["1,2,3,4"]);
    // given up in the middle of it: as if nothing had been done
    await pick("B", "C");
    let g = await grip("C");
    await page.mouse.move(g.x, g.y); await page.mouse.down(); await page.mouse.move(900, 400, { steps: 5 }); await page.keyboard.press("Escape"); await page.mouse.up();
    assert.deepEqual(shape(await tree()), ["1,2,3,4"]);

    // copy, paste, paste, delete
    await page.keyboard.press("Escape");
    await pick("B", "D");
    await page.keyboard.press("Control+c"); await page.keyboard.press("Control+v"); await page.keyboard.press("Control+v");
    assert.deepEqual(shape(await tree()), ["1,2,3,4", "2", "2", "4", "4"]);
    await page.keyboard.press("Delete"); // the ones pasted last are lit
    assert.deepEqual(shape(await tree()), ["1,2,3,4", "2", "4"]);
    await page.keyboard.press("Control+a"); await page.keyboard.press("Delete");
    assert.deepEqual(await tree(), []);
    await page.keyboard.press("Control+z");
    assert.deepEqual(shape(await tree()), ["1,2,3,4", "2", "4"]);
    // Ctrl+C on one block brings what is below, as in Scratch
    await hand.press(await grip("C")); await page.keyboard.press("Control+c"); await page.keyboard.press("Control+v");
    assert.deepEqual(shape(await tree()), ["1,2,3,4", "2", "3,4", "4"]);

    // a frame: inside the mouth of the loop only what it touches there
    await load([{ id: "L", type: "control_repeat", fields: { PACE: "frame" }, x: 60, y: 60, inputs: { TIMES: num(10), DO: { block: stack(...steps) } } }]);
    const [f1, f2] = [await grip("B"), await grip("C")];
    await page.keyboard.down("Shift");
    await page.mouse.move(f1.right + 60, f1.top + 8); await page.mouse.down(); await page.mouse.move(f2.left + 30, f2.top + 14, { steps: 6 });
    await page.screenshot({ path: "tmp/frame.png" });
    await page.mouse.up(); await page.keyboard.up("Shift");
    await page.keyboard.press("Delete");
    let t = await tree();
    assert.deepEqual(shape([t[0].inputs.DO.block]), ["1,4"]);
    // the left button on empty ground: a frame without Shift, a new one each time, more with Shift; the scripts stay where they are
    {
      const a = await grip("A"), d = await grip("D"), lit = () => page.locator(`${WS} .blocklySelected`).count();
      const pull = async (from, to) => { await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x, to.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(100); };
      const row = (g) => [{ x: g.right + 60, y: g.top + 12 }, { x: g.left + 30, y: g.top + 18 }];
      await pull(...row(a)); assert.equal(await lit(), 1);
      await pull(...row(d)); assert.equal(await lit(), 1);
      await page.keyboard.down("Shift"); await pull(...row(a)); await page.keyboard.up("Shift"); assert.equal(await lit(), 2);
      assert.deepEqual(await grip("A"), a);
      await page.mouse.click(700, 600); await page.waitForTimeout(100); assert.equal(await lit(), 0);
      assert.equal(await page.locator(".frame").count(), 0);
    }
    // a click elsewhere lets go; Delete then has nothing
    await pick("A"); await page.locator("h1").click(); await page.keyboard.press("Delete");
    assert.deepEqual(shape([(await tree())[0].inputs.DO.block]), ["1,4"]);

    // the end of an if and the place after it, side by side without the closing bars, one above the other with them
    for (const which of ["python", "scratch"]) for (const [place, want] of [["B", "inside"], ["I", "after"]]) {
      await load([{ id: "L", type: "control_repeat", fields: { PACE: "frame" }, x: 60, y: 60, inputs: { TIMES: num(10), DO: { block: { id: "I", type: "control_if", inputs: { DO: { block: stack(...steps.slice(0, 2)) } } } } } }, { id: "N", type: "looks_show", x: 320, y: 330 }]);
      const as = JSON.stringify(await tree());
      await look("blocks", which); await page.waitForTimeout(700);
      assert.equal(JSON.stringify(await tree()), as, "only a way of drawing");
      const n = await grip("N"), to = await grip(place), last = await grip("B"), bottom = which === "scratch" && place === "I" ? to.bottom : last.bottom;
      await page.mouse.move(n.x, n.y); await page.mouse.down(); await page.mouse.move(to.x, bottom + 10, { steps: 15 });
      assert.equal(await page.locator(".blocklyInsertionMarker").count(), 1, "a grey copy shows the place");
      await page.mouse.up(); await page.waitForTimeout(700);
      assert.equal(await page.locator(".blocklyInsertionMarker").count(), 0);
      const held = (await tree())[0].inputs.DO.block, inside = held.inputs.DO.block.next.block.next?.block.id, after = held.next?.block.id;
      assert.deepEqual([inside, after], want === "inside" ? ["N", undefined] : [undefined, "N"], `${which}, ${want}`);
    }
    // the stage on the other side: a block still goes where the hand is
    const flag = async () => (await page.locator("#flag").boundingBox()).x, right = await flag();
    await load([{ ...stack(...steps.slice(0, 2)), x: 60, y: 60 }, { id: "N", type: "looks_show", x: 320, y: 330 }]);
    await look("stage", "left"); await page.waitForTimeout(400);
    assert.ok(await flag() < right - 300);
    const from = await grip("N"), goal = await grip("B");
    await hand.drag(from, { x: goal.x, y: goal.bottom + 10 });
    assert.deepEqual(shape(await tree()).length, 1);
    await look("stage", "right"); await page.waitForTimeout(400);
    await load([{ id: "L", type: "control_repeat", fields: { PACE: "frame" }, x: 60, y: 60, inputs: { TIMES: num(10), DO: { block: { id: "I", type: "control_if", inputs: { DO: { block: stack(...steps.slice(0, 2)) } } } } } }]);

    // how far the inside is moved in: only without the bars, and remembered
    const inset = async () => (await grip("B")).left - (await grip("I")).left, wide = page.locator('.pick[data-key="indent"] button');
    assert.equal(await wide.first().isDisabled(), true);
    await look("blocks", "python"); await page.waitForTimeout(400);
    const one = await inset();
    await look("indent", "2"); await page.waitForTimeout(400);
    assert.ok(Math.abs(await inset() - 2 * one) < 1, `${one}, then ${await inset()}`);
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(700);
    assert.ok(Math.abs(await inset() - 2 * one) < 1);
    await look("indent", "1");
    // the picture of the vendor: with it and without, and the block is narrower by it
    await load([{ id: "K", type: "looks_show", x: 60, y: 60 }]);
    const wide1 = async () => (await page.locator('[data-id="K"] > .blocklyPath').boundingBox()).width, pictures = page.locator('[data-id="K"] .la-icon:visible'), full = await wide1();
    assert.equal(await pictures.count(), 1);
    await look("vendors", "hidden"); await page.waitForTimeout(400);
    assert.equal(await pictures.count(), 0); assert.ok(await wide1() < full - 2, `${full}, then ${await wide1()}`);
    await look("vendors", "shown"); await page.waitForTimeout(400);
    assert.equal(await pictures.count(), 1); assert.equal(await wide1(), full);

    await look("stage", "left"); await page.waitForTimeout(400); // the cards are on the far side of the palette then, where dropping deletes
    // onto the card of the other sprite: a copy there, everything as it was here; its own variables become the other one's own
    const sprites = (await saved()).sprites.map((s) => s.id);
    const more = (id, v) => ({ id, type: "data_changecell", inputs: { CELL: { block: { type: "data_get", id: `${id}n`, fields: { VAR: { id: v } } } }, VALUE: num(1) } });
    await load([{ ...stack(more("V", "own"), more("S", "all"), ...steps), x: 60, y: 60 }, { type: "data_board", id: "T", x: 60, y: 480, fields: { TITLE: "运动" }, extraState: { cells: ["own"] } }, imports(620, "all")],
      [{ id: "own", name: "速度", value: 5, shown: true, spriteId: sprites[0] }, { id: "all", name: "分数", value: 0, shown: true, spriteId: null }]);
    const plain = (blocks) => JSON.parse(JSON.stringify(blocks, (k, v) => (k === "shadow" ? { ...v, id: undefined } : v))); // these get their ids when first saved
    const before = plain(await tree()), card = async () => { const r = await page.locator(".card", { hasText: "锤子" }).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const c = await card();
    g = await grip("V");
    await page.mouse.move(g.x, g.y); await page.mouse.down(); await page.mouse.move(c.x, c.y, { steps: 10 });
    assert.equal(await page.locator(".card.drop").count(), 1);
    await page.screenshot({ path: "tmp/give.png" });
    await page.mouse.up();
    await page.locator("dialog .btn.main").click(); // the shared one is not imported there yet: it is asked
    assert.deepEqual(plain(await tree()), before);
    assert.equal(await page.locator(".card.drop").count(), 0);
    let there = await tree(1), q = await saved();
    assert.equal(there.length, 1);
    const own = q.variables.find((v) => v.name === "速度" && v.spriteId === sprites[1]);
    assert.ok(own); assert.equal(there[0].inputs.CELL.block.fields.VAR.id, own.id); assert.equal(there[0].next.block.inputs.CELL.block.fields.VAR.id, "all");
    const boards = async () => (await saved()).sprites[1].scripts.blocks.filter((b) => b.type === "data_board").map((b) => [b.fields.TITLE, b.extraState?.cells]);
    assert.deepEqual(await boards(), [["运动", [own.id]]], "it came with its board");
    // some out of the middle, and one straight from the palette; the same variable is used again
    await pick("V", "B"); await hand.drag(await grip("B"), await card());
    assert.deepEqual(plain(await tree()), before);
    assert.deepEqual((await tree(1)).length, 3);
    assert.equal((await saved()).variables.length, 3);
    await page.locator(".blocklyToolboxCategory", { hasText: "动作" }).click(); await page.waitForTimeout(600);
    await hand.drag(await u.grip("motion_move", ".blocklyFlyout"), await card());
    assert.deepEqual(plain(await tree()), before);
    there = await tree(1); assert.equal(there.length, 4);
    assert.equal(new Set(there.map((k) => `${k.x} ${k.y}`)).size, 4, "none on top of another");
    await page.locator(".card", { hasText: "锤子" }).click(); await page.waitForTimeout(400);
    await page.screenshot({ path: "tmp/given.png" });
    assert.equal(await page.locator(`${WS} .motion_move`).count() > 0, true);
    // several, pasted over here
    await page.locator(".card", { hasText: "莉莉娜" }).click(); await page.waitForTimeout(400);
    await pick("V", "A"); await page.keyboard.press("Control+c");
    await page.locator(".card", { hasText: "锤子" }).click(); await page.waitForTimeout(400); await page.keyboard.press("Control+v");
    assert.equal((await tree(1)).length, 6); assert.equal((await saved()).variables.length, 3); assert.equal((await boards()).length, 1);
    // pasted where there is none of that name yet: it comes with its board as well, and is still there after loading
    await load([{ ...more("V", "own"), x: 60, y: 60 }, { type: "data_board", id: "T", x: 60, y: 300, fields: { TITLE: "运动" }, extraState: { cells: ["own"] } }], [{ id: "own", name: "速度", value: 5, shown: true, spriteId: sprites[0] }]);
    await hand.press(await grip("V")); await page.keyboard.press("Control+c");
    await page.locator(".card", { hasText: "锤子" }).click(); await page.waitForTimeout(400); await hand.press({ x: 700, y: 700 }); await page.keyboard.press("Control+v");
    { const [b] = await tree(1), theirs = (await saved()).variables.find((v) => v.spriteId === sprites[1]); assert.equal(b.inputs.CELL.block.fields.VAR.id, theirs.id); assert.deepEqual(await boards(), [["运动", [theirs.id]]]); }
    await page.reload(); await page.waitForSelector("#app:not([inert])"); assert.equal(await page.locator("#bar-slot").count(), 0);

    // a message nobody uses any more is not in the menu
    await page.locator(".card", { hasText: "莉莉娜" }).click(); await page.waitForTimeout(300);
    await load([{ id: "M", type: "event_received", x: 60, y: 60, fields: { MESSAGE: "m1" } }, { id: "N", type: "event_received", x: 60, y: 160, fields: { MESSAGE: "m2" } }], [], [{ id: "m1", name: "落地" }, { id: "m2", name: "错的" }]);
    const names = async () => { const r = await page.locator(`${WS} [data-id="M"] .blocklyDropdownField:not(.la-swap), ${WS} [data-id="M"] .blocklyDropdownField:not(.la-swap) .blocklyDropdownText`).first().boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); const all = await page.locator(".blocklyDropDownDiv .blocklyMenuItem").allTextContents(); await page.keyboard.press("Escape"); await page.waitForTimeout(200); return all; };
    assert.deepEqual((await names()).map((n) => n.trim()), ["落地", "错的", "新消息…"]);
    await hand.press(await grip("N")); await page.keyboard.press("Delete"); await page.waitForTimeout(200);
    assert.deepEqual((await names()).map((n) => n.trim()), ["落地", "新消息…"]);
    await page.locator("#undo").click(); await page.waitForTimeout(200);
    assert.deepEqual((await names()).map((n) => n.trim()), ["落地", "错的", "新消息…"]);
    assert.deepEqual(errors, []);
    await u.context.close();
  });
  // ---- a pen: a frame on empty ground, a long press on what is lit for the menu, and a long press on empty ground is no frame ----
  part("pen", async () => {
    const u = await open({ width: 1440, height: 860 }, false);
    const { page, saved, errors, openText } = u;
    const WS = ".blocklySvg > .blocklyWorkspace", move = (id, n, next) => ({ id, type: "motion_move", inputs: { STEPS: { shadow: { type: "la_number", fields: { NUM: n } } } }, ...(next ? { next: { block: next } } : {}) });
    const [file] = await Promise.all([page.waitForEvent("download"), u.menu("save")]), q = JSON.parse(await readFile(await file.path(), "utf8"));
    q.sprites[0].scripts = { languageVersion: 0, blocks: [{ id: "L", type: "control_repeat", fields: { PACE: "frame" }, x: 60, y: 60, inputs: { TIMES: { shadow: { type: "la_number", fields: { NUM: 10 } } }, DO: { block: move("A", 1, move("D", 4)) } } }] };
    await openText(JSON.stringify(q));
    if (await page.locator("dialog[open]").count()) await page.locator("dialog .btn.danger").click();
    await page.waitForTimeout(700);
    const grip = (id) => page.evaluate((i) => { const r = document.querySelector(`.blocklySvg > .blocklyWorkspace [data-id="${i}"] > .blocklyPath`).getBoundingClientRect(); return { x: r.x + 5, y: r.y + 14, left: r.x, top: r.y, right: r.right, bottom: r.bottom }; }, id);
    const tree = async () => { await page.waitForTimeout(750); return (await saved()).sprites[0].scripts.blocks; };
    const numbers = (b) => { const out = []; for (let c = b; c; c = c.next?.block) out.push(c.inputs.STEPS.shadow.fields.NUM); return out; };
    const lit = () => page.locator(`${WS} .blocklySelected`).count(), pen = await page.context().newCDPSession(page);
    const send = (type, p, buttons) => pen.send("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: 1, pointerType: "pen" });
    const a = await grip("A"), d = await grip("D"), from = { x: a.right + 60, y: a.top + 12 }, to = { x: d.left + 30, y: d.top + 18 };
    const draw = async (wait) => {
      await send("mousePressed", from, 1); await page.waitForTimeout(wait);
      for (let i = 1; i <= 10; i++) { await send("mouseMoved", { x: from.x + (to.x - from.x) * i / 10, y: from.y + (to.y - from.y) * i / 10 }, 1); await page.waitForTimeout(90); }
      const framed = await page.locator(".frame").count();
      await send("mouseReleased", to, 0); await page.waitForTimeout(150);
      return framed;
    };
    const menu = page.locator(".blocklyContextMenu");
    assert.equal(await draw(0), 1); assert.equal(await lit(), 2); assert.equal(await menu.count(), 0);
    assert.deepEqual(await grip("A"), a, "the scripts stay where they are");
    await send("mousePressed", a, 1); await page.waitForTimeout(900); await send("mouseReleased", a, 0); await page.waitForTimeout(150);
    assert.equal(await lit(), 2); assert.equal(await menu.getByText("删除选中的 2 块").count(), 1);
    await page.screenshot({ path: "tmp/pen-menu.png" });
    await menu.getByText("删除选中的 2 块").click(); await page.waitForTimeout(150);
    assert.equal((await tree())[0].inputs.DO?.block, undefined);
    await page.locator("#undo").click(); await page.waitForTimeout(150);
    assert.deepEqual(numbers((await tree())[0].inputs.DO.block), [1, 4]);
    assert.equal(await draw(900), 0); assert.equal(await menu.count(), 1);
    await page.keyboard.press("Escape");
    assert.deepEqual(errors, []);
    await u.context.close();
  });
  // ---- PC, mouse and keyboard ----
  part("pc", async () => {
    const u = await open({ width: 1440, height: 860 }, false);
    const { page, hand, take, onCode, pos, saved, openText } = u;
    // when left key pressed: point left, move
    await take("侦测", "event_key", { x: 520, y: 200 });
    const key = await onCode("event_key");
    const menu = await page.locator(".blocklySvg > .blocklyWorkspace .blocklyDropdownField:not(.la-swap) .blocklyDropdownText, .blocklySvg > .blocklyWorkspace .blocklyDropdownField:not(.la-swap)").first().boundingBox();
    await hand.press({ x: menu.x + menu.width / 2, y: menu.y + menu.height / 2 });
    await page.locator(".blocklyMenuItem", { hasText: "←" }).click();
    await take("动作", "motion_changex", { x: key.left, y: key.bottom - 5 });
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
    const imported = page.locator(".blocklySvg > .blocklyWorkspace .data_importboard"), middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    await take("变量", "data_importboard", { x: 800, y: 200 });
    await hand.press(await middle(imported.locator("> .la-sign").first())); await page.waitForTimeout(300);
    await page.keyboard.type("分数");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    await take("变量", "data_changecell", { x: 520, y: 420 });
    { const r = await page.locator(".blocklySvg > .blocklyWorkspace .data_changecell > g > text", { hasText: "将" }).boundingBox(); await hand.drag(await middle(imported.locator("> .la-cell")), { x: r.x + r.width + 22, y: r.y + 8 }); } // its name goes into the socket
    await hand.twice(await onCode("data_changecell"));
    await page.waitForTimeout(700);
    assert.equal((await saved()).variables[0].value, 1);
    await page.locator(".card", { hasText: "锤子" }).click();
    await take("变量", "data_importboard", { x: 800, y: 200 });
    await hand.press(await middle(imported.locator("> .la-press", { hasText: /^导入$/ }))); await page.waitForTimeout(300);
    await hand.drag(await middle(imported.locator("> .la-cell")), { x: 560, y: 320 });
    const v = await onCode("data_get");
    assert.ok(v);
    await page.mouse.click(v.x + 4, v.y, { button: "right" }); // the block that names it has no menu to pick from: renaming and deleting are in the menu of the block
    await page.locator(".blocklyMenuItem", { hasText: "删除变量" }).click();
    await page.waitForTimeout(600);
    if (await page.locator("dialog[open]").count()) { await page.locator("dialog .btn.main").click(); await page.waitForTimeout(600); }
    assert.match(await page.locator("#toast").textContent(), /莉莉娜.*分数/);
    assert.equal((await saved()).variables.length, 1);
    assert.ok(await onCode("data_get"), "the block came back");
    await page.screenshot({ path: "tmp/pc.png" });

    // a file, out and in again
    const [download] = await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    assert.ok((await page.locator("#bar-save").textContent()).includes(download.suggestedFilename()));
    assert.match(download.suggestedFilename(), /^莉莉娜的大冒险-\d{8}-\d{4}\.json$/);
    const text = await readFile(await download.path(), "utf8");
    await u.menu("new");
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
    await take("动作", "motion_move", { x: 520, y: 200 });
    await page.waitForTimeout(800);
    await page.evaluate(() => { window.makeURL = URL.createObjectURL; URL.createObjectURL = () => { throw Error("download unavailable"); }; });
    await page.keyboard.press("Control+s");
    await page.waitForSelector("#bar-save button");
    await page.evaluate(() => { URL.createObjectURL = window.makeURL; });
    const [retry] = await Promise.all([page.waitForEvent("download"), page.locator("#bar-save button", { hasText: "重试" }).click()]);
    assert.ok((await readFile(await retry.path(), "utf8")).includes("motion_move"));
    assert.ok((await page.locator("#bar-save").textContent()).includes(retry.suggestedFilename()));
    assert.equal(await page.locator("#bar-slot").count(), 1);
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), keyName), "{broken");
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });
  // ---- sprites, pictures, own variables, frame rate, an old file, a clone explosion, a whole game ----
  // the whole picture goes through the camera of its scene: also what goes with the screen and the ground, not what is said, and not in the editor
  part("filmed", async () => {
    const { page, tap, openText, stageView } = await open({ width: 1180, height: 820 }, false), number = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    const then = (...l) => l.reduceRight((next, b) => ({ ...b, ...(next ? { next: { block: next } } : {}) }), null), set = (LOOK, v) => ({ type: "camera_setlook", fields: { LOOK }, inputs: { VALUE: number(v) } });
    const p = newProject(), [lilina, hammer] = p.sprites;
    lilina.x = -100; hammer.x = 100; hammer.goesWith = "screen";
    lilina.scripts.blocks = [{ x: 40, y: 40, ...then({ type: "event_onstage" }, set("saturation", -100), { type: "looks_speechcolour", fields: { WHAT: "paper", COLOUR: "#ffe3e3" } }, { type: "looks_say", inputs: { TEXT: { shadow: { type: "la_text", fields: { TEXT: "啊" } } } } }, { type: "control_wait", inputs: { SECS: number(1) } }, set("pixelate", 300), set("whirl", 90)) }];
    let made = 0; for (const b of walkBlocks(lilina.scripts.blocks)) b.id ??= `made${made++}`;
    await openText(writeProject(p)); if (await page.locator("dialog[open] .btn.danger").count()) await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(700);
    /** How many of its pixels have a colour, above `top` of the height and below it, and the different ones there are. */
    const seen = (top) => page.evaluate((top) => { const c = document.querySelector("#stage"), g = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }).getContext("2d"); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, all = new Set(); let above = 0, below = 0;
      for (let i = 0; i < d.length; i += 4) { const coloured = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 6; if (i / 4 / c.width < top * c.height) above += coloured; else { below += coloured; all.add(d[i] * 65536 + d[i + 1] * 256 + d[i + 2]); } } return { above, below, all: all.size }; }, top);
    await tap(page.locator("#flag")); await page.waitForTimeout(600); await page.screenshot({ path: "tmp/filmed.png" });
    const grey = await seen(0.5); assert.equal(grey.below, 0, "the sprites and the ground have no colour"); assert.ok(grey.above > 100, "what is said has its own");
    await page.waitForTimeout(1200); await page.screenshot({ path: "tmp/filmed-squares.png" }); assert.equal((await seen(0.5)).below, 0);
    await stageView("editor"); await page.waitForTimeout(300); assert.ok((await seen(0.5)).below > 1000, "the editor shows what there is");
    await stageView("game"); await tap(page.locator("#stop")); await stageView("game"); await page.waitForTimeout(300); assert.ok((await seen(0.5)).below > 1000, "gone when everything stops");
  });
  part("game", async () => {
    const u = await open({ width: 820, height: 1180 }, true);
    const { page, tap, look, take, onCode, hand, saved, openText } = u;
    const choosePictures = async (press, files, then) => { const [c] = await Promise.all([page.waitForEvent("filechooser"), press()]); await c.setFiles(files); await page.locator(".picture-sizes").waitFor(); if (then) await then(page.locator(".picture-sizes")); await page.locator(".picture-sizes .btn.main").click(); await page.waitForTimeout(600); };
    const wide = Buffer.from(await page.evaluate(() => { // red on the left half, blue on the right
      const c = Object.assign(document.createElement("canvas"), { width: 1200, height: 600 }), g = c.getContext("2d");
      g.fillStyle = "#f00"; g.fillRect(0, 0, 600, 600); g.fillStyle = "#00f"; g.fillRect(600, 0, 600, 600);
      return c.toDataURL("image/png").split(",")[1];
    }), "base64");
    const leftmost = (png) => page.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); const g = Object.assign(document.createElement("canvas"), { width: i.width, height: i.height }).getContext("2d"); g.drawImage(i, 0, 0); return [i.width, i.height, ...g.getImageData(1, 1, 1, 1).data.slice(0, 3)]; }, png);

    await tap(page.locator("#sprites .add"));
    await page.waitForTimeout(150);
    await page.screenshot({ path: "tmp/add-sprite.png" });
    await tap(page.locator(".gallery .btn", { hasText: "平台" }));
    await page.waitForTimeout(700);
    let p = await saved();
    assert.deepEqual(p.sprites.map((s) => s.name), ["莉莉娜", "锤子", "平台", "舞台", "导演"]);
    assert.equal(await page.locator(".card.on span").textContent(), "平台");

    await tap(page.locator("#sprites .add"));
    await choosePictures(() => tap(page.locator("dialog .btn.main")), [{ name: "旗子.png", mimeType: "image/png", buffer: wide }, { name: "坏的.png", mimeType: "image/png", buffer: Buffer.from("no") }], async (box) => {
      assert.match(await page.locator("#toast").textContent(), /坏的.*没有加/);
      const [w, h] = [box.getByLabel("宽，舞台单位"), box.getByLabel("高，舞台单位")]; assert.deepEqual([await w.inputValue(), await h.inputValue()], ["1200", "600"], "a pixel is a unit");
      await h.fill("60"); assert.equal(await w.inputValue(), "120"); await page.screenshot({ path: "tmp/picture-sizes.png" });
    });
    await page.waitForTimeout(600);
    p = await saved();
    const flag = () => saved().then((q) => q.costumes.find((c) => c.name === "旗子"));
    assert.equal(p.sprites[3].name, "旗子");
    assert.equal((await flag()).unitsPerPixel, 0.1); assert.equal((await flag()).pixelated, false);
    assert.deepEqual(await leftmost((await flag()).image), [1200, 600, 255, 0, 0], "as many pixels as the file has");
    await u.edit("旗子");
    await page.waitForTimeout(200);
    await tap(page.locator('#page [title="左右翻过来"]'));
    await page.waitForTimeout(700);
    assert.deepEqual(await leftmost((await flag()).image), [1200, 600, 0, 0, 255]);
    await tap(page.locator("#page .costume .btn", { hasText: "大小" }));
    const sizes = page.locator(".picture-sizes"), tickPixels = sizes.getByLabel(/像素化/);
    await tickPixels.check(); assert.ok(await sizes.getByLabel("宽，舞台单位").isDisabled());
    await sizes.locator(".dot-size input").fill("1");
    await tap(sizes.locator(".btn.main"));
    await page.waitForTimeout(700);
    assert.deepEqual([(await flag()).unitsPerPixel, (await flag()).pixelated], [1, true]);
    await choosePictures(() => tap(page.locator("#page .btn", { hasText: "加造型" })), [{ name: "二.png", mimeType: "image/png", buffer: wide }]);
    await tap(page.locator("#whose button")); await page.locator("dialog .field").fill("大旗"); await tap(page.locator("dialog .btn.main"));
    await page.waitForTimeout(700);
    await page.screenshot({ path: "tmp/edit-sprite.png" });
    await u.turn("scripts");
    await page.waitForTimeout(700);
    p = await saved();
    assert.equal(p.sprites[3].name, "大旗");
    assert.equal(p.sprites[3].costumeIds.length, 2);

    // a photo of more than is taken: only squeezed, and as large on the stage; as pixel art not at all
    const noisy = Buffer.from(await page.evaluate(() => {
      const c = Object.assign(document.createElement("canvas"), { width: 1600, height: 1200 }), g = c.getContext("2d"), d = g.createImageData(1600, 1200); let r = 1;
      for (let i = 0; i < d.data.length; i++) { r = (r * 16807) % 2147483647; d.data[i] = i % 4 === 3 ? 255 : r & 255; }
      g.putImageData(d, 0, 0); return c.toDataURL("image/jpeg", 0.95).split(",")[1];
    }), "base64");
    assert.ok(noisy.length > 1e6);
    await u.edit("大旗");
    await choosePictures(() => tap(page.locator("#page .btn", { hasText: "加造型" })), [{ name: "照片.jpg", mimeType: "image/jpeg", buffer: noisy }], async (box) => {
      await box.getByLabel("宽，舞台单位").fill("240");
      await box.locator(".btn.main").click(); await page.waitForTimeout(300); assert.match(await page.locator("#toast").textContent(), /照片.*勾上「压缩」/); assert.equal(await box.count(), 1);
      await box.getByLabel(/像素化/).check(); await box.locator(".btn.main").click(); await page.waitForTimeout(300); assert.match(await page.locator("#toast").textContent(), /不能压缩/);
      await box.getByLabel(/像素化/).uncheck(); await box.getByLabel(/^压缩/).check();
      await box.getByText(/→ [\d.]+ KB|→ 0\.\d+ MB/).waitFor(); await page.screenshot({ path: "tmp/picture-squeezed.png" });
    });
    await u.turn("scripts"); await page.waitForTimeout(700);
    { const c = (await saved()).costumes.find((q) => q.name === "照片"), [w] = await leftmost(c.image);
      assert.match(c.image, /^data:image\/webp/); assert.ok((c.image.length * 3) / 4 < 5.1e5); assert.ok(Math.abs(w * c.unitsPerPixel - 240) < 1e-6); assert.equal(c.pixelated, false); }

    // an SVG is kept as its source, turned round as one, and drawn as large as its viewBox
    const arrow = '<?xml version="1.0"?><!-- drawn by hand --><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20"><rect width="20" height="20" fill="#f00"/><rect x="20" width="20" height="20" fill="#00f"/></svg>';
    await u.edit("大旗");
    await choosePictures(() => tap(page.locator("#page .btn", { hasText: "加造型" })), [{ name: "箭.svg", mimeType: "image/svg+xml", buffer: Buffer.from(arrow) }, { name: "空的.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') }], async (box) => {
      assert.match(await page.locator("#toast").textContent(), /空的.*没有加/); assert.equal(await box.getByLabel("宽，舞台单位").inputValue(), "40");
      await page.screenshot({ path: "tmp/picture-svg.png" });
    });
    const vector = async () => { await page.waitForTimeout(700); return (await saved()).costumes.find((q) => q.name === "箭"); }, seenOf = (c) => leftmost(`data:image/svg+xml,${encodeURIComponent(c.image)}`);
    { const c = await vector(); assert.match(c.image, /^<svg xmlns="[^"]*" viewBox="0 0 40 20" width="40" height="20"><rect/); assert.deepEqual([c.unitsPerPixel, c.pixelated], [1, false]); assert.deepEqual((await seenOf(c)).slice(2), [255, 0, 0]); }
    await tap(page.locator('#page [title="左右翻过来"]').last());
    { const c = await vector(); assert.match(c.image, /^<svg .*scale\(-1 1\)/); assert.deepEqual((await seenOf(c)).slice(2), [0, 0, 255]); }
    await page.screenshot({ path: "tmp/svg-costume.png" });
    // as people have them: no xmlns and no quotes and no size; in millimetres; far too large, with a web page in it
    const rough = { 手写: "<svg><style>rect { fill: #0f0 }</style><g transform='scale(2)'><rect x=10 y=5 width=20 height=10 stroke=red stroke-width=2 /></g><use xlink:href='#no'/></svg>",
      毫米: '<svg xmlns="http://www.w3.org/2000/svg" width="25.4mm" viewBox="0 0 10 5"><rect width="10" height="5"/></svg>', 巨大: '<svg xmlns="http://www.w3.org/2000/svg" width="8192" height="100"><rect width="8192" height="100"/><foreignObject width="9" height="9"/></svg>' };
    await choosePictures(() => tap(page.locator("#page .btn", { hasText: "加造型" })), Object.entries(rough).map(([n, text]) => ({ name: `${n}.svg`, mimeType: "image/svg+xml", buffer: Buffer.from(text) })), async (box) => {
      const said = await box.locator(".costume small").allTextContents();
      assert.match(said[0], /^44 × 24 .*没写大小/); assert.match(said[1], /^96 × 48 [^。]*$/); assert.match(said[2], /^4096 × 50 .*foreignObject.*4096/); await page.screenshot({ path: "tmp/picture-svg-rough.png" });
    });
    await vector();
    { const all = (await saved()).costumes; assert.match(all.find((c) => c.name === "手写").image, /^<svg [^>]*viewBox="18 8 44 24"/); assert.ok(!all.find((c) => c.name === "巨大").image.includes("foreignObject")); }
    await u.turn("scripts"); await page.waitForTimeout(700); await page.screenshot({ path: "tmp/svg-stage.png" });

    // a sprite without a picture; the first picture it gets is put on
    await tap(page.locator("#sprites .add"));
    await tap(page.locator(".gallery .btn", { hasText: "空角色" }));
    await page.waitForTimeout(700);
    assert.equal(await page.locator(".card.on span").textContent(), "空角色");
    assert.equal(await page.locator(".card.on img.blank").count(), 1);
    await page.screenshot({ path: "tmp/blank.png" });
    await u.edit("空角色");
    await page.waitForTimeout(200);
    await page.screenshot({ path: "tmp/blank-sheet.png" });
    await choosePictures(() => tap(page.locator("#page .btn", { hasText: "加造型" })), [{ name: "画.png", mimeType: "image/png", buffer: wide }]);
    assert.equal(await page.locator(".card.on img.blank").count(), 0);
    await tap(page.locator("#page .btn.danger", { hasText: "删除角色" }));
    await page.waitForTimeout(150);
    await tap(page.locator("dialog .btn.danger", { hasText: "删除角色" })); await u.turn("scripts");
    await page.waitForTimeout(500);
    await tap(page.locator(".card", { hasText: "大旗" }));
    await page.waitForTimeout(400);

    // a variable of its own, made on a board; the others do not see it, and it goes with the sprite
    await take("变量", "data_board", { x: 480, y: 760 });
    await tap(page.locator(".blocklySvg > .blocklyWorkspace .data_board > .la-sign"));
    await page.waitForTimeout(300); await page.keyboard.type("速度");
    await page.screenshot({ path: "tmp/variable.png" });
    await tap(page.locator("dialog .btn.main"));
    await page.waitForTimeout(700);
    assert.equal((await saved()).variables[0].spriteId, p.sprites[3].id);
    assert.equal(await u.grip("data_get", ".blocklyFlyout"), null, "it is only on its board");
    await tap(page.locator(".card", { hasText: "平台" }));
    await u.category("变量");
    assert.equal(await u.grip("data_get", ".blocklyFlyout"), null, "another sprite does not see it");
    await tap(page.locator(".card", { hasText: "大旗" }));
    await page.waitForTimeout(400);
    await u.edit("大旗");
    await tap(page.locator("#page .btn.danger", { hasText: "删除角色" }));
    await page.waitForTimeout(150);
    await tap(page.locator("dialog .btn.danger", { hasText: "删除角色" })); await u.turn("scripts");
    await page.waitForTimeout(800);
    p = await saved();
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.deepEqual([p.sprites.length, p.variables.length, p.costumes.some((c) => c.name === "二")], [5, 0, false]);

    // the frame rate is in the project
    await u.menu("project"); assert.match(await page.locator("#whose").textContent(), /导演/);
    await tap(page.locator("#page .pick button", { hasText: "60" }));
    await page.waitForTimeout(700);
    assert.equal((await saved()).framesPerSecond, 60);
    const wide_ = page.getByLabel("宽", { exact: true }), stageOf = async () => { await page.waitForTimeout(700); return (await saved()).stage; };
    await wide_.fill("500"); await wide_.press("Enter"); assert.deepEqual(await stageOf(), { width: 500, height: 360 }); await wide_.fill("0"); await wide_.press("Enter"); assert.equal(await wide_.inputValue(), "500", "that is no width");
    await tap(page.locator("#page .pick button", { hasText: "4 : 3" })); assert.deepEqual(await stageOf(), { width: 480, height: 360 }); await u.turn("scripts");

    // a message with a name of its own, sent from one sprite to another
    await tap(page.locator(".card", { hasText: "锤子" }));
    await take("协程和消息", "event_received", { x: 420, y: 500 });
    const heard = await onCode("event_received");
    const pick = async (index, text) => { const r = await page.locator(".blocklySvg > .blocklyWorkspace .blocklyDropdownField:not(.la-swap), .blocklySvg > .blocklyWorkspace .blocklyDropdownField:not(.la-swap) .blocklyDropdownText").nth(index).boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); await page.waitForTimeout(200); await tap(page.locator(".blocklyMenuItem", { hasText: text })); await page.waitForTimeout(200); };
    await pick(0, "新消息…");
    await page.keyboard.type("开始");
    await tap(page.locator("dialog.ask .btn.main"));
    await take("外观", "looks_hide", { x: heard.left, y: heard.bottom - 5 });
    await page.waitForTimeout(700);
    await tap(page.locator(".card", { hasText: "莉莉娜" }));
    await take("协程和消息", "event_broadcast", { x: 420, y: 500 });
    await page.waitForTimeout(700);
    p = await saved();
    await page.screenshot({ path: "tmp/message.png" });
    const sent = p.sprites[0].scripts.blocks[0].inputs.MESSAGE.shadow.fields.MESSAGE;
    assert.deepEqual(p.messages.map((m) => m.name), ["开始"]); // nobody uses the first one any more
    assert.equal(sent, p.messages[0].id, "the palette block has a message of this project");
    await pick(0, "开始");
    await hand.twice(await onCode("event_broadcast"));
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
    await u.edit("莉莉娜", "sounds");
    await page.waitForTimeout(300);
    await page.locator(".costume.sound").first().scrollIntoViewIfNeeded();
    assert.equal(await page.locator(".costume.sound").count(), 1);
    await tap(page.locator("#page .btn", { hasText: "加声音" }));
    await page.waitForTimeout(200);
    await page.screenshot({ path: "tmp/add-sound.png" });
    const before = (await plays()).length;
    await tap(page.locator("dialog").last().locator(".costume.sound", { hasText: "跳" }).locator(".btn").first());
    await page.waitForTimeout(400);
    assert.deepEqual((await plays()).slice(before).map((h) => [h.state, h.ended]), [["running", true]], "listened to");
    await tap(page.locator("dialog").last().locator(".costume.sound", { hasText: "跳" }).locator(".btn", { hasText: "加上" }));
    await page.waitForTimeout(400);
    await tap(page.locator("#page .btn", { hasText: "加声音" }));
    await chooseFiles([{ name: "半秒.wav", mimeType: "audio/wav", buffer: second }, { name: "坏的.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("no") }], async (box) => {
      assert.match(await page.locator("#toast").textContent(), /坏的.*没有加/);
      const [w, h] = [box.getByLabel("宽，舞台单位"), box.getByLabel("高，舞台单位")]; assert.deepEqual([await w.inputValue(), await h.inputValue()], ["1200", "600"], "a pixel is a unit");
      await h.fill("60"); assert.equal(await w.inputValue(), "120"); await page.screenshot({ path: "tmp/picture-sizes.png" });
    });
    await tap(page.locator(".costume.sound", { hasText: "半秒" }).locator('[title="改名"]'));
    await page.keyboard.type("门铃");
    await tap(page.locator("dialog.ask .btn.main"));
    await page.waitForTimeout(700);
    await page.screenshot({ path: "tmp/sounds.png" });
    p = await saved();
    const own = () => saved().then((q) => q.sprites[0].soundIds.map((id) => q.sounds.find((c) => c.id === id).name));
    assert.deepEqual(await own(), ["啵", "跳", "门铃"]);
    assert.equal(p.sounds.find((q) => q.name === "门铃").data, `data:audio/wav;base64,${second.toString("base64")}`, "the file as it was");
    await u.turn("scripts");

    // play until done, then hide: hidden only once it has ended
    await take("声音", "sound_playuntildone", { x: 420, y: 640 });
    const ring = await onCode("sound_playuntildone");
    const box = await page.locator(".sound_playuntildone .blocklyDropdownField:not(.la-swap), .sound_playuntildone .blocklyDropdownField:not(.la-swap) .blocklyDropdownText").last().boundingBox();
    await hand.press({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
    await page.waitForTimeout(200);
    assert.deepEqual(await page.locator(".blocklyMenuItem").allTextContents(), ["啵", "跳", "门铃"]);
    await tap(page.locator(".blocklyMenuItem", { hasText: "门铃" }));
    await take("外观", "looks_hide", { x: ring.left, y: ring.bottom - 5 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: "tmp/sound-blocks.png" });
    const started = (await plays()).length;
    await hand.twice(await onCode("sound_playuntildone"));
    await page.waitForTimeout(50);
    assert.deepEqual((await plays()).slice(started).map((h) => [Number(h.seconds.toFixed(3)), h.state, h.ended]), [[0.5, "running", false]]);
    assert.ok(await page.locator(".la-running").count(), "waiting for the end");
    await page.waitForTimeout(1300);
    p = await saved();
    assert.equal(p.sprites[0].visible, false);
    assert.equal(await page.locator(".la-running").count(), 0);

    // used by a block: stays. The palette follows the sprite that is open
    await u.edit("莉莉娜", "sounds");
    await page.waitForTimeout(300);
    await page.locator(".costume.sound").last().scrollIntoViewIfNeeded();
    await tap(page.locator(".costume.sound", { hasText: "门铃" }).locator('[title="删除"]'));
    assert.match(await page.locator("#toast").textContent(), /门铃.*没有删/);
    await tap(page.locator(".costume.sound", { hasText: "啵" }).locator('[title="删除"]'));
    await page.waitForTimeout(700);
    assert.deepEqual(await own(), ["跳", "门铃"]);
    await u.turn("scripts");
    await u.category("声音");
    assert.match(await page.locator(".blocklyFlyout .sound_play").first().textContent(), /跳/);

    // a sound this device cannot play is kept, and says so
    const strange = await saved();
    strange.sounds.find((q) => q.name === "跳").data = "data:audio/x-strange;base64,AAAA";
    await openText(JSON.stringify(strange));
    if (await page.locator("dialog[open]").count()) { await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(800); }
    await u.edit("莉莉娜", "sounds");
    await page.waitForTimeout(300);
    assert.match(await page.locator(".costume.sound", { hasText: "跳" }).textContent(), /放不了/);
    assert.equal(await page.locator(".costume.sound", { hasText: "跳" }).locator(".btn").first().isDisabled(), true);
    await u.turn("scripts");
    await page.waitForTimeout(600);
    assert.ok((await saved()).sounds.some((q) => q.data === "data:audio/x-strange;base64,AAAA"));

    // clones without end: the page asks instead of freezing
    await tap(page.locator(".card", { hasText: "平台" }));
    await take("生命周期", "event_onstage", { x: 420, y: 500 });
    const top = await onCode("event_onstage");
    for (const _ of [1, 2]) await take("生命周期", "control_clone", { x: top.left, y: top.bottom - 5 });
    await page.waitForTimeout(600);
    const tree = (await saved()).sprites[2].scripts.blocks;
    assert.deepEqual([tree.length, tree[0].next.block.type, tree[0].next.block.next.block.type], [1, "control_clone", "control_clone"]);
    await hand.twice(await u.grip("control_clone", ".blocklyFlyout"));
    await page.waitForSelector("#bar-slow", { timeout: 60000 });
    await page.screenshot({ path: "tmp/slow.png" });
    await page.locator("#bar-slow .btn", { hasText: "全部停下" }).click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#bar-slow").count(), 0);

    // a file from before: it is not opened, the reason is said, and what is here stays
    const old = await saved();
    for (const s of old.sprites) if (s.kind === "sprite") s.parentId = null; // everybody on the stage of the project
    const kept = await saved();
    await openText(JSON.stringify(old));
    assert.match(await page.locator("dialog[open]").textContent(), /is in no scene/);
    await page.screenshot({ path: "tmp/refused.png" });
    await tap(page.locator("dialog .btn.main"));
    await page.waitForTimeout(900);
    assert.deepEqual(await saved(), kept);

    // Doodle Jump, opened from a file and played on the screen keys
    await openText(writeProject(doodleJump()));
    await tap(page.locator("dialog .btn.danger")); await page.waitForTimeout(800); // in place of what was made above
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page.screenshot({ path: "tmp/jump-blocks.png" });
    const file = await saved();
    await tap(page.locator("#big"));
    await tap(page.locator("#flag"));
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "tmp/jump.png" });
    assert.ok(await page.evaluate(() => window.heard.length) > 2, "she can be heard jumping");
    assert.deepEqual(file.variables.map(v => v.id).sort(), ["v-next", "v-score", "v-speed"]); // the platform now reads actor_isclone
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });
  // ---- response curves: the sockets go by the curve, and what stays the same keeps what is in it ----
  part("scope", async () => {
    const { page, take, onCode, hand, saved, openText } = await open({ width: 1366, height: 1024 }), WS = ".blocklySvg > .blocklyWorkspace", now = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; };
    const box = (css) => page.evaluate((q) => { const { x, y, width, height } = document.querySelector(q).getBoundingClientRect(); return { x, y, width, height }; }, `${WS} .signal_scope ${css}`), mid = (r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    const press = async (words, nth = 0) => { const r = await page.locator(`${WS} .signal_scope > .la-control`, { hasText: words }).nth(nth).boundingBox(); await hand.press(mid(r)); }, waves = () => page.locator(`${WS} .wave`).evaluateAll((all) => all.map((e) => e.getAttribute("d").length)), said = () => page.locator(`${WS} .la-reading:visible`).allTextContents(), title = () => page.locator(`${WS} .la-screen .say`).allTextContents();

    await take("调试", "signal_scope", { x: 480, y: 80 }); await page.waitForTimeout(600); await page.screenshot({ path: "tmp/scope-palette.png" });
    const faces = () => page.locator(`${WS} .la-reading:visible`).count(), rows = () => page.locator(`${WS} .signal_scope > .blocklyField:visible`).allTextContents().then((all) => all.join()), chips = () => page.locator(`${WS} text.chip`).allTextContents();
    const plain = (await now())[0].extraState; assert.deepEqual(Object.keys(plain), ["plot", "number"], "which one it is, for its buttons"); assert.equal(await faces(), 1); assert.deepEqual(await waves(), []); assert.deepEqual(await title(), ["把变量拖进来，点绿旗"]);
    await hand.press(mid(await box(".la-glass"))); await hand.press(mid(await box(".la-glass"))); assert.equal(await page.locator(".la-running").count(), 0, "tapped twice it is no script");

    // one thing in, a line, and a socket for the next
    const put = async (type, x, y) => { await take("动作", type, { x, y }); await page.waitForTimeout(500); }, gl = await box(".la-glass"), jack = await page.locator(`${WS} .la-reading:visible`).last().boundingBox();
    await put("motion_x", jack.x + jack.width + 8, jack.y + 4); let [one] = await now(); assert.deepEqual([Object.keys(one.inputs), one.inputs.CH_1.block.type], [["CH_1"], "motion_x"]); assert.equal(await faces(), 2); assert.equal((await waves()).length, 1); assert.equal((await said())[0], "−80", "where she stands");
    await put("motion_x", gl.x + 90, gl.y + 60); // let go on the screen, it goes in as well
    [one] = await now(); assert.deepEqual([Object.keys(one.inputs), (await now()).length], [["CH_1", "CH_2"], 1]); assert.equal(await faces(), 3); assert.equal((await waves()).length, 2); await page.screenshot({ path: "tmp/scope-simple.png" });
    await page.keyboard.press("Control+z"); await page.waitForTimeout(500); assert.equal(await faces(), 2); await page.keyboard.press("Control+y"); await page.waitForTimeout(500); assert.equal(await faces(), 3);

    // stopped it stands still, and the flag begins anew
    await page.click("#stop"); await page.waitForTimeout(200); assert.deepEqual(await title(), ["已停住"]); await page.click("#flag"); await page.waitForTimeout(300); assert.deepEqual(await title(), []); assert.ok((await waves())[0] > 0);

    // a tap on the numbers: how high, how long
    const tap = async (side) => { const g = await box(".la-glass"); await hand.press(side === "height" ? { x: g.x + 28, y: g.y + g.height - 18 } : { x: g.x + g.width - 60, y: g.y + g.height - 18 }); await page.waitForTimeout(300); };
    assert.deepEqual(await chips(), ["自动", "5 秒"]); await tap("height"); await tap("time"); assert.deepEqual(await chips(), ["±1", "10 秒"]); await tap("height"); await tap("height"); assert.deepEqual(await chips(), ["±100", "10 秒"]); await page.screenshot({ path: "tmp/scope-taps.png" });
    await page.keyboard.press("Control+z"); await page.waitForTimeout(400); assert.deepEqual(await chips(), ["±10", "10 秒"], "each tap is a step"); for (let i = 0; i < 4; i++) await tap("height"); assert.equal((await chips())[0], "自动");

    // the panel is folded until it is asked for
    assert.doesNotMatch(await rows(), /不触发/); assert.match(await rows(), /随时间/); const small = await onCode("signal_scope");
    await press("高级"); assert.match(await rows(), /不触发/); assert.ok((await onCode("signal_scope")).bottom > small.bottom + 60); assert.deepEqual((await now())[0].extraState, { ...plain, advanced: true }); await page.screenshot({ path: "tmp/scope-advanced.png" });
    await press("收起"); assert.doesNotMatch(await rows(), /不触发/); assert.deepEqual((await now())[0].extraState, plain);

    // blocks that remember go into it, and it draws without anything running
    const q = await saved(), num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), timed = (FN, inputs) => ({ block: { type: "op_timed", fields: { FN }, inputs } }), sine = timed("sine", { frequency: num(1) });
    q.sprites[0].scripts.blocks = [{ type: "signal_scope", id: "scope", x: 40, y: 40, extraState: { ...plain, advanced: true }, fields: { SECONDS: 2, READ: "span" }, inputs: { CH_1: sine, CH_2: timed("low_pass", { x: timed("square", { frequency: num(1) }), cutoff: num(2) }) } }];
    await openText(JSON.stringify(q)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(3000);
    assert.ok((await waves()).every((n) => n > 200), String(await waves())); assert.match((await said())[0], /^1\.989$/); await page.screenshot({ path: "tmp/scope-time.png" });
    const where = await box(".la-screen + *, .la-screen"), still = await box(".la-glass"); await page.waitForTimeout(400); assert.deepEqual(await box(".la-glass"), still, "nothing moves while it runs"); assert.ok(where.width);

    // the corner makes it larger, in one step that can be undone; the block goes along and the file knows
    const wide = await onCode("signal_scope"), g = await box(".la-glass"); await hand.drag({ x: g.x + g.width - 5, y: g.y + g.height - 5 }, { x: g.x + g.width + 135, y: g.y + g.height + 65 });
    const big = await box(".la-glass"); assert.ok(Math.abs(big.width - g.width - 140) < 3 && Math.abs(big.height - g.height - 70) < 3, JSON.stringify([g, big])); assert.ok((await onCode("signal_scope")).bottom > wide.bottom + 60);
    const [b] = await now(); assert.ok(b.extraState.width > 360 && b.extraState.height > 236); assert.equal(b.x, 40, "it was not dragged"); await page.screenshot({ path: "tmp/scope-large.png" });
    await page.keyboard.press("Control+z"); assert.equal((await now())[0].extraState.width, undefined); await page.keyboard.press("Control+y"); assert.deepEqual((await now())[0].extraState, b.extraState);

    // held it stands still, and the mouse reads it off
    await press("停住"); const d = await page.locator(`${WS} .wave`).first().getAttribute("d"); await page.waitForTimeout(300); assert.equal(await page.locator(`${WS} .wave`).first().getAttribute("d"), d); assert.deepEqual(await title(), ["已停住"]);
    const m = mid(await box(".la-glass")); await page.mouse.move(m.x, m.y); await page.waitForTimeout(100); assert.match((await title()).join(), /s$/); const read = await said(); await page.mouse.move(m.x + 60, m.y); await page.waitForTimeout(100); assert.notDeepEqual(await said(), read); await page.screenshot({ path: "tmp/scope-cursor.png" });
    await page.mouse.move(5, 5); await page.waitForTimeout(100); assert.deepEqual(await title(), ["已停住"]); await press("继续"); await page.waitForTimeout(200); assert.deepEqual(await title(), []);

    // the other two ways to look at it, and what sets it off
    const choose = async (from, to) => { await page.locator(`${WS} .signal_scope > .blocklyField`, { hasText: from }).first().click(); await page.waitForTimeout(250); await page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: to }).click(); await page.waitForTimeout(250); };
    await choose("不触发", "往上穿过"); await page.waitForTimeout(1500); assert.deepEqual(await title(), []); await page.screenshot({ path: "tmp/scope-trigger.png" });
    await choose("随时间", "莉萨如"); await page.waitForTimeout(500); assert.equal((await waves()).length, 1); await page.screenshot({ path: "tmp/scope-xy.png" });
    await choose("莉萨如", "频谱"); await page.waitForTimeout(500); assert.equal((await waves()).length, 2); await page.screenshot({ path: "tmp/scope-spectrum.png" });
    // by steps: one more socket, and what is in it goes to the right
    const s = await saved(); s.sprites[0].x = 0; s.sprites[0].scripts.blocks = [{ type: "signal_scope", id: "scope", x: 40, y: 40, extraState: plain, fields: { VIEW: "steps" }, inputs: { CH_1: { block: { type: "op_multiply", inputs: { A: { block: { type: "motion_x" } }, B: { block: { type: "motion_x" } } } } } } },
      { type: "event_onstage", x: 40, y: 480, next: { block: { type: "control_forever", fields: { PACE: "frame" }, inputs: { DO: { block: { type: "motion_changex", inputs: { DX: num(2) } } } } } } }];
    await openText(JSON.stringify(s)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700); await page.click("#flag"); await page.waitForTimeout(500);
    assert.deepEqual([await title(), await chips()], [["把步数拖到第一格"], ["自动"]]); assert.equal((await waves()).filter((n) => n > 0).length, 0); await page.screenshot({ path: "tmp/scope-nostep.png" });
    await put("motion_x", (await box(".la-glass")).x + 90, (await box(".la-glass")).y + 60); assert.equal((await now())[0].inputs.STEP.block.type, "motion_x", "the step comes first");
    await page.click("#flag"); await page.waitForTimeout(1500); assert.ok((await waves())[0] > 100); assert.match((await page.locator(`${WS} .la-reading:visible`).first().textContent()), /步数 \d/); await page.screenshot({ path: "tmp/scope-steps.png" });

    const file = await now(); await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(700); assert.deepEqual(await now(), file);

    // a menu of them has only those of one kind, and a scope holds one that asks a question
    await take("信号处理", "op_timed", { x: 480, y: (await onCode("signal_scope")).bottom + 50 }, 2); assert.equal((await now()).at(-1).fields.FN, "accumulate"); await page.locator(`${WS} > g > .op_timed > .blocklyField`).first().click(); await page.waitForTimeout(300);
    assert.deepEqual((await page.locator(".blocklyDropDownDiv .blocklyMenuItem").allTextContents()).map((t) => t.trim()), ["随时间积分", "每秒变化", "延时", "采样保持", "峰值保持"]);
    await page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: "采样保持" }).click(); assert.deepEqual([(await now()).at(-1).fields.FN, Object.keys((await now()).at(-1).inputs)], ["sample_hold", ["x"]]); await page.screenshot({ path: "tmp/scope-timed.png" });
  });
  both("plot", async (touch) => { // drawn on by hand: its two buttons, on the scope and in a script
    const u = await open({ width: 1366, height: 1024 }, touch), { page, hand, tap, take, saved, openText } = u, how = touch ? "touch" : "mouse"; page.setDefaultTimeout(10000);
    const on = (css) => page.locator(`.blocklySvg > .blocklyWorkspace ${css}`), of = (id, css) => on(`[data-id="${id}"] > ${css}`), tops = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, own = async () => [...walkBlocks(await tops())];
    const mid = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, load = async (body) => { await openText(body); const b = page.locator("dialog[open] .btn.danger"); if (await b.count()) await tap(b); await page.waitForTimeout(700); };
    /** The corners of a line on the screen, how many there are of them, and what is said beside its socket. */
    const line = (id, nth = 0) => of(id, ".la-screen .wave").nth(nth).getAttribute("d").then((d) => [...d.matchAll(/([ML])(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => [Number(m[2]), Number(m[3])])), corners = async (id) => ((await of(id, ".la-screen .wave").count()) ? (await line(id)).length : 0), said = (id) => of(id, ".la-reading:visible").allTextContents(), title = (id) => of(id, ".la-screen .say").allTextContents();
    const button = (id, words) => of(id, ".la-control").filter({ hasText: words }).first(), choose = async (id, to) => { await tap(of(id, ".blocklyField").filter({ hasText: /随时间|手动画图/ }).first()); await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: to })); await page.waitForTimeout(300); };

    // the work that is handed over: four trainings within one frame, and what is left at the end of the frame is not among them; and a triangle, that comes back to where it began
    await load(await readFile(new URL("../experiments/plot-buttons/draw-by-hand.json", import.meta.url), "utf8"));
    const [losses, triangle] = (await tops()).filter((b) => b.type === "signal_scope").map((b) => b.id); await tap(page.locator("#flag")); await page.waitForTimeout(900);
    assert.deepEqual(await said(losses), ["横 4", "0.25", "再拖一个"]); { const l = await line(losses), low = l[3][1], one = (l[2][1] - low) / 0.75; assert.equal(l.length, 4); assert.deepEqual(l.map(([, y]) => Math.round(((y - low) / one + 0.25) * 4) / 4), [16, 4, 1, 0.25]); assert.ok(Math.abs(l[1][0] - l[0][0] - (l[3][0] - l[2][0])) < 0.5); }
    { const l = await line(triangle); assert.equal(l.length, 4); assert.deepEqual(l[0], l[3]); assert.ok(l[1][0] > l[0][0] && l[1][1] === l[0][1] && l[2][0] === l[1][0] && l[2][1] < l[1][1]); } await page.screenshot({ path: `tmp/plot-work-${how}.png` });
    await tap(page.locator("#flag")); await page.waitForTimeout(600); assert.equal(await corners(losses), 4, "begun anew"); await tap(page.locator("#stop")); await page.waitForTimeout(200); assert.deepEqual([await corners(losses), await title(losses)], [4, []], "stopped, it is all there");
    const file = await tops(); await page.reload({ timeout: 30000 }); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(700); assert.deepEqual(await tops(), file); assert.equal(await corners(losses), 0, "what was drawn is not in the file");

    // by hand: the clock is taken off, and each tap is one point; what goes into the script comes off the buttons
    const p = newProject(), [lilina] = p.sprites, num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), v = () => ({ block: { type: "data_get", fields: { VAR: { id: "v" } } } }), next = (block) => ({ next: { block } });
    const work = (...blocks) => writeProject({ ...p, sprites: p.sprites.map((s) => ({ ...s, scripts: { ...s.scripts, blocks: s === lilina ? [{ type: "data_board", id: "board", x: 60, y: 860, fields: { TITLE: "" }, extraState: { cells: ["v"] } }, ...blocks] : [] } })), variables: [{ id: "v", name: "v", value: 7, shown: true, spriteId: lilina.id }] });
    await load(work({ type: "signal_scope", id: "A", x: 60, y: 40, extraState: { plot: "a", number: 1 }, inputs: { CH_1: v() } }, { type: "event_onstage", id: "flag", x: 560, y: 40, ...next({ type: "data_changecell", id: "more", inputs: { CELL: v(), VALUE: num(1) } }) }));
    assert.equal(await button("A", "步进").isVisible(), false); await choose("A", "手动画图"); assert.ok(await button("A", "步进").isVisible()); assert.deepEqual(await title("A"), ["把「步进」拖进脚本", "或者接上变量，点它"]); await page.screenshot({ path: `tmp/plot-empty-${how}.png` });
    for (let i = 0; i < 3; i++) { await tap(button("A", "步进")); if (i === 1) await page.waitForTimeout(2500); } await page.waitForTimeout(300);
    assert.equal(await corners("A"), 3, "three taps, however long that took"); assert.deepEqual(await said("A"), ["横 2", "7", "再拖一个"]); await tap(button("A", "清零")); await page.waitForTimeout(300); assert.equal(await corners("A"), 0);

    const drop = async (words, block, below = 1) => { const r = await of(block, ".blocklyPath").first().boundingBox(); await hand.drag(await mid(button("A", words)), { x: r.x + 14, y: r.y + r.height + 14 * below }); };
    await drop("步进", "more"); { const all = await own(), s = all.find((b) => b.type === "plot_step"); assert.deepEqual([s?.extraState, all.find((b) => b.id === "more").next?.block?.type], [{ plot: "a" }, "plot_step"]); assert.equal(all.filter((b) => b.type === "signal_scope").length, 1); }
    await tap(page.locator("#undo")); assert.ok(!(await own()).some((b) => b.type === "plot_step")); await tap(page.locator("#redo")); assert.equal((await own()).filter((b) => b.type === "plot_step").length, 1);
    await drop("清零", "flag", 0); assert.deepEqual((await own()).filter((b) => b.id !== "board" && ["event_onstage", "plot_clear", "data_changecell", "plot_step"].includes(b.type)).map((b) => b.type), ["event_onstage", "plot_clear", "data_changecell", "plot_step"]);
    await page.screenshot({ path: `tmp/plot-script-${how}.png` });

    // two scopes side by side: what goes on in one is nothing to the other, and it is counted from 0 again after a clear
    const scope = (id, number, x, more = {}) => ({ type: "signal_scope", id, x, y: 40, fields: { VIEW: "plot" }, extraState: { plot: id.toLowerCase(), number }, ...more }), step = (id, plot, y, more = {}) => ({ type: "plot_step", id, extraState: { plot }, inputs: { CH_1: num(y) }, ...more }), clear = (plot, more = {}) => ({ type: "plot_clear", id: `clear-${plot}`, extraState: { plot }, ...more });
    await load(work(scope("A", 1, 60, { inputs: { CH_1: v() } }), scope("B", 2, 480), { type: "event_onstage", id: "flag", x: 60, y: 500, ...next(step("s1", "a", 5, next(step("s2", "b", 1, next(step("s3", "b", 2, next(clear("a", next(step("s4", "a", 9)))))))))) }));
    await tap(page.locator("#flag")); await page.waitForTimeout(700); assert.deepEqual([await said("A"), await said("B"), await corners("B")], [["横 0", "9", "再拖一个"], ["横 1", "2"], 2]); await page.screenshot({ path: `tmp/plot-two-${how}.png` });
    await tap(button("A", "步进")); await page.waitForTimeout(300); assert.deepEqual([(await said("A")).slice(0, 2), await corners("A")], [["横 1", "7"], 2], "on from there by hand");
    // held it stands still, and hears afterwards what it has missed
    await tap(button("A", "停住")); assert.deepEqual(await title("A"), ["已停住"]); await tap(button("A", "继续")); await page.waitForTimeout(200); assert.equal(await corners("A"), 2);
    // the clock is put back: it draws by itself again
    await choose("A", "随时间"); await tap(page.locator("#flag")); await page.waitForTimeout(700); assert.ok(await corners("A") > 10); assert.equal(await button("A", "步进").isVisible(), false); await choose("A", "手动画图");

    // the animal says which scope it is of, and goes there; without that scope it says "?", in the script and when it is run, and is not taken for the other one
    const face = (id) => of(id, ".la-dummy .la-mark").innerHTML().then((s) => s.replace(/#\w{6}/g, "")), mark = (id) => of(id, ".la-dummy").first();
    assert.equal(await face("s1"), await face("A")); assert.equal(await face("s2"), await face("B")); assert.notEqual(await face("s1"), await face("s2"));
    const before = await mid(of("B", ".la-screen")); await tap(mark("s2")); await page.waitForTimeout(500); assert.ok(await of("B", ".blocklyPathSelected").count()); assert.notDeepEqual(await mid(of("B", ".la-screen")), before);
    const s = await tops(), gone = s.filter((b) => b.id !== "B"), shape = async () => (await own()).flatMap((b) => (/^(signal_scope|plot_)/.test(b.type) ? [[b.type, b.extraState.plot]] : [])).sort(), was = await shape();
    await page.keyboard.press("Delete"); await page.waitForTimeout(400); assert.deepEqual((await shape()).filter(([t]) => t !== "signal_scope"), was.filter(([t]) => t !== "signal_scope")); assert.equal((await shape()).length, was.length - 1); assert.equal(await mark("s2").textContent(), "?"); await page.screenshot({ path: `tmp/plot-gone-${how}.png` });
    await tap(page.locator("#flag")); await page.waitForTimeout(600); assert.deepEqual((await said("A")).slice(0, 2), ["横 0", "9"], "not on the other one"); assert.ok(gone.length); await page.screenshot({ path: `tmp/plot-gone-run-${how}.png` });
    await tap(page.locator("#undo")); await page.waitForTimeout(400); assert.deepEqual(await shape(), was); assert.equal(await face("s2"), await face("B"));

    // a button that is copied alone is still one of the same scope; all of it copied is a pair of its own, with another animal
    await load(work(scope("A", 1, 60), { ...step("s", "a", 3), x: 480, y: 60 }));
    { const r = await of("s", ".blocklyPath").first().boundingBox(); const g = { x: r.x + 5, y: r.y + 14 }; if (touch) { await hand.press(g, 900); await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: "复制" })); } else { await hand.press(g); await page.keyboard.press("Control+c"); await page.keyboard.press("Control+v"); } assert.deepEqual((await shape()).map(([, q]) => q), ["a", "a", "a"]); }
    await tap(page.locator("#undo")); assert.equal((await shape()).length, 2); if (touch) return assert.deepEqual(u.errors, []);
    await page.keyboard.press("Control+a"); await page.keyboard.press("Control+c"); await page.keyboard.press("Control+v");
    { const all = await own(), scopes = all.filter((b) => b.type === "signal_scope").map((b) => b.extraState), steps = all.filter((b) => b.type === "plot_step").map((b) => b.extraState.plot); assert.equal(scopes.length, 2); assert.notEqual(scopes[0].plot, scopes[1].plot); assert.notEqual(scopes[0].number, scopes[1].number); assert.deepEqual([...steps].sort(), scopes.map((q) => q.plot).sort()); } await page.screenshot({ path: `tmp/plot-copied-${how}.png` });
    assert.deepEqual(u.errors, []);
  });
  part("curves", async () => {
    const u = await open({ width: 1366, height: 1024 }), { page, take, onCode, hand, saved } = u, WS = ".blocklySvg > .blocklyWorkspace";
    const blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; };
    const say = async (type) => { const at = await onCode(type); await hand.twice(at); const text = await page.locator(".answer").textContent(); await page.waitForTimeout(600); return text; };
    const menu = async (type) => { await page.locator(`${WS} .${type} > .blocklyDropdownField:not(.la-swap), ${WS} .${type} > .blocklyField:not(.la-swap)`).first().click(); await page.waitForTimeout(300); return (await page.locator(".blocklyDropDownDiv .blocklyMenuItem").allTextContents()).map((t) => t.trim()); };
    const pick = async (name) => { await page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: name }).first().click(); };
    const numbers = (b) => Object.fromEntries(Object.entries(b.inputs).map(([k, v]) => [k, (v.block ?? v.shadow).fields.NUM]));

    await take("各科公式", "op_curve", { x: 420, y: 200 });
    let [b] = await blocks(); assert.deepEqual([b.fields.FN, numbers(b)], ["relu", { x: 1, slope: 0 }]); assert.equal(await say("op_curve"), "1");
    await page.screenshot({ path: "tmp/curves-palette.png" });
    assert.equal(await page.evaluate(() => [...document.querySelectorAll(".blocklyFlyout .blocklyBlockCanvas > .blocklyDraggable")].filter((g) => /\(0, ?0\)/.test(g.getAttribute("transform") ?? "")).length), 0, "no block is left over in the corner of the palette");
    assert.deepEqual(await menu("op_curve"), ["阶跃", "ReLU", "Sigmoid", "tanh", "Softplus", "SiLU / Swish", "GELU（正态分布）", "GELU（tanh 近似）"]); await pick("Sigmoid");
    [b] = await blocks(); assert.deepEqual([b.fields.FN, numbers(b)], ["sigmoid", { x: 1, steepness: 1 }], "a steepness of its own, not the slope");

    // the shelf that is on, pressed again: back to where it begins, and it stays on
    const top = () => page.evaluate(() => Math.round(document.querySelector(".blocklyFlyout .op_curve > .blocklyPath").getBoundingClientRect().y)), on = () => page.locator(".blocklyToolbox [aria-selected=true]").allTextContents();
    { const f = await page.locator(".blocklyFlyout").first().boundingBox(); await page.mouse.move(f.x + 60, f.y + 300); } await page.mouse.wheel(0, 400); await page.waitForTimeout(400);
    const math = page.locator(".blocklyToolboxCategory", { hasText: "各科公式" }), low = await top(); assert.deepEqual(await on(), ["各科公式"], "taking a block out leaves it on");
    await math.click(); await page.waitForTimeout(700); { const now = await top(); assert.ok(now > low + 100, `${low} ${now}`); }; assert.deepEqual(await on(), ["各科公式"]);

    // blocks in both sockets: x stays, the slope is put down next to it, one undo brings it back
    const q = await saved(), num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), abs = (NUM) => ({ block: { type: "op_abs", inputs: { A: num(NUM) } } });
    q.sprites[0].scripts.blocks = [{ type: "op_curve", x: 60, y: 60, fields: { FN: "relu" }, inputs: { slope: abs(-0.5), x: abs(-3) } }];
    await u.openText(JSON.stringify(q)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(900);
    const shape = async () => (await blocks()).map((r) => [r.type, r.fields?.FN, Object.entries(r.inputs).filter(([, v]) => v.block).map(([k]) => k).sort()]);
    const was = await shape(); assert.deepEqual(was, [["op_curve", "relu", ["slope", "x"]]]);
    await menu("op_curve"); await pick("SiLU");
    assert.deepEqual(await shape(), [["op_curve", "silu", ["x"]], ["op_abs", undefined, []]]);
    await page.screenshot({ path: "tmp/curves-aside.png" });
    await page.keyboard.press("Control+z"); assert.deepEqual(await shape(), was);
    await page.keyboard.press("Control+y"); assert.deepEqual((await shape())[0], ["op_curve", "silu", ["x"]]);
    const kept = (await saved()).sprites[0].scripts; await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(700); assert.deepEqual((await saved()).sprites[0].scripts, kept);

    // by its name, by what it is about, and a block that is in several parts of the palette once
    await page.mouse.move(900, 700);
    const find = async (text) => { await page.keyboard.press("Tab"); await page.keyboard.type(text); await page.waitForTimeout(200); const rows = await page.locator(".finder-row .finder-block").allTextContents(); await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); return rows; };
    assert.match((await find("人脑"))[0], /LIF 放电频率/); assert.match((await find("米氏"))[0], /米氏酶速率底物浓度2极限速率2/); const neurons = await find("神经元");
    assert.equal(neurons.length, 10); assert.equal(neurons.filter(t => t.includes("GELU")).length, 2);
    assert.match((await find("SHA256"))[0], /SHA-256/);
    assert.match((await find("梯度下降"))[0], /训练一步/);
    assert.equal((await find("乘")).filter((t) => /×/.test(t)).length, 2, "that of the language and that of the sciences"); assert.match((await find("mix"))[0], /lerp/);

    assert.deepEqual(u.errors, []);
    await u.context.close();
  });
  // ---- if and switch: branches come and go ----
  both("branches", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, tap, take, saved } = u, WS = ".blocklySvg > .blocklyWorkspace", hand = touch ? "touch" : "mouse";
    const blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; };
    const signs = (type, sign) => page.locator(`${WS} .${type} > .la-control`, { hasText: sign });
    const press = async (type, sign, nth = 0) => { await tap(signs(type, sign).nth(nth)); };
    const choose = async (label) => { await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: label })); };
    const shot = (name) => page.screenshot({ path: `tmp/branches-${name}-${hand}.png` });
    const bare = (v) => JSON.parse(JSON.stringify(v, (k, x) => (["id", "x", "y"].includes(k) ? undefined : x)));
    /** Left edges of what the lines hold, rounded: one each if they stand in columns. */
    const lefts = (type, what) => page.locator(`${WS} .${type} > ${what}`).evaluateAll((all) => [...new Set(all.map((e) => Math.round(e.getBoundingClientRect().left)))]);
    const put = async (...list) => {
      const q = await saved(); q.sprites[0].scripts.blocks = list;
      await u.openText(JSON.stringify(q)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(900);
    };

    await take("控制", "control_switch", { x: 420, y: 200 });
    let [b] = await blocks(); const [one, two] = b.extraState.cases, typed = (id) => b.inputs[`CASE_${id}`].shadow.fields.TEXT;
    assert.deepEqual([b.extraState.cases.length, b.extraState.default, typed(one), typed(two)], [2, undefined, "1", "2"]);
    await press("control_switch", "＋"); await shot("menu"); await choose("是……"); await press("control_switch", "＋"); await choose("否则"); [b] = await blocks();
    assert.deepEqual([b.extraState.cases.slice(0, 2), b.extraState.cases.length, b.extraState.default], [[one, two], 3, true]);
    await press("control_switch", "＋"); [b] = await blocks(); assert.equal(b.extraState.cases.length, 4, "with an else there is nothing to ask");
    await shot("switch");
    assert.equal((await lefts("control_switch", ".la-control")).length, 1, "the signs stand in a column");
    await press("control_switch", "−", 4); [b] = await blocks(); assert.equal(b.extraState.default, undefined);

    // an if grows the same way
    const key = (KEY) => ({ block: { type: "sensing_key", fields: { KEY } } });
    await put({ type: "control_if", x: 60, y: 40, inputs: { COND: key("a") } });
    b = (await blocks())[0]; assert.equal(b.extraState, undefined);
    await press("control_if", "＋"); await choose("否则如果"); await press("control_if", "＋"); await choose(/^否则$/); await press("control_if", "＋");
    let all = await blocks();
    assert.deepEqual([all[0].extraState.cases.length, all[0].extraState.default], [2, true]);
    assert.equal(await signs("control_if", "−").count(), 3);
    await shot("if");

    // something in every branch, on both sides of it: the first goes, what was in it is put down, the second is still what it was
    const show = { block: { type: "looks_show", next: { block: { type: "looks_hide", extraState: { sameLine: true } } }, extraState: { sameLine: true } } }, text = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } });
    const beside = (type) => ({ block: { type, extraState: { sameLine: true } } });
    await put({ type: "control_switch", x: 60, y: 40, extraState: { cases: ["a", "b"], default: true }, inputs: { VALUE: text(""), CASE_a: { ...text("上"), block: { type: "motion_x" } }, DO_a: show, CASE_b: text("下"), DO_b: { block: { type: "looks_nextcostume" } }, ELSE: { block: { type: "looks_hide" } } } },
      { type: "control_if", x: 60, y: 340, extraState: { cases: ["a", "b"], default: true }, inputs: { COND: key("a"), DO: beside("looks_show"), CASE_a: { block: { type: "op_and", inputs: { A: key("b"), B: key("c") } } }, DO_a: beside("looks_hide"), DO_b: beside("looks_nextcostume"), ELSE: beside("looks_show") } });
    await shot("full");
    assert.equal((await lefts("control_if", ".la-control")).length, 1); assert.equal((await lefts("control_if", ".blocklyDraggable:not(.sensing_key):not(.op_and)")).length, 1, "and so does what is done, to the right of them");
    const was = bare(await blocks());
    await press("control_switch", "−", 0); all = await blocks(); b = all.find((r) => r.type === "control_switch");
    assert.deepEqual(b.extraState, { cases: ["b"], default: true }); assert.equal(b.inputs.DO_b.block.type, "looks_nextcostume"); assert.equal(typed("b"), "下");
    assert.deepEqual(all.map((r) => r.type).sort(), ["control_if", "control_switch", "looks_show", "motion_x"]); assert.equal(all.find((r) => r.type === "looks_show").next.block.type, "looks_hide");
    await shot("aside");
    await page.locator("#undo").click(); assert.deepEqual(bare(await blocks()), was, "one undo brings all of it back");
    await page.locator("#redo").click(); all = await blocks(); assert.equal(all.length, 4);
    await page.reload(); await page.waitForSelector("#app:not([inert])"); assert.deepEqual(bare(await blocks()), bare(all));
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });
  // ---- what a 991 has that is worked out: the letter of an integral, menus as long as 40; and the stage: right button, gamepad ----
  part("science", async () => {
    const u = await open({ width: 1366, height: 900 }), { page, take, sample, onCode, hand, saved, errors } = u;
    const WS = ".blocklySvg > .blocklyWorkspace", say = async (type) => { const g = await onCode(type); await hand.twice({ x: (g.left + g.right) / 2, y: g.top + 2 }); return page.locator(".answer").last().textContent(); }; // its left end is a number to be changed
    const middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    await take("高等数学", "op_integral", { x: 520, y: 120 }); await sample("op_integral");
    assert.equal(await page.locator(`${WS} .op_index text`).textContent(), ""); assert.equal(await say("op_integral"), "0.5");
    await take("各科公式", "op_unit", { x: 520, y: 220 }); await sample("op_unit"); assert.equal(await say("op_unit"), "2.54");
    await take("各科公式", "op_physical", { x: 520, y: 300 }); assert.equal(await say("op_physical"), "299792458");
    await take("编码", "op_tobase", { x: 520, y: 380 }); assert.equal(await say("op_tobase"), "FF");
    await take("算术", "op_todms", { x: 520, y: 460 }); await sample("op_todms"); assert.equal(await say("op_todms"), "12°30′0″");
    await page.screenshot({ path: "tmp/science.png" });
    // the right button, and a gamepad that is only there for the test
    const p = await saved(), change = (id, DX) => ({ id, type: "motion_changex", inputs: { DX: { block: { type: "la_number", id: `${id}n`, fields: { NUM: DX } } } } });
    Object.assign(p.sprites[0], { x: 0, y: 0 });
    p.sprites[0].scripts.blocks = [{ id: "R", type: "event_clickbutton", fields: { BUTTON: "right" }, x: 40, y: 40, next: { block: change("r", 1) } }, { id: "P", type: "event_pad", fields: { BUTTON: "a" }, x: 40, y: 200, next: { block: change("p", 10) } }, { id: "L", type: "event_click", x: 40, y: 360, next: { block: change("l", 100) } }];
    await u.openText(JSON.stringify(p));
    if (await page.locator("dialog[open] .btn").count()) { await page.locator("dialog[open] .btn", { hasText: "直接换掉" }).click(); await page.waitForTimeout(500); }
    const x = async () => { await page.waitForTimeout(800); return (await saved()).sprites[0].x; };
    await page.evaluate(() => { const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) }; window.testPad = pad; navigator.getGamepads = () => [pad]; });
    await page.evaluate(() => { window.testPad.buttons[0].pressed = true; }); assert.equal(await x(), 10, "once, however long it is held");
    await page.evaluate(() => { window.testPad.buttons[0].pressed = false; });
    await u.stageView("game"); await page.waitForTimeout(300);
    const c = await middle(page.locator("#stage")); await page.mouse.click(c.x, c.y, { button: "right" }); assert.equal(await x(), 11);
    assert.deepEqual(errors, []);
    await u.context.close();
  });
  // ---- what is taken of the sciences is empty, and one types into it; over it in the palette stands what it is ----
  both("typed", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, tap, take, hand, saved, errors } = u, WS = ".blocklySvg > .blocklyWorkspace";
    const on = (css) => page.locator(`${WS} ${css}`), blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; };
    const press = async (l) => { const r = await l.boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); await page.waitForTimeout(300); };
    const type = async (text) => { if (touch) { await page.locator("dialog[open] input").fill(text); await tap(page.locator("dialog[open] .btn.main")); } else { await page.locator(".socket-number").waitFor(); await page.keyboard.type(text); await page.keyboard.press("Enter"); } await page.waitForTimeout(400); };
    await u.category("函数"); const lines = await page.locator(".la-caption").allTextContents(); for (const q of ["平方根", "三角函数，用度", "多项式的全部根"]) assert.ok(lines.includes(q), q); await page.screenshot({ path: `tmp/typed-${touch ? "touch" : "mouse"}.png` });
    await take("函数", "op_sqrt", { x: 420, y: 200 }); assert.equal((await blocks())[0].inputs, undefined);
    await press(on(".op_sqrt > .blocklyOutlinePath").first()); await type("9"); assert.equal((await blocks())[0].inputs.A.block.fields.NUM, 9); const r = await on(".op_sqrt > .blocklyPath").first().boundingBox(); await hand.twice({ x: r.x + 4, y: r.y + r.height / 2 }); assert.equal(await page.locator(".answer").last().textContent(), "3");
    if (!touch) { // the keys: to the next socket, and back to none
      await take("函数", "math_quadratic", { x: 420, y: 320 }); await press(on(".math_quadratic > .blocklyOutlinePath").first()); for (const q of ["1", "-3", "2"]) { await page.locator(".socket-number").waitFor(); await page.keyboard.type(q); await page.keyboard.press("Tab"); await page.waitForTimeout(300); }
      const of = async () => Object.fromEntries(Object.entries((await blocks()).find((b) => b.type === "math_quadratic").inputs ?? {}).flatMap(([k, v]) => (v.block ? [[k, v.block.fields.NUM]] : []))); assert.deepEqual(await of(), { A: 1, B: -3, C: 2 });
      await page.keyboard.press("Control+z"); await page.waitForTimeout(300); assert.deepEqual(await of(), { A: 1, B: -3 }); await press(on(".math_quadratic > .la_number").first()); await page.keyboard.press("Control+a"); await page.keyboard.press("Delete"); await page.keyboard.press("Enter"); await page.waitForTimeout(300); assert.deepEqual(await of(), { B: -3 });
    }
    // A finger at the centre of either superscript used to miss or open the nearby swap menu.
    const p = newProject();
    p.sprites[0].scripts.blocks = [
      { type: "op_power", extraState: { science: true }, x: 180, y: 150, inputs: { A: { block: { type: "op_table", extraState: { shape: [2, 2] } } } } },
      { type: "op_expm", x: 400, y: 150 },
    ];
    await u.openText(writeProject(p));
    if (await page.locator("dialog[open] .btn.danger").count()) await tap(page.locator("dialog[open] .btn.danger"));
    for (const [op, input, value] of [["op_power", "B", 3], ["op_expm", "A", 2]]) {
      const socket = on(`.${op} > .blocklyOutlinePath`);
      await socket.waitFor(); await press(socket);
      assert.equal(await page.locator(touch ? "dialog[open] input" : ".socket-number").count(), 1, op);
      await type(String(value));
      assert.equal((await blocks()).find((b) => b.type === op).inputs[input].block.fields.NUM, value);
    }
    assert.deepEqual(errors, []); await u.context.close();
  });
  // ---- a sum: its letter is dragged off the block, changed on it, and goes with a copy ----
  both("sum", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, tap, take, onCode, hand, saved } = u, name = touch ? "touch" : "mouse", box = (l) => middle(l);
    const WS = ".blocklySvg > .blocklyWorkspace", empty = { x: 700, y: 660 };
    const middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; };
    const tile = page.locator(`${WS} .op_sum > .la-tile`).first(), each = page.locator(`${WS} .op_sum > .la_number`).nth(2), inside = page.locator(`${WS} .op_sum > .op_index > .blocklyPath`);
    const words = (type) => page.locator(`${WS} .${type} text`).allTextContents();
    /** What is drawn on them, but for the colour that shows through. */
    const marks = (type) => page.locator(`${WS} .${type} > g > .la-mark`).evaluateAll((all) => all.map((g) => g.innerHTML.replace(/#(?!fff)\w{6}/g, "")));
    const drop = async (to) => hand.drag(await middle(tile), to);
    await take("高等数学", "op_sum", { x: 420, y: 200 }); assert.equal((await blocks())[0].inputs, undefined, "the example stays in the palette"); await u.sample("op_sum");
    { const [b, other] = await blocks(); assert.equal(other, undefined); assert.equal(b.inputs.EACH.block.type, "op_index"); assert.equal(b.inputs.EACH.block.extraState.index, b.extraState.index, "its own letter is what it adds up"); assert.equal(b.extraState.number, 1); }
    assert.ok((await tile.boundingBox()).width >= 26, "wide enough for a finger"); await page.screenshot({ path: `tmp/sum-${name}.png` });
    await hand.press(await onCode("op_sum")); await page.waitForTimeout(700);
    await hand.twice(await onCode("op_sum")); assert.equal(await page.locator(".answer").textContent(), "55");
    // the letter thrown away: the number that was under it
    { const bin = await box(page.locator(".blocklyToolbox")); await hand.drag(await middle(inside), { x: bin.x, y: bin.y }); } assert.equal((await blocks())[0].inputs.EACH.block, undefined);
    await hand.twice(await onCode("op_sum")); assert.equal(await page.locator(".answer").textContent(), "10");

    // dragged off: the block stays, the piece lands in the socket
    await drop(await middle(each));
    let [sum, more] = await blocks();
    assert.equal(more, undefined); assert.equal(sum.fields.INDEX, ""); assert.equal(sum.extraState.number, 1); assert.equal(sum.inputs.EACH.block.type, "op_index"); assert.deepEqual(sum.inputs.EACH.block.extraState, { index: sum.extraState.index });
    assert.deepEqual(await words("op_index"), [""]); assert.deepEqual(await marks("op_index"), await marks("op_sum"), "the same animal");
    await hand.twice(await onCode("op_sum")); assert.equal(await page.locator(".answer").textContent(), "55");
    await page.screenshot({ path: `tmp/sum-i-${name}.png` });
    await tap(page.locator("#undo")); [sum, more] = await blocks(); assert.equal(more, undefined); assert.equal(sum.inputs.EACH.block, undefined, "one step back: the piece is gone");
    await tap(page.locator("#redo")); [sum, more] = await blocks(); assert.equal(more, undefined); assert.equal(sum.inputs.EACH.block.type, "op_index"); assert.deepEqual(await marks("op_index"), await marks("op_sum"));

    // outside it counts as 0 and is marked
    await drop({ x: 480, y: 420 });
    assert.equal((await blocks()).length, 2);
    { const p = await page.locator(`${WS} > .blocklyBlockCanvas > .op_index > .blocklyPath`).first().boundingBox(); await hand.twice({ x: p.x + 5, y: p.y + p.height / 2 }); }
    assert.equal(await page.locator(".answer").textContent(), "0"); assert.equal(await page.locator(`${WS} > .blocklyBlockCanvas > .op_index.la-warned`).count(), 1);

    // it is given a name on the block: every piece follows; the name taken away, it is the animal again
    const rename = async (to) => {
      await hand.press(await middle(tile)); await page.waitForTimeout(250);
      if (touch) { await page.locator("dialog input.field").fill(to); await tap(page.locator("dialog .btn.main")); }
      else { await page.keyboard.press("Control+A"); await page.keyboard.type(to || " "); await page.keyboard.press("Enter"); }
      await page.waitForTimeout(300);
    };
    await rename("k"); assert.deepEqual(await words("op_index"), ["k", "k"]);
    assert.equal((await blocks())[0].extraState.number, undefined); const dotted = await marks("op_index"); assert.deepEqual(dotted[0], (await marks("op_sum"))[0]);
    await rename(" "); [sum] = await blocks(); assert.equal(sum.fields.INDEX, ""); assert.equal(sum.extraState.number, 1); assert.deepEqual(await words("op_index"), ["", ""]); assert.notDeepEqual(await marks("op_index"), dotted);
    await tap(page.locator("#undo")); await page.waitForTimeout(300); assert.deepEqual(await words("op_index"), ["k", "k"]);
    await tap(page.locator("#undo")); await page.waitForTimeout(300); assert.deepEqual(await words("op_index"), ["", ""]);

    // a second one is another animal; a copy counts for itself and is one more
    await take("高等数学", "op_product", { x: 420, y: 500 });
    assert.equal((await blocks()).find((b) => b.type === "op_product").extraState.number, 2);
    const g = await onCode("op_sum"); await hand.press(g); for (const key of ["C", "V"]) await page.keyboard.press(`${touch ? "Meta" : "Control"}+${key}`);
    const sums = (await blocks()).filter((b) => b.type === "op_sum"); assert.equal(sums.length, 2);
    for (const s of sums) assert.equal(s.inputs.EACH.block.extraState.index, s.extraState.index);
    assert.notEqual(sums[0].extraState.index, sums[1].extraState.index); assert.deepEqual(sums.map((s) => s.extraState.number).sort(), [1, 3]);

    // the sum is deleted: its loose piece says so. Then opened from a file, one in the other.
    const p = await saved(), all = p.sprites[0].scripts.blocks, own = all.find((b) => b.type === "op_sum" && b.extraState.index === all.find((q) => q.type === "op_index").extraState.index);
    const n = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), i = () => ({ block: { type: "op_index", extraState: { index: own.extraState.index } } });
    p.sprites[0].scripts.blocks = [{ ...own, x: 40, y: 60, inputs: { ...own.inputs, EACH: { ...n(0), block: { type: "op_product", fields: { INDEX: "j" }, extraState: { index: "p" }, inputs: { FROM: n(1), TO: i(), EACH: { ...n(0), block: { type: "op_add", inputs: { A: { ...n(0), ...i() }, B: { ...n(0), block: { type: "op_index", extraState: { index: "p" } } } } } } } } } } }, { type: "op_index", extraState: { index: "gone" }, x: 40, y: 300 }];
    await u.openText(JSON.stringify(p)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(1000);
    assert.deepEqual(await page.locator(`${WS} > .blocklyBlockCanvas > .op_index text`).allTextContents(), ["?"]);
    const kept = await blocks(); await page.reload(); await page.waitForSelector("#app:not([inert])"); assert.deepEqual(await blocks(), kept);
    await hand.press(await middle(page.locator(`${WS} .op_sum > .blocklyPath`).first())); await page.waitForTimeout(300);
    await page.screenshot({ path: `tmp/sum-open-${name}.png` });

    await page.keyboard.press("Escape");
    // one name inside the same name has another dot. One nameless one more than there are animals: Yuzuki says it once
    const called = (INDEX, index, inner) => ({ type: "op_sum", fields: { INDEX }, extraState: { index }, inputs: { FROM: n(1), TO: n(2), EACH: { ...n(0), block: inner } } }), piece = (index) => ({ type: "op_index", extraState: { index } });
    p.sprites[0].scripts.blocks = [{ ...called("n", "a", called("n", "b", { type: "op_add", inputs: { A: { ...n(0), block: piece("a") }, B: { ...n(0), block: piece("b") } } })), x: 40, y: 20 },
      ...Array.from({ length: ANIMALS.length }, (_, k) => ({ ...called("", `n${k}`, piece(`n${k}`)), extraState: { index: `n${k}`, number: k + 1 }, x: 40, y: 90 + 60 * k }))];
    await u.openText(JSON.stringify(p)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(1000);
    const givers = await marks("op_sum"), dots = await marks("op_index"); assert.notEqual(givers[0], givers[1]); assert.deepEqual([...dots].sort(), [...givers].sort()); assert.equal(new Set(dots).size, ANIMALS.length + 2);
    await page.screenshot({ path: `tmp/sum-animals-${name}.png` });
    assert.equal(await page.locator("#says .say, #bars .bar").count(), 0);
    await take("高等数学", "op_sum", { x: 620, y: 200 }); assert.equal((await blocks()).at(-1).extraState.number, ANIMALS.length + 1);
    assert.match(await page.locator("#says .say, #bars .bar").first().textContent(), /给它起个名字吧/); assert.equal(await page.locator(`${WS} .la-warned`).count(), 0);
    await page.screenshot({ path: `tmp/sum-hint-${name}.png` });
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- the sciences are written as in a textbook, or in words; values put in for names: these stand after what they are in ----
  both("formula", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, tap, take, hand, saved } = u, name = touch ? "touch" : "mouse";
    const WS = ".blocklySvg > .blocklyWorkspace", box = async (l) => { const r = await l.first().boundingBox(); return { ...r, x: r.x + r.width / 2, y: r.y + r.height / 2, left: r.x, top: r.y }; };
    const on = (css) => page.locator(`${WS} ${css}`), blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; };
    const say = async () => { const g = await box(on(".op_subs > .blocklyPath")); await hand.twice({ x: g.left + 4, y: g.top + g.height - 6 }); return page.locator(".answer").last().textContent(); };
    await take("算术", "op_subs", { x: 420, y: 200 }); await u.sample("op_subs");
    let [f, more] = await blocks(); assert.equal(more, undefined); { const [own] = f.extraState.where, power = f.inputs.BODY.block; assert.deepEqual([f.extraState.where.length, f.fields[`NAME_${own}`], power.type, power.extraState, power.inputs.A.block.extraState.index], [1, "x", "op_power", { science: true }, own]); } assert.equal(await say(), "9");
    // the same sum from the two shelves: printed from the one, as ever from the other; the looks change at once, in the palette as well
    await take("运算", "op_divide", { x: 420, y: 330 }); await take("算术", "op_divide", { x: 420, y: 430 }); assert.deepEqual((await blocks()).filter((b) => b.type === "op_divide").map((b) => b.extraState), [undefined, { science: true }]);
    { const printed = () => on(".op_divide.la-print").count(), shelf = () => page.locator(".blocklyFlyout .op_divide.la-print").count(), look = async (to) => { await tap(page.locator("#view")); await tap(page.locator(`.pick[data-key="science"] [data-value="${to}"]`)); await tap(page.locator('.view-window[data-window="view"] .close')); await page.waitForTimeout(500); };
      const was = await blocks(); assert.deepEqual([await printed(), await shelf()], [1, 1]); await page.screenshot({ path: `tmp/science-textbook-${name}.png` });
      await look("words"); assert.deepEqual([await printed(), await shelf(), await on(".la-paper").count()], [0, 0, 0]); await page.screenshot({ path: `tmp/science-words-${name}.png` }); assert.deepEqual(await blocks(), was, "nothing in the project changes");
      await look("textbook"); assert.deepEqual([await printed(), await shelf()], [1, 1]); }
    // by itself a constant says all of itself, in a formula its letter, and there it still opens its list
    { const n = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), p = await saved(), gas = { type: "op_physical", fields: { FN: "gas" } }, sine = (FN) => ({ type: "op_fn1", fields: { FN }, inputs: { A: n(90) } }), two = (type, A, B) => ({ type, extraState: { science: true }, inputs: { A: { ...n(1), ...(A && { block: A }) }, B: { ...n(2), ...(B && { block: B }) } } });
      const put = async (...l) => { p.sprites[0].scripts.blocks = l; await u.openText(JSON.stringify(p)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(1000); }, text = async (css) => (await on(css).first().textContent()).replace(/\s+/g, " ").trim();
      await put({ ...gas, x: 40, y: 40 }, { ...two("op_multiply", gas, sine("sind")), x: 40, y: 120 }, { ...two("op_add", sine("sin"), { type: "op_physical", fields: { FN: "electron_mass" } }), x: 40, y: 200 });
      const own = (css) => on(`${css} > .blocklyDropdownField > .blocklyDropdownText`).first().textContent();
      assert.equal((await own(".op_physical.la-print")).trim(), "R"); await hand.press(await box(on(".op_physical.la-print > .blocklyPath")).then((r) => ({ x: r.left + 2, y: r.y }))); await page.waitForTimeout(600); assert.equal(await page.locator('.option-sheet [data-option="FN"]').textContent(), "气体常数 R = 8.314462618 J/(mol·K)"); assert.deepEqual([(await own(".op_multiply > .op_physical")).trim(), (await own(".op_multiply > .op_fn1")).trim(), (await own(".op_add > .op_fn1")).trim(), (await own(".op_add > .op_physical")).trim()], ["R", "sin", "sin", "m"]);
      assert.match(await text(".op_multiply > .op_fn1"), /°/); assert.doesNotMatch(await text(".op_add > .op_fn1"), /°|弧度/); await page.screenshot({ path: `tmp/constants-in-${name}.png` });
      { const at = await box(on(".op_multiply > .op_physical > .blocklyDropdownField")); await hand.press(at); await page.waitForTimeout(600); await tap(page.locator('.option-sheet [data-option="FN"]')); await tap(page.locator(".option-menu button").filter({ hasText: "玻尔兹曼" }).first()); await page.waitForTimeout(500); assert.equal((await own(".op_multiply > .op_physical")).trim(), "k"); assert.equal((await blocks()).find((b) => b.type === "op_multiply").inputs.A.block.fields.FN, "boltzmann"); }
      await put({ type: "op_subs", x: 40, y: 200, inputs: { BODY: { ...n(0), block: two("op_divide") } } }); [f, more] = await blocks(); }
    const [top, bottom] = [await box(on(".op_divide > .la_number").first()), await box(on(".op_divide > .la_number").last())];
    assert.ok(Math.abs(top.x - bottom.x) < 2 && bottom.top > top.top + top.height - 3, "one over the other"); assert.equal(await say(), "0.5");

    // into the fraction: a root sign; out again: words
    await take("函数", "op_sqrt", { x: top.left, y: top.top }); await u.sample("op_sqrt"); [f, more] = await blocks();
    assert.equal(more, undefined); assert.equal(f.inputs.BODY.block.inputs.A.block.type, "op_sqrt");
    assert.equal(await on(".op_sqrt > .la-signs").count(), 1); assert.equal(await on(".op_sqrt > .la-swap > .blocklyDropdownText").isVisible(), false); assert.equal(await say(), "1.5");
    await page.screenshot({ path: `tmp/formula-in-${name}.png` });
    { const r = await box(on(".op_sqrt > .blocklyPath")); await hand.drag({ x: r.left + 3, y: r.top + r.height / 2 }, { x: 460, y: 560 }); }
    [f, more] = await blocks(); assert.equal(more.type, "op_sqrt"); assert.deepEqual([await on(".op_sqrt > .la-signs").count(), await on(".op_sqrt.la-print").count()], [1, 1], "printed by itself as well");
    await tap(page.locator("#undo")); await page.waitForTimeout(500); assert.equal(await on(".op_sqrt > .la-signs").count(), 1, "back in"); assert.equal(await on(".op_sqrt.la-print").count(), 0);
    // the arrow on the sign opens the list
    await tap(on(".op_sqrt > .la-swap .la-more")); await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem").nth(1)); await page.waitForTimeout(400);
    [f] = await blocks(); assert.equal(f.inputs.BODY.block.inputs.A.block.type, "op_root"); assert.equal(await on(".op_root > .la-signs").count(), 1);

    // everything is print on one paper, without frames, and what the order needs is in brackets
    { const r = await box(on(".op_divide > .blocklyPath")); assert.ok(r.height < 90, `a fraction with a root on it is ${r.height} high`); }
    assert.equal(new Set(await on(".la-paper > .blocklyPath").evaluateAll((l) => l.map((q) => getComputedStyle(q).fill).filter((c) => c.startsWith("rgb(") || c.startsWith("color(")))).size, 2, "one colour, and a shade of it for every other layer");
    // by its line a fraction is taken hold of, and tapped there it opens the list; the finger need not hit the line itself
    const line = async () => { const r = await on(".op_divide > .la-swap .la-more > .la-hit").boundingBox(); return { x: r.x + 3, y: r.y + r.height / 2 }; };
    await hand.drag(await line(), { x: 460, y: 560 }); [f, more] = await blocks(); assert.deepEqual([f.inputs.BODY?.block, more.type], [undefined, "op_divide"]); assert.equal(await on(".op_divide.la-print > .la-signs").count(), 1);
    await tap(page.locator("#undo")); await page.waitForTimeout(500); assert.equal(await on(".op_divide > .la-signs").count(), 1);
    await hand.press(await line()); await page.waitForTimeout(300); assert.ok(await page.locator(".blocklyDropDownDiv .blocklyMenuItem").count() > 1); await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    // the small three over the root: it can be typed into
    { const r = await box(on(".op_root > .la_number.la-paper").last()); assert.equal(await on(".la-paper > .blocklyPathSelected").evaluateAll((l) => l.filter((q) => getComputedStyle(q).fill !== "none").length), 0, "what is picked has a line around it and is not covered"); await hand.press({ x: r.x, y: r.top + 3 }); await page.waitForTimeout(300); assert.equal(await page.locator(touch ? "dialog[open] input" : ".blocklyHtmlInput").count(), 1); await page.keyboard.press("Escape"); await page.waitForTimeout(200); }

    // a name of its own: the button adds one, on the same line; dragged into the formula it is a piece
    const where = on(".op_subs > .la-press"), ids = async () => { [f, more] = await blocks(); return f.extraState?.where ?? []; }, tile = (i) => on(".op_subs > .la-tile").nth(i);
    await tap(where); const [id] = await ids(); assert.equal(f.fields[`NAME_${id}`], "x");
    await hand.drag(await box(tile(0)), await box(on(".op_divide > .la_number").last())); await ids();
    assert.equal(more, undefined); assert.deepEqual([f.inputs.BODY.block.inputs.B.block.type, f.inputs.BODY.block.inputs.B.block.extraState], ["op_index", { index: id }]); assert.deepEqual(await on(".op_index text").allTextContents(), ["x"]);
    await tap(where); const second = (await ids())[1]; assert.equal(f.fields[`NAME_${second}`], "y", "a name nobody else has");
    assert.ok(Math.abs((await box(tile(0))).y - (await box(tile(1))).y) < 2, "side by side"); assert.equal(await where.textContent(), "z =");
    { const g = await box(on(".op_subs > .la-name > .la-grip").last()), [one, two] = [await box(tile(0)), await box(tile(1))]; assert.ok(two.left - g.left < 14 && g.left > one.left + one.width + 20, "the grip stands by the name it moves"); } await page.screenshot({ path: `tmp/formula-where-${name}.png` });
    { const g = await box(on(".op_subs > .la-name > .la-grip").last()); await hand.drag(g, { x: g.x - 60, y: g.y + 60 }); }
    await ids(); assert.deepEqual(f.extraState, { where: [id, second], breaks: [`WHERE_${second}`] }); assert.ok((await box(tile(1))).y > (await box(tile(0))).y + 20, "on a line of its own");
    // left empty, a name stays what it was
    await hand.press(await box(tile(0))); await page.waitForTimeout(300);
    if (touch) { await page.locator("dialog[open] input").fill(""); await page.locator("dialog[open] input").press("Enter"); } else { await page.locator(".blocklyHtmlInput").fill(""); await page.keyboard.press("Enter"); }
    await page.waitForTimeout(500); assert.deepEqual(await ids(), [id, second]); assert.equal(f.fields[`NAME_${id}`], "x");
    // by its grip onto the palette: thrown away, and what used it says so; undo brings it back
    { const grip = await box(on(".op_subs > .la-name > .la-grip").first()), bin = await box(page.locator(".blocklyToolbox")); await hand.drag(grip, { x: bin.x, y: bin.y }); }
    assert.equal(await page.locator(".la-bin, .la-held").count(), 0); assert.deepEqual(await ids(), [second]); assert.equal(more, undefined); assert.deepEqual(await on(".op_index text").allTextContents(), ["?"]);
    await tap(page.locator("#undo")); assert.deepEqual(await ids(), [id, second]); assert.equal(f.fields[`NAME_${id}`], "x"); assert.deepEqual(await on(".op_index text").allTextContents(), ["x"]);

    // a copy has names of its own; it all comes back from storage
    { const g = await box(on(".op_subs > .blocklyPath")); await hand.press({ x: g.left + 4, y: g.top + g.height - 6 }); } for (const key of ["C", "V"]) await page.keyboard.press(`${touch ? "Meta" : "Control"}+${key}`);
    const all = await blocks(); assert.equal(all.length, 2); assert.equal(new Set(all.flatMap((b) => b.extraState.where)).size, 4);
    for (const b of all) { assert.equal(b.inputs.BODY.block.inputs.B.block.extraState.index, b.extraState.where[0]); assert.deepEqual(Object.values(b.fields), ["x", "y"]); assert.deepEqual(b.extraState.breaks, [`WHERE_${b.extraState.where[1]}`]); }
    await page.reload(); await page.waitForSelector("#app:not([inert])"); assert.deepEqual(await blocks(), all);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- tables of numbers: put together by hand, multiplied, given to a variable, looked at, taken; saved and opened, and all of it once more ----
  both("table", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, hand, tap, take, saved, openText } = u; page.setDefaultTimeout(5000); const how = touch ? "touch" : "mouse";
    const WS = ".blocklySvg > .blocklyWorkspace", p = newProject(), [lilina] = p.sprites, on = (css) => page.locator(`${WS} ${css}`);
    p.variables = [["k", 5], ["M", 0]].map(([id, value]) => ({ id, name: id, value, shown: false, spriteId: lilina.id }));
    lilina.scripts.blocks = [{ id: "B", type: "data_board", x: 20, y: 20, fields: { TITLE: "数表" }, extraState: { cells: ["k", "M"] } }];
    const load = async (q) => { await openText(typeof q === "string" ? q : writeProject(q)); if (await page.locator("dialog[open] .btn.danger").count()) { await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(700); } };
    const now = async () => { await page.waitForTimeout(700); return saved(); }, blocks = async () => (await now()).sprites[0].scripts.blocks;
    const middle = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const type = async (text, key = "Enter") => { if (touch) { await page.locator("dialog[open] input").fill(text); await tap(page.locator("dialog[open] .btn.main")); } else { await page.waitForSelector(".blocklyHtmlInput"); await page.keyboard.press("Control+a"); await page.keyboard.press("Delete"); await page.keyboard.type(text); await page.keyboard.press(key); } await page.waitForTimeout(300); };
    /** What is written, short: a number as it is, a table as its size and what is in its places, anything else as its name and what is in it. */
    const brief = (b) => { const of = Object.entries(b.inputs ?? {}).map(([k, i]) => [k, brief(i.block ?? i.shadow)]); return b.type === "op_table" ? { size: b.extraState.shape.join(), ...Object.fromEntries(of) } : b.type === "la_number" ? b.fields.NUM : b.type === "data_get" ? b.fields.VAR.id : [b.type, ...of.map(([, v]) => v)]; };
    const all = async () => (await blocks()).filter((b) => b.type !== "data_board").map(brief), known = new Set(["B"]), newest = async () => { const l = (await blocks()).map((b) => b.id), id = l.find((q) => !known.has(q)); for (const q of l) known.add(q); return id; }; // the file has them in another order
    const one = async (id) => brief((await blocks()).find((b) => b.id === id));
    const table = (id) => on(`[data-id="${id}"]`);
    /** The middle of a place, by its number from the top left; empty or not. */
    const place = async (id, r, c, columns = 2) => { const g = await page.evaluate(([w, q]) => { const b = document.querySelector(`${w} [data-id="${q}"]`); const of = [...b.querySelectorAll(":scope > .la-blank:not(.la-silent), :scope > .blocklyDraggable")].map((e) => (e.matches(".la-blank") ? e : e.querySelector(":scope > .blocklyPath")).getBoundingClientRect()).map((e) => ({ x: e.x + e.width / 2, y: e.y + e.height / 2 })); return of.sort((a, z) => (Math.abs(a.y - z.y) > 12 ? a.y - z.y : a.x - z.x)); }, [WS, id]); return g[r * columns + c]; };
    const fill = async (id, at, text) => { await hand.press(await place(id, ...at)); await page.waitForTimeout(250); await type(text); };
    const name = (id) => middle(on(".data_board .la-cell").filter({ hasText: id }));
    const twice = async (id) => { const r = await table(id).locator("> .blocklyPath").first().boundingBox(); await hand.look({ x: r.x + 5, y: r.y + r.height - 9 }); await page.waitForTimeout(500); };
    const panel = page.locator(".value-panel"), result = () => panel.locator(".value-place").allTextContents(), press = (text) => tap(panel.locator(text === "关闭" ? ".value-close" : ".btn", text === "关闭" ? {} : { hasText: text }));
    const chosen = () => page.evaluate((w) => document.querySelector(`${w} .blocklySelected`)?.getAttribute("data-id"), WS);

    /** The palette does not keep them in order in the page. */
    const fresh = async (size, spot) => { await u.category("线性代数"); await take("线性代数", "op_table", spot, await page.locator(".blocklyFlyout .op_table").evaluateAll((l, q) => l.findIndex((e) => e.textContent.replace(/\u00a0/g, " ").includes(q)), size)); return newest(); };

    // from nothing: a sum, a variable, a number, and a place left empty
    await load(p);
    const A = await fresh("2 × 2", { x: 560, y: 330 });
    await take("运算", "op_add", { x: 300, y: 140 });
    for (const [i, text] of ["1", "2"].entries()) { await hand.press(await middle(on(".op_add > .la_number").nth(i))); await page.waitForTimeout(250); await type(text); }
    { const g = await u.grip("op_add", WS); await hand.drag({ x: g.x, y: g.bottom - 5 }, await place(A, 0, 0)); }
    await hand.drag(await name("k"), await place(A, 0, 1)); await fill(A, [1, 1], "4");
    const first = { size: "2,2", C0_0: ["op_add", 1, 2], C0_1: "k", C1_1: 4 };
    assert.deepEqual(await all(), [first]); await page.screenshot({ path: `tmp/table-made-${how}.png` });
    await fill(A, [1, 0], "x"); assert.deepEqual(await all(), [first], "what is no number is not put in, and it is said");
    await fill(A, [1, 1], ""); assert.equal((await all())[0].C1_1, undefined, "emptied, a place is empty"); await tap(page.locator("#undo")); assert.deepEqual(await all(), [first]);
    await tap(page.locator("#redo")); await tap(page.locator("#undo")); assert.deepEqual(await all(), [first], "and done again and taken back");

    // Y, one complex number after the other; as often as one likes a copy of it, into a formula and over a corner of a larger one
    const Y = await fresh("2 × 2", { x: 720, y: 140 });
    await fill(Y, [0, 1], "-i"); await fill(Y, [1, 0], "i"); const y = { size: "2,2", C0_1: "-i", C1_0: "i" };
    const L = await fresh("2 × 2", { x: 300, y: 560 }); for (const way of ["more-row", "more-column", "more-row", "more-column", "more-row", "less-row"]) { await sheetOf(page, hand).option(L, way); await page.waitForTimeout(250); } assert.equal((await one(L)).size, "4,4");
    const chooseY = async () => { const r = await table(Y).locator("> .blocklyPath").first().boundingBox(); await hand.press({ x: r.x + 5, y: r.y + r.height - 9 }); await page.waitForTimeout(400); };
    /** What is dragged off by the sign is a copy; its first place goes to `to`. */
    const copy = async (id, to) => { const sign = await middle(on(".la-copy")), own = await place(id, 0, 0); await hand.drag(sign, { x: to.x + sign.x - own.x, y: to.y + sign.y - own.y }); await page.waitForTimeout(200); };
    await chooseY(); await copy(Y, await place(L, 2, 2, 4)); await copy(Y, await place(L, 0, 0, 4));
    assert.deepEqual(await one(L), { size: "4,4", C0_1: "-i", C1_0: "i", C2_3: "-i", C3_2: "i" }); assert.equal(await chosen(), Y, "what is copied stays chosen");
    assert.deepEqual(await one(Y), y); assert.equal((await all()).length, 3, "no copy is left lying about");
    await take("线性代数", "op_matmul", { x: 300, y: 330 }); const F = await newest(); assert.deepEqual(await one(F), ["op_matmul"]);
    const holes = async () => (await page.locator(`${WS} .op_matmul > .blocklyOutlinePath`).evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }))).filter((q) => Number.isFinite(q.x));
    for (let i = 0; i < 2; i++) { await chooseY(); const to = (await holes())[0], sign = await middle(on(".la-copy")), r = await table(Y).locator("> .blocklyPath").first().boundingBox(); await hand.drag(sign, { x: to.x + sign.x - r.x - 4, y: to.y + sign.y - (r.y + r.height / 2) }); }
    assert.deepEqual(await one(F), ["op_matmul", y, y]); assert.equal((await on(".op_matmul > .la-signs").textContent()).trim(), "", "side by side, as matrices are");
    await twice(F); assert.deepEqual(await result(), ["1", "0", "0", "1"]); await page.screenshot({ path: `tmp/table-formula-${how}.png` });
    await tap(panel.locator(".value-place").nth(3)); assert.match(await panel.locator(".value-said").textContent(), /\[1, 1\] = 1/); await press("关闭");

    // given to a variable: its name is one and the same thing, a copy is another
    await take("变量", "data_setcell", { x: 660, y: 460 }); const S = await newest();
    { const r = await on(".data_setcell > g > text").filter({ hasText: "让" }).boundingBox(); await hand.drag(await name("M"), { x: r.x + r.width + 22, y: r.y + 8 }); }
    { const r = await table(A).locator("> .blocklyPath").first().boundingBox(), to = await middle(on(".data_setcell > .la_text")); await hand.drag({ x: r.x + 5, y: r.y + r.height - 9 }, { x: to.x, y: to.y + r.height / 2 - 9 }); }
    assert.deepEqual((await all()).find((b) => b[0] === "data_setcell"), ["data_setcell", "M", first]);
    const run = async () => { const r = await table(S).locator("> .blocklyPath").first().boundingBox(); await hand.twice({ x: r.x + 6, y: r.y + 22 }); await page.waitForTimeout(500); };
    await run(); const value = on(".data_board > .la-value").nth(1), shown = async () => (await value.textContent()).replace(/\u00a0/g, " ").trim(); assert.equal(await shown(), "[[3, 5], [0, 4]]");

    // what is in it, the block it was written with, and the values by themselves
    await tap(value); assert.deepEqual(await result(), ["3", "5", "0", "4"]); await tap(panel.locator(".value-place").first());
    await press("看原稿"); assert.equal(await chosen(), (await blocks()).find((b) => b.id === S).inputs.VALUE.block.inputs.C0_0.block.id, "the sum, and not the 3"); await page.screenshot({ path: `tmp/table-source-${how}.png` });
    await press("取一份值"); const own = await newest(), taken = { size: "2,2", C0_0: 3, C0_1: 5, C1_0: 0, C1_1: 4 }; assert.deepEqual(await one(own), taken);
    await press("关闭"); await fill(own, [0, 0], "9"); assert.deepEqual(await one(own), { ...taken, C0_0: 9 });
    assert.equal(await shown(), "[[3, 5], [0, 4]]"); assert.deepEqual((await all()).find((b) => b[0] === "data_setcell"), ["data_setcell", "M", first], "neither the variable nor what was written hears of it");
    await tap(page.locator("#undo")); assert.deepEqual(await one(own), taken);

    // what is in a place goes from one table to another, and is no longer where it was; undone in one step
    await hand.drag(await place(own, 0, 1), await place(L, 1, 1, 4)); assert.deepEqual([(await one(own)).C0_1, (await one(L)).C1_1], [undefined, 5]);
    await tap(page.locator("#undo")); assert.deepEqual([(await one(own)).C0_1, (await one(L)).C1_1], [5, undefined]);
    // folded, it says how large it is and how much is in it; it is written as before
    const before = await all(); await sheetOf(page, hand).option(L, "fold"); await page.waitForTimeout(300); assert.match(await table(L).locator("> .la-press").first().textContent(), /4\s×\s4.*4/); assert.equal(await table(L).locator("> .la_number:visible").count(), 0); assert.deepEqual(await all(), before);
    await tap(page.locator("#undo")); await page.waitForTimeout(400); await tap(page.locator("#redo")); await page.waitForTimeout(400); assert.deepEqual(u.errors, []);

    // saved and opened: the same, and it does the same
    const file = await now(); await writeFile(new URL(`../tmp/table-${how}.json`, import.meta.url), JSON.stringify(file, null, 2));
    await load(JSON.stringify(file)); assert.deepEqual(await all(), file.sprites[0].scripts.blocks.filter((b) => b.type !== "data_board").map(brief));
    assert.equal(await shown(), "[[3, 5], [0, 4]]", "a table in a variable is in the file");
    await page.screenshot({ path: `tmp/table-again-${how}.png` });
    const f = (await blocks()).find((b) => b.type === "op_matmul").id; await twice(f); assert.deepEqual(await result(), ["1", "0", "0", "1"]);

    // a large one goes into a socket wherever it covers it, by its corner or under the hand, and nothing that lies about comes into its places
    const q = newProject(), m = { type: "op_table", id: "L4", x: 420, y: 330, extraState: { shape: [4, 4] } };
    q.sprites[0].scripts.blocks = [m, { type: "op_transpose", id: "T", x: 60, y: 60 }, { type: "la_number", id: "N", x: 60, y: 330, fields: { NUM: 7 } }]; const lying = writeProject(q);
    const edge = async (sel) => { const r = await on(sel).first().boundingBox(); return { ...r, bottom: r.y + r.height }; }, inside = async () => (await blocks()).find((b) => b.id === "T").inputs?.A?.block?.id;
    for (const way of ["corner", "hand"]) {
      await load(lying); const r = await edge('[data-id="L4"] > .blocklyPath'), h = await edge('[data-id="T"] > .blocklyOutlinePath');
      await hand.drag({ x: r.x + 5, y: r.bottom - 9 }, way === "hand" ? { x: h.x + h.width / 2, y: h.y + h.height / 2 } : { x: h.x + 5, y: h.y + r.height - 9 }); assert.equal(await inside(), "L4", way);
      await tap(page.locator("#undo")); assert.equal(await inside(), undefined);
    }
    for (const at of [[0, 0], [2, 1]]) {
      await load(lying); const r = await edge('[data-id="L4"] > .blocklyPath'), n = await edge('[data-id="N"] > .blocklyPath'), c = await place("L4", ...at, 4);
      await hand.drag({ x: r.x + 5, y: r.bottom - 9 }, { x: n.x + 14 + r.x + 5 - c.x, y: n.y + n.height / 2 + r.bottom - 9 - c.y });
      const now = await blocks(); assert.equal(now.length, 3); assert.equal(now.find((b) => b.id === "L4").inputs, undefined, "what lies about stays where it is");
    }
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- a picture of a table is worn and kept as a costume, a costume is read as a table, and pictures in variables are saved and opened ----
  both("pixels", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, tap, saved, openText, edit } = u, how = touch ? "touch" : "mouse"; page.setDefaultTimeout(5000);
    const num = (NUM) => ({ block: { type: "la_number", fields: { NUM } } }), p = newProject(), lilina = p.sprites.find((s) => s.name === "莉莉娜"), [first] = lilina.costumeIds;
    const index = (id) => ({ block: { type: "op_index", extraState: { index: id } } });
    // 2 rows, 3 columns: what is on the left is red, in the middle white, on the right cyan
    const table = { type: "op_tabulate", extraState: { axes: ["i", "j"] }, fields: { NAME_i: "i", NAME_j: "j" }, inputs: { EACH: { block: { type: "op_subtract", inputs: { A: num(1), B: index("j") } } }, SIZE_i: num(2), SIZE_j: num(3) } };
    const made_ = (TABLE) => ({ type: "picture_oftable", inputs: { TABLE: { block: TABLE } } }), look = (TABLE, id) => ({ type: "looks_wear", id, inputs: { PICTURE: { block: made_(TABLE) } } });
    const own = { type: "looks_costumepicture", fields: { COSTUME: first } }, set = (id, block) => ({ type: "data_setcell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id } } } }, VALUE: { block } } });
    lilina.scripts.blocks = [
      { type: "event_onstage", x: 40, y: 40, next: { block: look(table, "W") } },
      { type: "event_key", x: 40, y: 260, fields: { KEY: "space" }, next: { block: look({ type: "picture_pixels", fields: { AS: "colour" }, inputs: { PICTURE: { block: own } } }, "R") } },
    ];
    await openText(writeProject(p));
    /** Every pixel of an embedded picture. */
    const pixels = (png) => page.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); const g = Object.assign(document.createElement("canvas"), { width: i.width, height: i.height }).getContext("2d"); g.drawImage(i, 0, 0); return { size: [i.width, i.height], data: [...g.getImageData(0, 0, i.width, i.height).data] }; }, png);
    const mine = async () => { const q = await saved(), s = q.sprites.find((o) => o.id === lilina.id); return { worn: s.costumeId, all: s.costumeIds.map((id) => q.costumes.find((c) => c.id === id)) }; };
    const keep = page.locator("#page .btn", { hasText: "存成造型" }), close = () => u.turn("scripts");

    await edit("莉莉娜"); await page.waitForTimeout(300); assert.equal(await keep.count(), 0, "nothing to keep before it runs"); await close();
    const had = (await mine()).all.length;
    await tap(page.locator("#flag")); await page.waitForTimeout(400); await page.screenshot({ path: `tmp/pixels-worn-${how}.png` });
    assert.equal((await mine()).all.length, had, "running it changes no project");
    await edit("莉莉娜"); await keep.waitFor(); await page.screenshot({ path: `tmp/pixels-sheet-${how}.png` });
    await tap(keep); await page.waitForTimeout(800); assert.equal(await keep.count(), 0); await page.screenshot({ path: `tmp/pixels-kept-${how}.png` }); await close();
    let now = await mine(); const made = now.all.at(-1);
    assert.deepEqual([now.all.length, made.name, made.unitsPerPixel, now.worn], [had + 1, "图片 1", 1, made.id]);
    const row = [255, 0, 0, 255, 255, 255, 255, 255, 0, 255, 255, 255]; assert.deepEqual(await pixels(made.image), { size: [3, 2], data: [...row, ...row] });

    // her first costume, read as a table and worn again, is the same picture where there is anything to see
    await page.keyboard.press("Space"); await page.waitForTimeout(400);
    await edit("莉莉娜"); await tap(keep); await page.waitForTimeout(800); await close();
    now = await mine(); const [was, is] = [await pixels(now.all.find((c) => c.id === first).image), await pixels(now.all.at(-1).image)];
    assert.equal(now.all.at(-1).name, "图片 2"); assert.deepEqual(is, was);
    await tap(page.locator("#stop")); await page.waitForTimeout(300); await edit("莉莉娜"); await page.waitForTimeout(300); assert.equal(await keep.count(), 0, "stopped, it is off"); await close();

    // pictures in variables: a photo gets small and one of a table stays exact; opened and saved again they are to the letter what they were
    const photo = await page.evaluate(() => { const g = Object.assign(document.createElement("canvas"), { width: 64, height: 48 }).getContext("2d"), q = g.createLinearGradient(0, 0, 64, 48); q.addColorStop(0, "#d9480f"); q.addColorStop(1, "#1864ab"); g.fillStyle = q; g.fillRect(0, 0, 64, 48); return g.canvas.toDataURL("image/png"); });
    const q = newProject(), she = q.sprites.find((s) => s.name === "莉莉娜"), face = { ...q.costumes[0], id: "face", name: "照片", image: photo, pixelated: false, unitsPerPixel: 1, shapes: [] };
    q.costumes.push(face); she.costumeIds.push("face"); q.variables = ["shot", "heat", "soft", "small", "exact"].map((id) => ({ id, name: id, value: 0, shown: false, spriteId: she.id }));
    const keepIn = (id, block, next) => ({ type: "data_setcell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id } } } }, VALUE: { block } }, ...(next ? { next: { block: next } } : {}) });
    const taken = { type: "looks_costumepicture", id: "T", x: 420, y: 40, fields: { COSTUME: "face" } };
    she.scripts.blocks = [{ type: "event_onstage", x: 40, y: 40, next: { block: keepIn("shot", { ...taken, id: "U", x: undefined, y: undefined }, keepIn("heat", made_(table), keepIn("soft", ((q) => { q.inputs.GRAIN = { shadow: { type: "key_GRAIN", fields: { PICK: "smooth" } } }; return q; })(made_(structuredClone(table))), keepIn("small", { type: "picture_aslossy", fields: { FORMAT: "jpeg" }, inputs: { PICTURE: { block: { ...taken, id: "J", x: undefined, y: undefined } }, QUALITY: num(20) } }, keepIn("exact", { type: "picture_aspng", inputs: { PICTURE: { block: { ...taken, id: "P", x: undefined, y: undefined } } } }))))) } }, taken, { type: "data_board", x: 40, y: 260, fields: { TITLE: "" }, extraState: { cells: ["shot", "heat", "soft", "small", "exact"] } }];
    const load = async (text) => { await openText(text); if (await page.locator("dialog[open] .btn.danger").count()) await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(900); }, values = async () => Object.fromEntries((await saved()).variables.map((v) => [v.id, v.value]));
    await load(writeProject(q)); await tap(page.locator("#flag")); await page.waitForTimeout(1200);
    const { shot, heat, soft, small, exact } = await values(); assert.match(small.image, /^data:image\/jpeg;/); assert.match(exact.image, /^data:image\/png;/); assert.deepEqual(await pixels(exact.image), await pixels(photo)); assert.match(soft.image, /^data:image\/webp;/); assert.equal(soft.pixelated, false); assert.match(shot.image, /^data:image\/webp;/); assert.deepEqual([shot.pixelated, heat.pixelated], [false, true]); assert.match(heat.image, /^data:image\/png;/); assert.deepEqual(await pixels(heat.image), { size: [3, 2], data: [...row, ...row] });
    await tap(page.locator("#stop")); await load(JSON.stringify(await saved())); assert.deepEqual(await values(), { shot, heat, soft, small, exact }, "opened, not run"); await page.screenshot({ path: `tmp/pixels-kept-in-variables-${how}.png` });
    { const r = await page.locator(`.blocklySvg > .blocklyWorkspace [data-id="T"] > .blocklyPath`).first().boundingBox(); await u.hand.twice({ x: r.x + 5, y: r.y + r.height / 2 }); await page.locator(".answer img").waitFor(); assert.match(await page.locator(".answer").textContent(), /图片 64 × 48\s+WebP, \d+ KB/); await page.screenshot({ path: `tmp/pixels-answer-${how}.png` });
      // as where a canvas has no WebP: it gives a PNG without a word
      await page.evaluate(() => { const was = HTMLCanvasElement.prototype.toDataURL; HTMLCanvasElement.prototype.toDataURL = function (type, q) { return was.call(this, type === "image/webp" ? "image/png" : type, q); }; });
      await page.waitForTimeout(3000); await u.hand.twice({ x: r.x + 5, y: r.y + r.height / 2 }); await page.locator(".answer img").waitFor(); assert.match(await page.locator(".answer").textContent(), /JPEG, \d+ KB/); }
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- what is asked of one matrix: taken from the palette, written in formulas, changed one into another, and what is said when there is no answer ----
  both("matrix", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, hand, tap, saved, take, openText } = u; page.setDefaultTimeout(5000); const how = touch ? "touch" : "mouse", WS = ".blocklySvg > .blocklyWorkspace";
    const on = (css) => page.locator(`${WS} ${css}`), signs = async (css) => (await on(`${css} > .la-signs`).first().textContent()).trim(), panel = page.locator(".value-panel:not(.axes-window)");
    const run = async (css, at = { x: 5, y: 8 }) => { const r = await on(`${css} > .blocklyPath`).first().boundingBox(); await hand.look({ x: r.x + at.x, y: r.y + at.y }); await page.waitForTimeout(500); }, seen = () => panel.locator(".value-place").allTextContents(), shut = async () => { if (await panel.count()) await tap(panel.locator(".value-close")); };
    await openText(await readFile(new URL("../experiments/tables/matrix.json", import.meta.url), "utf8")); if (await page.locator("dialog[open] .btn.danger").count()) await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(1200); await page.screenshot({ path: `tmp/matrix-${how}.png` });
    assert.deepEqual([await signs(".op_transpose"), await signs(".op_adjoint"), await signs(".op_inverse"), await signs(".op_det"), await signs(".op_trace"), await signs(".op_kron"), await signs(".op_outer"), await signs(".op_linearsolve"), await signs(".op_expm")], ["T", "†", "−1", "det", "tr", "⊗", "∘", "\\", "e"]);
    const answer = async (css) => { await run(`.op_subs:has(> ${css})`); const q = await seen(); await page.screenshot({ path: `tmp/matrix-${css.slice(4)}-${how}.png` }); await shut(); return q; };
    assert.deepEqual(await answer(".op_transpose"), ["1", "3", "2i", "4"]); assert.deepEqual(await answer(".op_adjoint"), ["1", "3", "−2i", "4"]);
    assert.deepEqual(await answer(".op_kron"), ["0", "0", "1", "0", "0", "0", "0", "−1", "1", "0", "0", "0", "0", "−1", "0", "0"]);
    assert.deepEqual(await answer(".op_linearsolve"), ["1", "1"]);
    // from the palette, onto the paper round a table that is there is not asked here: it is put down by itself, and one word is changed for another
    await take("线性代数", "op_inverse", { x: 640, y: 680 }); assert.ok(await on(".op_inverse").count() > 1);
    const free = `.op_inverse.la-print`; const word = on(`${free} > .la-swap`).first(); await hand.press(await word.boundingBox().then((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 }))); const items = page.locator(".blocklyDropDownDiv .blocklyMenuItem"); await items.first().waitFor(); assert.equal(await items.count(), 7); await tap(items.filter({ hasText: "行列式" }).first()); await page.waitForTimeout(700);
    assert.ok((await saved()).sprites[0].scripts.blocks.some((b) => b.type === "op_det"));
    await page.screenshot({ path: `tmp/matrix-taken-${how}.png` });
    // powers and functions of the matrix as a whole, and of each number in it: written apart, and one word is changed for the other
    await openText(await readFile(new URL("../experiments/tables/powers.json", import.meta.url), "utf8")); if (await page.locator("dialog[open] .btn.danger").count()) await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(1200); await page.screenshot({ path: `tmp/powers-${how}.png` });
    assert.deepEqual([await signs(".op_subs .op_powereach"), await signs(".op_subs .op_sqrt"), await signs(".op_subs .op_abs"), await signs(".op_subs .op_fn1")], [".^", "sqrt.", "abs.", "."]);
    assert.deepEqual(await answer(".op_power"), ["1", "0", "0", "1"]); assert.deepEqual(await answer(".op_powereach"), ["1", "4", "9", "16"]); assert.deepEqual(await answer(".op_sqrt"), ["1", "2", "3", "4"]); assert.deepEqual(await answer(".op_sum"), ["45", "66", "99", "144"]);
    { const free = ".blocklyDraggable.op_power:not(.la-paper)", word = on(`${free} > .la-swap`).first(); assert.equal((await word.textContent()).trim().replace(/[^\p{L}]/gu, ""), "次方"); await hand.press(await word.boundingBox().then((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 }))); await items.first().waitFor(); assert.equal(await items.count(), 2); await page.screenshot({ path: `tmp/powers-menu-${how}.png` }); await tap(items.nth(1)); await page.waitForTimeout(600); }
    assert.equal((await saved()).sprites[0].scripts.blocks.filter((b) => b.type === "op_powereach").length, 2); assert.equal(await on(".op_powereach:not(.la-paper) .op_table").count(), 2, "the matrix stays in it");
    // what it does to the directions it keeps, the parts of complex numbers, another shape. In which order they come is written on the block
    await openText(await readFile(new URL("../experiments/tables/spectrum.json", import.meta.url), "utf8")); if (await page.locator("dialog[open] .btn.danger").count()) await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(1200); await page.screenshot({ path: `tmp/spectrum-${how}.png` });
    assert.deepEqual([await signs(".op_eigenvalues"), await signs(".op_singularvalues"), await signs(".op_diagonal"), await signs(".op_real"), await signs(".op_reshape")], ["eigvals", "svdvals", "diagm", "real", "reshape×"]);
    assert.deepEqual(await answer(".op_eigenvalues"), ["−1", "1"]); assert.deepEqual(await answer(".op_real"), ["3", "−2"]); assert.deepEqual(await answer(".op_modulus"), ["5", "2"]); assert.deepEqual(await answer(".op_reshape"), ["1", "2", "3", "4", "5", "6"]);
    // the usual one leaves nothing on the block; another one a letter. All of them are in its drawer while it is chosen, and the block stays as it is
    { const own = ".op_subs .op_eigenvalues", b = on(`${own} > .blocklyPath`).first(), mark = on(`${own} > .la-keymark`).first(), id = await on(own).first().getAttribute("data-id"), drawer = drawerOf(page, hand), was = await b.boundingBox(); assert.equal(await mark.isVisible(), false); assert.equal(await on(".la-drawer").count(), 0);
      await drawer.open(id); assert.equal(await on(".la-drawer").count(), 1); assert.equal(await drawer.now(id, "ORDER"), "实部从小到大"); assert.equal((await b.boundingBox()).width, was.width); await page.screenshot({ path: `tmp/spectrum-sheet-${how}.png` });
      await drawer.pick(id, "ORDER", 1); assert.equal((await mark.textContent()).trim(), "↓"); assert.equal(await drawer.now(id, "ORDER"), "实部从大到小"); await page.screenshot({ path: `tmp/spectrum-order-${how}.png` }); }
    assert.deepEqual(await answer(".op_eigenvalues"), ["1", "−1"]);
    await take("线性代数", "op_eigenvalues", { x: 640, y: 660 }); { const free = ".op_eigenvalues.la-print"; assert.equal(await on(`${free} > .la-keymark`).first().isVisible(), false); const word = on(`${free} > .la-swap`).first(); await hand.press(await word.boundingBox().then((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 }))); await items.first().waitFor(); assert.equal(await items.count(), 5); await page.screenshot({ path: `tmp/spectrum-menu-${how}.png` }); await tap(items.filter({ hasText: "左奇异向量" }).first()); await page.waitForTimeout(500); }
    assert.ok((await saved()).sprites[0].scripts.blocks.some((b) => b.type === "op_leftsingular"));
    if (!touch) { // what a block is, for whoever asks; of one in the palette too
      const ask = async (l) => { const r = await l.boundingBox(); await page.mouse.click(r.x + 4, r.y + r.height / 2, { button: "right" }); await page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: "这是什么" }).click(); const said = await page.locator(".explained").textContent(); await page.keyboard.press("Escape"); assert.equal(await page.locator(".explained").count(), 0); return said; };
      assert.match(await ask(on(".op_eigenvalues > .blocklyPath").first()), /特征值.*放大的倍数/); assert.match(await ask(page.locator(".blocklyFlyout .op_linearsolve > .blocklyPath").first()), /解线性方程组.*左除/);
    }
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- what a table came to: all of a small one at a glance, a window over a large one, and long numbers typed into a place ----
  both("readings", async (touch) => {
    const u = await open(touch ? { width: 834, height: 1112 } : { width: 1440, height: 900 }, touch), { page, hand, tap, saved, openText } = u; page.setDefaultTimeout(5000); const how = touch ? "touch" : "mouse";
    const num = (NUM) => ({ type: "la_number", fields: { NUM } }), one = (NUM) => ({ block: num(NUM) }), p = newProject(), [lilina] = p.sprites;
    const table = (id, x, y, shape, inputs) => ({ type: "op_table", id, x, y, extraState: { shape }, inputs });
    const load = async (...blocks) => { lilina.scripts.blocks = blocks; let made = 0; for (const b of walkBlocks(blocks)) b.id ??= `made${made++}`; await openText(writeProject(p)); if (await page.locator("dialog[open]").count()) await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(900); };
    await load(table("Y", 20, 20, [4, 4], { C0_1: one("-i"), C1_0: one("i"), C2_3: one("-i"), C3_2: { block: { type: "op_add", inputs: { A: one(1), B: one(2) } } } }), table("L", 20, 260, [2, 3], { C1_1: one(5) }));
    const WS = ".blocklySvg > .blocklyWorkspace", of = (id, css) => page.locator(`${WS} [data-id="${id}"] > ${css}`), blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, block = async (id) => (await blocks()).find((b) => b.id === id);
    const panel = page.locator(".value-panel:not(.axes-window)"), places = () => panel.locator(".value-place"), run = async (id, spot = { x: 3, y: 100 }) => { const r = await of(id, ".blocklyPath").first().boundingBox(); await hand.look({ x: r.x + spot.x, y: r.y + Math.min(spot.y, r.height - 6) }); await page.waitForTimeout(600); }, shut = () => tap(panel.locator(".value-close"));
    const said = () => panel.locator(".value-said").textContent(), which = () => panel.locator(".value-which").textContent(), press = (text) => tap(panel.locator(".btn", { hasText: text })), middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, center = (at) => middle(panel.locator(`.value-place[data-at="${at}"]`));
    const answer = async (text) => { const f = page.locator("dialog[open] input"); await f.fill(text); await tap(page.locator("dialog[open] .btn.main")); await page.waitForTimeout(400); };
    await page.screenshot({ path: `tmp/readings-blocks-${how}.png` });

    // the block says it in a bubble, and nothing else; that is gone with a press elsewhere, or by itself
    { const r = await of("L", ".blocklyPath").first().boundingBox(), spot = { x: r.x + 3, y: r.y + r.height / 2 }, bubble = page.locator(".answer"); await hand.twice(spot); await bubble.waitFor(); assert.equal(await panel.count(), 0); assert.deepEqual(await bubble.locator(".reply-place").allTextContents(), ["0", "0", "0", "0", "5", "0"]); assert.equal(await bubble.locator("small, button").count(), 0);
      const q = await bubble.boundingBox(); assert.ok(q.width < 130 && q.height < 80, JSON.stringify(q)); assert.ok(q.y >= r.y + r.height || q.y + q.height <= r.y, "beside the block"); await page.screenshot({ path: `tmp/readings-bubble-${how}.png` });
      await hand.press({ x: r.x + r.width + 90, y: r.y + r.height + 160 }); assert.equal(await bubble.count(), 0); await page.waitForTimeout(600); await hand.twice(spot); await bubble.waitFor(); if (!touch) await page.mouse.move(r.x + r.width + 90, r.y + r.height + 160); await page.waitForTimeout(4300); assert.equal(await bubble.count(), 0); }
    // all of it at a glance, and nothing is asked of whoever looks
    await run("Y"); assert.deepEqual(await places().allTextContents(), ["0", "−i", "0", "0", "i", "0", "0", "0", "0", "0", "0", "−i", "0", "0", "3", "0"]);
    assert.equal(await panel.locator(".value-place.on, .value-index:visible, .value-where:visible").count(), 0); assert.equal(await panel.locator(".value-place button, button.value-place").count(), 0); const when = await said(); assert.match(when, /算的这一次/);
    { const r = await panel.locator(".value-grid").boundingBox(); assert.ok(r.height <= 100 && r.width <= 160, JSON.stringify(r)); const q = await panel.boundingBox(); assert.ok(q.x >= 0 && q.x + q.width <= (touch ? 834 : 1440)); }
    await page.screenshot({ path: `tmp/readings-small-${how}.png` });
    if (!touch) {
      const at = await center("0 1"); await page.mouse.move(at.x, at.y); await page.waitForTimeout(100); assert.equal(await panel.locator(".value-probe:visible").textContent(), "[0, 1] = −i"); await page.screenshot({ path: "tmp/readings-over.png" });
      assert.equal(await said(), when); assert.equal(await panel.locator(".value-place.on").count(), 0); await page.mouse.move(at.x + 500, at.y + 300); await page.waitForTimeout(100); assert.equal(await panel.locator(".value-probe:visible").count(), 0);
    }
    // a place that is picked: its number below, and the block that was written there. Nothing else moves for it
    const buttons = async () => (await panel.locator(".btn").evaluateAll((all) => all.map((b) => { const r = b.getBoundingClientRect(); return [r.x, r.y]; }))), before = await buttons();
    await hand.press(await center("3 2")); assert.equal(await said(), "[3, 2] = 3"); assert.deepEqual(await buttons(), before); await press("看原稿"); await page.waitForTimeout(200); assert.equal(await page.locator(`${WS} .blocklySelected`).getAttribute("data-id"), (await block("Y")).inputs.C3_2.block.id);
    if (!touch) { const at = await center("0 0"); await page.mouse.move(at.x, at.y); await page.waitForTimeout(100); assert.equal(await said(), "[3, 2] = 3", "to look at another one leaves that one picked"); }
    // written anew: this is still what it was, and says so
    await page.keyboard.press("Escape"); { const r = await of("Y", ".la-blank:visible").first().boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); await page.waitForTimeout(250); if (touch) await answer("9"); else { await page.keyboard.type("9"); await page.keyboard.press("Enter"); } }
    await page.waitForTimeout(500); assert.ok(await panel.locator(".value-stale").isVisible()); assert.equal((await places().allTextContents())[0], "0"); await page.screenshot({ path: `tmp/readings-stale-${how}.png` }); await press("取一份值"); await shut();
    { const all = await blocks(), copy = all.find((b) => b.type === "op_table" && !["Y", "L"].includes(b.id)); assert.equal(copy.inputs.C3_2.block.fields.NUM, 3); assert.equal(copy.inputs.C0_0.block.fields.NUM, 0); await tap(page.locator("#undo")); await tap(page.locator("#undo")); await page.waitForTimeout(300); assert.equal((await blocks()).length, 2); }

    // as many digits as somebody types: the place grows, the others make room, and all of them are in the file
    const typeInto = async (nth, text) => { const r = await of("L", ".la-blank:visible").nth(nth).boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); await page.waitForTimeout(250); if (touch) { await answer(text); return; } await page.keyboard.type(text); assert.equal(await page.locator(".blocklyHtmlInput").inputValue(), text); await page.keyboard.press("Enter"); await page.waitForTimeout(300); };
    await typeInto(0, "777777"); await typeInto(0, "-777777.125"); await typeInto(0, "123456789012");
    { const q = (await block("L")).inputs; assert.deepEqual([q.C0_0, q.C0_1, q.C0_2].map((i) => i.block.fields.NUM), [777777, -777777.125, 123456789012]);
      const boxes = await page.evaluate((w) => [...document.querySelectorAll(`${w} [data-id="L"] > .la_number > .blocklyPath`)].map((e) => { const r = e.getBoundingClientRect(), t = e.parentElement.querySelector("text"); return { left: r.left, right: r.right, y: Math.round(r.top), words: t.getBoundingClientRect().width, text: t.textContent }; }), WS), top = boxes.filter((b) => b.y === Math.min(...boxes.map((q) => q.y))).sort((a, b) => a.left - b.left);
      assert.deepEqual(top.map((b) => b.text), ["777777", "−777777.125", "123456789012"]); top.forEach((b, i) => { assert.ok(b.right - b.left >= b.words, JSON.stringify(b)); if (i) assert.ok(b.left >= top[i - 1].right - 1); }); }
    await page.screenshot({ path: `tmp/readings-long-${how}.png` });

    // a large one: a window over it. Slid, a place that was picked stays picked, and there is a way back to it
    await load(table("big", 20, 20, [1000, 1000], { C999_998: one("0.5i"), C500_20: one(-0.123456789) })); await run("big"); const count = await places().count(); assert.ok(count > 60 && count < 500, String(count)); assert.match(await which(), /^\[0–\d+, 0–\d+\]$/); await page.screenshot({ path: `tmp/readings-large-${how}.png` });
    const jump = async (text) => { await tap(panel.locator(".value-which")); await tap(page.locator(".axes-window .view-all")); await answer(text); };
    await jump("999, 998"); assert.equal(await said(), "[999, 998] = 0.5i"); assert.match(await which(), /–999, \d+–999\]$/); await jump("1000, 0"); assert.equal(await said(), "[999, 998] = 0.5i", "there is no such place"); await page.keyboard.press("Escape");
    assert.ok(await panel.locator(".value-home").isDisabled()); await page.screenshot({ path: `tmp/readings-jumped-${how}.png` });
    const steady = await places().count(); { const r = await panel.locator(".value-sheet").boundingBox(); await hand.drag({ x: r.x + 80, y: r.y + 60 }, { x: r.x + r.width - 20, y: r.y + r.height - 20 }); } assert.ok(!/–999\]$/.test(await which())); assert.equal(await said(), "[999, 998] = 0.5i"); assert.equal(await panel.locator(".value-place.on").count(), 0); assert.equal(await places().count(), steady);
    await tap(panel.locator(".value-home")); await page.waitForTimeout(300); await page.screenshot({ path: `tmp/readings-home-${how}.png` }); assert.equal(await panel.locator(".value-place.on").textContent(), "0.5i");
    { const r = await panel.locator(".value-map").boundingBox(); await hand.press({ x: r.x + 2, y: r.y + r.height / 2 }); const [, a, b] = /^\[(\d+)–(\d+), 0–/.exec(await which()); assert.ok(Number(a) < 500 && Number(b) > 500, "far away at once"); }
    if (!touch) { const at = await middle(panel.locator(".value-sheet")), was = await which(); await page.mouse.move(at.x, at.y); await page.mouse.wheel(0, 260); await page.waitForTimeout(200); assert.notEqual(await which(), was); }
    await jump("500, 20"); assert.equal(await said(), "[500, 20] = −0.123456789"); assert.equal(await panel.locator(".value-place.on").textContent(), "−0.1235"); await press("像素"); await page.waitForTimeout(300); assert.equal(await said(), "[500, 20] = −0.123456789　模长 0.123456789　相位 180°"); await page.screenshot({ path: `tmp/readings-dots-${how}.png` }); await press("数表"); assert.equal(await panel.locator(".value-place.on").textContent(), "−0.1235"); await shut();

    // from a dot in the picture to its number
    await load(table("U", 20, 20, [36, 36], { C3_4: one(1), C20_30: one(-7.676940394683165e-2) })); await run("U"); await press("像素"); await page.waitForTimeout(200); { const r = await panel.locator("canvas").boundingBox(); assert.ok(Math.abs(r.width - r.height) < 1); await hand.press({ x: r.x + (30.5 / 36) * r.width, y: r.y + (20.5 / 36) * r.height }); } assert.equal(await said(), "[20, 30] = −0.07676940394683165　模长 0.07676940395　相位 180°");
    await page.screenshot({ path: `tmp/readings-u-${how}.png` }); await press("数表"); assert.equal(await panel.locator(".value-place.on").textContent(), "−0.07677"); assert.equal(await said(), "[20, 30] = −0.07676940394683165"); await page.screenshot({ path: `tmp/readings-u-numbers-${how}.png` }); await shut();
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- how large a number is and how deep its colour: linear or logarithmic, up to the largest or to what is held, for one table and for several ----
  both("scales", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, hand, tap, saved, openText } = u; page.setDefaultTimeout(5000); const how = touch ? "touch" : "mouse";
    const one = (NUM) => ({ block: { type: "la_number", fields: { NUM } } }), p = newProject(), [lilina] = p.sprites, WS = ".blocklySvg > .blocklyWorkspace";
    const table = (id, x, y, shape, inputs) => ({ type: "op_table", id, x, y, extraState: { shape }, inputs });
    lilina.scripts.blocks = [table("A", 20, 20, [2, 2], { C0_0: one(1), C0_1: one("i"), C1_0: one(-1), C1_1: one("-i") }), table("B", 200, 20, [2, 3], { C0_0: one(100), C0_1: one(1), C1_2: one(-0.01) }), table("O", 400, 20, [2, 2], {}), table("P", 20, 420, [3, 16, 16], { C0_0_0: one(4), C1_2_3: one(2) })];
    let made = 0; for (const b of walkBlocks(lilina.scripts.blocks)) b.id ??= `made${made++}`;
    await openText(writeProject(p)); await page.waitForTimeout(900);
    const of = (id, css) => page.locator(`${WS} [data-id="${id}"] > ${css}`), blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, before = await blocks();
    const panel = page.locator(".value-panel:not(.axes-window)"), run = async (id) => { const r = await of(id, ".blocklyPath").first().boundingBox(); await hand.look({ x: r.x + 3, y: r.y + Math.min(60, r.height / 2) }); await page.waitForTimeout(600); }, said = () => panel.locator(".value-said").textContent(), press = (css) => tap(panel.locator(css)), asPixels = () => tap(panel.locator(".value-looks .btn").nth(1));
    const answer = async (text) => { await page.locator("dialog[open] input").fill(text); await tap(page.locator("dialog[open] .btn.main")); await page.waitForTimeout(300); };
    /** The colours of the dots, as they are in the picture. */
    const dots = () => panel.locator("canvas").evaluate((c) => { const copy = document.createElement("canvas"); copy.width = c.width; copy.height = c.height; const g = copy.getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; return Array.from({ length: c.width * c.height }, (_, i) => [...d.slice(4 * i, 4 * i + 3)].join()); });
    const pick = async (i, j, rows, columns) => { const r = await panel.locator("canvas").boundingBox(); await hand.press({ x: r.x + ((j + 0.5) / columns) * r.width, y: r.y + ((i + 0.5) / rows) * r.height }); };

    // four of one size, a quarter round each: and what is read says so
    await run("A"); await asPixels(); assert.deepEqual(await dots(), ["255,0,0", "128,255,0", "0,255,255", "128,0,255"]);
    for (const [i, j, text] of [[0, 0, "[0, 0] = 1　模长 1　相位 0°"], [0, 1, "[0, 1] = i　模长 1　相位 90°"], [1, 0, "[1, 0] = −1　模长 1　相位 180°"], [1, 1, "[1, 1] = −i　模长 1　相位 270°"]]) { await pick(i, j, 2, 2); assert.equal(await said(), text); }
    await page.screenshot({ path: `tmp/scales-four-${how}.png` }); await press(".value-close");
    // nothing but 0: white, no angle, and no limit to hold
    await run("O"); await asPixels(); assert.deepEqual(await dots(), Array(4).fill("255,255,255")); await pick(0, 0, 2, 2); assert.equal(await said(), "[0, 0] = 0　模长 0"); assert.ok(await panel.locator(".scale-hold").isDisabled()); await press(".value-close");
    // four powers of ten: linear the small ones are white, logarithmic they are not; the numbers stay as they are, and so do the buttons
    await run("B"); await asPixels(); { const d = await dots(); assert.deepEqual([d[0], d[1], d[5]], ["255,0,0", "255,252,252", "255,255,255"]); }
    const places = () => panel.locator(".btn").evaluateAll((all) => all.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; })), still = await places();
    await pick(1, 2, 2, 3); const small = await said(); assert.equal(small, "[1, 2] = −0.01　模长 0.01　相位 180°"); await press(".scale-log"); assert.match(await panel.locator(".scale-many").first().textContent(), /^4 /); { const d = await dots(); assert.deepEqual([d[0], d[1]], ["255,0,0", "255,127,127"]); assert.notEqual(d[5], "255,255,255"); } assert.equal(await said(), small); assert.deepEqual(await places(), still);
    await page.screenshot({ path: `tmp/scales-log-${how}.png` }); await press(".scale-more"); assert.match(await panel.locator(".scale-many").first().textContent(), /^5 /); await press(".scale-less"); assert.equal((await dots())[1], "255,127,127");
    // held: above it nothing gets deeper, and the next result has the same limit
    await press(".scale-most"); await answer("-3"); assert.match(await panel.locator(".scale-most").textContent(), /100/); await press(".scale-most"); await answer("1"); { const d = await dots(); assert.deepEqual([d[0], d[1]], ["255,0,0", "255,0,0"]); } await pick(0, 0, 2, 3); assert.equal(await said(), "[0, 0] = 100　模长 100　相位 0°"); await press(".scale-linear"); await press(".value-close");
    await run("P"); await asPixels(); assert.match(await panel.locator(".scale-most").textContent(), /上限 1$/); await press(".scale-hold"); assert.match(await panel.locator(".scale-most").textContent(), /上限 4$/);
    // the scale is that of all of it, on every page, and when it is larger
    await pick(2, 3, 16, 16); const spots = await places(); await press(".zoom-more"); await press(".zoom-more"); assert.deepEqual(await places(), spots); assert.ok((await panel.locator("canvas").evaluate((c) => c.width)) < 16); assert.match(await said(), /^\[0, 2, 3\] = 0/); await tap(panel.locator(".value-turn").nth(1)); assert.match(await said(), /^\[1, 2, 3\] = 2/); assert.ok((await dots()).includes("255,128,128")); await page.screenshot({ path: `tmp/scales-large-${how}.png` });
    await press(".zoom-less"); await press(".zoom-less"); assert.equal(await panel.locator("canvas").evaluate((c) => c.width), 16); assert.ok(await panel.locator(".zoom-less").isDisabled()); await press(".value-close");

    // on the blocks themselves: each its own, then two of them together, then apart again
    const { option, reads } = sheetOf(page, hand), plain = (id) => reads(id, "tone");
    /** Of what is drawn on the block: the colour in the middle of a place. */
    const drawn = (id, i, j, rows, columns) => of(id, "g > .la-picture").evaluate(async (e, [i, j, rows, columns]) => { const img = new Image(); img.src = e.getAttribute("href"); await img.decode(); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); return [...g.getImageData(((j + 0.5) / columns) * c.width, ((i + 0.5) / rows) * c.height, 1, 1).data].slice(0, 3).join(); }, [i, j, rows, columns]);
    await option("A", "look"); await option("B", "look"); await page.waitForTimeout(400); assert.deepEqual([await plain("A"), await plain("B")], ["Linear · 上限 1", "Linear · 上限 100"]); assert.equal(await drawn("A", 0, 0, 2, 2), "255,0,0");
    if (!touch) {
      const grip = async (id) => { const r = await of(id, ".blocklyPath").first().boundingBox(); return { x: r.x + 3, y: r.y + r.height / 2 }; };
      await page.keyboard.down("Shift"); for (const id of ["A", "B"]) await hand.press(await grip(id)); await page.keyboard.up("Shift"); const g = await grip("A"); await page.mouse.click(g.x, g.y, { button: "right" }); await page.waitForTimeout(300); await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: "共用色标" })); await page.waitForTimeout(400);
      assert.deepEqual([await plain("A"), await plain("B")], ["Linear · 上限 100 · 2 张共用", "Linear · 上限 100 · 2 张共用"]); assert.equal(await drawn("A", 0, 0, 2, 2), "255,252,252"); await page.keyboard.press("Escape"); await page.screenshot({ path: "tmp/scales-shared.png" });
      const bar = page.locator(".axes-window"); await option("A", "tone"); await tap(bar.locator(".scale-log")); assert.equal(await plain("A"), "Log 4 · 上限 100 · 2 张共用"); assert.equal(await drawn("A", 0, 0, 2, 2), "255,127,127"); await page.screenshot({ path: "tmp/scales-window.png" });
      await tap(bar.locator(".scale-hold")); assert.equal(await plain("A"), "Log 4 · 锁定 100 · 2 张共用"); await tap(bar.locator(".scale-hold")); await tap(bar.locator(".scale-part")); assert.deepEqual([await plain("A"), await plain("B")], ["Log 4 · 上限 1", "Log 4 · 上限 100"]); assert.equal(await drawn("A", 0, 0, 2, 2), "255,0,0");
    }
    assert.deepEqual(await blocks(), before, "to look at them another way changes nothing in the project");
    // the example: right is red, up is i, and the further out the deeper
    await openText(await readFile(new URL("../experiments/tables/scales.json", import.meta.url), "utf8")); await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(900); { const r = await page.locator(`${WS} .op_tabulate > .blocklyPath`).first().boundingBox(); await hand.look({ x: r.x + 4, y: r.y + 8 }); } await page.waitForTimeout(500); await asPixels(); await press(".scale-hold"); { const d = await dots(), at = (i, j) => d[37 * i + j]; assert.equal(d.length, 37 * 37); assert.equal(at(18, 18), "255,255,255"); const [r, g, q] = at(18, 36).split(",").map(Number); assert.ok(r === 255 && g === q && g < 255); const [r2, g2] = at(0, 18).split(",").map(Number); assert.ok(g2 === 255 && r2 < 255); } await page.screenshot({ path: `tmp/scales-example-${how}.png` }); await press(".value-close");
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- large tables, tables that are worked out, one place of a table ----
  both("for", async (touch) => {
    const u = await open({ width: 1280, height: 860 }, touch), { page, hand, tap, take, saved, openText } = u, how = touch ? "touch" : "mouse"; page.setDefaultTimeout(5000);
    const p = newProject(), [lilina] = p.sprites, only = (blocks) => writeProject({ ...p, sprites: p.sprites.map((s) => ({ ...s, scripts: { ...s.scripts, blocks: s === lilina ? blocks : [] } })), variables: [] });
    const on = (css) => page.locator(`.blocklySvg > .blocklyWorkspace ${css}`), own = async () => { await page.waitForTimeout(700); return [...walkBlocks((await saved()).sprites[0].scripts.blocks)]; }, loop = async () => JSON.parse(JSON.stringify((await own()).find((b) => b.type === "control_for"), (k, v) => (k === "shadow" ? { ...v, id: undefined } : v)));
    const middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, onto = async (tile, socket) => { const from = await middle(tile), to = await middle(socket); await hand.drag(from, { x: to.x, y: to.y }); };
    await openText(only([])); await page.waitForTimeout(700);
    // both stand in the palette; each that is taken out has axes of its own
    await take("控制", "control_for", { x: 420, y: 120 }, 1); await take("控制", "control_for", { x: 420, y: 420 }, 0);
    await page.screenshot({ path: `tmp/for-palette-${how}.png` });
    { const [two, one] = (await own()).filter((b) => b.type === "control_for").sort((q, r) => r.extraState.axes.length - q.extraState.axes.length); assert.deepEqual([two.extraState.axes.length, one.extraState.axes.length, new Set([...two.extraState.axes, ...one.extraState.axes]).size], [2, 1, 3]); assert.deepEqual(two.extraState.axes.map((q) => two.fields[`NAME_${q}`]), ["i", "j"]); assert.equal(two.fields.PACE, "none"); assert.equal(Object.keys(two.inputs).length, 6); }

    // a line more and one less; a letter goes inside, and into the line under it
    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    const script = { type: "event_onstage", id: "flag", x: 60, y: 40, next: { block: { type: "control_for", id: "L", extraState: { axes: ["a", "b"] }, fields: { NAME_a: "i", NAME_b: "j", PACE: "none" }, inputs: { FROM_a: num(1), TO_a: num(3), STEP_a: num(1), FROM_b: num(1), TO_b: num(3), STEP_b: num(1), DO: { block: { type: "motion_changex", id: "dx", inputs: { DX: num(0) }, next: { block: { type: "motion_changey", id: "dy", inputs: { DY: num(0) } } } } } } } } };
    await openText(only([script])); { const sure = page.locator("dialog[open] .btn.danger"); if (await sure.count()) await tap(sure); } await page.waitForTimeout(700);
    const of = (id, css) => on(`[data-id="${id}"] > ${css}`), before = await loop();
    await tap(of("L", ".la-sign:has-text('＋')")); assert.equal((await loop()).extraState.axes.length, 3); assert.equal((await loop()).fields[`NAME_${(await loop()).extraState.axes[2]}`], "k"); await page.screenshot({ path: `tmp/for-three-${how}.png` });
    await tap(of("L", ".la-sign:has-text('−')")); assert.deepEqual(await loop(), before); await tap(page.locator("#undo")); assert.equal((await loop()).extraState.axes.length, 3); await tap(page.locator("#undo")); assert.deepEqual(await loop(), before);
    await onto(of("L", ".la-tile").nth(0), of("dx", ".la_number")); await onto(of("L", ".la-tile").nth(1), of("dy", ".la_number")); await onto(of("L", ".la-tile").nth(0), of("L", ".la_number").nth(3));
    { const q = await loop(); assert.deepEqual([q.inputs.DO.block.inputs.DX.block?.extraState.index, q.inputs.DO.block.next.block.inputs.DY.block?.extraState.index, q.inputs.FROM_b.block?.extraState.index], ["a", "b", "a"]); }
    await page.screenshot({ path: `tmp/for-letters-${how}.png` });
    // 1 1, 1 2, 1 3, 2 2, 2 3, 3 3
    const [x, y] = await u.pos("莉莉娜"); await tap(page.locator("#flag")); await page.waitForTimeout(500); assert.deepEqual(await u.pos("莉莉娜"), [x + 10, y + 14]);
    // "4 times" becomes "from 1 to 4", and what is inside stays
    await openText(only([{ type: "event_onstage", x: 60, y: 40, next: { block: { type: "control_repeat", id: "R", fields: { PACE: "frames" }, inputs: { TIMES: num(4), EVERY: num(2), DO: { block: { type: "motion_changex", inputs: { DX: num(1) } } } } } } }])); { const sure = page.locator("dialog[open] .btn.danger"); if (await sure.count()) await tap(sure); } await page.waitForTimeout(700);
    const pick = async (type) => { await tap(of("R", ".la-swap")); await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem").nth(GROUP("control_for").indexOf(type))); await page.waitForTimeout(300); };
    await pick("control_for"); { const q = await loop(), [a] = q.extraState.axes; assert.deepEqual([q.id, q.fields[`NAME_${a}`], q.inputs[`FROM_${a}`].shadow.fields.NUM, q.inputs[`TO_${a}`].shadow.fields.NUM, q.inputs.EVERY.shadow.fields.NUM, q.fields.PACE, q.inputs.DO.block.type], ["R", "i", 1, 4, 2, "frames", "motion_changex"]); }
    await page.screenshot({ path: `tmp/for-swapped-${how}.png` });
    await pick("control_while"); assert.deepEqual(Object.keys((await own()).find((b) => b.id === "R").inputs).sort(), ["DO", "EVERY"]);
    assert.deepEqual(u.errors, []);
  });
  part("listed", async () => { // equations, tables of a function, sequences, statistics, harmonics, words and lists: out of the palette, and the letters and the outputs on the same block
    const u = await open({ width: 1440, height: 980 }, false), { page, hand, take, saved, openText, errors } = u; page.setDefaultTimeout(5000);
    const p = newProject(), [lilina] = p.sprites, only = (blocks) => writeProject({ ...p, sprites: p.sprites.map((s) => ({ ...s, scripts: { ...s.scripts, blocks: s === lilina ? blocks : [] } })), variables: [] });
    const fresh = async (blocks) => { await openText(only(blocks)); const b = page.locator("dialog[open] .btn.danger"); if (await b.count()) await b.click(); await page.waitForTimeout(700); }, tops = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; };
    const on = (css) => page.locator(`.blocklySvg > .blocklyWorkspace ${css}`), middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, onto = async (tile, socket) => { await hand.drag(await middle(tile), await middle(socket)); await page.waitForTimeout(300); };
    await fresh([]);
    await take("高等数学", "math_table", { x: 480, y: 120 }); await take("高等数学", "op_sequence", { x: 480, y: 330 }); await take("高等数学", "op_realharmonic", { x: 480, y: 420 }); await take("高等数学", "op_complexharmonic", { x: 480, y: 560 }); await take("高等数学", "op_spinharmonic", { x: 480, y: 700 }); await u.sample("math_table", "op_sequence", "op_realharmonic", "op_complexharmonic", "op_spinharmonic");
    { const all = await tops(), at = (type) => all.find((b) => b.type === type), table = at("math_table"), row = at("op_sequence"); assert.equal(all.length, 5); assert.equal(table.inputs.EACH.block.extraState.index, table.extraState.index); assert.equal(Object.keys(table.extraState.outs).length, 3); assert.equal(row.inputs.EACH.block.inputs.A.block.extraState.index, row.extraState.axes[0], "each twice the one before"); assert.equal(row.fields[`NAME_${row.extraState.axes[0]}`], "上一项"); }
    await page.screenshot({ path: "tmp/listed-higher.png" });
    // in a formula its conventions are said in short, the list still writes them out, and out of it so does the block
    { const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
      await fresh([{ type: "op_subs", id: "F", x: 480, y: 160, inputs: { BODY: { ...num(0), block: { type: "op_complexharmonic", id: "Y", inputs: { A: num(2), B: num(1), C: num(0.5), D: num(0.3) } } } } }]);
      // as usual: nothing of it is on the block. Beside it all is written out, and what is picked there leaves one letter; it is as large by itself as in a formula
      const said = () => on(".op_complexharmonic > .la-keymark").evaluateAll((l) => l.filter((q) => q.style.display !== "none").map((q) => q.textContent.replace(/\s/g, "")).filter(Boolean)), drawer = drawerOf(page, hand); assert.deepEqual(await said(), []);
      await drawer.open("Y"); assert.equal(await on(".op_complexharmonic > .key_block").count(), 3); await page.screenshot({ path: "tmp/listed-short.png" }); await drawer.pick("Y", "NORM", 1);
      assert.deepEqual(await said(), ["π"]);
      const r = await on(".op_complexharmonic > .blocklyPath").first().boundingBox(); await hand.drag({ x: r.x + 3, y: r.y + r.height / 2 }, { x: 560, y: 620 }); await page.waitForTimeout(400); assert.equal((await tops()).length, 2); assert.deepEqual(await said(), ["π"]); await page.screenshot({ path: "tmp/listed-long.png" }); }
    await fresh([]); await take("函数", "math_quadratic", { x: 480, y: 120 }); await take("函数", "math_cubic", { x: 480, y: 220 }); await take("函数", "op_polyroots", { x: 480, y: 320 }); await take("函数", "op_complexpolar", { x: 480, y: 390 });
    await take("概率统计", "math_summary", { x: 480, y: 460 }); await take("概率统计", "math_fit", { x: 480, y: 570 }); await take("文字", "text_split", { x: 480, y: 760 }); await take("文字", "text_joinlist", { x: 480, y: 830 });
    await page.screenshot({ path: "tmp/listed-rest.png" }); assert.equal((await tops()).length, 8);
    // a table of x × x; what came of it is asked for under it, not in it; it runs, a copy goes by ids of its own, and all of it is there after a reload
    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), x = { type: "op_index", extraState: { index: "x" } };
    await fresh([{ type: "event_onstage", id: "flag", x: 60, y: 60, next: { block: { type: "math_table", id: "T", fields: { INDEX: "x" }, extraState: { index: "x", outs: { table: "t", x: "xs", y: "ys" } }, inputs: { FROM: num(1), TO: num(3), STEP: num(1), EACH: { ...num(0), block: { type: "op_multiply", inputs: { A: { block: x }, B: { block: x } } } } }, next: { block: { type: "looks_say", id: "say", inputs: { TEXT: { shadow: { type: "la_text", fields: { TEXT: "" } } } } } } } } }]);
    const table = on(".math_table"); await onto(table.locator("> .la-tile").nth(1), table.locator("> .la_number").nth(1)); { const all = await tops(); assert.equal(all[0].next.block.inputs.TO.block, undefined, "not into itself"); assert.equal(all.length, 2, "it is put down there, the first thing after opening as well"); } await page.locator("#undo").click();
    await drawerOf(page, hand).open("T"); await onto(table.locator("> .la-tile").nth(3), on(".looks_say > .la_text")); { const [flag, ...rest] = await tops(); assert.equal(rest.length, 0); assert.equal(flag.next.block.next.block.inputs.TEXT.block.extraState.index, "ys"); }
    await page.locator("#flag").click(); await page.waitForTimeout(500); assert.equal(await page.locator("#says .say, #bars .bar").count(), 0, "nothing to complain about"); await page.screenshot({ path: "tmp/listed-run.png" }); await page.locator("#stop").click();
    const r = await on(".event_onstage > .blocklyPath").first().boundingBox(); await hand.press({ x: r.x + 6, y: r.y + 24 }); for (const key of ["C", "V"]) await page.keyboard.press(`Control+${key}`);
    const both = await tops(), ids = (b) => [...walkBlocks([b])].filter((q) => q.type === "op_index").map((q) => q.extraState.index), own = (b) => { const t = b.next.block; return [t.extraState.index, t.extraState.index, t.extraState.outs.y]; }; assert.equal(both.length, 2); for (const b of both) assert.deepEqual(ids(b).sort(), own(b).sort()); assert.notDeepEqual(ids(both[0]), ids(both[1]));
    await page.reload(); await page.waitForSelector("#app:not([inert])"); assert.deepEqual(await tops(), both); assert.deepEqual(errors, []);
    await u.context.close();
  });
  both("drawer", async (touch) => { // the keywords of a block and the outputs one seldom asks for: seen while it is chosen, and as much a part of it as the rest. keywords.ts, drawer.ts
    const u = await open({ width: 1280, height: 860 }, touch), { page, hand, tap, saved, openText } = u, how = touch ? "touch" : "mouse"; page.setDefaultTimeout(5000);
    const p = newProject(), [lilina] = p.sprites, on = (css) => page.locator(`.blocklySvg > .blocklyWorkspace ${css}`), of = (id, css) => on(`[data-id="${id}"] > ${css}`).first(), drawer = drawerOf(page, hand), { middle } = drawer;
    const find = async (id) => { await page.waitForTimeout(600); return [...walkBlocks((await saved()).sprites[0].scripts.blocks)].find((b) => b.id === id); }, edge = async (id) => { const r = await of(id, ".blocklyPath").boundingBox(); return { x: r.x + 3, y: r.y + r.height / 2 }; }, shut = async () => { await hand.press({ x: 790, y: 790 }); await page.waitForTimeout(600); };
    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), M = { block: { type: "op_table", extraState: { shape: [2, 2] }, inputs: { C0_0: num(1), C1_1: num(3) } } }, outs = Object.fromEntries(["mean", "std", "count", "sum", "max", "min"].map((q) => [q, `o.${q}`]));
    await openText(writeProject({ ...p, sprites: p.sprites.map((s) => ({ ...s, scripts: { ...s.scripts, blocks: s !== lilina ? [] : [{ type: "op_eigenvalues", id: "E", x: 60, y: 40, inputs: { A: M } }, { type: "la_text", id: "W", x: 250, y: 200, fields: { TEXT: "descending" } },
      { type: "math_summary", id: "S", x: 60, y: 380, inputs: { A: structuredClone(M) }, extraState: { outs }, next: { block: { type: "looks_say", id: "say", inputs: { TEXT: { shadow: { type: "la_text", fields: { TEXT: "" } } } } } } }, { type: "picture_oftable", id: "P", x: 60, y: 560, inputs: { TABLE: structuredClone(M) } }] } })), variables: [] }));
    { const b = page.locator("dialog[open] .btn.danger"); if (await b.count()) await tap(b); await page.waitForTimeout(900); }
    const size = () => of("E", ".blocklyPath").boundingBox(), was = await size(), seen = () => on(".la-drawer").count(); assert.equal(await seen(), 0);
    // a block goes into it as into any other socket, and it stays open for that one; on the block there are three dots. Out again, and it is as it was
    await drawer.open("E"); assert.equal(await seen(), 1); assert.deepEqual(await size(), was, "nothing moves for it"); await page.screenshot({ path: `tmp/drawer-open-${how}.png` });
    await hand.drag(await edge("W"), await middle(drawer.key("E", "ORDER"))); assert.equal((await find("E")).inputs.ORDER.block?.fields.TEXT, "descending"); assert.equal(await seen(), 1); await page.screenshot({ path: `tmp/drawer-held-${how}.png` });
    await shut(); assert.equal(await seen(), 0); assert.equal((await of("E", ".la-keymark").textContent()).trim(), "…"); assert.equal(await of("W", ".blocklyPath").isVisible(), false);
    await drawer.open("E"); await hand.drag(await edge("W"), { x: 620, y: 700 }); { const e = await find("E"); assert.equal(e.inputs.ORDER.block, undefined); assert.equal(e.inputs.ORDER.shadow.fields.PICK, "ascending"); } await tap(page.locator("#undo")); assert.equal((await find("E")).inputs.ORDER.block?.id, "W"); await tap(page.locator("#undo")); await page.waitForTimeout(500);
    // while it is shut nothing falls into it
    await shut(); assert.equal((await find("E")).inputs.ORDER.block, undefined);
    // an output that is in there is dragged off as the others are
    await drawer.open("S"); assert.equal(await on('[data-id="S"] > .la-tile.la-aside').count(), 2); await hand.drag(await middle(on('[data-id="S"] > .la-tile.la-aside').first()), await middle(of("say", ".la_text"))); assert.equal((await find("say")).inputs.TEXT.block?.extraState.index, "o.count"); await page.screenshot({ path: `tmp/drawer-output-${how}.png` });
    // one that is empty by default: a number is written into it
    await drawer.open("P"); await hand.press(await middle(of("P", ".blocklyOutlinePath"))); if (touch) { await page.locator("dialog[open] input").fill("5"); await tap(page.locator("dialog[open] .btn.main")); } else { await page.keyboard.type("5"); await page.keyboard.press("Enter"); } assert.equal((await find("P")).inputs.MOST.block?.fields.NUM, 5); await page.screenshot({ path: `tmp/drawer-empty-${how}.png` });
    assert.deepEqual(u.errors, []);
  });
  both("defaults", async (touch) => { // a parameter of a custom block that has a default: on the page where the block is made, in the drawer of a call, in words on it, and calls that go along when it changes. procedure-blocks.ts
    const u = await open({ width: 1280, height: 860 }, touch), { page, hand, tap, saved, openText } = u, how = touch ? "touch" : "mouse"; page.setDefaultTimeout(5000);
    const p = newProject(), [lilina] = p.sprites, tx = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } }), parts = [{ text: "跳" }, { param: "h", name: "高度", kind: "value" }, { param: "v", name: "速度", kind: "value" }, { param: "s", name: "出声", kind: "boolean" }];
    const call = (id, y, v) => ({ type: "procedures_call", id, x: 60, y, extraState: { procedure: "P" }, inputs: { ARG_h: tx("10"), ARG_v: tx(v) } });
    await openText(writeProject({ ...p, sprites: p.sprites.map((s) => ({ ...s, scripts: { ...s.scripts, blocks: s !== lilina ? [] : [{ type: "procedures_definition", id: "D", x: 60, y: 40, extraState: { id: "P", parts } }, call("c1", 260, ""), call("c2", 420, "8")] } })), variables: [] }));
    { const b = page.locator("dialog[open] .btn.danger"); if (await b.count()) await tap(b); await page.waitForTimeout(900); }
    const of = (id, css) => page.locator(`.blocklySvg > .blocklyWorkspace [data-id="${id}"] > ${css}`), all = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, get = async (id) => (await all()).find((b) => b.id === id), wide = async (id) => (await of(id, ".blocklyPath").first().boundingBox()).width;
    const words = async (id) => (await of(id, ":is(.blocklyField, .blocklyLabelField)").evaluateAll((l) => l.filter((q) => q.style.display !== "none" && q.getBoundingClientRect().width).map((q) => q.textContent.trim()))).join(" ").replaceAll("\u00a0", " "), choose = async (id) => { const r = await of(id, ".blocklyPath").first().boundingBox(); await hand.press({ x: r.x + 3, y: r.y + r.height / 2 }); await page.waitForTimeout(700); }, drawers = () => page.locator(".la-drawer").count();
    const edit = async (...usual) => { const r = await of("D", ".blocklyPath").first().boundingBox(); if (touch) await hand.press({ x: r.x + 10, y: r.y + r.height - 14 }, 900); else await page.mouse.click(r.x + 10, r.y + r.height - 14, { button: "right" }); await tap(page.locator(".blocklyMenuItem", { hasText: "编辑这块积木" })); const l = page.locator("dialog[open] .usual"); await l.first().waitFor(); for (const [i, q] of usual.entries()) { if (q === undefined) continue; if (i === 2) await l.nth(i).selectOption(q); else await l.nth(i).fill(q); } await page.screenshot({ path: `tmp/defaults-page-${how}.png` }); await tap(page.locator("dialog[open] .btn.main")); await page.waitForTimeout(600); };
    const before = await wide("c1"), was = await all();
    // put away: the one nothing was typed in is as by default, the other says what it is
    await edit(undefined, "5", "true");
    { const d = await get("D"); assert.deepEqual(d.extraState.parts.map((q) => q.default), [undefined, undefined, "5", true]); const { inputs } = await get("c1"); assert.equal(inputs.ARG_v.shadow.fields.TEXT, "5"); assert.equal(inputs.ARG_s.shadow.fields.IS, "true"); assert.equal((await get("c2")).inputs.ARG_v.shadow.fields.TEXT, "8"); }
    assert.ok(await wide("c1") < before); assert.equal(await words("c1"), "跳"); assert.match(await words("c2"), /速度 8$/); assert.equal(await drawers(), 0);
    await choose("c1"); assert.equal(await drawers(), 1); assert.equal(await of("c1", ".la_truth").count(), 1); await page.screenshot({ path: `tmp/defaults-open-${how}.png` });
    await hand.press(await (async () => { const r = await of("c1", ".la_truth").first().boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()); await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: "假" })); assert.equal((await get("c1")).inputs.ARG_s.shadow.fields.IS, "false"); assert.match(await words("c1"), /出声 假/);
    // another default: whoever had the old one goes along
    await edit(undefined, "7"); assert.deepEqual([(await get("c1")).inputs.ARG_v.shadow.fields.TEXT, (await get("c1")).inputs.ARG_s.shadow.fields.IS, (await get("c2")).inputs.ARG_v.shadow.fields.TEXT], ["7", "false", "8"]);
    await tap(page.locator("#undo")); assert.deepEqual([(await get("D")).extraState.parts[2].default, (await get("c1")).inputs.ARG_v.shadow.fields.TEXT], ["5", "5"]);
    // and none: it is on the block again
    await edit(undefined, "", ""); assert.ok(await wide("c1") >= before); assert.deepEqual((await get("D")).extraState.parts, was[0].extraState.parts);
    assert.deepEqual(u.errors, []);
  });
  both("outputs", async (touch) => { // a block that gives several things: the row of tiles, what comes off it, where that may go, and what happens when the block goes away
    const u = await open({ width: 1280, height: 860 }, touch), { page, hand, tap, take, saved, openText } = u, how = touch ? "touch" : "mouse"; page.setDefaultTimeout(5000);
    const p = newProject(), [lilina] = p.sprites, only = (blocks) => writeProject({ ...p, sprites: p.sprites.map((s) => ({ ...s, scripts: { ...s.scripts, blocks: s === lilina ? blocks : [] } })), variables: [] });
    const sure = async () => { const b = page.locator("dialog[open] .btn.danger"); if (await b.count()) await tap(b); await page.waitForTimeout(700); };
    const on = (css) => page.locator(`.blocklySvg > .blocklyWorkspace ${css}`), of = (id, css) => on(`[data-id="${id}"] > ${css}`), tops = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, own = async () => [...walkBlocks(await tops())], find = async (id) => (await own()).find((b) => b.id === id);
    const middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, onto = async (tile, socket) => hand.drag(await middle(tile), await middle(socket)), edge = async (id) => { const r = await of(id, ".blocklyPath").first().boundingBox(); return { x: r.x + 6, y: r.y + 14 }; };
    const drawer = drawerOf(page, hand); const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), words = { shadow: { type: "la_text", fields: { TEXT: "" } } }, say = (id, more = {}) => ({ type: "looks_say", id, inputs: { TEXT: words }, ...more }), wire = (b, input = "TEXT") => b.inputs[input].block?.extraState.index;
    const ray = (id, more = {}) => ({ type: "sensing_raycast", id, fields: { TARGET: "any", THEIRS: "any" }, extraState: { outs: { hit: `${id}h`, distance: `${id}d`, x: `${id}x`, y: `${id}y`, actor: `${id}actor` } }, inputs: { DIRECTION: num(90), LENGTH: num(120) }, ...more }), next = (block) => ({ next: { block } });
    const marks = (css) => on(`${css} > g > .la-mark`).evaluateAll((all) => all.map((g) => g.innerHTML.replace(/#(?!fff)\w{6}/g, "")));

    // from the palette: every one that is taken has outputs of its own, and it has no mouth
    await openText(only([])); await sure(); await take("侦测", "sensing_raycast", { x: 520, y: 160 }); await take("侦测", "sensing_raycast", { x: 520, y: 420 });
    { const all = (await own()).filter((b) => b.type === "sensing_raycast"); assert.equal(new Set(all.flatMap((b) => Object.values(b.extraState.outs))).size, 10); assert.equal(await on(".sensing_raycast > .la-tile").count(), 10); }
    await page.screenshot({ path: `tmp/outputs-palette-${how}.png` });

    // four pieces off one row, one of them twice; what is below stays level with the block
    await openText(only([{ type: "event_onstage", id: "flag", x: 60, y: 40, ...next(say("up", next(ray("R", next({ type: "control_if", id: "if", inputs: { DO: { block: say("in") } }, ...next(say("a", next({ type: "motion_goto", id: "go", inputs: { X: num(0), Y: num(0) }, ...next(say("z")) }))) }))))) }])); await sure();
    const tile = (id, i) => of(id, ".la-tile").nth(i), left = async (id) => (await of(id, ".blocklyPath").first().boundingBox()).x;
    assert.equal(Math.round(await left("R")), Math.round(await left("a")));
    { const to = await middle(of("if", ".la-tick")); await hand.drag(await middle(tile("R", 0)), { x: to.x + 16, y: to.y }); }
    await onto(tile("R", 1), of("in", ".la_text")); await drawer.open("R"); await onto(tile("R", 3), of("go", ".la_number").nth(0)); await drawer.open("R"); await onto(tile("R", 4), of("go", ".la_number").last()); await onto(tile("R", 1), of("z", ".la_text"));
    { const all = await own(), at = (id) => all.find((b) => b.id === id); assert.deepEqual([wire(at("if"), "COND"), wire(at("in")), wire(at("go"), "X"), wire(at("go"), "Y"), wire(at("z"))], ["Rh", "Rd", "Rx", "Ry", "Rd"]); assert.equal(all.filter((b) => b.type === "sensing_raycast").length, 1); assert.equal((await tops()).length, 1); }
    assert.equal(await of("R", ".la-tile").count(), 5); await page.screenshot({ path: `tmp/outputs-wired-${how}.png` });

    // above its block and in that block itself it goes into nothing: it is put down there
    await onto(tile("R", 1), of("up", ".la_text")); assert.equal(wire(await find("up")), undefined); assert.equal((await tops()).length, 2); await tap(page.locator("#undo")); assert.equal((await tops()).length, 1);
    await onto(tile("R", 1), of("R", ".la_number").nth(1)); assert.equal((await find("R")).inputs.LENGTH.block, undefined); await tap(page.locator("#undo")); await page.waitForTimeout(300);

    // the lot runs
    const at = await u.pos("莉莉娜"); await tap(page.locator("#flag")); await page.waitForTimeout(500); assert.notDeepEqual(await u.pos("莉莉娜"), at); assert.equal(await page.locator("#says .say, #bars .bar").count(), 0);

    // a second one of the same name goes in between: nothing is connected to another one by that, the dots tell them apart, and one can be taken instead of the other
    const second = only([{ type: "event_onstage", id: "flag", x: 60, y: 40, ...next(ray("R", next(say("a", { inputs: { TEXT: { ...words, block: { type: "op_index", id: "pa", extraState: { index: "Rx" } } } }, ...next(ray("S", next(say("b", { inputs: { TEXT: { ...words, block: { type: "op_add", id: "sum", inputs: { A: { ...num(1), block: { type: "op_index", id: "pb", extraState: { index: "Rx" } } }, B: num(5) } } } }, ...next(say("c")) })))) })))) }]);
    await openText(second); await sure(); const first = await marks('[data-id="R"]'), other = await marks('[data-id="S"]'); assert.deepEqual([first.length, other.length], [3, 3], "the other two are in the drawer"); assert.notEqual(other[1], first[1]); assert.deepEqual([...new Set(await marks(".op_index"))], [first[1]]);
    await drawer.open("S"); await onto(tile("S", 3), of("c", ".la_text")); assert.deepEqual([wire(await find("c")), (await marks(".op_index")).includes(other[1])], ["Sx", true]); await page.screenshot({ path: `tmp/outputs-two-${how}.png` });
    const before = await tops();
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(500); assert.deepEqual(await tops(), before);

    // a copy of it all goes by its own; a copy of what asks goes on asking the same one, once it is under it
    const copy = async (id) => { await hand.press(await edge(id)); for (const key of ["C", "V"]) await page.keyboard.press(`${touch ? "Meta" : "Control"}+${key}`); await page.waitForTimeout(300); };
    await copy("flag"); { const [one, two] = await tops(), ids = (b) => [...walkBlocks([b])].flatMap((q) => (q.type === "op_index" ? [q.extraState.index] : [])), outs = (b) => new Set([...walkBlocks([b])].flatMap((q) => Object.values(q.extraState?.outs ?? {}))); assert.equal(ids(two).length, 3); assert.ok(ids(two).every((q) => outs(two).has(q) && !outs(one).has(q))); assert.equal(outs(two).size, 10); }
    await tap(page.locator("#undo")); assert.deepEqual(await tops(), before);

    // the block goes away: only its pieces go, what is around them stays, it is said, and one undo brings all of it back
    await hand.press(await edge("R")); await page.keyboard.press("Delete"); await page.waitForTimeout(400);
    { const b = await find("b"); assert.equal(await find("R"), undefined); assert.equal(b.inputs.TEXT.block.type, "op_add"); assert.equal(b.inputs.TEXT.block.inputs.A.block, undefined); assert.equal((await find("a")).inputs.TEXT.block, undefined); assert.equal(wire(await find("c")), "Sx"); assert.match(await page.locator("#toast").textContent(), /断开了 2 处/); }
    await page.screenshot({ path: `tmp/outputs-cut-${how}.png` });
    await tap(page.locator("#undo")); assert.deepEqual(await tops(), before); await tap(page.locator("#redo")); assert.equal(wire(await find("c")), "Sx"); assert.equal((await own()).filter((b) => b.type === "op_index").length, 1); await tap(page.locator("#undo")); assert.deepEqual(await tops(), before);

    // taken by its body the block comes along with what is under it; put aside, what asks keeps its piece, and asked there it has nothing
    await hand.drag(await edge("c"), { x: 420, y: 700 }); assert.equal(wire(await find("c")), "Sx"); assert.equal((await tops()).length, 2);
    await hand.twice(await middle(of("c", ".op_index > .blocklyPath"))); await page.waitForTimeout(400); await page.screenshot({ path: `tmp/outputs-lone-${how}.png` }); assert.ok((await on(".la-warned").count()) >= 1, "it says that it has nothing"); await tap(page.locator("#stop")).catch(() => {});

    // how far and which way: a row like that of a ray; the block for a place instead of somebody keeps what is connected to it. The ray for a condition is one value, with a menu for which
    await openText(only([{ type: "event_onstage", id: "flag", x: 60, y: 40, ...next({ type: "sensing_offset", id: "O", fields: { TARGET: p.sprites[1].id }, extraState: { outs: { distance: "Oa", direction: "Ob", dx: "Oc", dy: "Od" } }, ...next(say("b", next({ type: "control_if", id: "if", ...next({ type: "math_topolar", id: "P", extraState: { outs: { r: "Pr", theta: "Pt" } }, inputs: { A: num(3), B: num(4) }, ...next(say("z")) }) }))) }) }])); await sure();
    assert.deepEqual([(await of("O", ".la-tile").allTextContents()).map((q) => q.replace(/\s+/g, " ").trim()), (await of("P", ".la-tile").allTextContents()).map((q) => q.trim())], [["距离", "方向", "x 差", "y 差"], ["r", "θ"]]);
    await onto(tile("O", 1), of("b", ".la_text")); await onto(tile("P", 0), of("z", ".la_text")); assert.deepEqual([wire(await find("b")), wire(await find("z"))], ["Ob", "Pr"]);
    { const to = await middle(of("if", ".la-tick")); await take("侦测", "sensing_ray", { x: to.x - 8, y: to.y - 12 }); } const seen = (await find("if")).inputs.COND.block; assert.deepEqual([seen.type, seen.fields.MET], ["sensing_ray", "hit"]);
    await page.screenshot({ path: `tmp/outputs-away-${how}.png` });
    await tap(of("O", ".la-swap")); await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem").nth(1)); await page.waitForTimeout(300); { const b = await find("O"); assert.deepEqual([b.type, b.extraState.outs.direction, wire(await find("b"))], ["sensing_offsetxy", "Ob", "Ob"]); }
    await tap(page.locator("#flag")); await page.waitForTimeout(500); assert.equal(await page.locator("#says .say, #bars .bar").count(), 0);

    // what goes on by itself, one step of training and what Web Crypto does give theirs in the same way
    const outs = (id, ...names) => ({ extraState: { outs: Object.fromEntries(names.map((q) => [q, `${id}${q}`])) } }), typed = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } });
    await openText(only([{ type: "event_onstage", id: "flag", x: 60, y: 40, ...next({ type: "crypto_hash", id: "H", fields: { FN: "SHA-256" }, ...outs("H", "digest"), inputs: { A: typed("abc") }, ...next(say("h", next({ type: "system_epidemic", id: "S", ...outs("S", "susceptible", "infected", "recovered"), inputs: { infectionRate: num(1), recoveryRate: num(0.25), infectedStart: num(0.01) }, ...next(say("s", next({ type: "ml_train", id: "T", ...outs("T", "loss"), inputs: { RATE: num(0.1) }, ...next(say("t")) }))) }))) }) }])); await sure();
    const row = async (id) => (await of(id, ".la-tile").allTextContents()).map((q) => q.replace(/\s+/g, " ").trim()); assert.deepEqual([await row("H"), await row("S"), await row("T")], [["摘要"], ["易感", "感染", "康复"], ["训练前的损失"]]);
    for (const [from, i, to] of [["H", 0, "h"], ["S", 1, "s"], ["T", 0, "t"]]) { const r = await tile(from, i).boundingBox(); await hand.drag({ x: r.x + 14, y: r.y + r.height / 2 }, await middle(of(to, ".la_text"))); } assert.deepEqual([wire(await find("h")), wire(await find("s")), wire(await find("t"))], ["Hdigest", "Sinfected", "Tloss"]);
    await page.screenshot({ path: `tmp/outputs-science-${how}.png` });

    // a decomposition is one block with one menu for the order; all it gives goes by that
    const table = { block: { type: "op_table", id: "M", extraState: { shape: [2, 2] }, inputs: { C0_1: num(2), C1_0: num(1) } } };
    await openText(only([{ type: "event_onstage", id: "flag", x: 60, y: 40, ...next({ type: "linear_svd", id: "D", extraState: { outs: { u: "Du", s: "Ds", vh: "Dv" } }, inputs: { A: table }, ...next(say("b", next({ type: "linear_eigen", id: "E", extraState: { outs: { values: "Ea", vectors: "Eb" } }, inputs: { A: { block: { ...table.block, id: "M2" } } }, ...next(say("a", next({ type: "motion_goto", id: "go", inputs: { X: { ...num(9), block: { type: "op_at", id: "at", extraState: { indices: 1 }, inputs: { A: { block: { type: "op_index", id: "pi", extraState: { index: "Ds" } } }, I0: num(0) } } }, Y: num(0) } }))) }))) }) }])); await sure();
    assert.deepEqual([(await of("D", ".la-tile").allTextContents()).map((q) => q.trim()), (await of("E", ".la-tile").allTextContents()).map((q) => q.trim())], [["U", "奇异值", "V†"], ["特征值", "特征向量"]]);
    await onto(tile("D", 1), of("a", ".la_text")); await onto(tile("D", 2), of("b", ".la_text")); assert.deepEqual([wire(await find("a")), wire(await find("b"))], ["Ds", "Dv"]); await tap(page.locator("#undo")); await page.waitForTimeout(300);
    const reads = async () => { await tap(page.locator("#flag")); await page.waitForTimeout(500); return (await u.pos("莉莉娜"))[0]; };
    assert.equal(await reads(), 2); { const mark = of("D", ".la-keymark").first(); assert.equal(await mark.isVisible(), false); await drawerOf(page, hand).pick("D", "SORT", 1); assert.equal((await mark.textContent()).trim(), "↑"); assert.ok(await mark.isVisible()); }
    assert.equal(await reads(), 1); assert.equal(await page.locator("#says .say, #bars .bar").count(), 0); await page.screenshot({ path: `tmp/outputs-svd-${how}.png` });
    assert.deepEqual(u.errors, []);
  });
  both("tensors", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, hand, tap, take, saved, openText } = u; page.setDefaultTimeout(5000); const how = touch ? "touch" : "mouse";
    const num = (NUM) => ({ type: "la_number", fields: { NUM } }), p = newProject(), [lilina] = p.sprites;
    p.variables = [{ id: "M", name: "M", value: 0, shown: false, spriteId: lilina.id }];
    const one = (NUM) => ({ block: num(NUM) }), typed = (NUM) => ({ shadow: num(NUM) }), tab = (id, x, y) => ({ type: "op_tabulate", id, x, y, extraState: { axes: [`${id}i`, `${id}j`] }, fields: { [`NAME_${id}i`]: "i", [`NAME_${id}j`]: "j" }, inputs: { EACH: { block: { type: "op_add", inputs: { A: { block: { type: "op_multiply", inputs: { A: one(10), B: { block: { type: "op_index", extraState: { index: `${id}i` } } } } } }, B: { block: { type: "op_index", extraState: { index: `${id}j` } } } } } }, [`SIZE_${id}i`]: typed(2), [`SIZE_${id}j`]: typed(3) } });
    lilina.scripts.blocks = [
      { type: "data_board", id: "B", x: 900, y: 20, fields: { TITLE: "数表" }, extraState: { cells: ["M"] } },
      { type: "op_table", id: "big", x: 20, y: 20, extraState: { shape: [64, 64] }, inputs: { C0_0: one(1), C40_50: one(1) } },
      { type: "op_table", id: "small", x: 420, y: 20, extraState: { shape: [2, 2] }, inputs: { C0_0: one("i"), C1_1: { block: { type: "op_add", inputs: { A: one(1), B: one(2) } } } } },
      { type: "op_table", id: "three", x: 420, y: 160, extraState: { shape: [3, 2, 2] }, inputs: { C0_0_1: one(3) } },
      tab("T", 20, 460),
      { type: "op_filled", id: "F", x: 20, y: 560, extraState: { axes: ["a", "b"] }, inputs: { VALUE: typed(0), SIZE_a: typed(2), SIZE_b: typed(3) } },
      { type: "op_randomtable", id: "R", x: 20, y: 620, extraState: { axes: ["c", "d"] }, fields: { FN: "randn" }, inputs: { SIZE_c: typed(3), SIZE_d: typed(3) } },
      { type: "op_at", id: "At", x: 20, y: 810, extraState: { indices: 2 }, inputs: { A: { block: tab("U") }, I0: typed(1), I1: typed(2) } },
      { type: "op_with", id: "W", x: 460, y: 510, extraState: { indices: 2 }, inputs: { A: { block: { type: "op_table", extraState: { shape: [2, 2] }, inputs: {} } }, I0: typed(1), I1: typed(0), VALUE: typed(5) } },
      { type: "op_subs", id: "X", x: 460, y: 650, inputs: { BODY: { block: { type: "op_with", extraState: { indices: 2 }, inputs: { A: { block: tab("V") }, I0: typed(1), I1: typed(0), VALUE: typed(5) } } } } },
      { type: "op_subs", id: "Z", x: 460, y: 730, inputs: { BODY: { block: { type: "op_matmul", inputs: { A: { block: { type: "op_filled", extraState: { axes: ["e", "f"] }, inputs: { VALUE: typed(1), SIZE_e: typed(2), SIZE_f: typed(3) } } }, B: { block: { type: "op_at", extraState: { indices: 2 }, inputs: { A: { block: { type: "op_table", extraState: { shape: [2, 2] }, inputs: { FILL: one(7), C0_0: one(1) } } }, I0: typed(1), I1: typed(2) } } } } } } } },
    ];
    let made = 0; for (const b of walkBlocks(lilina.scripts.blocks)) b.id ??= `made${made++}`;
    await openText(writeProject(p)); await page.waitForTimeout(900);
    await page.screenshot({ path: `tmp/tensors-${how}.png` });
    const WS = ".blocklySvg > .blocklyWorkspace", on = (css) => page.locator(`${WS} ${css}`), of = (id, css) => on(`[data-id="${id}"] > ${css}`), blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, block = async (id) => (await blocks()).find((b) => b.id === id);
    const plain = async (l) => (await l.textContent()).replace(/\u00a0/g, " ").trim(), { option, reads } = sheetOf(page, hand), seen = () => reads("big", "where");
    await option("F", "more"); await page.waitForTimeout(300); assert.equal((await block("F")).extraState.axes.length, 3); await tap(page.locator("#undo")); await page.waitForTimeout(300); const still = await blocks(); assert.deepEqual(still.find((b) => b.id === "F").extraState.axes, ["a", "b"]);
    const answer = async (text) => { const f = page.locator("dialog[open] input"); await f.fill(text); await tap(page.locator("dialog[open] .btn.main")); await page.waitForTimeout(400); };

    // a large one: page by page, to an index, and to what was put into it; none of that is a change
    assert.equal(await seen(), "[0–7, 0–7]"); assert.equal(await of("big", ".la-blank:not(.la-silent):visible").count(), 63); await option("big", "on"); assert.equal(await seen(), "[0–7, 8–15]");
    await option("big", "where"); const bar = page.locator(".axes-window"); assert.deepEqual(await bar.locator(".view-filled .btn").allTextContents(), ["[0, 0]", "[40, 50]"]);
    await page.screenshot({ path: `tmp/tensors-axes-${how}.png` });
    await tap(bar.locator(".view-filled .btn").nth(1)); assert.equal(await seen(), "[40–47, 48–55]"); assert.equal(await of("big", ".la_number:visible").count(), 1);
    await tap(bar.locator(".view-at").first()); await answer("64"); assert.equal(await seen(), "[40–47, 48–55]", "there is no such index"); await tap(bar.locator(".view-at").first()); await answer("63"); assert.equal(await seen(), "[56–63, 48–55]");
    await tap(bar.locator('[data-role="row 1"]')); assert.equal(await seen(), "[56–63, 48–55]"); await tap(bar.locator('[data-role="row 0"]')); await page.keyboard.press("Escape"); assert.equal(await bar.count(), 0);
    await option("big", "look"); await page.waitForTimeout(300); assert.equal(await of("big", ".la-blank:visible").count(), 0); assert.ok((await of("big", "g > .la-picture").getAttribute("href")).length > 200); await page.screenshot({ path: `tmp/tensors-pixels-${how}.png` });
    { const r = await of("big", "g > .la-picture").boundingBox(); await hand.press({ x: r.x + (50.5 / 64) * r.width, y: r.y + (40.5 / 64) * r.height }); await page.waitForTimeout(300); }
    assert.match(await reads("big", "said"), /\[40, 50\] = 1/); await option("big", "look"); await page.waitForTimeout(300); assert.equal(await seen(), "[40–47, 48–55]");
    await option("big", "fold"); await page.waitForTimeout(300); assert.equal(await plain(of("big", ".la-press").first()), "64 × 64 全填 0 另填 2 格"); assert.deepEqual(await blocks(), still);
    await tap(of("big", ".la-press").first()); await page.waitForTimeout(300);
    // larger: what is in it stays at its index
    await option("small", "size"); await answer("64 × 64"); { const q = await block("small"); assert.deepEqual([q.extraState.shape, Object.keys(q.inputs).filter((k) => k !== "FILL")], [[64, 64], ["C0_0", "C1_1"]]); }
    await tap(page.locator("#undo")); await page.waitForTimeout(300); assert.deepEqual(await block("small"), still.find((b) => b.id === "small")); await tap(page.locator("#redo")); await tap(page.locator("#undo")); assert.deepEqual(await blocks(), still); assert.deepEqual(u.errors, []);
    await option("small", "size"); await answer("2 × 2 × 2"); assert.deepEqual(Object.keys((await block("small")).inputs).filter((k) => k !== "FILL"), ["C0_0_0", "C0_1_1"], "one more axis goes in front"); await tap(page.locator("#undo")); await page.waitForTimeout(300); assert.deepEqual(await blocks(), still);
    // what is put into a place that is not seen is seen when it is undone
    { const r = await of("big", ".la-blank:not(.la-silent):visible").nth(3).boundingBox(); await hand.press({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); await page.waitForTimeout(250); if (touch) await answer("8"); else { await page.keyboard.type("8"); await page.keyboard.press("Enter"); await page.waitForTimeout(300); } }
    const put = (await block("big")).inputs; assert.equal(Object.keys(put).filter((k) => k !== "FILL").length, 3, JSON.stringify(Object.keys(put))); await option("big", "back"); const away = await seen(); assert.notEqual(away, "[40–47, 48–55]"); await tap(page.locator("#undo")); await page.waitForTimeout(400); assert.equal(await seen(), "[40–47, 48–55]"); assert.deepEqual((await block("big")).inputs, still.find((b) => b.id === "big").inputs);

    // what they come to
    const panel = page.locator(".value-panel:not(.axes-window)"), result = async () => (await panel.locator(".value-place").allTextContents()).map((q) => q.replace("−", "-")), run = async (id, spot = { x: 3, y: id === "T" ? 27 : 8 }) => { const r = await of(id, ".blocklyPath").first().boundingBox(); await hand.look({ x: r.x + spot.x, y: r.y + spot.y }); await page.waitForTimeout(500); }, shut = () => tap(panel.locator(".value-close"));
    await run("T"); assert.deepEqual(await result(), ["0", "1", "2", "10", "11", "12"]); await shut();
    await run("F"); assert.deepEqual(await result(), Array(6).fill("0")); await shut(); await run("W"); assert.deepEqual(await result(), ["0", "0", "5", "0"]); await shut(); await run("X"); assert.deepEqual(await result(), ["0", "1", "2", "5", "11", "12"]); await shut();
    if (touch) { const r = await of("R", ".blocklyPath").first().boundingBox(); await hand.press({ x: r.x + 60, y: r.y + 33 }); await page.keyboard.press("Escape"); await page.waitForTimeout(700); } await run("R", { x: 60, y: 33 }); const drawn = await result(); assert.equal(new Set(drawn).size, 9); await tap(panel.locator(".value-looks .btn").nth(1)); await page.screenshot({ path: `tmp/tensors-random-${how}.png` }); await tap(panel.locator(".value-looks .btn").first()); assert.deepEqual(await result(), drawn, "looked at in another way, nothing is drawn again");
    await tap(panel.locator(".btn", { hasText: "取一份值" })); await shut(); { const q = (await blocks()).find((b) => !still.some((o) => o.id === b.id)); assert.deepEqual([q.type, q.extraState.shape, Object.keys(q.inputs).length], ["op_table", [3, 3], 9], "the numbers themselves, and not what drew them"); }

    // out of the palette: each has axes of its own; a letter is taken off its tile; an axis more and one less
    await openText(writeProject({ ...p, sprites: p.sprites.map((s) => (s === lilina ? { ...s, scripts: { ...s.scripts, blocks: s.scripts.blocks.slice(0, 1) } } : s)) })); await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(700);
    await take("线性代数", "op_tabulate", { x: 300, y: 140 }); await take("线性代数", "op_tabulate", { x: 300, y: 220 });
    await u.sample("op_tabulate");
    const [one1, two1] = (await blocks()).filter((b) => b.type === "op_tabulate"); assert.equal(new Set([...one1.extraState.axes, ...two1.extraState.axes]).size, 4); assert.deepEqual(Object.keys(one1.inputs).sort(), ["EACH", ...one1.extraState.axes.map((q) => `SIZE_${q}`)].sort());
    { const from = await of(one1.id, ".la-dummy").nth(1).boundingBox(), to = await of(one1.id, ".la_number").filter({ hasText: /^0$/ }).first().boundingBox(); await hand.drag({ x: from.x + from.width / 2, y: from.y + from.height / 2 }, { x: to.x + 14, y: to.y + to.height / 2 }); }
    assert.equal((await block(one1.id)).inputs.EACH.block?.extraState.index, one1.extraState.axes[1]); await run(one1.id); assert.deepEqual(await result(), ["0", "1", "0", "1"]); await shut();
    await option(one1.id, "more"); await page.waitForTimeout(300); { const q = await block(one1.id); assert.equal(q.extraState.axes.length, 3); assert.equal(q.fields[`NAME_${q.extraState.axes[2]}`], "k"); }
    await option(one1.id, "less"); if (await sheetOf(page, hand).sheet.locator(".opt-less").isEnabled()) await option(one1.id, "less"); await page.waitForTimeout(300); assert.deepEqual((await block(one1.id)).extraState.axes, one1.extraState.axes.slice(0, 1)); await page.screenshot({ path: `tmp/tensors-taken-${how}.png` });
    await tap(page.locator("#undo")); await page.waitForTimeout(400); assert.deepEqual((await block(one1.id)).inputs.EACH.block?.extraState.index, one1.extraState.axes[1]); assert.deepEqual((await block(one1.id)).extraState.axes, one1.extraState.axes);
    await option(one1.id, "less"); if (await sheetOf(page, hand).sheet.locator(".opt-less").isEnabled()) await option(one1.id, "less"); await page.waitForTimeout(300); assert.equal((await block(one1.id)).extraState.axes.length, 1, "the last one stays");
    await take("线性代数", "op_with", { x: 300, y: 320 }); await take("线性代数", "op_at", { x: 300, y: 400 }); await take("线性代数", "op_filled", { x: 300, y: 480 }); await take("线性代数", "op_randomtable", { x: 300, y: 560 });
    { const w = (await blocks()).find((b) => b.type === "op_with"); await option(w.id, "more"); await page.waitForTimeout(300); assert.deepEqual(Object.keys((await block(w.id)).inputs), ["I0", "I1", "I2", "VALUE"]); await tap(page.locator("#undo")); await page.waitForTimeout(300); assert.deepEqual((await block(w.id)).inputs, w.inputs); }

    // four axes in a variable: a page at a time, by the button, by typing an index, as a picture; nothing is worked out again and only what is seen is on the page
    const four = [32, 64, 8, 8], big4 = { ...structuredClone(p), sprites: structuredClone(p.sprites) };
    big4.variables = big4.variables.map((v) => (v.id === "M" ? { ...v, value: tabulate(four, (i, j, k, l) => ((i * 64 + j) * 8 + k) * 8 + l) } : v)); big4.sprites.find((s) => s.id === lilina.id).scripts.blocks = [lilina.scripts.blocks[0]];
    await openText(writeProject(big4)); await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(900); const number = (...q) => String(q.reduce((n, i, d) => n * four[d] + i, 0)), said = () => panel.locator(".value-said").textContent(), axes = page.locator(".axes-window"), roles = async (r, d) => { if (!(await axes.count())) await tap(panel.locator(".value-which")); await tap(axes.locator(`[data-role="${r} ${d}"]`)); };
    await tap(on(".data_board > .la-value").first()); await page.waitForTimeout(300); assert.equal((await result()).length, 64);
    await tap(panel.locator(".value-which")); for (const [d, i] of [[0, 3], [1, 12]]) { await tap(axes.locator(`.view-at[data-axis="${d}"]`)); await answer(String(i)); } await page.keyboard.press("Escape"); assert.equal(await axes.count(), 0);
    await tap(panel.locator(".value-place").nth(2 * 8 + 5)); assert.equal(await said(), `[3, 12, 2, 5] = ${number(3, 12, 2, 5)}`); await tap(panel.locator(".value-turn").nth(1)); assert.equal(await said(), `[3, 13, 2, 5] = ${number(3, 13, 2, 5)}`); assert.equal((await result())[21], number(3, 13, 2, 5));
    assert.ok(await panel.locator(".value-grid").evaluate((g) => g.scrollWidth <= g.clientWidth && [...g.querySelectorAll(".value-place")].every((e) => e.scrollWidth <= e.clientWidth)), "all of each number is seen");
    await page.screenshot({ path: `tmp/tensors-four-${how}.png` });
    await roles("row", 3); assert.equal((await result())[5 * 8 + 2], number(3, 13, 2, 5), "rows and columns the other way round"); await roles("row", 2); assert.equal((await result())[21], number(3, 13, 2, 5)); assert.equal(await said(), `[3, 13, 2, 5] = ${number(3, 13, 2, 5)}`);
    await roles("row", 0); await roles("column", 1); await page.keyboard.press("Escape"); { const n = (await result()).length; assert.ok(n > 100 && n < 500, "of 32 × 64 as many as there is room for"); } await tap(panel.locator(".value-looks .btn").nth(1)); assert.deepEqual(await panel.locator("canvas").evaluate((c) => [c.width, c.height]), [64, 32]); assert.equal(await said(), `[3, 13, 2, 5] = ${number(3, 13, 2, 5)}　模长 ${number(3, 13, 2, 5)}　相位 0°`);
    { const r = await panel.locator(".value-dots").boundingBox(); await page.screenshot({ path: `tmp/tensors-four-pixels-${how}.png` }); await hand.press({ x: r.x + (20.5 / 64) * r.width, y: r.y + (7.5 / 32) * r.height }); assert.equal(await said(), `[7, 20, 2, 5] = ${number(7, 20, 2, 5)}　模长 ${number(7, 20, 2, 5)}　相位 0°`); const m = { x: r.x + r.width * 0.7, y: r.y + r.height / 2 }; await hand.drag(m, { x: m.x - 90, y: m.y }); const [, a, b] = /\[7, 20, (\d), (\d)\]/.exec(await said()); assert.equal(Number(a) + Number(b), 8, "a swipe turns the page"); }
    await shut();

    // the example: a table of spins, and one of them turned over in a copy
    await openText(await readFile(new URL("../experiments/tables/large.json", import.meta.url), "utf8")); await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(900); await page.screenshot({ path: `tmp/tensors-example-${how}.png` });
    const held = async (n) => { await tap(on(".data_board > .la-value").nth(n)); await page.waitForTimeout(300); const q = await result(); await shut(); return q; };
    await tap(page.locator("#flag")); await page.waitForTimeout(700);
    { const [M, Trial] = [await held(0), await held(1)]; assert.equal(M.length, 64); assert.ok(M.every((x) => Math.abs(Number(x)) === 1)); assert.equal(M.filter((x, i) => x !== Trial[i]).length, 1); }
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- a block of the sciences taken apart: its formula in its place, what was in it after it ----
  // ---- a sprite in a variable: experiments/actor-ref/work.mjs ----
  both("actors", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, hand, tap, take, saved, openText, errors, stageView, onCode } = u, how = touch ? "touch" : "mouse"; page.setDefaultTimeout(5000);
    const say = async (type) => { const g = await onCode(type); await hand.twice({ x: g.x - 2, y: g.y }); const t = await page.locator(".answer").last().textContent(); await page.waitForTimeout(1200); return t; };
    // put together by hand: whose x it is goes into the socket
    await take("生命周期", "actor_x", { x: 520, y: 300 }); await take("生命周期", "actor_me", { x: 520, y: 460 });
    const x = await onCode("actor_x"), mine = await onCode("actor_me");
    await hand.drag(mine, { x: x.left + 14 + (mine.x - mine.left), y: x.top + 6 + (mine.y - mine.top) }); await page.waitForTimeout(700);
    const [made] = (await saved()).sprites.find((s) => s.name === "莉莉娜").scripts.blocks; assert.deepEqual([made.type, made.inputs.WHO.block.type], ["actor_x", "actor_me"]);
    assert.equal(await say("actor_x"), "-80"); await page.screenshot({ path: `tmp/actors-hand-${how}.png` });

    // the work: pick the one on the left, read it later, let it walk and delete itself
    const p = work(), [lilina, slime] = p.sprites, WS = ".blocklySvg > .blocklyWorkspace";
    lilina.scripts.blocks.push({ ...xOf(get("picked")), x: 420, y: 180 }); // to be asked by hand
    await openText(writeProject(p)); if (await page.locator("dialog[open] .btn.danger").count()) await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(700);
    const picked = async () => { await page.waitForTimeout(800); return (await saved()).variables[0].value; }, board = () => page.locator(`${WS} [data-id="i1"] > .la-value`).first().textContent(), press = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(250); };
    const reads = () => page.evaluate((w) => { const r = document.querySelector(`${w} > .blocklyBlockCanvas > .actor_x > .blocklyPath`).getBoundingClientRect(); return { x: r.x + 4, y: r.y + r.height / 2 }; }, WS).then(async (at) => { await hand.twice(at); const t = await page.locator(".answer").last().textContent(); await page.waitForTimeout(1200); return t; });
    await stageView("game"); await tap(page.locator("#flag")); await page.waitForTimeout(500);
    const stage = await page.locator("#stage").boundingBox(), on = (sx, sy) => ({ x: stage.x + ((sx + 240) / 480) * stage.width, y: stage.y + ((180 - sy) / 360) * stage.height });
    await hand.press(on(30, 60)); await press("1"); assert.equal(await reads(), "30");
    const one = await picked(); assert.equal(one.of, slime.id); assert.match(one.lost, /^[0-9a-f-]{36}$/); assert.match(await board(), /^史莱姆的克隆体/);
    await page.screenshot({ path: `tmp/actors-picked-${how}.png` });
    await press("2"); assert.equal(await reads(), "40"); await press("3"); await press("4"); await press("1"); assert.equal(await reads(), "NaN", "the temporary actor has gone and its number cannot name the next one"); assert.deepEqual(await picked(), one);
    await page.screenshot({ path: `tmp/actors-gone-${how}.png` }); assert.ok(await page.locator(`${WS} .la-warned`).count() > 0);
    // opened again: that one was not saved, and it says so
    await page.reload({ timeout: 30_000 }); await page.waitForSelector("#app:not([inert])", { timeout: 30_000 }); await page.waitForTimeout(900);
    assert.match(await board(), /没有存下来/); await reads(); assert.ok(await page.locator(`${WS} .la-warned`).count() > 0); await page.screenshot({ path: `tmp/actors-again-${how}.png` });
    assert.deepEqual(await picked(), one); await press("6"); assert.deepEqual(await picked(), { actor: lilina.id }); assert.equal(await reads(), "-150");
    assert.deepEqual(errors, []);
  });

  // GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET · lists-3
  both("lookup", async (touch) => {
    const u = await open({ width: 1480, height: 960 }, touch, touch ? "en-US" : "zh-CN");
    const { page, hand, tap, take, saved, openText, errors } = u, how = touch ? "touch" : "mouse";
    page.setDefaultTimeout(6000);
    const on = (css) => page.locator(`.blocklySvg > .blocklyWorkspace ${css}`), at = (id, css) => on(`[data-id="${id}"] > ${css}`);
    const mid = async (el) => { const r = await el.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const edge = async (id) => { const r = await at(id, ".blocklyPath").first().boundingBox(); return { x: r.x + (id === "sum" ? 1.5 : 5), y: r.y + 15 }; };
    const later = async () => { await page.waitForTimeout(700); return saved(); };
    const tops = async () => (await later()).sprites[0].scripts.blocks;
    const load = async (p) => {
      await openText(writeProject(p));
      const sure = page.locator("dialog[open] .btn.danger");
      if (await sure.count()) await tap(sure);
      await page.waitForTimeout(650);
    };
    const undo = () => tap(page.locator("#undo")), redo = () => tap(page.locator("#redo"));
    const tile = (id) => at(id, ".la-tile").first();
    // Match the left plug, even when the label is wider than the number it replaces.
    const plug = async (el) => { const r = await el.boundingBox(); return { x: r.x + 12, y: r.y + r.height / 2 }; };
    const drag = async (id, dest) => hand.drag(await plug(tile(id)), await plug(dest));
    const p = newProject(), [girl] = p.sprites;
    girl.scripts.blocks = [];
    await load(p);
    await take(touch ? "Control" : "控制", "control_ifitem", { x: 500, y: 230 });
    const [fresh] = await tops();
    assert.match(fresh.extraState.index, /^[0-9a-f-]{36}$/);
    assert.match(await tile(fresh.id).textContent(), touch ? /this\sitem/ : /这一项/);
    await tap(at(fresh.id, ".la-sign")); assert.deepEqual((await tops())[0].extraState, { ...fresh.extraState, default: true });
    await tap(at(fresh.id, ".la-sign")); assert.deepEqual((await tops())[0].extraState, fresh.extraState);
    await undo(); assert.equal((await tops())[0].extraState.default, true);
    await redo(); assert.deepEqual((await tops())[0].extraState, fresh.extraState);

    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    const say = (id) => ({ id, type: "looks_say", inputs: { TEXT: { shadow: { type: "la_text", fields: { TEXT: "?" } } } } });
    const query = (id, n, body) => ({ type: "control_ifitem", id, extraState: { index: id + "-item", default: true },
      inputs: { LIST: { block: get("team") }, INDEX: num(n), DO: { block: body }, ELSE: { block: say(id + "-miss") } } });
    const sum = { id: "sum", type: "op_add", inputs: { A: num(0), B: num(0) } };
    const read = { id: "read", type: "data_setcell", inputs: { CELL: { block: get("seen") }, VALUE: { block: sum } } };
    const outer = query("outer", 0, query("inner", 1, read));
    outer.next = { block: say("after") };
    p.variables = [["team", "队伍", { items: [7, 8] }], ["seen", "读到", 42]].map(([id, name, value]) => ({ id, name, value, spriteId: null, shown: false }));
    girl.scripts.blocks = [imports(580, "team", "seen"), { type: "event_onstage", id: "hat", x: 50, y: 40, next: { block: outer } },
      { type: "event_key", fields: { KEY: "a" }, x: 560, y: 40, next: { block: say("other") } }];
    await load(p);
    const mark = (id) => tile(id).locator(".la-mark").innerHTML();
    assert.notEqual(await mark("outer"), await mark("inner"));
    await drag("outer", at("sum", ".la_number").first());
    await drag("inner", at("sum", ".la_number").last());
    const pieces = (b) => {
      const add = [...walkBlocks([b])].find((q) => q.type === "op_add");
      return ["A", "B"].flatMap((name) => add?.inputs[name]?.block?.extraState?.index ?? []);
    };
    const ids = async () => pieces((await tops()).find((b) => b.id === "hat"));
    assert.deepEqual(await ids(), ["outer-item", "inner-item"]);
    await page.screenshot({ path: `tmp/lookup-${how}.png` });
    // Neither head nor miss nor another stack is in scope. A failed drop is a loose piece.
    for (const [id, css] of [["outer", ".la_number"], ["outer-miss", ".la_text"], ["after", ".la_text"], ["other", ".la_text"]]) {
      await drag("outer", at(id, css).first());
      assert.equal(await at(id, ".op_index").count(), 0, id);
      assert.equal((await tops()).filter((b) => b.type === "op_index").length, 1, id);
      await undo(); await page.waitForTimeout(200);
    }
    await tap(page.locator("#flag")); assert.equal((await later()).variables.find((v) => v.id === "seen").value, 15);
    await page.reload({ timeout: 30000 }); await page.waitForSelector("#app:not([inert])", { timeout: 30000 });
    assert.deepEqual(await ids(), ["outer-item", "inner-item"]);
    await hand.press(await edge("hat"));
    for (const k of ["C", "V"]) await page.keyboard.press(`${touch ? "Meta" : "Control"}+${k}`);
    const copy = (await tops()).find((b) => b.id !== "hat" && b.type === "event_onstage");
    const keys = [...walkBlocks([copy])].filter((b) => b.type === "control_ifitem").map((b) => b.extraState.index);
    assert.deepEqual(pieces(copy), keys); assert.equal(new Set([...keys, "outer-item", "inner-item"]).size, 4);
    await undo(); await page.waitForTimeout(350);
    // Taking one piece away leaves the other plugged in.
    await hand.drag(await mid(at("sum", ".op_index").last()), await mid(at("inner-miss", ".la_text")));
    assert.deepEqual(await ids(), ["outer-item"]); assert.equal(await at("inner-miss", ".op_index").count(), 0);
    await undo(); assert.deepEqual(await ids(), ["outer-item", "inner-item"]);
    // Move the expression into the outer success arm, outside the inner one.
    await hand.drag(await edge("sum"), await mid(at("inner-miss", ".la_text")));
    assert.deepEqual(await ids(), ["outer-item"]); assert.equal(await at("inner-miss", ".op_add").count(), 1);
    await undo(); assert.deepEqual(await ids(), ["outer-item", "inner-item"]);
    await redo(); assert.deepEqual(await ids(), ["outer-item"]);
    await undo(); assert.deepEqual(await ids(), ["outer-item", "inner-item"]);
    await hand.drag(await edge("sum"), { x: 805, y: 745 });
    assert.deepEqual(await ids(), []); assert.equal(await at("sum", ".op_index").count(), 0);
    await undo(); assert.deepEqual(await ids(), ["outer-item", "inner-item"]);
    await hand.press(await edge("inner")); await page.keyboard.press("Delete");
    assert.deepEqual(await ids(), []); assert.equal(await on(".control_ifitem").count(), 1);
    await undo(); assert.deepEqual(await ids(), ["outer-item", "inner-item"]);
    assert.deepEqual(errors, []);
  });

  // GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东 · lists-4/5
  const checkBinding = async (kind, touch) => {
    const u = await open({ width: 1500, height: 980 }, touch, touch ? "en-US" : "zh-CN");
    const { page, hand, saved, tap, take, openText, errors } = u, how = touch ? "touch" : "mouse";
    page.setDefaultTimeout(6500);
    const wait = () => page.waitForTimeout(720);
    const load = async (p) => {
      await openText(writeProject(p));
      const sure = page.locator("dialog[open] .btn.danger"); if (await sure.count()) await tap(sure);
      await wait();
    };
    const ws = ".blocklySvg > .blocklyWorkspace", on = (s) => page.locator(ws + " " + s);
    const at = (id, css) => on('[data-id="' + id + '"] > ' + css).first();
    const plug = async (el) => { const r = await el.boundingBox(); return { x: r.x + 11, y: r.y + r.height / 2 }; };
    const takeFrom = async (id, dest) => { await hand.drag(await plug(at(id, ".la-tile")), await plug(dest)); await wait(); };
    const flag = async () => { await tap(page.locator("#flag")); await wait(); };
    const undo = async () => { await tap(page.locator("#undo")); await wait(); };
    const blocks = async () => (await saved()).sprites[0].scripts.blocks;
    const value = async (id) => (await saved()).variables.find((v) => v.id === id).value;
    const reload = async () => { await page.reload({ timeout: 30_000 }); await page.waitForSelector("#app:not([inert])", { timeout: 30_000 }); await wait(); };
    const actor = kind === "role", type = actor ? "control_ifrole" : "control_ifkey";
    const p = dictionaryWork(), [girl, slime] = p.sprites;
    girl.name = "编剧"; slime.name = "史莱姆";
    const fields = ["seen", "scores", "kept"];
    p.variables = p.variables.filter((v) => fields.includes(v.id) || v.spriteId !== null);
    p.variables.find((v) => v.id === "scores").value = { pairs: [["7", 70], [7, 77]] };
    girl.scripts.blocks = [imports(580, ...fields)];
    await load(p);
    await take(touch ? "Control" : "控制", type, { x: 514, y: 220 });
    await wait();
    const fresh = (await blocks()).find((b) => b.type === type);
    assert.ok(fresh.extraState.index);
    await tap(at(fresh.id, ".la-sign")); await wait();
    assert.equal((await blocks()).find((b) => b.type === type).extraState.default, true);
    if (actor) {
      await tap(at(fresh.id, ".blocklyDropdownField"));
      await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: "史莱姆" })); await wait();
      assert.equal((await blocks()).find((b) => b.type === type).fields.TARGET, slime.id);
    } else {
      await take(touch ? "Vars" : "变量", "dict_set", { x: 520, y: 480 }); await wait();
      const setter = (await blocks()).find((b) => b.type === "dict_set");
      assert.equal(setter.inputs.KEY.shadow.type, "la_text");
      await tap(at(setter.id, ".la_text").locator("text").first());
      await page.locator("dialog.source textarea").fill("7");
      if (touch) await tap(page.locator("dialog[open] .btn.main")); else await page.keyboard.press("Control+Enter");
      await wait();
      assert.equal((await blocks()).find((b) => b.type === "dict_set").inputs.KEY.shadow.fields.TEXT, "7");
      if (!touch) {
        await u.category("自制积木"); await tap(page.locator(".blocklyFlyoutButton", { hasText: "制作新的积木" }));
        const dialog = page.locator("dialog.procedure[open]"), fields = dialog.locator(".chip input:not(.usual)"), types = dialog.locator(".port-type");
        await fields.first().fill("交还"); await tap(dialog.locator(".adders .btn", { hasText: "数字或文字" }));
        await fields.nth(1).fill("原表"); await types.first().selectOption("dict");
        await tap(dialog.getByText("＋ 输出", { exact: true })); await fields.nth(2).fill("抄件"); await types.nth(1).selectOption("dict");
        assert.equal(await dialog.locator(".usual").count(), 0);
        await tap(dialog.locator(".btn.main")); await wait(); await reload();
        const signature = (await blocks()).find((b) => b.type === "procedures_definition").extraState;
        assert.deepEqual([signature.parts[1].kind, signature.outputs[0].kind], ["dict", "dict"]);
      }
    }
    const text = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } });
    const write = (id, variable) => ({ type: "data_setcell", id, inputs: { CELL: { block: get(variable) }, VALUE: text("?") } });
    const one = write("one", "seen"), two = write("two", "kept");
    one.next = { block: two };
    const check = { id: "source", type, fields: actor ? { TARGET: girl.id } : {}, extraState: { index: "chosen", default: true },
      inputs: { ...(actor ? { WHO: { block: { type: "actor_me" } } } : { DICT: { block: get("scores") }, KEY: text("7") }),
        DO: { block: one }, ELSE: { block: write("miss", "seen") } } };
    girl.scripts.blocks.push({ type: "event_onstage", x: 44, y: 44, id: "hat", next: { block: check } });
    await load(p);
    for (const id of ["one", "two"]) await takeFrom("source", at(id, ".la_text"));
    const wires = async () => [...walkBlocks((await blocks()).filter((b) => b.id === "hat"))].filter((b) => b.type === "op_index").map((b) => b.extraState.index);
    assert.deepEqual(await wires(), ["chosen", "chosen"]);
    if (actor) {
      const picked = at("one", ".op_index");
      assert.match(await picked.textContent(), /编剧/);
      await tap(at("source", ".blocklyDropdownField")); await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: "史莱姆" })); await wait();
      assert.match(await picked.textContent(), /史莱姆/);
      await undo(); assert.match(await picked.textContent(), /编剧/);
    }
    await takeFrom("source", at("miss", ".la_text"));
    assert.equal(await on('[data-id="miss"] > .op_index').count(), 0);
    assert.equal((await blocks()).filter((b) => b.type === "op_index").length, 1); await undo();
    await flag();
    for (const id of ["seen", "kept"]) assert.deepEqual(await value(id), actor ? { actor: girl.id } : 70);
    await reload(); assert.deepEqual(await wires(), ["chosen", "chosen"]);
    await page.screenshot({ path: `tmp/${kind}-wired-${how}.png` });
    await hand.drag(await plug(at("one", ".op_index")), await plug(at("miss", ".la_text"))); await wait();
    assert.deepEqual(await wires(), ["chosen"]); await undo(); assert.deepEqual(await wires(), ["chosen", "chosen"]);
    await tap(page.locator("#redo")); await wait(); assert.deepEqual(await wires(), ["chosen"]); await undo();
    await load(dictionaryWork()); await flag();
    const reads = async (key) => { await page.keyboard.press(key); await wait(); return await value("seen"); };
    if (actor) {
      assert.equal(await reads("9"), "30 / -115");
      assert.notDeepEqual(await value("chosen"), await value("kept"));
      assert.equal(await reads("0"), "没认成史莱姆");
      await reload(); assert.ok((await value("kept")).lost); await flag(); assert.equal(await reads("9"), "30 / -115");
    } else {
      assert.equal(await reads("1"), "没找到"); assert.equal(await reads("2"), 0); assert.equal(await reads("3"), 12);
      assert.equal(await reads("4"), "没找到"); assert.equal(await reads("5"), "没找到");
      assert.ok(await on(".dict_item.la-warned").count());
      assert.equal(await reads("6"), "文字 / 数字"); assert.equal(await reads("7"), "32 / 5"); assert.equal(await reads("8"), "32 / 77");
      await reload(); assert.deepEqual((await value("scores")).dict, [["7", "文字"], [7, "数字"]]);
      assert.deepEqual((await value("damage")).dict.map(([k, x]) => [!!k.lost, x]), [[true, 32], [true, 5]]);
    }
    await page.screenshot({ path: `tmp/${kind}-demo-${how}.png` });
    assert.deepEqual(errors, []);
  };
  both("dictionary", (touch) => checkBinding("dictionary", touch));
  both("role", (touch) => checkBinding("role", touch));

  // GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET · lists 6–8 and stage-blocks 14
  both("chase", async (touch) => {
    const u = await open({ width: 1500, height: 980 }, touch, touch ? "en-US" : "zh-CN");
    const { page, hand, saved, tap, take, openText, errors } = u, how = touch ? "touch" : "mouse";
    page.setDefaultTimeout(6500);
    const wait = () => page.waitForTimeout(720);
    const load = async (text) => {
      await openText(text);
      const sure = page.locator("dialog[open] .btn.danger");
      if (await sure.count()) await tap(sure);
      await wait();
    };
    const on = (s) => page.locator(".blocklySvg > .blocklyWorkspace " + s);
    const at = (id, css) => on('[data-id="' + id + '"] > ' + css).first();
    const plug = async (el) => { const r = await el.boundingBox(); return { x: r.x + 11, y: r.y + r.height / 2 }; };
    const blocks = async () => [...walkBlocks((await saved()).sprites[0].scripts.blocks)];
    const value = async (id) => (await saved()).variables.find((v) => v.id === id).value;
    const button = async (id) => { await tap(page.locator("#" + id)); await wait(); };
    const vars = touch ? "Vars" : "变量", p = chaseWork(), girl = p.sprites[0];
    girl.scripts.blocks = [imports(430, "chase", "seven", "eight", "seen")];
    await load(writeProject(p));
    for (const [cat, type, y] of [[vars, "list_contains", 150], [vars, "list_position", 250], [vars, "list_insert", 350],
      [touch ? "Control" : "控制", "control_ifposition", 460], [touch ? "Lifecycle" : "生命周期", "actor_x", 680]]) {
      await take(cat, type, { x: 280, y }); await wait();
      assert.ok((await blocks()).some((b) => b.type === type), type);
    }
    const fresh = (await blocks()).find((b) => b.type === "control_ifposition");
    assert.match(await at(fresh.id, ".la-tile").textContent(), touch ? /position/ : /位置/);
    await tap(at(fresh.id, ".la-sign")); await wait();
    assert.match(await on(".control_ifposition").first().textContent(), touch ? /not\sfound/ : /没找到/);
    await page.screenshot({ path: `tmp/chase-blocks-${how}.png` });
    const write = (id, cell) => ({ id, type: "data_setcell", inputs: { CELL: { block: get(cell) },
      VALUE: { shadow: { type: "la_text", fields: { TEXT: "?" } } } } });
    const one = write("one", "seen"), two = write("two", "seven");
    one.next = { block: two };
    const find = { id: "find", type: fresh.type, extraState: { index: "found", default: true },
      inputs: { LIST: { block: get("chase") }, VALUE: { block: { type: "la_number", fields: { NUM: 7 } } },
        DO: { block: one }, ELSE: { block: write("miss", "seen") } } };
    const who = get("eight"), x = { ...xOf(who), id: "property", x: 510, y: 360 };
    p.variables[0].value = { items: [8, 7, 7] };
    p.variables.find((v) => v.id === "eight").value = { actor: girl.id, of: girl.id };
    girl.scripts.blocks.push({ x: 50, y: 50, type: "event_onstage", next: { block: find } }, x);
    await load(writeProject(p));
    for (const id of ["one", "two"]) {
      await hand.drag(await plug(at("find", ".la-tile")), await plug(at(id, ".la_text"))); await wait();
    }
    const wires = async () => {
      const branch = (await blocks()).find((b) => b.id === "find");
      assert.equal(branch.inputs.ELSE.block.inputs.VALUE.block, undefined);
      return [...walkBlocks([branch.inputs.DO.block])].filter((b) => b.type === "op_index").map((b) => b.extraState.index);
    };
    assert.deepEqual(await wires(), ["found", "found"]);
    await hand.drag(await plug(at("one", ".op_index")), await plug(at("miss", ".la_text"))); await wait();
    assert.deepEqual(await wires(), ["found"]);
    await button("undo"); assert.deepEqual(await wires(), ["found", "found"]);
    await button("redo"); assert.deepEqual(await wires(), ["found"]); await button("undo");
    const check = async (type) => {
      const q = (await blocks()).find((b) => b.id === x.id);
      assert.equal(q.type, type); assert.equal(q.inputs.WHO.block.id, who.id);
    };
    await tap(at(x.id, ".la-swap"));
    const items = page.locator(".blocklyDropDownDiv .blocklyMenuItem");
    await items.first().waitFor(); assert.equal(await items.count(), 6);
    await tap(items.filter({ hasText: touch ? /costume\sname/ : /造型名称/ })); await wait();
    await check("actor_costumename");
    await button("undo"); await check("actor_x"); await button("redo"); await check("actor_costumename");
    await page.reload({ timeout: 30_000 }); await page.waitForSelector("#app:not([inert])", { timeout: 30_000 }); await wait();
    await check("actor_costumename"); assert.deepEqual(await wires(), ["found", "found"]);
    await button("flag");
    assert.deepEqual([await value("seen"), await value("seven")], [1, 1]);

    await load(writeProject(chaseWork()));
    const [download] = await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    const text = await readFile(await download.path(), "utf8");
    await writeFile(`tmp/chase-${how}.json`, text);
    await load(text);
    if (!touch) await writeFile("tmp/追击名单.html", (await exportPlay(u, "追击名单")).html);
    await button("flag");
    const press = async (key) => { await page.keyboard.press(key); await wait(); return value("seen"); };
    for (const [key, expected] of [["4", "没找到"], ["1", 1], ["1", 1], ["3", 0], ["2", 2], ["3", 1], ["4", "30 / 60"],
      ["5", "55 / 85"], ["7", "75 / 120"], ["8", "2 / 史莱姆 跳起"], ["6", "没找到"], ["9", 42], ["0", 0]]) {
      assert.equal(await press(key), expected, key);
      if (key === "5") await page.screenshot({ path: `tmp/chase-demo-${how}.png` });
      if (key === "9") assert.equal(await on(".list_position.la-warned").count(), 1);
    }
    assert.deepEqual(errors, []);
  });

  // ---- lists: put together by hand, then experiments/lists/work.mjs ----
  both("lists", async (touch) => {
    const u = await open({ width: 1440, height: 1000 }, touch), { page, hand, tap, take, saved, openText, errors, stageView, onCode } = u, how = touch ? "touch" : "mouse", WS = ".blocklySvg > .blocklyWorkspace"; page.setDefaultTimeout(5000);
    const load = async (p) => { await openText(writeProject(p)); const sure = page.locator("dialog[open] .btn.danger"); if (await sure.count()) await tap(sure); await page.waitForTimeout(700); };
    const now = async () => { await page.waitForTimeout(800); return saved(); }, middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const on = (css) => page.locator(`${WS} ${css}`), held = async (id) => (await now()).variables.find((v) => v.id === id).value;
    const text = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } });
    const p = newProject(), [lilina] = p.sprites;
    p.variables = [{ id: "team", name: "队伍", value: 0, shown: false, spriteId: null }];
    lilina.scripts.blocks = [
      { id: "i", type: "data_importboard", x: 60, y: 40, extraState: { cells: ["team"] } },
      { id: "hat", type: "event_onstage", x: 60, y: 260, next: { block: { id: "set", type: "data_setcell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id: "team" } } } }, VALUE: text("0") } } } },
      { id: "say", type: "looks_say", x: 520, y: 620, inputs: { TEXT: text("?") } },
    ];
    await load(p);
    /** A block goes with the left end of its edge to there. */
    const bring = async (type, to) => { const g = await onCode(type); await hand.drag(g, { x: to.x + (g.x - g.left), y: to.y + (g.y - g.top) }); await page.waitForTimeout(300); }, box = (css) => on(css).first().boundingBox();
    const name = async (to) => { await hand.drag(await middle(page.locator(`${WS} [data-id="i"] > .la-cell`)), to); await page.waitForTimeout(300); };
    await take("变量", "list_empty", { x: 560, y: 120 }); { const r = await box('[data-id="set"] > .la_text'); await bring("list_empty", { x: r.x + 4, y: r.y + 4 }); }
    await take("变量", "list_add", { x: 560, y: 220 }); await page.screenshot({ path: `tmp/lists-palette-${how}.png` });
    { const r = await box('[data-id="set"] > .blocklyPath'); await bring("list_add", { x: r.x, y: r.y + r.height - 2 }); }
    { const r = await box(".list_add > .blocklyPath"), w = await box(".list_add > .la_text"); await name({ x: w.x + w.width + (r.x + r.width - w.x - w.width) / 2, y: r.y + r.height / 2 }); }
    await take("控制", "control_foreach", { x: 560, y: 340 });
    { const r = await box(".control_foreach > .blocklyPath"), w = await box(".control_foreach > .la-tile"); await name({ x: (r.x + w.x) / 2 - 20, y: w.y + w.height / 2 }); }
    { const r = await box(".control_foreach > .blocklyPath"); await bring("looks_say", { x: r.x + 18, y: r.y + 46 }); }
    await hand.drag(await middle(on(".control_foreach > .la-tile").first()), await middle(on('[data-id="say"] > .la_text'))); await page.waitForTimeout(400);
    { const r = await box(".list_add > .blocklyPath"); await bring("control_foreach", { x: r.x, y: r.y + r.height - 2 }); }
    await page.screenshot({ path: `tmp/lists-hand-${how}.png` });
    const hat = (await now()).sprites[0].scripts.blocks.find((b) => b.id === "hat"), all = [hat.next.block, hat.next.block.next?.block, hat.next.block.next?.block.next?.block], loop = all[2], named = (b, q = "CELL") => b.inputs[q].block?.fields.VAR.id;
    assert.deepEqual(all.map((b) => b?.type), ["data_setcell", "list_add", "control_foreach"]); assert.equal(all[0].inputs.VALUE.block.type, "list_empty");
    assert.deepEqual([named(all[1]), named(loop, "LIST"), loop.fields.INDEX, loop.fields.PACE], ["team", "team", "它", "none"]); assert.match(loop.extraState.index, /^[0-9a-f-]{36}$/);
    assert.equal(loop.inputs.DO.block.inputs.TEXT.block.extraState.index, loop.extraState.index);
    await tap(page.locator("#flag")); assert.deepEqual(await held("team"), { list: ["苹果"] });
    // ports-11: designate a loop by dragging its piece, undo and restore that wire, then run the reopened script.
    await take("变量", "list_removecurrent", { x: 550, y: 680 });
    { const r = await box('[data-id="say"] > .blocklyPath'); await bring("list_removecurrent", { x: r.x, y: r.y + r.height - 2 }); }
    const entry = on(".list_removecurrent > .op_index");
    { const r = await box(".list_removecurrent > .blocklyPath"); await hand.drag(await middle(on(".control_foreach > .la-tile").first()), { x: r.x + r.width - 26, y: r.y + r.height / 2 }); }
    await page.waitForTimeout(400); assert.equal(await entry.count(), 1);
    await tap(page.locator("#undo")); await page.waitForTimeout(300); assert.equal(await entry.count(), 0);
    await tap(page.locator("#redo")); await page.waitForTimeout(300); assert.equal(await entry.count(), 1);
    const edited = (await now()).sprites[0].scripts.blocks.find((b) => b.id === "hat").next.block.next.block.next.block;
    assert.equal(edited.inputs.DO.block.next.block.inputs.ITEM.block.extraState.index, loop.extraState.index);
    await page.screenshot({ path: `tmp/lists-remove-${how}.png` });
    await page.reload({ timeout: 30_000 }); await page.waitForSelector("#app:not([inert])", { timeout: 30_000 }); await page.waitForTimeout(900);
    assert.equal(await entry.count(), 1);
    await tap(page.locator("#flag")); assert.deepEqual(await held("team"), { list: [] });
    assert.equal(await on(".la-warned").count(), 0);
    // Move the command before its loop. Only the wire is cut, and undo puts it back.
    { const r = await box(".list_add > .blocklyPath"); await bring("list_removecurrent", { x: r.x, y: r.y + r.height - 2 }); }
    assert.equal(await entry.count(), 0); assert.equal(await on(".list_removecurrent").count(), 1);
    await tap(page.locator("#undo")); await page.waitForTimeout(400); assert.equal(await entry.count(), 1);
    // taken out of its loop, the piece has lost what it came from
    await hand.drag(await onCode("op_index"), { x: 700, y: 820 }); await page.waitForTimeout(300); assert.deepEqual(errors, []);

    // two lists and the same ones in them
    await load(twoLists()); await stageView("game"); await tap(page.locator("#flag")); await page.waitForTimeout(500);
    const press = async (keys) => { for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(200); } }, reads = async (k) => { await press(k); return String(await held("seen")).trim(); };
    assert.equal(await reads("q"), "没找到"); await press("3"); assert.equal(await reads("q"), "30");
    assert.match(await reads("r"), /^(30|80) \/ \1$/); await press("x"); assert.equal(await reads("q"), "没找到");
    assert.equal(await reads("1"), "30 80"); await press("345"); assert.equal(await reads("1"), "80 40"); assert.equal(await reads("2"), "40"); await press("67"); assert.equal(await reads("1"), "80"); assert.equal(await reads("2"), "40 40");
    await press("839"); assert.equal(await reads("2"), "NaN 80", "only the second is still present"); await page.screenshot({ path: `tmp/lists-work-${how}.png` });
    const chase = await held("chase"); assert.equal(chase.list.length, 2); assert.equal(new Set(chase.list.map((q) => q.lost)).size, 2);
    await tap(page.locator(`${WS} [data-id="i1"] > .la-value`).nth(1)); await page.waitForTimeout(300); assert.match(await page.locator(".answer").last().textContent(), /列表，2 项.*第 0 项.*第 1 项/s); await page.screenshot({ path: `tmp/lists-looked-${how}.png` });
    assert.ok(await on(".la-warned").count() > 0);
    // opened again: as many, in the same order
    await page.reload({ timeout: 30_000 }); await page.waitForSelector("#app:not([inert])", { timeout: 30_000 }); await page.waitForTimeout(900);
    assert.deepEqual(await held("chase"), chase); assert.deepEqual(errors, []);
  });

  // GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
  both("copyvalue", async (touch) => {
    const { page, hand, tap, saved, openText, errors } = await open({ width: 1366, height: 1024 }, touch, touch ? "en-US" : "zh-CN");
    const source = await readFile(new URL("../experiments/copy-values/seven.json", import.meta.url), "utf8");
    await openText(source);
    const replace = page.locator("dialog[open] .btn.danger");
    if (await replace.count()) await tap(replace);
    const assignment = (p) => [...walkBlocks(p.sprites[0].scripts.blocks)].find((b) => b.inputs?.CELL?.block.fields.VAR.id === "who");
    const project = JSON.parse(source), id = assignment(project).id, { x, y } = project.sprites[0];
    const verb = page.locator(`.blocklySvg > .blocklyWorkspace [data-id="${id}"] > .la-swap`);
    await verb.waitFor({ timeout: 5000 });
    assert.match(await verb.textContent(), touch ? /copy/ : /抄/);
    const check = async (expected) => {
      await page.waitForTimeout(800);
      const block = assignment(await saved());
      assert.equal(block.type, expected);
      assert.equal(block.inputs.VALUE.block.fields.VAR.id, "selected");
    };
    await tap(verb);
    await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: touch ? "change" : "增加" }));
    await check("data_changecell");
    for (const [button, type] of [["undo", "data_setcell"], ["redo", "data_changecell"], ["undo", "data_setcell"]]) {
      await tap(page.locator("#" + button));
      await check(type);
    }
    const values = async () => Object.fromEntries((await saved()).variables.map((v) => [v.id, v.value]));
    const play = async () => {
      await tap(page.locator("#flag"));
      await page.waitForTimeout(1100);
      const { who, then, now, current, selected, step, copy, original, count, total } = await values();
      assert.deepEqual([now, then, current, count, total], [12, 10, 140, 1, 3]);
      assert.ok(who.lost && selected.lost && who.lost !== selected.lost);
      assert.deepEqual(step.receiver, who);
      assert.deepEqual([copy.list, original.list], [[who], [who, who, selected]]);
      const stage = await page.locator("#stage").boundingBox();
      await hand.press({ x: stage.x + (0.5 + x / project.stage.width) * stage.width, y: stage.y + (0.5 - y / project.stage.height) * stage.height });
      await page.waitForTimeout(850);
      const after = await values();
      assert.deepEqual([after.now, after.then, after.current], [13, 10, 140]);
      return who;
    };
    const old = await play();
    await page.screenshot({ path: `tmp/copyvalue-${touch ? "touch" : "mouse"}.png` });
    await page.reload({ timeout: 30000 });
    await page.waitForSelector("#app:not([inert])");
    await check("data_setcell");
    assert.deepEqual((await values()).who, old);
    assert.notEqual((await play()).lost, old.lost);
    assert.deepEqual(errors, []);
  });

  both("explode", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, hand, saved, tap } = u, name = touch ? "touch" : "mouse", on = (css) => page.locator(`.blocklySvg > .blocklyWorkspace ${css}`);
    const blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    const menu = async (css) => { const r = await on(`${css} > .blocklyPath`).first().boundingBox(), g = { x: (css === ".op_add" ? r.x + r.width - 3 : r.x + (css === ".op_curve" ? 26 : 4)), y: r.y + r.height / 2 }; if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" }); await page.waitForTimeout(200); return page.locator(".blocklyContextMenu .blocklyMenuItem"); };
    const apart = async (css) => { await (await menu(css)).filter({ hasText: "炸开" }).click(); return blocks(); };
    const put = async (list) => { const q = await saved(); q.sprites[0].scripts.blocks = list; await u.openText(JSON.stringify(q)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(900); };
    await u.take("算术", "op_subs", { x: 420, y: 200 }); await page.waitForTimeout(700); // so that there is something saved
    // inside another block, with a block in it
    await put([{ type: "op_add", x: 30, y: 60, inputs: { B: num(1), A: { ...num(0), block: { type: "op_curve", fields: { FN: "silu" }, inputs: { x: { ...num(1), block: { type: "op_abs", inputs: { A: num(-3) } } }, steepness: num(2) } } } } }]);
    const was = await blocks();
    let [sum, more] = await apart(".op_curve"); const f = sum.inputs.A.block;
    assert.equal(more, undefined); assert.equal(f.type, "op_subs"); assert.deepEqual(Object.values(f.fields), ["x", "陡度"]); assert.equal(f.inputs[`WHERE_${f.extraState.where[0]}`].block.type, "op_abs");
    assert.deepEqual(await on(".op_index text").allTextContents(), ["x", "x", "陡度"]); await page.screenshot({ path: `tmp/explode-silu-${name}.png` });
    // and once more, what it was made of
    [sum] = await apart(".op_curve"); assert.equal(JSON.stringify(sum).split('"op_subs"').length, 2, "one formula, not one in the other"); assert.equal(await on(".op_curve").count(), 0); await page.screenshot({ path: `tmp/explode-twice-${name}.png` });
    for (let i = 0; i < 2; i++) { await tap(page.locator("#undo")); await page.waitForTimeout(300); } { const bare = (l) => JSON.parse(JSON.stringify(l, (k, v) => (k === "id" ? undefined : v))); assert.deepEqual(bare(await blocks()), bare(was), "one undo each"); }
    assert.equal(await (await menu(".op_add")).filter({ hasText: "炸开" }).count(), 0, "a plus is made of nothing"); await page.keyboard.press("Escape");
    if (!touch) { // how they look
      const one = (type, FN, inputs, i) => ({ type, x: 20, y: 40 + i * 110, ...(FN ? { fields: { FN } } : {}), inputs });
      await put([one("op_fn1", "erf", { A: num(1) }, 0), one("op_curve", "lif_rate", { current: num(2), timeConstant: num(20), refractory: num(2) }, 1), one("op_curve", "resonance", { frequencyRatio: num(1), dampingRatio: num(0.2) }, 2), one("op_fn3", "smoothstep", { A: num(0), B: num(1), C: num(0.5) }, 3), one("op_choosing", "permutations", { A: num(5), B: num(2) }, 4)]);
      for (const css of [".op_fn1", ".op_curve", ".op_curve", ".op_fn3", ".op_choosing"]) await apart(css);
      await page.screenshot({ path: "tmp/explode-looks.png" });
    }
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- one tap selects, also a block inside another; two run. A sprite touched on the stage opens its scripts ----
  both("tap", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch);
    const { page, tap, take, onCode, hand, saved, pos } = u;
    const shut = async () => { if (await page.locator("dialog[open]").count()) { await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(600); } };
    await take("动作", "motion_move", { x: 420, y: 200 }); await page.waitForTimeout(900);
    const p = await saved(), number = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    p.sprites[0].scripts.blocks = [{ type: "control_repeat", fields: { PACE: "frame" }, id: "loop", x: 60, y: 80, inputs: { TIMES: number(1), DO: { block: { type: "motion_move", id: "one", inputs: { STEPS: number(10) }, next: { block: { type: "motion_turnright", id: "two", inputs: { DEGREES: number(15) } } } } } } }];
    await u.openText(JSON.stringify(p)); await shut();
    const start = await pos("莉莉娜"), inner = await onCode("motion_move"), selected = () => page.locator(".blocklySvg > .blocklyWorkspace .blocklySelected").evaluateAll((l) => l.map((b) => b.dataset.id));
    await hand.press(inner); await page.waitForTimeout(600);
    assert.deepEqual(await pos("莉莉娜"), start, "one tap runs nothing"); assert.deepEqual(await selected(), ["one"]);
    await hand.press(await onCode("control_repeat")); await hand.press(inner); await page.waitForTimeout(600);
    assert.deepEqual(await pos("莉莉娜"), start, "nor do two taps in two places"); assert.deepEqual(await selected(), ["one"]);
    for (const key of ["C", "V"]) await page.keyboard.press(`${touch ? "Meta" : "Control"}+${key}`);
    await page.waitForTimeout(700);
    assert.deepEqual((await saved()).sprites[0].scripts.blocks.map((b) => b.type), ["control_repeat", "motion_move"], "the inner block was copied");
    assert.deepEqual(await pos("莉莉娜"), start);
    await hand.press(await u.grip("motion_move", ".blocklyFlyout")); await page.waitForTimeout(600);
    assert.deepEqual(await pos("莉莉娜"), start, "nor one tap in the palette");
    await hand.twice(inner); await page.waitForTimeout(300);
    assert.deepEqual(await pos("莉莉娜"), [start[0] + 10, start[1]], "two taps on the same block run the stack, once");

    const s = await page.locator("#stage").boundingBox(), at = ([x, y]) => ({ x: s.x + (x / 480 + 0.5) * s.width, y: s.y + (0.5 - y / 360) * s.height });
    const on = () => page.locator(".card.on span").first().textContent(), scripts = (await saved()).sprites[0].scripts;
    await hand.press(at(await pos("锤子"))); await page.waitForTimeout(400);
    assert.equal(await on(), "锤子"); assert.equal(await onCode("control_repeat"), null, "her scripts are away");
    await hand.press(at(await pos("锤子"))); await page.waitForTimeout(300);
    assert.equal(await on(), "锤子"); assert.equal(await page.locator("dialog[open]").count(), 0);
    const [x, y] = await pos("莉莉娜"); await hand.drag(at([x, y]), at([x - 40, y])); await page.waitForTimeout(700);
    assert.equal(await on(), "莉莉娜", "dragging picks too"); assert.ok(await onCode("control_repeat"));
    await tap(page.locator("#big")); await page.waitForTimeout(300);
    const b = await page.locator("#stage").boundingBox(), [hx, hy] = await pos("锤子").catch(() => [0, 0]);
    await hand.press({ x: b.x + (hx / 480 + 0.5) * b.width, y: b.y + (0.5 - hy / 360) * b.height });
    await tap(page.locator("#big")); await page.waitForTimeout(300);
    assert.equal(await on(), "莉莉娜", "not while playing");
    await page.waitForTimeout(600); assert.deepEqual((await saved()).sprites[0].scripts, scripts);
    await u.stageView("editor");
    if (!touch) { // a number still being typed when a sprite is touched is kept
      const f = await page.locator(".blocklySvg > .blocklyWorkspace .control_repeat > .la_number").first().boundingBox();
      await hand.press({ x: f.x + f.width / 2, y: f.y + f.height / 2 }); await page.keyboard.press("Control+A"); await page.keyboard.type("7");
      await hand.press(at(await pos("锤子"))); await page.waitForTimeout(900);
      assert.equal(await on(), "锤子"); assert.equal(String((await saved()).sprites[0].scripts.blocks[0].inputs.TIMES.shadow.fields.NUM), "7");
    }
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- the stage as the place where things are put, and as the game: whose the pointer is, and looking about ----
  both("stage", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), how = touch ? "touch" : "mouse";
    const { page, tap, hand, saved, pos, stageView } = u;
    const box = () => page.locator("#stage").boundingBox();
    const at = async (x, y) => { const r = await box(); return { x: r.x + (x / 480 + 0.5) * r.width, y: r.y + (0.5 - y / 360) * r.height }; };
    const on = () => page.locator(".card.on span").first().textContent();
    const camera = async () => (await saved()).sprites.find((s) => s.kind === "scene").camera;
    const view = () => page.locator('#tabs [aria-pressed="true"]').getAttribute("data-value");
    const near = (a, b, by, what) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) <= by), `${what}: ${a}, not ${b}`);
    const load = async (change) => { await page.waitForTimeout(650); const p = await saved(); change(p); await u.openText(JSON.stringify(p)); if (await page.locator("dialog[open]").count()) { await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700); } };
    const colour = async (x, y) => { const p = await at(x, y), r = await box(); return page.evaluate(([fx, fy]) => { const c = document.querySelector("#stage"), g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d"); g.drawImage(c, -Math.round(fx * c.width), -Math.round(fy * c.height)); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }, [(p.x - r.x) / r.width, (p.y - r.y) / r.height]); };
    const SKY = [0xe6, 0xf3, 0xfb];
    await u.take("动作", "motion_move", { x: 420, y: 200 });

    // the hammer moves up 50 when it is clicked, and 7 to the right while the pointer is down
    const number = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    await load((p) => {
      p.sprites[1].scripts.blocks = [
        { type: "event_click", x: 40, y: 40, next: { block: { type: "motion_changey", inputs: { DY: number(50) } } } },
        { type: "event_onstage", x: 40, y: 200, next: { block: { type: "control_forever", fields: { PACE: "frame" }, inputs: { DO: { block: { type: "control_if", inputs: { COND: { block: { type: "sensing_mousedown" } }, DO: { block: { type: "motion_setx", inputs: { X: number(150) } } } } } } } } } },
      ];
    });
    assert.equal(await view(), "editor"); assert.equal((await camera()).x, 0);
    await page.screenshot({ path: `tmp/stage-editor-${how}.png` });
    const start = await pos("锤子");
    await hand.press(await at(...start)); await page.waitForTimeout(400);
    assert.deepEqual(await pos("锤子"), start, "the project does not get that click"); assert.equal(await on(), "锤子");
    const over = await page.locator("#run > *:visible").evaluateAll((l) => l.map((e) => e.getBoundingClientRect().x));
    await tap(page.locator(".card", { hasText: "莉莉娜" })); await page.waitForTimeout(300);
    await tap(page.locator("#flag")); await page.waitForTimeout(300);
    assert.equal(await view(), "game", "the flag goes over to the game");
    assert.equal(await page.locator("#shapes").isDisabled(), true); assert.equal(await page.locator("#follow").count(), 0);
    await page.screenshot({ path: `tmp/stage-game-${how}.png` });
    // a corner of a cell of the fine grid: sky in the game
    assert.deepEqual(await colour(-180, 120), SKY);
    const s = await at(...start);
    await hand.drag(s, { x: s.x + 60, y: s.y + 30 }); await page.waitForTimeout(300);
    assert.deepEqual(await pos("锤子"), [150, start[1] + 50], "clicked, the pointer is down, and not dragged"); assert.equal(await on(), "莉莉娜", "nor picked");
    await stageView("editor");
    assert.deepEqual(await page.locator("#run > *:visible").evaluateAll((l) => l.map((e) => e.getBoundingClientRect().x)), over, "everything is where it was");
    assert.notDeepEqual(await colour(-180, 120), SKY, "the grid");
    await load((p) => { p.sprites[1].x = 200; });
    await tap(page.locator("#flag")); await stageView("editor");
    await hand.press(await at(-200, -150)); await page.waitForTimeout(300);
    assert.equal((await pos("锤子"))[0], 200, "still running, and it does not hear of the pointer here");
    assert.equal((await camera()).x, 0, "a tap on empty ground does not move the view");
    await tap(page.locator("#stop"));
    // the flag goes into the game, and stopping comes back, out of the enlarged stage as well; nobody is put back
    await tap(page.locator("#flag")); assert.equal(await view(), "game"); await tap(page.locator("#big")); await page.waitForTimeout(300); await tap(page.locator("#stop")); await page.waitForTimeout(300);
    assert.deepEqual([await view(), await page.locator("#cast").isVisible(), (await pos("锤子"))[0]], ["editor", true, 200]);
    // Only a click hat remains. Intent lasts between events.
    await load((p) => { p.sprites[1].x = 100; p.sprites[1].y = 0; p.sprites[1].scripts.blocks.splice(1); p.sprites.find((q) => q.kind === "scene").onStage = true; });
    await tap(page.locator(".card", { hasText: "莉莉娜" })); await tap(page.locator("#flag")); await page.waitForTimeout(300); assert.deepEqual(await colour(-180, 120), SKY);
    await hand.press(await at(100, 0)); await page.waitForTimeout(400); assert.deepEqual(await pos("锤子"), [100, 50], "clicked"); assert.equal(await on(), "莉莉娜", "and not picked");
    assert.equal(await view(), "game"); await stageView("editor");
    await hand.drag(await at(100, 50), await at(160, -30)); await page.waitForTimeout(400); near(await pos("锤子"), [160, -30], 2, "dragged, and not clicked"); assert.equal(await on(), "锤子");
    await page.screenshot({ path: `tmp/stage-placing-${how}.png` });
    await tap(page.locator("#big")); await page.waitForTimeout(300); await tap(page.locator("#big")); await page.waitForTimeout(300);
    assert.equal(await view(), "editor"); await tap(page.locator("#stop"));

    // her, thousands away: zoom out, find her, bring her home
    await load((p) => { for (const q of p.sprites) q.scripts.blocks = []; p.sprites[0].x = 2000; p.sprites[0].y = 1000; p.sprites[1].x = 100; p.sprites[1].y = 0; });
    const middle = await at(0, 0), cdp = await u.context.newCDPSession(page), times = () => page.locator("#zoom-now").textContent(), zoom = 1 / 4;
    if (!touch) { await page.mouse.move(middle.x, middle.y); await page.mouse.wheel(0, 400); await page.waitForTimeout(200); assert.equal(await times(), "100%", "the wheel does not zoom"); }
    assert.equal(await times(), "100%");
    const said = [];
    for (const way of ["in", "out", "out", "out"]) { await tap(page.locator(`#zoom-${way}`)); await page.waitForTimeout(80); said.push(await times()); }
    assert.deepEqual(said, ["200%", "100%", "50%", "25%"]);
    // she is off the stage still: a hand on empty ground brings her in
    const w = (x, y, eye) => at((x - eye[0]) * zoom, (y - eye[1]) * zoom);
    const here = await at(200, 120), there = await at(-200, -80);
    await hand.drag(here, there); await page.waitForTimeout(400);
    let eye = [400 / zoom, 200 / zoom];
    if (!touch) { // the pointer says where it is; the middle button moves the view too, whatever it is on
      const said = async (p) => { await page.mouse.move(p.x, p.y); await page.waitForTimeout(100); return (await page.locator("#where").textContent()).match(/-?\d+/g).map(Number); };
      near(await said(await at(0, 0)), eye, 12, "what the middle is after a drag");
      const her = await w(2000, 1000, eye); near(await said(her), [2000, 1000], 12, "where she is");
      await page.mouse.down({ button: "middle" }); await page.mouse.move(her.x + 40, her.y + 20, { steps: 5 }); await page.mouse.up({ button: "middle" }); await page.waitForTimeout(100);
      near(await said({ x: her.x + 40, y: her.y + 20 }), [2000, 1000], 12, "the middle button took the world along"); assert.deepEqual(await pos("莉莉娜"), [2000, 1000]);
      await page.mouse.down({ button: "middle" }); await page.mouse.move(her.x, her.y, { steps: 5 }); await page.mouse.up({ button: "middle" });
      await page.mouse.move(5, 5); await page.waitForTimeout(100); assert.equal(await page.locator("#where").textContent(), "");
    }
    await page.screenshot({ path: `tmp/stage-far-${how}.png` });
    await tap(page.locator(".card", { hasText: "锤子" })); await page.waitForTimeout(300);
    await hand.drag(await w(2000, 1000, eye), await w(900, 500, eye)); await page.waitForTimeout(500);
    near(await pos("莉莉娜"), [900, 500], 30, "dragged in the world, not in pixels"); assert.equal(await on(), "莉莉娜");
    await hand.drag(await at(-200, -120), await at(180, 80)); await page.waitForTimeout(400); eye = [eye[0] - 380 / zoom, eye[1] - 200 / zoom];
    await hand.drag(await w(...await pos("莉莉娜"), eye), await w(-120, 60, eye)); await page.waitForTimeout(500);
    near(await pos("莉莉娜"), [-120, 60], 30, "home");
    const home = await pos("莉莉娜"), c = await camera(); near([c.x, c.y], eye, 12, "dragged the project camera"); assert.equal(c.zoom, 25);
    if (touch) { // a second finger on the way: she stays where the first one had her, and is not picked
      const p = await w(...home, eye), send = (type, l) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: l.map((q, id) => ({ ...q, id })) });
      await tap(page.locator(".card", { hasText: "锤子" }));
      await send("touchStart", [p]); await send("touchStart", [p, { x: p.x, y: p.y + 60 }]); await send("touchMove", [p, { x: p.x, y: p.y + 90 }]); await send("touchEnd", []); await page.waitForTimeout(400);
      assert.deepEqual(await pos("莉莉娜"), home); assert.equal(await on(), "锤子"); assert.equal(await times(), "25%", "two fingers move, they do not zoom");
      await tap(page.locator(".card", { hasText: "锤子" })); // after two fingers that were sent like this Chromium makes no click of the next tap
    }
    await page.waitForTimeout(600);
    const framed = await camera();
    if (touch) assert.notEqual(framed.y, c.y, "the two fingers moved the camera");
    await stageView("game"); assert.deepEqual(await colour(-180, 120), SKY); await stageView("editor");
    assert.deepEqual(await camera(), framed);
    await load((p) => Object.assign(p.sprites.find((s) => s.kind === "scene").camera, { x: 0, y: 0, zoom: 100 }));
    const from = await at(...home); await hand.drag(from, await at(home[0] + 50, home[1])); await page.waitForTimeout(500);
    assert.equal(await times(), "100%"); near(await pos("莉莉娜"), [home[0] + 50, home[1]], 2, "one unit is one unit of the game again");
    // it goes on following
    await load((p) => { p.sprites[0].x = 0; p.sprites[0].y = 0; p.sprites[0].scripts.blocks = [{ type: "camera_goto", id: "go", x: 40, y: 60, inputs: { X: number(700), Y: number(0) } }]; });
    await hand.twice(await u.onCode("camera_goto")); await page.waitForTimeout(700);
    assert.equal(await view(), "editor", "blocks run by hand do not change the view"); assert.equal((await camera()).x, 700);
    const [hx, hy] = await pos("锤子"); await hand.drag(await at(-200, 0), await at(-150, 0)); // empty ground moves the same camera
    assert.deepEqual(await pos("锤子"), [hx, hy]); await page.waitForTimeout(650); near([(await camera()).x], [650], 2, "hand after script");
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- text with holes, and the mathematics out of the palette, once with a finger and once with a mouse ----
  both("notes", async (touch) => {
    const { page, tap, take, saved, errors, hand } = await open({ width: 1180, height: 820 }, touch);
    const ws = ".blocklySvg > .blocklyWorkspace > .blocklyBlockCanvas";
    await take("调试", "debug_note", { x: 420, y: 230 });
    const note = page.locator(`${ws} .debug_note`).first();
    const label = note.locator("div.la-note-label"), field = note.locator("textarea.la-note-label");
    await tap(label);
    await field.fill("一二三四五六七八九十".repeat(42)); await page.waitForTimeout(150);
    assert.ok(await field.evaluate(q => q.scrollHeight > q.clientHeight && q.clientHeight > 100));
    await field.fill("第一行 {"); await field.press("Enter"); await page.keyboard.type("第二行");
    if (!touch) {
      let downloads = 0;
      page.on("download", () => downloads++);
      await page.evaluate(() => {
        window.seenS = 0;
        document.addEventListener("keydown", e => { if (e.key === "s") window.seenS++; });
      });
      const got = page.waitForEvent("download");
      await page.keyboard.down("Control"); await page.keyboard.down("s"); await page.keyboard.down("s");
      await page.keyboard.up("s"); await page.keyboard.up("Control");
      const json = JSON.parse(await readFile(await (await got).path(), "utf8"));
      assert.equal(json.sprites[0].scripts.blocks.find(b => b.type === "debug_note").fields.TEXT, "第一行 {\n第二行");
      assert.equal(await page.evaluate(() => window.seenS), 0);
      await page.keyboard.press("s");
      assert.equal(await page.evaluate(() => window.seenS), 1);
      assert.equal(downloads, 1);
    }
    else await field.blur();
    await page.waitForTimeout(700);
    assert.equal(await note.locator(".la-binding").count(), 1);
    assert.equal(await label.textContent(), "第一行 {\n第二行");
    const notes = () => saved().then(p => p.sprites[0].scripts.blocks.filter(b => b.type === "debug_note"));
    assert.equal((await notes())[0].fields.TEXT, "第一行 {\n第二行");
    await tap(label); await field.fill("取消"); await page.keyboard.press("Escape");
    assert.equal((await notes())[0].fields.TEXT, "第一行 {\n第二行");
    const grip = await note.locator(".la-note-grip").boundingBox();
    const point = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };
    await hand.drag(point, { x: point.x + 54, y: point.y + 65 });
    await page.waitForTimeout(700);
    const size = (await notes())[0].extraState;
    assert.ok(size.width > 280 && size.height > 80, JSON.stringify(size));
    await tap(page.locator("#undo")); await page.waitForTimeout(700);
    assert.equal((await notes())[0].extraState.width, 280);
    await tap(page.locator("#redo")); await page.waitForTimeout(700);
    await take("对话", "looks_say", { x: 400, y: 470 });
    const plain = page.locator(`${ws} .looks_say .la_text`).first();
    await tap(plain.locator("text").first());
    await page.locator("dialog.source textarea").fill("周五 {原样}\n周六");
    await tap(page.locator("dialog.source .btn.main")); await page.waitForTimeout(700);
    assert.equal(await plain.locator(".la-literal").count(), 2);
    await page.reload(); await page.waitForSelector("#app:not([inert])");
    await label.waitFor();
    assert.deepEqual((await notes())[0].extraState, size);
    assert.equal(await label.textContent(), "第一行 {\n第二行");
    const says = (await saved()).sprites[0].scripts.blocks.find(b => b.type === "looks_say");
    assert.equal(says.inputs.TEXT.shadow.fields.TEXT, "周五 {原样}\n周六");
    assert.deepEqual(errors, []);
  });
  both("text", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch);
    const { page, tap, take, onCode, hand, saved } = u;
    const WS = ".blocklySvg > .blocklyWorkspace", face = (type) => page.locator(`${WS} .${type} > .blocklyField, ${WS} .${type} > g.blocklyEditableField`).first();
    const say = async (type) => { const g = await onCode(type); await hand.twice({ x: g.x - 2, y: g.y }); const t = await page.locator(".answer").textContent(); await page.waitForTimeout(50); return t; };
    const write = async (type, text) => { await tap(face(type)); await page.waitForSelector("dialog textarea"); await page.locator("dialog textarea").fill(text); };
    const ok = async () => { await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(400); };
    const slots = async (i = 0) => Object.fromEntries(Object.entries((await saved()).sprites[0].scripts.blocks[i].inputs).map(([k, v]) => [k, v.block?.type ?? Object.values(v.shadow.fields)[0]]));

    await take("文字", "op_format", { x: 420, y: 200 });
    assert.equal(await say("op_format"), "你好，莉莉娜！");
    await write("op_format", "{名字");
    const input = page.locator("dialog.source textarea");
    const size = () => input.evaluate((e) => [e.clientWidth, e.clientHeight, e.scrollHeight]);
    const [wide, small] = await size();
    await input.fill("地球朝东转".repeat(24));
    const [, taller] = await size();
    assert.ok(taller > small);
    await input.fill("地球朝东转\n".repeat(60));
    const [, high, long] = await size();
    assert.ok(high > taller && long > high);
    await input.fill("{名字");
    assert.equal((await size())[1], small);
    const area = await input.boundingBox();
    await hand.drag({x: area.x + area.width - 6, y: area.y + area.height - 6}, {x: area.x + area.width - 65, y: area.y + area.height + 28});
    assert.ok((await size())[0] < wide && (await size())[1] > small);
    assert.equal(await page.locator("dialog .btn.main").isDisabled(), true); assert.match(await page.locator("dialog .note.wrong").textContent(), /没有配上/);
    await page.screenshot({ path: `tmp/template-sheet-${touch ? "touch" : "mouse"}.png` });
    await page.locator("dialog textarea").fill("{}：{名字}"); await ok(); await page.waitForTimeout(500);
    assert.deepEqual(await slots(), { "SLOT_#1": "", SLOT_名字: "莉莉娜" }, "each name keeps what was typed for it");
    assert.equal(await say("op_format"), "：莉莉娜");

    // Enter starts a new line; Ctrl+Enter is the button
    await write("op_format", ""); await page.keyboard.type("现有"); await page.keyboard.press("Enter"); await page.keyboard.type("枚");
    if (touch) await ok(); else { await page.keyboard.press("Control+Enter"); await page.waitForTimeout(400); }
    await page.waitForTimeout(500);
    const text = async (i = 0) => (await saved()).sprites[0].scripts.blocks[i].fields.TEMPLATE;
    assert.equal(await text(), "现有\n枚"); assert.equal(await say("op_format"), "现有\n枚");

    // a variable let go over the text goes into it there, with the variable in its slot; one step of undo
    {
      const q = await saved();
      q.variables = [{ id: "v", name: "金币", value: 7, shown: true, spriteId: null }, { id: "w", name: "a.b", value: 8, shown: true, spriteId: null }];
      const get = (id, v, y) => ({ type: "data_get", id, x: 60, y, fields: { VAR: { id: v } } });
      q.sprites[0].scripts.blocks = [{ ...q.sprites[0].scripts.blocks[0], x: 60, y: 60 }, get("g1", "v", 220), get("g2", "v", 290), get("g3", "w", 360), { ...imports(160, "v", "w"), x: 400 }];
      await u.openText(JSON.stringify(q)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(600);
      const box = async (id) => page.locator(`${WS} [data-id="${id}"] > .blocklyPath`).first().boundingBox();
      const hold = async (id) => { const r = await box(id); return { x: r.x + 5, y: r.y + r.height / 2 }; };
      const f = async () => face("op_format").locator("> .blocklyFieldRect").boundingBox();
      const drop = async (id, x, y) => { const r = await f(); await hand.drag(await hold(id), { x: r.x + r.width * x, y: r.y + r.height * y }); await page.waitForTimeout(800); };
      const first = q.sprites[0].scripts.blocks.length;
      await drop("g1", 0.98, 0.2);
      assert.equal(await text(), "现有{金币}\n枚"); assert.deepEqual(await slots(), { SLOT_金币: "data_get" });
      assert.equal((await saved()).sprites[0].scripts.blocks.length, first - 1); assert.equal(await say("op_format"), "现有7\n枚");
      assert.equal(await page.locator(`${WS} .la-caret, ${WS} .la-over-text`).count(), 0);
      await tap(page.locator("#undo")); await page.waitForTimeout(900);
      assert.equal(await text(), "现有\n枚"); assert.equal((await saved()).sprites[0].scripts.blocks.length, first);
      await tap(page.locator("#redo")); await page.waitForTimeout(900);
      assert.equal(await text(), "现有{金币}\n枚"); assert.deepEqual(await slots(), { SLOT_金币: "data_get" });
      await drop("g2", 0.02, 0.8); // the same variable: the same slot
      assert.equal(await text(), "现有{金币}\n{金币}枚"); assert.deepEqual(await slots(), { SLOT_金币: "data_get" });
      if (!touch) { // on the way: the bar, and nothing in the slots
        const from = await hold("g3"), r = await f();
        await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(r.x + 3, r.y + r.height * 0.2, { steps: 3 });
        assert.equal(await page.locator(`${WS} .la-caret`).count(), 1); await page.screenshot({ path: "tmp/template-drop.png" });
        await page.mouse.move(r.x + 60, r.y + r.height + 150, { steps: 3 }); assert.equal(await page.locator(`${WS} .la-caret`).count(), 0);
        await page.mouse.up(); await page.waitForTimeout(700);
      }
      await drop("g3", 0.98, 0.8);
      assert.equal(await text(), "现有{金币}\n{金币}枚{a_b}"); assert.equal(await say("op_format"), "现有7\n7枚8");
      await page.screenshot({ path: `tmp/template-lines-${touch ? "touch" : "mouse"}.png` });
      // it stands in the text and not in a slot next to it; out of one hole it is gone from both; onto one hole it is in both
      const full = page.locator(`${WS} rect.la-hole-full`), mid = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
      assert.equal(await full.count(), 3); assert.equal(await page.locator(`${WS} [data-id="g2"]`).isVisible(), false);
      const r = await f(), away = { x: r.x + 60, y: r.y + r.height + 200 };
      await hand.drag(await mid(full.nth(1)), away); await page.waitForTimeout(800);
      assert.equal(await text(), "现有{金币}\n{金币}枚{a_b}"); assert.deepEqual(await slots(), { SLOT_金币: "", SLOT_a_b: "data_get" });
      assert.equal(await full.count(), 1); assert.equal(await page.locator(`${WS} [data-id="g2"]`).isVisible(), true);
      await page.screenshot({ path: `tmp/template-taken-${touch ? "touch" : "mouse"}.png` });
      await hand.drag(await hold("g2"), await mid(page.locator(`${WS} rect.la-hole:not(.la-hole-full)`).first())); await page.waitForTimeout(800);
      assert.deepEqual(await slots(), { SLOT_金币: "data_get", SLOT_a_b: "data_get" }); assert.equal(await full.count(), 3);
      await tap(page.locator("#undo")); await page.waitForTimeout(900);
      assert.equal(await full.count(), 1); assert.equal(await page.locator(`${WS} [data-id="g2"]`).isVisible(), true);
      await tap(page.locator("#redo")); await page.waitForTimeout(900);
      assert.equal(await full.count(), 3); assert.equal(await say("op_format"), "现有7\n7枚8");
      // from one place in the text to another
      { const q = await f(); await hand.drag(await mid(full.nth(2)), { x: q.x + 3, y: q.y + q.height * 0.2 }); await page.waitForTimeout(800); }
      assert.equal(await text(), "{a_b}现有{金币}\n{金币}枚"); assert.deepEqual(await slots(), { SLOT_a_b: "data_get", SLOT_金币: "data_get" }); assert.equal(await full.count(), 3);
      if (!touch) { // straight off the board
        const g = await mid(page.locator(`${WS} .data_importboard > .la-cell`).first()), r = await f();
        await hand.drag(g, { x: r.x + 3, y: r.y + r.height * 0.2 }); await page.waitForTimeout(800);
        assert.match(await text(), /^\{(金币|a_b)\}\{a_b\}现有/);
      }
    }

    // a block in a socket that goes away is put next to it; undo puts it back, redo takes it out again
    const p = await saved();
    p.variables = [{ id: "v", name: "金币", value: "abc", shown: true, spriteId: null }];
    p.sprites[0].scripts.blocks = [{ type: "op_format", id: "f", x: 60, y: 60, fields: { TEMPLATE: "{A:.0f}{B}" }, inputs: { SLOT_A: { shadow: { type: "la_text", fields: { TEXT: "" } }, block: { type: "data_get", id: "g", fields: { VAR: { id: "v" } } } }, SLOT_B: { shadow: { type: "la_text", fields: { TEXT: "5" } } } } }, imports(300, "v")];
    await u.openText(JSON.stringify(p));
    await page.locator("dialog .btn.danger").click(); // there were blocks
    await page.waitForTimeout(500);
    await write("op_format", "{C}"); await ok(); await page.waitForTimeout(700);
    assert.equal((await saved()).sprites[0].scripts.blocks.length, 3); assert.deepEqual(await slots(), { SLOT_C: "" });
    await page.screenshot({ path: `tmp/template-out-${touch ? "touch" : "mouse"}.png` });
    await tap(page.locator("#undo")); await page.waitForTimeout(900);
    assert.equal((await saved()).sprites[0].scripts.blocks.length, 2); assert.deepEqual(await slots(), { SLOT_A: "data_get", SLOT_B: "5" });
    await tap(page.locator("#redo")); await page.waitForTimeout(900);
    assert.equal((await saved()).sprites[0].scripts.blocks.length, 3); assert.deepEqual(await slots(), { SLOT_C: "" });
    await tap(page.locator("#undo")); await page.waitForTimeout(900);

    // words where a number should be: 0, and a notice that finds the block
    assert.equal(await say("op_format"), "05");
    const says = page.locator(".say, #bar-warn"), who = () => says.evaluateAll((all) => all.map((e) => e.id));
    assert.deepEqual(await who(), ["say-block"]); assert.match(await says.textContent(), /^A 接到的是文字“abc”/);
    assert.equal(await page.locator(`${WS} .op_format.la-warned`).count(), 1);
    await page.screenshot({ path: `tmp/says-block-${touch ? "touch" : "mouse"}.png` });
    // where the block cannot be seen the director says whose it is, and where she cannot be seen it is a bar
    const names = /^「莉莉娜」的积木「.+」：A 接到的是文字“abc”/;
    await tap(page.locator("#cast .card[data-id]").nth(1)); await page.waitForTimeout(300);
    assert.deepEqual(await who(), ["say-director"]); assert.match(await says.textContent(), names);
    await page.screenshot({ path: `tmp/says-director-${touch ? "touch" : "mouse"}.png` });
    await tap(page.locator("#big")); await page.waitForTimeout(300);
    assert.deepEqual(await who(), ["bar-warn"]); assert.match(await says.textContent(), names); assert.equal(await says.locator("img").count(), 0);
    await tap(says.locator(".btn").first()); await page.waitForTimeout(500); // shows the block, which says it itself then
    assert.deepEqual(await who(), ["say-block"]);
    await tap(says.locator(".btn")); assert.deepEqual(await who(), []);
    await tap(page.locator("#big")); await page.waitForTimeout(300); assert.deepEqual(await who(), [], "answered once is enough"); await tap(page.locator("#big")); await page.waitForTimeout(300);

    // the same block after a reload, copied, and in another sprite
    const before = (await saved()).sprites[0].scripts;
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(500);
    assert.deepEqual((await saved()).sprites[0].scripts, before);
    if (!touch) {
      await hand.press(await onCode("op_format"));
      await page.keyboard.press("Control+c"); await page.keyboard.press("Control+v"); await page.waitForTimeout(900);
      assert.equal((await saved()).sprites[0].scripts.blocks.length, 3); assert.deepEqual(await slots(2), await slots(0));
      await page.locator(".card", { hasText: "锤子" }).click(); await page.waitForTimeout(300);
      await hand.press({ x: 600, y: 650 });
      await page.keyboard.press("Control+v"); await page.waitForTimeout(400); await page.locator("dialog .btn.main").click(); await page.waitForTimeout(900); // its variable is imported there
      assert.deepEqual(Object.keys((await saved()).sprites[1].scripts.blocks[0].inputs), ["SLOT_A", "SLOT_B"]);
    }

    // a file with a block that is not there is refused as a whole, and what is on screen stays
    const here = await saved(), odd = structuredClone(here); odd.sprites[0].scripts.blocks = [{ type: "op_formula", fields: { TEX: "A" } }];
    await u.openText(JSON.stringify(odd)); assert.match(await page.locator("dialog[open]").textContent(), /does not know: op_formula/);
    await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(700); assert.deepEqual(await saved(), here);

    // the mathematics: out of the palette, a function picked from its list, saved and opened again
    await u.menu("new"); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700);
    await take("运算", "op_power", { x: 420, y: 120 }); const at = await onCode("op_power"); // on its word: at both ends there is something to be changed
    await hand.twice({ x: at.left + 37, y: at.y }); assert.equal(await page.locator(".answer").textContent(), "9"); await page.waitForTimeout(50);
    await take("运算", "op_fn3", { x: 420, y: 200 }); assert.equal(await say("op_fn3"), "100");
    await take("运算", "op_choose", { x: 420, y: 280 }); assert.equal(await say("op_choose"), "0");
    await take("函数", "op_fn1", { x: 420, y: 360 }, 8); // sin in radians, after the three degree functions
    await tap(page.locator(`${WS} .op_fn1 .blocklyDropdownField:not(.la-swap), ${WS} .op_fn1 .blocklyDropdownField:not(.la-swap) .blocklyDropdownText`).first()); await page.waitForTimeout(400);
    await page.screenshot({ path: `tmp/math-${touch ? "touch" : "mouse"}.png` });
    await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: /^cos$/ })); await page.waitForTimeout(900);
    assert.equal(await say("op_fn1"), "1");
    const kept = (await saved()).sprites[0].scripts; assert.deepEqual(kept.blocks.find((q) => q.type === "op_fn1").fields, { FN: "cos" });
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(700);
    assert.deepEqual((await saved()).sprites[0].scripts, kept);

    // nested, every kind of mathematics, and it is there after loading
    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), x = () => ({ block: { type: "data_get", fields: { VAR: { id: "vx" } } } }), of = (type, inputs, FN) => ({ block: { type, ...(FN ? { fields: { FN } } : {}), inputs } });
    const q = await saved();
    q.variables = [{ id: "vx", name: "x", value: 2, shown: false, spriteId: null }];
    q.sprites[0].scripts.blocks = [
      of("op_choose", { COND: of("op_le", { A: x(), B: num(0) }), A: of("op_negate", { A: of("op_sqrt", { A: of("op_abs", { A: x() }) }) }), B: of("op_choose", { COND: of("op_ge", { A: x(), B: num(9) }), A: of("op_root", { A: x(), B: num(3) }), B: of("op_power", { A: of("op_add", { A: x(), B: num(1) }), B: num(2) }) }) }),
      of("op_fn3", { A: of("op_floor", { A: of("op_divide", { A: x(), B: num(3) }) }), B: num(0), C: of("op_fn2", { A: x(), B: num(9) }, "max") }, "clamp"),
      of("op_ne", { A: of("op_fn1", { A: of("op_degrees", { A: x() }) }, "sin"), B: of("op_log", { A: of("op_constant", {}, "e"), B: of("op_multiply", { A: of("op_ceil", { A: of("op_divide", { A: x(), B: num(7) }) }), B: of("op_constant", {}, "pi") }) }) }),
    ].map((c, i) => ({ ...c.block, x: 40, y: 40 + 130 * i }));
    q.sprites[0].scripts.blocks.push(imports(440, "vx"));
    await u.openText(JSON.stringify(q)); await page.locator("dialog .btn.danger").click();
    await page.waitForTimeout(1200);
    assert.equal((await saved()).sprites[0].scripts.blocks.length, 4);
    await page.screenshot({ path: `tmp/math-all-${touch ? "touch" : "mouse"}.png` });

    assert.deepEqual(u.errors, []);
    await u.context.close();
  });
  // ---- collision shapes, with a finger and with a mouse ----
  both("collision", async (touch) => {
    const u = await open(touch ? { width: 1133, height: 744 } : { width: 1440, height: 860 }, touch), kind = touch ? "touch" : "mouse";
    const { page, tap, hand, saved } = u;
    const costume = async (i = 0) => { await page.waitForTimeout(650); return (await saved()).costumes[i]; };
    const extent = (s) => { const xs = s.points.map((q) => q.x), ys = s.points.map((q) => q.y); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const top = () => page.locator("dialog").last();
    const grain = () => page.evaluate(() => document.querySelector(".collision-view").getScreenCTM().a);
    await u.edit("莉莉娜");
    await page.waitForTimeout(150);
    await page.screenshot({ path: `tmp/collision-costumes-${kind}.png` });
    await tap(page.locator("#page .costume .btn", { hasText: "碰撞框" }).first());
    assert.match(await page.locator(".collision-add p").textContent(), /照画来判/);
    await tap(page.locator(".collision-add button"));
    const first = extent((await costume()).shapes[0]);
    assert.ok(first[0] >= 0 && first[2] <= 16 && first[3] <= 16, `tight around her: ${first}`);
    // the top left corner down, the opposite one stays; the pixels are what it stops at
    const k = await grain(), corner = await middle(page.locator('.grip[data-corner="0"]'));
    await hand.drag(corner, { x: corner.x + 2.2 * k, y: corner.y + 9.1 * k });
    assert.deepEqual(extent((await costume()).shapes[0]), [first[0] + 2, first[1] + 9, first[2], first[3]]);
    const whole = await middle(page.locator(".collision-view polygon.on"));
    await hand.drag(whole, { x: whole.x - 1.1 * k, y: whole.y });
    assert.deepEqual(extent((await costume()).shapes[0]), [first[0] + 1, first[1] + 9, first[2] - 1, first[3]]);
    // a category of one's own, then a second shape in it from the list
    await page.locator(".collision-row select").first().selectOption({ label: "新类别…" });
    await page.locator("dialog.ask .field").fill("脚");
    await tap(page.locator("dialog.ask .btn.main"));
    await page.locator(".collision-add select").selectOption({ label: "普通" });
    let c = await costume(), p = await saved();
    assert.deepEqual(p.collisionCategories.map((q) => q.name), ["普通", "脚"]);
    assert.deepEqual(c.shapes.map((q) => p.collisionCategories.find((r) => r.id === q.category).name), ["脚", "普通"]);
    await page.screenshot({ path: `tmp/collision-sheet-${kind}.png` });
    await page.locator(".collision-row .btn.danger").nth(1).scrollIntoViewIfNeeded();
    await tap(page.locator(".collision-row .btn.danger").nth(1));
    assert.equal((await costume()).shapes.length, 1);
    await page.locator(".collision .btn", { hasText: "这个角色的造型都用这些框" }).scrollIntoViewIfNeeded();
    await tap(page.locator(".collision .btn", { hasText: "这个角色的造型都用这些框" }));
    c = await costume();
    p = await saved();
    for (const i of [1, 2, 3]) assert.deepEqual(p.costumes[i].shapes, c.shapes);
    assert.deepEqual(p.costumes[4].shapes, []);
    await tap(top().locator(".sheet-row .btn.main"));
    await tap(page.locator('#page .costume [title="左右翻过来"]').first());
    const [x0, , x1] = extent(c.shapes[0]), [m0, , m1] = extent((await costume()).shapes[0]);
    assert.deepEqual([m0, m1], [16 - x1, 16 - x0]);
    assert.equal(await page.locator("dialog[open]").count(), 0);
    // the list of categories is the director's: there it is added to, renamed, and what is in use stays
    await tap(page.locator(".director").first());
    assert.match(await page.locator("#whose").textContent(), /导演/); assert.equal(await page.locator("#pages [aria-selected=true]").textContent(), "作品");
    const rows = () => page.locator("#page").locator(".collision-row > span:not(.dot)").allTextContents();
    assert.deepEqual(await rows(), ["普通", "脚"]);
    await tap(page.locator("#page").locator(".collision-row .btn.danger").last());
    assert.match(await page.locator("#toast").textContent(), /造型「站」还在用碰撞类别「脚」/);
    await tap(page.locator("#page").locator(".btn", { hasText: "新类别…" }));
    await page.locator("dialog.ask .field").fill("墙"); await tap(page.locator("dialog.ask .btn.main"));
    await tap(page.locator("#page").locator('.collision-row [title="改名"]').last());
    await page.locator("dialog.ask .field").fill("地"); await tap(page.locator("dialog.ask .btn.main"));
    assert.deepEqual(await rows(), ["普通", "脚", "地"]);
    await page.screenshot({ path: `tmp/collision-director-${kind}.png` });
    await tap(page.locator("#page").locator(".collision-row .btn.danger").last());
    assert.deepEqual(await rows(), ["普通", "脚"]);
    await u.edit("莉莉娜"); await u.turn("scripts");
    // shown on the stage; her feet are what can be dragged now, her head is not
    await u.sight(() => tap(page.locator("#shapes")));
    await page.waitForTimeout(150);
    await page.screenshot({ path: `tmp/collision-stage-${kind}.png` });
    const r = await page.locator("#stage").boundingBox(), spot = (x, y) => ({ x: r.x + r.width * (0.5 + x / 480), y: r.y + r.height * (0.5 - y / 360) });
    await hand.drag(spot(-80, 12), spot(-20, 12));
    assert.deepEqual(await u.pos("莉莉娜"), [-80, 0]);
    await tap(page.locator("#undo")); await page.waitForTimeout(200); // that moved the camera
    await hand.drag(spot(-80, -18), spot(-20, -18));
    assert.equal((await u.pos("莉莉娜"))[0], -20);
    // the palette: the menu defaults to a sprite and keeps the edge when chosen
    const palette = () => page.locator(".blocklyFlyout").textContent().then((t) => t.replace(/\s/g, ""));
    await u.category("侦测");
    assert.match(await palette(), /我的任意碰到莉莉娜的任意/);
    await page.screenshot({ path: `tmp/collision-palette-${kind}.png` });
    assert.doesNotMatch(await palette(), /边缘/);
    const q = await saved(), id = q.collisionCategories[1].id;
    q.sprites[0].scripts.blocks = [
      { type: "sensing_touching", x: 40, y: 120, fields: { TARGET: "_edge_" } },
      { type: "sensing_touchingcategory", x: 40, y: 200, fields: { MINE: id, TARGET: q.sprites[1].id, THEIRS: "any" } },
    ];
    await u.openText(JSON.stringify(q));
    if (await page.locator("dialog[open]").count()) await tap(page.locator("dialog .btn.danger"));
    await page.waitForTimeout(700);
    const code = (await page.locator(".blocklySvg > .blocklyWorkspace").textContent()).replace(/\s/g, "");
    assert.match(code, /碰到镜头边缘/);
    assert.match(code, /我的脚碰到锤子的任意/);
    await u.take("动作", "motion_move", { x: 700, y: 420 }); // makes it write the scripts again
    await page.waitForTimeout(700);
    const kept = (await saved()).sprites[0].scripts.blocks;
    assert.equal(kept.find((b) => b.type === "sensing_touching").fields.TARGET, "_edge_");
    assert.equal(kept.find((b) => b.type === "sensing_touchingcategory").fields.MINE, id);
    // a ray is drawn where hitboxes are shown, and nowhere else
    const w = await saved(), num = (v) => ({ shadow: { type: "la_number", fields: { NUM: v } } }), look = (name, DIRECTION, LENGTH, more = {}) => ({ type: "sensing_raycast", extraState: { outs: Object.fromEntries(["hit", "distance", "x", "y", "actor"].map((q) => [q, `${name}${q}`])) }, inputs: { DIRECTION: num(DIRECTION), LENGTH: num(LENGTH) }, fields: { TARGET: "any", THEIRS: "any" }, ...more });
    w.sprites[0].x = -150; w.sprites[0].y = 0; w.sprites[1].x = 60; w.sprites[1].y = 0; w.sprites[1].onStage = true;
    w.sprites[0].scripts.blocks = [{ type: "event_onstage", x: 40, y: 40, next: { block: { type: "control_forever", fields: { PACE: "frame" }, inputs: { DO: { block: look("one", 90, 300, { next: { block: look("two", 30, 120) } }) } } } } }];
    await u.openText(JSON.stringify(w));
    if (await page.locator("dialog[open]").count()) await tap(page.locator("dialog .btn.danger"));
    await page.waitForTimeout(700);
    await tap(page.locator("#flag")); await u.stageView("editor");
    if (await page.locator("#shapes").getAttribute("aria-pressed") !== "true") await u.sight(() => tap(page.locator("#shapes")));
    await page.waitForTimeout(300);
    /** Pixels in the colour of a ray, in a picture of the stage. */
    const drawn = async (name) => { const shot = await page.locator("#stage").screenshot({ path: `tmp/${name}-${kind}.png` }); return page.evaluate(async (text) => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(text), (q) => q.charCodeAt(0))])), c = new OffscreenCanvas(i.width, i.height).getContext("2d"); c.drawImage(i, 0, 0); const { data } = c.getImageData(0, 0, i.width, i.height); let n = 0; for (let k = 0; k < data.length; k += 4) if (Math.abs(data[k] - 194) + Math.abs(data[k + 1] - 37) + Math.abs(data[k + 2] - 92) < 30) n++; return n; }, shot.toString("base64")); };
    assert.ok(await drawn("collision-ray") > 100);
    await u.sight(() => tap(page.locator("#shapes"))); await page.waitForTimeout(150);
    assert.ok(await drawn("collision-ray-off") < 20);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- custom blocks: made, parameters dragged off the definition, called, changed, undone, saved, copied ----
  // ---- a parameter taken by its name starts a new line of its block ----
  both("params", async (touch) => {
    const { page, hand, tap, look, saved, openText, errors } = await open({ width: 1133, height: 744 }, touch);
    const WS = ".blocklySvg > .blocklyWorkspace", how = touch ? "touch" : "mouse";
    let made = 0;
    const num = (v) => ({ shadow: { id: `n${made++}`, type: "la_number", fields: { NUM: v } } }), of = (id, type, inputs, more = {}) => ({ id, type, ...(inputs ? { inputs } : {}), ...more }), v = (block) => ({ block });
    const P = { param: "p1", name: "左右", kind: "value" }, Q = { param: "p2", name: "上下", kind: "value" };
    const load = async (...tops) => {
      const p = newProject(); p.sprites[0].scripts.blocks = tops;
      await openText(writeProject(p));
      if (await page.locator("dialog[open] .btn").count()) { await tap(page.locator("dialog[open] .btn", { hasText: "直接换掉" })); await page.waitForTimeout(500); }
    };
    const all = async () => { await page.waitForTimeout(900); return Object.fromEntries([...walkBlocks((await saved()).sprites[0].scripts.blocks)].map((b) => [b.id, b])); };
    const breaks = async (id) => (await all())[id].extraState?.breaks ?? [];
    const plate = async (id, i) => { const r = await page.locator(`${WS} [data-id="${id}"] > .la-name > .la-plate`).nth(i).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const box = (id) => page.locator(`${WS} [data-id="${id}"] > .blocklyPath`).first().boundingBox();
    const words = (id) => page.evaluate(([w, q]) => [...document.querySelectorAll(`${w} [data-id="${q}"] > g > text`)].map((t) => t.textContent), [WS, id]);
    const by = async (from, dx, dy) => hand.drag(from, { x: from.x + dx, y: from.y + dy });

    const right = (b) => ({ ...b, extraState: { ...b.extraState, sameLine: true } });
    const go = (id, more) => of(id, "motion_goto", { X: num(3), Y: num(4) }, more);
    await load({ ...go("g", { next: v(right(of("s", "looks_show", null, { next: v(of("t", "looks_hide")) }))) }), x: 40, y: 40 },
      { ...of("i", "control_if", { DO: v(right(go("in"))) }), x: 40, y: 260 },
      { ...of("one", "motion_changex", { DX: num(1) }), x: 40, y: 430 });
    assert.equal(await page.locator(`${WS} [data-id="one"] .la-plate`).count(), 0, "with one parameter there is nothing to take hold of");
    assert.equal(await page.locator(".blocklyFlyout .la-plate").count(), 0);
    const flat = await box("g"), start = await all();
    // down, and what stood to the right of it starts the next line; one step to undo
    await by(await plate("g", 1), -20, 30);
    let now = await all();
    assert.deepEqual([now.g.extraState, now.s.extraState, now.g.inputs.Y], [{ breaks: ["Y"] }, undefined, start.g.inputs.Y]);
    { const g = await box("g"), s = await box("s"); assert.ok(g.height > flat.height + 20 && g.width < flat.width && s.y > g.y + flat.height); }
    { // one under the other: the names, and the sockets
      const [x, y] = [await plate("g", 0), await plate("g", 1)], socket = await page.locator(`${WS} [data-id="g"] > .la_number > .blocklyPath`).evaluateAll((q) => q.map((p) => p.getBoundingClientRect().x));
      assert.ok(Math.abs(x.x - y.x) < 1.5 && Math.abs(socket[0] - socket[1]) < 1, JSON.stringify([x, y, socket]));
    }
    await tap(page.locator("#undo")); assert.deepEqual(await all(), start);
    { const g = await box("g"), s = await box("s"); assert.ok(Math.abs(g.height - flat.height) < 1 && Math.abs(s.y - g.y) < 1, "side by side again"); }
    await tap(page.locator("#redo")); assert.deepEqual(await breaks("g"), ["Y"]);
    // the first one too: then the block has a line for its own words
    await by(await plate("g", 0), -5, 30); assert.deepEqual((await breaks("g")).sort(), ["X", "Y"]);
    // and back up again
    await by(await plate("g", 0), 20, -28); assert.deepEqual(await breaks("g"), ["Y"]);
    await by(await plate("g", 1), 70, -28); assert.deepEqual(await breaks("g"), []);
    // far away from both places: nothing happened
    await by(await plate("g", 1), 500, 260); assert.deepEqual(await breaks("g"), []);
    // two quick taps on a name run the script, as anywhere on the block
    await hand.twice(await plate("g", 1)); await page.waitForTimeout(300);
    assert.deepEqual(await page.locator(".card", { hasText: "莉莉娜" }).locator("small").textContent().then((t) => t.match(/-?\d+/g).map(Number)), [3, 4]); assert.deepEqual(await breaks("g"), []);
    // to the right of a head there is one line: written on two, it goes under it
    const open1 = await box("i");
    await by(await plate("in", 1), -20, 30); now = await all();
    assert.deepEqual(now.in.extraState, { breaks: ["Y"] }); { const i = await box("i"), n = await box("in"); assert.ok(n.y > i.y + 20 && i.height > open1.height && n.x < i.x + 60); }
    if (!touch) { // Escape gives up; and it does not go to the right of anything
      const p = await plate("in", 1); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 60, p.y - 26, { steps: 6 }); await page.screenshot({ path: `tmp/params-held-${how}.png` });
      await page.keyboard.press("Escape"); await page.mouse.up(); assert.deepEqual(await breaks("in"), ["Y"]);
      const n = await box("in"), one = await box("one");
      await hand.drag({ x: n.x + 6, y: n.y + 14 }, { x: one.x + one.width + 10, y: one.y + 18 });
      now = await all(); assert.ok(!now.in.extraState.sameLine && !now.one.next, "it needs a line to itself");
    }

    // a value: each parameter of clamp says what it is
    await load({ ...of("w", "camera_goto", { X: v(of("c", "op_fn3", { A: v(of("x", "motion_x")), B: num(0), C: num(100) }, { fields: { FN: "clamp" } })), Y: num(0) }), x: 40, y: 40 });
    assert.deepEqual((await words("c")).filter((q) => q !== "clamp"), ["值", "最小", "最大"]);
    await by(await plate("c", 1), -60, 34); assert.deepEqual(await breaks("c"), ["B"]);
    await page.screenshot({ path: `tmp/params-${how}.png` });
    { const x = await box("x"); await hand.drag({ x: x.x + 8, y: x.y + x.height / 2 }, { x: 420, y: 600 }); } // by the value: it comes out
    now = await all(); assert.equal(now.c.inputs.A?.block, undefined); assert.deepEqual(now.c.extraState, { breaks: ["B"] });
    await tap(page.locator("#undo"));
    const menu = async (pick) => { await tap(page.locator(`${WS} [data-id="c"] > .la-menu, ${WS} [data-id="c"] > .blocklyDropdownField:not(.la-swap)`).first()); await page.waitForTimeout(300); await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: new RegExp(`^${pick}$`) })); await page.waitForTimeout(300); };
    await menu("max（三个数）"); assert.deepEqual((await words("c")).filter((q) => q !== "max"), [",", ","]);
    await menu("min（三个数）"); assert.deepEqual((await words("c")).filter((q) => q !== "min"), [",", ","]);
    await tap(page.locator("#undo")); await tap(page.locator("#undo")); await page.waitForTimeout(300);
    assert.deepEqual((await words("c")).filter((q) => q !== "clamp"), ["值", "最小", "最大"]);
    const kept = await all(), size = await box("w");
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(700);
    assert.deepEqual(await all(), kept); { const b = await box("w"); assert.ok(Math.abs(b.height - size.height) < 1 && Math.abs(b.width - size.width) < 1, "drawn the same from the file"); }

    // parameters of a custom block: put in another order on its page, and every call follows with what is in it
    await load({ ...of("early", "procedures_call", { ARG_p1: num(1), ARG_p2: num(2) }, { extraState: { procedure: "D", breaks: ["ARG_p2"] } }), x: 40, y: 330 },
      { ...of("d", "procedures_definition", null, { extraState: { id: "D", parts: [{ text: "跳" }, P, { text: "高" }, Q] } }), x: 40, y: 40 },
      { ...of("call", "procedures_call", { ARG_p1: num(1), ARG_p2: v(of("x", "motion_x")) }, { extraState: { procedure: "D" } }), x: 40, y: 200 });
    await by(await plate("call", 1), -40, 32); assert.deepEqual(await breaks("call"), ["ARG_p2"]); // 0 is the first parameter, between the name of the block and its socket
    const b0 = await all(), c = await box("call");
    if (touch) await hand.press({ x: c.x + 8, y: c.y + 14 }, 900); else await page.mouse.click(c.x + 8, c.y + 14, { button: "right" });
    await page.waitForTimeout(300); await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: "编辑这块积木" })); await page.waitForTimeout(400);
    const grips = page.locator("dialog.procedure .grip"), middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    { // the last one, in front of the first parameter
      const from = await middle(grips.nth(3)), to = await page.locator("dialog.procedure .chip").nth(1).boundingBox();
      if (!touch) { await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x + 12, to.y + 20, { steps: 8 }); await page.screenshot({ path: "tmp/params-order.png" }); await page.mouse.up(); }
      else await hand.drag(from, { x: to.x + 12, y: to.y + 20 });
    }
    assert.deepEqual(await page.locator("dialog.procedure .chip input:not(.usual)").evaluateAll((q) => q.map((i) => i.value)), ["跳", "上下", "左右", "高"]);
    await tap(page.locator("dialog .btn.main")); now = await all();
    assert.deepEqual(now.d.extraState.parts, [{ text: "跳" }, Q, P, { text: "高" }]); assert.deepEqual(now.call, b0.call, "the call itself is as it was");
    { const x = await box("x"), one = await page.locator(`${WS} [data-id="call"] > .la_text, ${WS} [data-id="call"] > .la_number`).first().boundingBox(); assert.ok(x.x < one.x, "its sockets changed places"); }
    await tap(page.locator("#undo")); assert.deepEqual(await all(), b0);
    if (!touch) { // found by typing, each function has its own words
      await page.mouse.move(700, 600); await page.keyboard.press("Tab"); await page.keyboard.type("lerp"); await page.waitForTimeout(300);
      assert.match(await page.locator(".finder").textContent(), /从.*到.*比例/); await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
    }
    assert.deepEqual(errors, []);
  });

  // GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 (ET)
  both("bound", async (touch) => {
    const { page, hand, tap, saved, openText, stageView, errors } = await open({ width: 1366, height: 1024 }, touch);
    const source = await readFile(new URL("../experiments/hand-over/heal.json", import.meta.url), "utf8");
    await openText(source);
    const replace = page.locator("dialog[open] .btn.danger");
    if (await replace.count()) await tap(replace);
    const blocks = async () => [...walkBlocks((await saved()).sprites[0].scripts.blocks)];
    const of = (id, part) => page.locator(`.blocklySvg > .blocklyWorkspace [data-id="${id}"] > ${part}`).first();
    const all = [...walkBlocks(JSON.parse(source).sprites[0].scripts.blocks)];
    const def = all.find((b) => b.extraState?.id === "heal"), slot = all.find((b) => b.type === "procedures_action");
    const board = all.find((b) => b.type === "data_board");
    const name = of(def.id, ".la-piece");
    await name.waitFor(); await page.waitForTimeout(700);
    const r = await name.boundingBox(), dest = await of(slot.id, ".blocklyPath").boundingBox();
    await hand.drag({ x: r.x + r.width / 2, y: r.y + r.height / 2 }, { x: dest.x + r.width / 2 + 6, y: dest.y + dest.height / 2 + 4 });
    await page.waitForTimeout(850);
    const wired = async () => (await blocks()).find((b) => b.type === "data_setcell" && b.inputs.CELL.block.fields.VAR.id === "next").inputs.VALUE.block;
    const action = await wired();
    assert.notEqual(action.id, slot.id);
    assert.deepEqual([action.type, action.extraState.procedure], ["procedures_action", "heal"]);
    const run = async () => {
      await tap(page.locator("#flag")); await page.waitForTimeout(1600); await stageView("editor");
      const stage = await page.locator("#stage").boundingBox();
      for (const [number, x] of [[7, -134], [8, 82]]) {
        await hand.press({ x: stage.x + (0.5 + x / 480) * stage.width, y: stage.y + (0.5 - 48 / 360) * stage.height });
        await page.waitForTimeout(350);
        const values = await page.locator(`.blocklySvg > .blocklyWorkspace [data-id="${board.id}"] > .la-value`).allTextContents();
        assert.deepEqual(values, [String(number), "10"]);
      }
      const vars = (await saved()).variables;
      assert.equal(vars.find((v) => v.id === "mine").value, 0);
      const held = vars.find((v) => v.id === "next").value;
      assert.equal(held.action, "heal"); assert.ok(held.receiver.lost);
      return held.receiver.lost;
    };
    const old = await run();
    await page.reload({ timeout: 30000 }); await page.waitForSelector("#app:not([inert])");
    assert.deepEqual(await wired(), action);
    assert.notEqual(await run(), old);
    assert.deepEqual(errors, []);
  });
  both("handover", async (touch) => { // a custom block taken off its definition by its name: into a socket it is handed over, into a stack it is called
    const u = await open({ width: 1366, height: 1024 }, touch), { page, hand, tap, pos, saved, openText } = u, how = touch ? "touch" : "mouse"; page.setDefaultTimeout(10000);
    const on = (css) => page.locator(`.blocklySvg > .blocklyWorkspace ${css}`), of = (id, css) => on(`[data-id="${id}"] > ${css}`), tops = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, own = async () => [...walkBlocks(await tops())], count = async (type) => (await own()).filter((b) => b.type === type).length;
    const mid = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, box = (id) => of(id, ".blocklyPath").first().boundingBox(), edge = async (id) => { const r = await box(id); return { x: r.x + 5, y: r.y + 14 }; };
    const menu = async (id, words) => { const g = await edge(id); if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" }); await page.waitForTimeout(300); await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: words })); await page.waitForTimeout(500); };
    await openText(await readFile(new URL("../experiments/hand-over/later.json", import.meta.url), "utf8")); { const b = page.locator("dialog[open] .btn.danger"); if (await b.count()) await tap(b); } await page.waitForTimeout(900);
    const first = await own(), def = (id) => first.find((b) => b.extraState?.id === id).id, [later, walk, rise] = ["later", "walk", "rise"].map(def), flag = first.find((b) => b.type === "event_onstage"), given = first.find((b) => b.type === "procedures_action").id, called = flag.next.block.next.block.next.block.id, name = (id) => of(id, ".la-piece").first();
    assert.deepEqual(((await of(given, "g text").allTextContents()).map((t) => t.replace(/\s/g, " "))), ["动作 走〔多少〕步"]); await page.screenshot({ path: `tmp/handover-${how}.png` });
    const run = async () => { await tap(page.locator("#flag")); await page.waitForTimeout(900); return pos("莉莉娜"); };
    const real = (all) => all.filter((b) => !b.type.startsWith("la_")).map((b) => b.id).sort(); // what is typed in comes back under an id of its own
    assert.deepEqual(await run(), [10, 0]);

    // another one in its place: who calls it is not changed
    const plain = async () => [...walkBlocks([(await tops()).find((b) => b.id === later)])].map((b) => [b.id, b.type, b.extraState ?? null, b.fields ?? {}, Object.keys(b.inputs ?? {})]), kept = await plain(); { const w = (await name(rise).boundingBox()).width, r = await box(given); await hand.drag(await mid(name(rise)), { x: r.x + w / 2 + 6, y: r.y + r.height / 2 + 4 }); } let now = await own();
    assert.equal(Object.values(now.find((b) => b.id === called).inputs)[0].block.extraState.procedure, "rise"); assert.ok((await tops()).some((b) => b.id === rise), "the definition stays where it is"); assert.deepEqual(await plain(), kept);
    assert.deepEqual(await run(), [0, 10]); await page.screenshot({ path: `tmp/handover-other-${how}.png` }); await tap(page.locator("#undo")); await page.waitForTimeout(400); assert.deepEqual(real(await own()), real(first), "one step");

    // let go in a stack it is a call, with its socket, also between two blocks; one step as well
    const under = async (id, n = 0) => { const r = await box(id); return { x: r.x + 22, y: r.y + r.height + 14 + n }; }; await hand.carry(await mid(name(walk)), async (move) => { await move(await under(flag.id)); }, async () => { await page.screenshot({ path: `tmp/handover-held-${how}.png` }); });
    now = await own(); const put = now.find((b) => b.id === flag.id).next.block; assert.deepEqual([put.type, put.extraState.procedure, put.next.block.type], ["procedures_call", "walk", "motion_goto"]); assert.equal(now.filter((b) => b.type === "procedures_action").length, 1); assert.ok(await of(put.id, ".blocklyPathSelected").count(), "it is what is picked now"); await page.screenshot({ path: `tmp/handover-call-${how}.png` });
    await tap(page.locator("#undo")); await page.waitForTimeout(400); assert.deepEqual(real(await own()), real(first)); await tap(page.locator("#redo")); assert.equal(await count("procedures_call"), 2); await tap(page.locator("#undo")); await page.waitForTimeout(400);

    // put down anywhere it waits there, and from there it goes into a stack as well
    const free = { x: 1100 * 0.66, y: 900 }; await hand.drag(await mid(name(walk)), free); now = await tops(); const loose = now.find((b) => b.type === "procedures_action"); assert.ok(loose); await hand.drag(await edge(loose.id), await under(called, 0)); now = await own(); assert.equal(now.find((b) => b.id === called).next.block.extraState.procedure, "walk"); assert.equal(await count("procedures_action"), 1); await tap(page.locator("#undo")); await tap(page.locator("#undo")); await page.waitForTimeout(400);

    // what the definition did before: its parameter comes off it, and it is moved with what is under it
    const tile = of(walk, ".la-param").first(); await hand.drag(await mid(tile), free); assert.ok((await tops()).some((b) => b.type === "argument_reporter_string_number" && b.extraState.param === "steps")); await tap(page.locator("#undo")); await page.waitForTimeout(400);
    { const from = await edge(rise), was = (await tops()).find((b) => b.id === rise); await hand.drag(from, { x: from.x + 40, y: from.y + 30 }); const moved = (await tops()).find((b) => b.id === rise); assert.ok(moved.x > was.x + 20 && moved.next); await tap(page.locator("#undo")); await page.waitForTimeout(400); }

    // the definition is found from where it is handed over, its name is on there, and it stays as long as it is
    await menu(given, "编辑这块积木"); await page.locator("dialog.procedure .chip input:not(.usual)").first().fill("跑"); await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(700); assert.deepEqual((await of(given, "g text").allTextContents()).map((t) => t.replace(/\s/g, " ")), ["动作 跑〔多少〕步"]); await menu(given, "找到它的定义"); assert.ok(await of(walk, ".blocklyPathSelected").count());
    await hand.press(await edge(walk)); await page.keyboard.press("Delete"); await page.waitForTimeout(600); assert.ok((await tops()).some((b) => b.id === walk), "still handed over"); assert.match(await page.locator("body").textContent(), /还有积木在用它/);

    // as many values as it takes: one less is said, and nothing is called
    const press = (await own()).find((b) => b.type === "procedures_callaction").id, sign = (words) => of(press, ".la-control").filter({ hasText: words }); await tap(sign("−")); assert.deepEqual((await own()).find((b) => b.id === press).extraState, { gives: 0 }); assert.deepEqual(await run(), [3, 0]); assert.match(await page.locator("#say-block").textContent(), /跑〔多少〕步.*要 1 个值.*给了 0 个/); await page.screenshot({ path: `tmp/handover-less-${how}.png` });
    await tap(sign("＋")); await tap(sign("＋")); assert.deepEqual((await own()).find((b) => b.id === press).extraState, { gives: 2 }); assert.equal(Object.values((await own()).find((b) => b.id === press).inputs).length, 3); await page.screenshot({ path: `tmp/handover-more-${how}.png` }); for (let i = 0; i < 3; i++) await tap(page.locator("#undo")); await page.waitForTimeout(300); assert.deepEqual(await run(), [10, 0]);
    await u.category("自制积木"); await page.screenshot({ path: `tmp/handover-palette-${how}.png` });
    const file = await tops(); await page.reload({ timeout: 30000 }); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(900); assert.deepEqual(await tops(), file); assert.deepEqual(await run(), [10, 0]); assert.deepEqual(u.errors, []);
  });
  // GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）· ports-12
  both("roster", async (touch) => {
    const { ld40 } = await import("../experiments/ld40/work.mjs");
    const u = await open({ width: 1440, height: 960 }, touch), { page, tap } = u;
    const how = touch ? "touch" : "mouse", ws = ".blocklySvg > .blocklyWorkspace ";
    const load = async (text) => {
      await u.openText(text);
      const ok = page.locator("dialog[open] .btn.danger"); if (await ok.count()) await tap(ok);
      await page.locator(ws + ".list_removecurrent").first().waitFor({ timeout: 5000 });
      await page.waitForTimeout(600);
    };
    // Leave the two decision sockets empty. Drag one reply to both in the editor.
    const p = ld40(touch), blocks = [...walkBlocks(p.sprites[0].scripts.blocks)];
    const step = blocks.find((b) => b.type === "procedures_tell" && b.extraState.procedure === "step");
    const checks = blocks.filter((b) => b.type === "control_if");
    assert.equal(checks.length, 2);
    for (const check of checks) delete check.inputs.COND;
    await load(writeProject(p));
    const child = (b, cls) => page.locator(ws + `[data-id="${b.id}"] > .${cls}`);
    for (const check of checks) {
      const tile = await child(step, "la-tile").boundingBox(), to = await child(check, "la-tick").boundingBox();
      await u.hand.drag({ x: tile.x + tile.width / 2, y: tile.y + tile.height / 2 },
        { x: to.x + tile.width / 2 + 3, y: to.y + to.height / 2 });
      await page.waitForTimeout(500);
    }
    for (const id of ["undo", "redo"]) { await tap(page.locator("#" + id)); await page.waitForTimeout(500); }
    const [download] = await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    const reopened = await readFile(await download.path(), "utf8");
    const uses = [...walkBlocks(JSON.parse(reopened).sprites[0].scripts.blocks)].filter((b) => b.type === "control_if");
    assert.deepEqual(uses.map((b) => b.inputs.COND?.block?.extraState.index), checks.map(() => callOutputId(step.id, "exit")));
    await writeFile(`tmp/ld40-${how}.json`, reopened);
    await load(reopened);
    if (!touch) {
      const { html } = await exportPlay(u, "两张名单");
      await writeFile("tmp/ld40.html", html);
    }
    const values = page.locator(ws + ".data_board > .la-value");
    await tap(page.locator("#flag"));
    await page.waitForTimeout(800);
    const before = await values.allTextContents();
    assert.equal(before[2], "0");
    assert.match(before[1], /地刺.*地刺/);
    await page.waitForFunction((sel) => document.querySelectorAll(sel)[2]?.textContent === "2",
      ws + ".data_board > .la-value", { timeout: 10000 });
    await page.locator("#stage").screenshot({ path: `tmp/ld40-hit-${how}.png` });
    await page.waitForTimeout(3700);
    const after = await values.allTextContents();
    assert.deepEqual(after[0].match(/地刺|画笔|尘粒/g), touch ? ["画笔", "尘粒"] : ["画笔"]);
    assert.deepEqual(after.slice(1), [before[1], "2"]);
    await page.screenshot({ path: `tmp/ld40-${how}.png` });
    await tap(page.locator("#flag"));
    await page.waitForTimeout(800);
    assert.deepEqual(await values.allTextContents(), before);
    assert.deepEqual(u.errors, []);
    if (!touch) {
      const disk = await page.context().newPage();
      await disk.context().setOffline(true);
      await disk.goto(new URL("../tmp/ld40.html", import.meta.url).href);
      await disk.locator("#cover").click({ timeout: 5000 });
      await disk.waitForTimeout(7200);
      await disk.locator("#stage").screenshot({ path: "tmp/ld40-player.png" });
      assert.equal(await disk.locator("#broken").isVisible(), false);
    }
  });
  both("replies", async (touch) => {
    const u = await open({ width: 1440, height: 960 }, touch), { page, tap, hand, take, onCode, saved } = u;
    const how = touch ? "touch" : "mouse", ws = ".blocklySvg > .blocklyWorkspace", dialog = page.locator("dialog.procedure[open]");
    const { at, b, game, stack } = await import("../experiments/hand-over/work.mjs");
    const { piece, receive, spawn, tell, height } = await import("../experiments/outputs/commands.mjs");
    const { replies } = await import("../experiments/outputs/replies.mjs");
    const wait = () => page.waitForTimeout(750);
    const openWork = async (text) => {
      await u.openText(text);
      const ok = page.locator("dialog[open] .btn.danger"); if (await ok.count()) await tap(ok);
      await wait();
    };
    const switchTo = async (name) => { await tap(page.locator(".card", { hasText: name })); await wait(); };
    const edit = async () => {
      const g = await onCode("procedures_receive");
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await tap(page.locator(".blocklyMenuItem", { hasText: "编辑这项点名" })); await dialog.waitFor();
    };
    const commit = async () => { await tap(dialog.locator(".btn.main")); await dialog.waitFor({ state: "hidden" }); await wait(); };
    const code = (type) => page.locator(ws + " ." + type).first();
    const put = async (tile, socket) => {
      const from = await tile.boundingBox(), to = await socket.boundingBox();
      await hand.drag({ x: from.x + from.width / 2, y: from.y + from.height / 2 }, { x: to.x + from.width / 2, y: to.y + to.height / 2 });
      await wait();
    };
    const p = game([]), [girl, hammer] = p.sprites;
    hammer.onStage = false;
    const site = tell("height", piece("eight"), { h: "24" }), use = b("motion_setx", { X: 0 });
    girl.scripts.blocks = [at(40, 32, stack(b("event_onstage"), spawn(hammer.id, "eight", 8), site, use))];
    hammer.scripts.blocks = [at(40, 32, receive("height", height()))];
    await openWork(writeProject(p));
    await switchTo("锤子"); await edit();
    await tap(dialog.getByText("＋ 输出", { exact: true }));
    const name = dialog.locator(".answers .chip input").first();
    await name.fill("新高度"); await commit();
    await take("自制积木", "procedures_return", { x: 420, y: 650 });
    const hat = await onCode("procedures_receive"), ret = await onCode("procedures_return");
    await hand.drag(ret, { x: hat.left + ret.x - ret.left, y: hat.bottom + ret.y - ret.top + 2 });
    await wait();
    await put(code("procedures_receive").locator(".la-param"), code("procedures_return").locator(".la_text"));
    const receiver = async () => (await saved()).sprites[1].scripts.blocks.find((q) => q.type === "procedures_receive");
    const out = (await receiver()).extraState.outputs[0].param;
    assert.equal((await receiver()).next.block.inputs["ARG_" + out].block.extraState.param, "h");
    await switchTo("莉莉娜");
    const tiles = code("procedures_tell").locator(":scope > .la-tile");
    assert.match(await tiles.textContent(), /新高度/);
    await put(tiles, code("motion_setx").locator(".la_number"));
    const wire = async () => [...walkBlocks((await saved()).sprites[0].scripts.blocks)].find((q) => q.id === use.id).inputs.X.block?.extraState.index;
    assert.equal(await wire(), callOutputId(site.id, out));
    await tap(code("procedures_tell").locator(":scope > .blocklyDropdownField").first());
    await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: "试着让" })); await wait();
    await tap(code("procedures_tell").locator(":scope > .la-control", { hasText: "＋" })); await wait();
    assert.equal(await wire(), callOutputId(site.id, out));
    await page.screenshot({ path: `tmp/replies-try-${how}.png` });
    await switchTo("锤子"); await edit(); await name.fill("现在的高度"); await commit();
    await edit(); await tap(dialog.locator(".answers .drop").first()); await commit();
    assert.equal(await wire(), undefined);
    for (const button of ["undo", "redo", "undo"]) {
      await tap(page.locator("#" + button)); await wait();
      assert.equal(await wire(), button === "redo" ? undefined : callOutputId(site.id, out));
    }
    await switchTo("莉莉娜"); assert.match(await tiles.textContent(), /现在的高度/);
    const [download] = await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    await openWork(await readFile(await download.path(), "utf8"));
    assert.equal(await wire(), callOutputId(site.id, out));
    await tap(page.locator("#flag")); await wait();
    assert.equal((await u.pos("莉莉娜"))[0], 24);
    await openWork(writeProject(replies()));
    await tap(page.locator("#flag")); await wait();
    assert.match(await code("data_board").textContent(), /地刺退出false画笔退出true/);
    assert.deepEqual((await page.locator(ws + " .procedures_tell > .la-tile").allTextContents()).map((s) => s.trim()), ["是否退出本表", "是否退出本表", "剩余血量", "倒下了吗"]);
    await page.screenshot({ path: `tmp/replies-work-${how}.png` });
    assert.deepEqual(u.errors, []);
  });
  both("conditional", async (touch) => {
    const u = await open({ width: 1440, height: 960 }, touch), { page, hand, tap, saved } = u;
    const how = touch ? "touch" : "mouse", ws = ".blocklySvg > .blocklyWorkspace", p = conditional();
    page.setDefaultTimeout(4500);
    const [maker, slime, box] = p.sprites;
    const [first, second, last] = [...walkBlocks(maker.scripts.blocks)].filter((b) => b.type === "procedures_tell");
    first.extraState = { procedure: "hit" }; delete first.fields.TARGET;
    const wait = () => page.waitForTimeout(750), load = async (json) => {
      await u.openText(json);
      const ok = page.locator("dialog[open] .btn.danger"); if (await ok.count()) await tap(ok);
      await wait();
    };
    await load(writeProject(p));
    const at = (b) => page.locator(ws + ' [data-id="' + b.id + '"]');
    const calls = async () => [...walkBlocks((await saved()).sprites[0].scripts.blocks)].filter((b) => b.type === "procedures_tell");
    const pick = async (b, text, index = 0) => {
      await tap(at(b).locator(":scope > .blocklyDropdownField").nth(index));
      const option = page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: text });
      await option.waitFor(); await tap(option); await wait();
    };
    const sign = async (b, text) => { await tap(at(b).locator(":scope > .la-control", { hasText: text })); await wait(); };
    const undo = async () => { await tap(page.locator("#undo")); await wait(); };
    const check = async (b, condition, role, mouth) => {
      const c = (await calls()).find((q) => q.id === b.id);
      assert.deepEqual([c.extraState.condition, c.fields?.TARGET, !!c.extraState.otherwise], [condition, role?.id, mouth]);
      assert.equal(c.inputs.WHO.block.extraState.index, b.inputs.WHO.block.extraState.index);
      assert.equal(c.inputs.ARG_damage.shadow.fields.TEXT, "10");
      assert.equal(c.inputs.ELSE?.block?.id, mouth && b.inputs.ELSE ? b.inputs.ELSE.block.id : undefined);
    };
    await pick(first, "如果是指定角色"); await pick(first, "史莱姆", 1);
    await check(first, "is", slime, false);
    await sign(first, "＋"); await check(first, "is", slime, true);
    await sign(first, "−"); await check(first, "is", slime, false);
    await pick(second, "试着让"); await check(second, "try", null, true);
    assert.match(await at(second).textContent(), /没接到/);
    await undo(); await check(second, "is", slime, true);
    await pick(last, "如果是指定角色"); await pick(last, "木箱", 1);
    await check(last, "is", box, true);
    await pick(last, "直接点名"); await check(last, undefined, null, false);
    assert.equal((await saved()).sprites[0].scripts.blocks.some((b) => b.id === last.inputs.ELSE.block.id), true);
    await undo(); await check(last, "is", box, true);
    await pick(last, "试着让"); await sign(last, "−"); await check(last, "try", null, false);
    await undo(); await check(last, "try", null, true);
    if (!touch) {
      const r = await at(last).locator(":scope > .blocklyPath").boundingBox();
      await page.mouse.click(r.x + 5, r.y + 14, { button: "right" });
      await page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: "复制" }).click();
      await page.mouse.move(590, 160, { steps: 8 }); await hand.press({ x: 590, y: 160 }); await wait();
      const all = await calls(), copy = all.find((q) => ![first.id, second.id, last.id].includes(q.id));
      assert.equal(all.length, 4); assert.equal(copy.extraState.condition, "try");
      assert.equal(copy.inputs.ELSE.block.type, "looks_say"); assert.notEqual(copy.inputs.ELSE.block.id, last.inputs.ELSE.block.id);
      await undo(); await check(last, "try", null, true);
    }
    const [file] = await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    await load(await readFile(await file.path(), "utf8"));
    await check(first, "is", slime, false); await check(second, "is", slime, true); await check(last, "try", null, true);
    await tap(page.locator("#flag")); await wait();
    assert.equal(await page.locator(ws + " .la-warned").count(), 0);
    await page.screenshot({ path: `tmp/conditional-${how}.png`, scale: "css" });
    await tap(page.locator("#stop")); await wait();
    assert.deepEqual(u.errors, []);
  });

  both("commands", async (touch) => {
    const u = await open({ width: 1440, height: 960 }, touch), { page, hand, tap, saved, category, onCode, take } = u;
    const how = touch ? "touch" : "mouse", ws = ".blocklySvg > .blocklyWorkspace", dialog = page.locator("dialog.procedure[open]");
    const on = (type) => page.locator(ws + " ." + type).first(), blocks = async () => (await saved()).sprites[0].scripts.blocks;
    const wait = () => page.waitForTimeout(800);
    const commit = async () => {
      const ok = dialog.locator(".btn.main");
      if (touch) await ok.tap(); else await ok.click();
      await dialog.waitFor({ state: "hidden", timeout: 2500 }); await wait();
    };
    const edit = async () => {
      const g = await onCode("procedures_receive");
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await tap(page.locator(".blocklyMenuItem", { hasText: "编辑这项点名" })); await dialog.waitFor();
    };
    const fields = dialog.locator(".chip input:not(.usual)");
    await category("自制积木"); await tap(page.locator(".blocklyFlyoutButton", { hasText: "新建点名" }));
    await fields.first().fill("设置高度"); await tap(dialog.locator(".adders .btn", { hasText: "数字或文字" }));
    await fields.nth(1).fill("高度"); await dialog.locator(".port-type").selectOption("number"); await commit();
    const p = (await blocks())[0].extraState, key = "ARG_" + p.parts[1].param;
    assert.equal(p.parts[1].kind, "number");
    await take("动作", "motion_sety", { x: 435, y: 310 });
    const hat = await onCode("procedures_receive"), move = await onCode("motion_sety");
    await hand.drag(move, { x: hat.left + move.x - move.left, y: hat.bottom + move.y - move.top + 2 });
    const tile = await on("la-param").boundingBox(), target = await on("motion_sety").locator(".la_number").boundingBox();
    await hand.drag({ x: tile.x + tile.width / 2, y: tile.y + tile.height / 2 }, { x: target.x + tile.width / 2 + 6, y: target.y + tile.height / 2 + 6 });
    await wait();
    assert.equal((await blocks())[0].next.block.inputs.Y.block.extraState.param, p.parts[1].param);
    await take("自制积木", "procedures_tell", { x: 430, y: 390 });
    await take("生命周期", "actor_me", { x: 550, y: 560 });
    const me = await onCode("actor_me"), label = await on("procedures_tell").locator("text", { hasText: "让" }).first().boundingBox();
    await hand.drag(me, { x: label.x + label.width + 12 + me.x - me.left, y: label.y + label.height / 2 });
    await wait();
    const site = async () => (await blocks()).find((b) => b.type === "procedures_tell");
    assert.equal((await site()).inputs.WHO.block.type, "actor_me");
    const typed = await on("procedures_tell").locator(".la_text").boundingBox();
    await hand.press({ x: typed.x + typed.width / 2, y: typed.y + typed.height / 2 }); await page.waitForTimeout(300);
    await page.locator("dialog.source textarea").fill("24");
    await tap(page.locator("dialog.source .btn.main"));
    await wait();
    await edit(); await fields.first().fill("改变高度"); await commit();
    for (const [button, title] of [["undo", "设置高度"], ["redo", "改变高度"]]) {
      await tap(page.locator("#" + button)); await wait();
      assert.ok((await on("procedures_tell").textContent()).includes(title));
      const c = await site();
      assert.deepEqual([c.extraState.procedure, c.inputs.WHO.block.type, c.inputs[key].shadow.fields.TEXT], [p.id, "actor_me", "24"]);
    }
    await tap(page.locator(".card", { hasText: "锤子" }));
    await take("自制积木", "procedures_receive", { x: 414, y: 190 });
    await take("自制积木", "procedures_can", { x: 414, y: 360 }); await wait();
    assert.match(await on("procedures_can").textContent(), /能改变高度吗/);
    await edit(); await fields.first().fill("调到高度"); await commit();
    const [download] = await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    const copy = JSON.parse(await readFile(await download.path(), "utf8"));
    assert.equal(copy.sprites[0].scripts.blocks.find((b) => b.type === "procedures_receive").extraState.parts[0].text, "调到高度");
    assert.deepEqual(copy.sprites[1].scripts.blocks.find((b) => b.type === "procedures_receive").extraState, { id: p.id });
    const reopen = async (text) => { await u.openText(text); await tap(page.locator("dialog[open] .btn.danger")); await wait(); };
    await reopen(JSON.stringify(copy));
    assert.match(await on("procedures_tell").textContent(), /调到高度/);
    await hand.twice(await onCode("procedures_tell")); await wait();
    assert.equal((await u.pos("莉莉娜"))[1], 24);
    await page.screenshot({ path: `tmp/command-${how}.png` });
    await take("自制积木", "procedures_receive", { x: 435, y: 745 }); await wait();
    assert.equal(await page.locator(ws + " .procedures_receive.la-warned").count(), 2);
    await hand.twice(await onCode("procedures_tell")); await wait();
    assert.match(await page.locator("#say-block").textContent(), /多顶帽子/);
    await tap(page.locator("#undo")); await wait();
    assert.equal(await page.locator(ws + " .procedures_receive").count(), 1);
    await reopen(writeProject(commands()));
    await tap(page.locator("#flag")); await wait();
    assert.match(await on("procedures_can").textContent(), /能设置高度吗/);
    assert.equal(await page.locator(ws + " .la-warned").count(), 0);
    await page.screenshot({ path: `tmp/command-clones-${how}.png` });
    assert.deepEqual(u.errors, []);
  });

  both("callouts", async (touch) => {
    const u = await open({ width: 1440, height: 960 }, touch), { page, tap, hand, saved } = u;
    const how = touch ? "touch" : "mouse", ws = ".blocklySvg > .blocklyWorkspace";
    const of = (b, css) => page.locator(ws + ' [data-id="' + b.id + '"] > ' + css), tiles = (b) => of(b, ".la-tile");
    const middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const edge = async (b) => { const r = await of(b, ".blocklyPath").first().boundingBox(); return { x: r.x + 6, y: r.y + 14 }; };
    const drop = async (b, i, socket, dx) => {
      const tile = tiles(b).nth(i), to = await socket.boundingBox();
      await hand.drag(await middle(tile), { x: to.x + (dx === undefined ? (await tile.boundingBox()).width / 2 : to.width / 2 + dx), y: to.y + to.height / 2 });
    };
    const pause = () => page.waitForTimeout(750);
    const tops = async () => { await pause(); return (await saved()).sprites[0].scripts.blocks; };
    const openWork = async (text) => {
      await u.openText(text);
      const ok = page.locator("dialog[open] .btn.danger");
      if (await ok.count()) await tap(ok);
      await pause();
    };
    const { at, b, call, game, stack } = await import("../experiments/hand-over/work.mjs");
    const { forward } = await import("../experiments/outputs/declarations.mjs");
    const def = forward(), flag = b("event_onstage"), a = call("forward", { steps: "3" }), z = call("forward", { steps: "4" });
    const say = () => b("looks_say", { TEXT: "" }), one = say(), two = say(), sum = b("op_add", { A: 0, B: 0 });
    const check = b("control_if", { DO: b("looks_say", { TEXT: sum }) });
    const otherHat = at(415, 60, b("event_click"));
    const program = game([at(20, 20, stack(flag, a, z, b("control_waitframes", { FRAMES: 1 }), one, two, check)), at(20, 620, def), otherHat]);
    const wires = (blocks) => [...walkBlocks(blocks)].filter((q) => q.type === "op_index").map((q) => q.extraState.index);
    const wanted = (x, y) => [callOutputId(x, "after"), callOutputId(y, "after"), callOutputId(y, "edge"), callOutputId(x, "after")].sort();
    await openWork(writeProject(program));
    assert.deepEqual((await tiles(a).allTextContents()).map((s) => s.trim()), ["走后的位置", "碰到边界"]);
    // Types are signs on blocks, including the row a call returns. The words in each language belong in the picker.
    assert.equal(await of(def, ".la-param .la-icon").count(), 1);
    assert.equal(await of(def, ".la-sign-of .la-icon").count(), 2);
    assert.equal(await of(a, ".la-sign-of .la-icon").count(), 1);
    assert.equal(await tiles(a).locator(".la-icon").count(), 2);
    assert.equal(await of(def.next.block.next.block, ".la-sign-of .la-icon").count(), 2);
    assert.doesNotMatch(await of(def, "g").allTextContents().then((parts) => parts.join("")), /·\s*(数|真假)/);
    assert.equal((await edge(a)).x, (await edge(one)).x);
    const mark = (b) => tiles(b).first().locator(".la-mark").innerHTML();
    assert.notEqual(await mark(a), await mark(z));
    await drop(a, 0, of(one, ".la_text")); await drop(z, 0, of(two, ".la_text"));
    await drop(z, 1, of(check, ".la-tick"), 16); await drop(a, 0, of(sum, ".la_number").first());
    const before = await tops();
    await page.screenshot({ path: `tmp/callouts-${how}.png` });
    assert.equal(before.length, 3);
    assert.deepEqual(wires(before).sort(), wanted(a.id, z.id));
    await tap(page.locator("#flag")); await pause();
    assert.equal((await u.pos("莉莉娜"))[0], 7);
    const [download] = await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    await openWork(await readFile(await download.path(), "utf8"));
    assert.deepEqual(wires(await tops()).sort(), wanted(a.id, z.id));
    const undo = async (what = "undo") => { await tap(page.locator("#" + what)); await pause(); };
    const copy = async (q) => {
      await hand.press(await edge(q));
      for (const k of ["C", "V"]) await page.keyboard.press((touch ? "Meta" : "Control") + "+" + k);
      await pause();
    };
    await copy(flag);
    const other = (await tops()).find((q) => q.type === flag.type && q.id !== flag.id);
    const ids = [...walkBlocks([other])].filter((q) => q.type === a.type).map((q) => q.extraState.site);
    assert.equal(new Set([a.id, z.id, ...ids]).size, 4);
    assert.deepEqual(wires([other]).sort(), wanted(...ids));
    await undo();
    await copy(check.inputs.DO.block);
    assert.deepEqual(wires((await tops()).filter((q) => q.type === one.type)), [callOutputId(a.id, "after")]);
    await undo();
    const from = await u.onCode("control_if"), to = await u.onCode("event_click");
    await hand.drag(from, { x: to.left + from.x - from.left, y: to.bottom + from.y - from.top + 2 });
    const moved = (await tops()).find((q) => q.id === otherHat.id);
    assert.equal(moved.next.block.id, check.id);
    assert.deepEqual(wires([moved]), []);
    assert.ok([...walkBlocks([moved])].some((q) => q.id === sum.id && !q.inputs.A.block));
    await undo(); assert.deepEqual(wires(await tops()).sort(), wanted(a.id, z.id));
    // A deleted source cuts just its pieces, including inside an expression. History restores the two sites.
    await hand.press(await edge(a)); await page.keyboard.press("Delete");
    const left = await tops();
    assert.deepEqual(wires(left).sort(), [callOutputId(z.id, "after"), callOutputId(z.id, "edge")].sort());
    assert.ok([...walkBlocks(left)].some((q) => q.id === sum.id && !q.inputs.A.block));
    await undo(); assert.deepEqual(wires(await tops()).sort(), wanted(a.id, z.id));
    await undo("redo"); assert.deepEqual(wires(await tops()), wires(left)); await undo();
    await drop(z, 0, of(a, ".la_text"));
    assert.equal([...walkBlocks(await tops())].find((q) => q.id === a.id).inputs.ARG_steps.block, undefined);
    await undo();
    const dialog = page.locator("dialog.procedure[open]");
    const edit = async () => {
      const g = await u.onCode("procedures_definition");
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await tap(page.locator(".blocklyMenuItem", { hasText: "编辑这块积木" })); await dialog.waitFor();
    };
    const commit = async () => { await tap(dialog.locator(".btn.main")); await pause(); };
    await edit(); await dialog.locator(".answers .chip input").first().fill("到哪了"); await commit();
    assert.match(await tiles(a).first().textContent(), /到哪了/);
    assert.match(await of(one, ".op_index").textContent(), /到哪了/);
    await edit(); await tap(dialog.locator(".answers .drop").first()); await commit();
    assert.deepEqual(wires(await tops()), [callOutputId(z.id, "edge")]);
    await undo(); assert.deepEqual(wires(await tops()).sort(), wanted(a.id, z.id));
    // The flyout is a template. Taking it twice must not reuse a site.
    await openWork(writeProject(game([at(20, 20, forward())])));
    await u.take("自制积木", "procedures_call", { x: 460, y: 200 });
    await u.take("自制积木", "procedures_call", { x: 460, y: 720 });
    const fresh = [...walkBlocks(await tops())].filter((q) => q.type === a.type);
    assert.equal(fresh.length, 2);
    assert.ok(fresh.every((q) => q.extraState.site));
    assert.notEqual(fresh[0].extraState.site, fresh[1].extraState.site);
    assert.deepEqual(u.errors, []);
  });
  both("ports", async (touch) => {
    const u = await open({ width: 1440, height: 960 }, touch), { page, hand, tap, saved, openText, category, onCode, take } = u;
    const how = touch ? "touch" : "mouse", ws = ".blocklySvg > .blocklyWorkspace", dialog = page.locator("dialog.procedure[open]");
    const commit = async () => {
      const ok = dialog.locator(".btn.main");
      if (touch) await ok.tap(); else await ok.click();
      await dialog.waitFor({ state: "hidden", timeout: 2500 });
      await page.waitForTimeout(750);
    };
    const edit = async () => {
      const g = await onCode("procedures_definition");
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await tap(page.locator(".blocklyMenuItem", { hasText: "编辑这块积木" })); await dialog.waitFor();
    };
    const undo = async (id) => { await tap(page.locator("#" + id)); await page.waitForTimeout(700); };
    const first = async () => (await saved()).sprites[0].scripts.blocks.find((b) => b.type === "procedures_definition");
    const fields = dialog.locator(".chip input:not(.usual)"), types = dialog.locator(".port-type"), add = async () => tap(dialog.getByText("＋ 输出", { exact: true }));
    await category("自制积木"); await tap(page.locator(".blocklyFlyoutButton", { hasText: "制作新的积木" }));
    await fields.first().fill("向前"); await tap(dialog.locator(".adders .btn", { hasText: "数字或文字" }));
    await fields.nth(1).fill("步数"); await types.first().selectOption("number");
    await dialog.locator(".usual").fill("鸭"); assert.ok(await dialog.locator(".btn.main").isDisabled()); await dialog.locator(".usual").fill("");
    await add(); await fields.nth(2).fill("走后的位置"); await add(); await fields.nth(3).fill("碰到边界"); await types.nth(2).selectOption("boolean");
    await page.screenshot({ path: `tmp/ports-sheet-${how}.png` });
    await commit();
    const p = (await first()).extraState;
    assert.equal(p.parts[1].kind, "number"); assert.deepEqual(p.outputs.map((q) => [q.name, q.kind]), [["走后的位置", "number"], ["碰到边界", "boolean"]]);
    await take("自制积木", "procedures_return", { x: 420, y: 360 });
    const def = await onCode("procedures_definition"), ret = await onCode("procedures_return");
    await hand.drag(ret, { x: def.left + ret.x - ret.left, y: def.bottom + ret.y - ret.top + 2 });
    const socket = await page.locator(`${ws} .procedures_return .la_text`).first().boundingBox(), tile = await page.locator(`${ws} .la-param`).first().boundingBox();
    await hand.drag({ x: tile.x + tile.width / 2, y: tile.y + tile.height / 2 }, { x: socket.x + tile.width / 2 + 6, y: socket.y + tile.height / 2 + 6 });
    await page.waitForTimeout(800);
    const key = "ARG_" + p.outputs[0].param, linked = async () => (await first()).next.block.inputs[key]?.block?.extraState.param;
    assert.equal(await linked(), p.parts[1].param);
    await edit(); await types.nth(1).selectOption("text"); await commit();
    assert.equal(await linked(), p.parts[1].param, "a type change keeps a repairable wire");
    assert.equal(await page.locator(`${ws} .procedures_return.la-warned`).count(), 1);
    await undo("undo"); assert.equal(await linked(), p.parts[1].param);
    assert.equal(await page.locator(`${ws} .procedures_return.la-warned`).count(), 0);
    await edit(); await fields.nth(2).fill("新的位置");
    const g = await dialog.locator(".answers .grip").last().boundingBox(), start = await dialog.locator(".answers .chip").first().boundingBox();
    await hand.drag({ x: g.x + g.width / 2, y: g.y + g.height / 2 }, { x: start.x + 2, y: start.y + 10 });
    assert.equal(await fields.nth(2).inputValue(), "碰到边界");
    if (touch) await page.waitForTimeout(500); // let the finger finish the slide before a new gesture
    await commit();
    assert.deepEqual((await first()).extraState.outputs.map((q) => q.name), ["碰到边界", "新的位置"]); assert.equal(await linked(), p.parts[1].param);
    await edit(); await tap(dialog.locator(".answers .drop").last()); await add(); await fields.nth(3).fill("新的位置"); await commit();
    assert.notEqual((await first()).extraState.outputs[1].param, p.outputs[0].param); assert.equal(await linked(), undefined);
    await undo("undo"); assert.equal(await linked(), p.parts[1].param);
    await undo("redo"); assert.equal(await linked(), undefined); await undo("undo"); assert.equal(await linked(), p.parts[1].param);
    await tap(page.locator(".card", { hasText: "锤子" })); await category("自制积木");
    await tap(page.locator(".blocklyFlyoutButton", { hasText: "沿用" })); await tap(page.locator("dialog[open] .btn", { hasText: "向前" })); await page.waitForTimeout(800);
    await edit(); await fields.nth(3).fill("终点"); await commit();
    const [download] = await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    const copy = JSON.parse(await readFile(await download.path(), "utf8"));
    assert.equal(copy.sprites[0].scripts.blocks.find((b) => b.type === "procedures_definition").extraState.outputs[1].name, "终点");
    assert.deepEqual(copy.sprites[1].scripts.blocks.find((b) => b.type === "procedures_definition").extraState, { id: p.id });
    const reopen = async (text) => { await openText(text); await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(900); };
    await reopen(JSON.stringify(copy));
    assert.equal(await linked(), p.parts[1].param); assert.match(await page.locator(`${ws} .procedures_return`).first().textContent(), /终点/);
    await reopen(writeProject(declarations()));
    await page.screenshot({ path: `tmp/ports-work-${how}.png` });
    assert.match(await page.locator(`${ws} .procedures_call`).first().textContent(), /走后的位置/);
    await tap(page.locator("#flag")); await page.waitForTimeout(650);
    assert.equal((await u.pos("莉莉娜"))[0], 3);
    // After moving, failing to return the row points to this definition. Its action is not replayed.
    const missing = declarations();
    delete missing.sprites[0].scripts.blocks[0].next.block.next;
    await reopen(writeProject(missing));
    await tap(page.locator("#flag")); await page.waitForTimeout(650);
    assert.equal((await u.pos("莉莉娜"))[0], 3);
    assert.match(await page.locator("#say-block").textContent(), /向前.*走后的位置.*没有返回/);
    assert.equal(await page.locator(`${ws} .procedures_definition.la-warned`).count(), 1);
    const gap = declarations();
    delete gap.sprites[0].scripts.blocks[0].next.block.next.block.inputs.ARG_edge;
    await reopen(writeProject(gap));
    await tap(page.locator("#flag")); await page.waitForTimeout(650);
    assert.equal((await u.pos("莉莉娜"))[0], 3);
    assert.match(await page.locator("#say-block").textContent(), /向前.*碰到边界.*空槽/);
    assert.equal(await page.locator(`${ws} .procedures_return.la-warned`).count(), 1);
    const bad = declarations(), call = bad.sprites[0].scripts.blocks[1].next.block;
    call.inputs.ARG_steps.shadow.fields.TEXT = "鸭";
    await reopen(writeProject(bad));
    assert.equal(await page.locator(`${ws} .procedures_call.la-warned`).count(), 1);
    await tap(page.locator("#flag")); await page.waitForTimeout(650);
    assert.equal((await u.pos("莉莉娜"))[0], 0);
    assert.match(await page.locator("#say-block").textContent(), /步数.*数.*文字/);
    assert.deepEqual(u.errors, []);
  });

  both("custom", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch);
    const { page, hand, tap, take, onCode, category, pos, saved, grip } = u, how = touch ? "touch" : "mouse";
    const WS = ".blocklySvg > .blocklyWorkspace", blocks = async (i = 0) => (await saved()).sprites[i].scripts.blocks;
    const button = async (text) => { await category("自制积木"); await tap(page.locator(".blocklyFlyoutButton", { hasText: text })); await page.waitForSelector("dialog.procedure"); };
    const chips = page.locator("dialog.procedure .chip input:not(.usual)"), ok = async () => { await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(900); };
    const add = (what) => tap(page.locator("dialog.procedure .adders .btn", { hasText: what }));
    const menu = async (type, item) => { // a long press, or the right button
      const g = await onCode(type);
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await page.waitForTimeout(300);
      await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: item }));
      await page.waitForTimeout(500);
    };
    const tile = async (i) => { const r = await page.locator(`${WS} .la-param`).nth(i).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, left: r.x, top: r.y }; };

    // a block with a number and a true / false
    await button("制作新的积木");
    await chips.nth(0).fill("跳");
    await add("数字或文字"); await chips.nth(1).fill("高");
    await add("真假"); await chips.nth(2).fill("");
    assert.equal(await page.locator("dialog .btn.main").isDisabled(), true, "a parameter needs a name");
    await chips.nth(2).fill("回来");
    await add("一段文字"); await chips.nth(3).fill("吗");
    await page.screenshot({ path: `tmp/custom-sheet-${how}.png` });
    await ok();
    let [d] = await blocks();
    const P = d.extraState.parts;
    assert.deepEqual([d.type, P.map((q) => q.text ?? [q.name, q.kind])], ["procedures_definition", ["跳", ["高", "value"], ["回来", "boolean"], "吗"]]);

    // y goes up by the parameter: dragged off the definition, which stays
    await take("动作", "motion_changey", { x: 420, y: 300 });
    let def = await onCode("procedures_definition"), y = await onCode("motion_changey");
    await hand.drag(y, { x: def.left + (y.x - y.left), y: def.bottom + (y.y - y.top) + 2 });
    const socket = await page.locator(`${WS} .motion_changey .la_number`).boundingBox(), from = await tile(0);
    await hand.drag(from, { x: socket.x + 6 + (from.x - from.left), y: socket.y + 6 + (from.y - from.top) });
    await page.waitForTimeout(900);
    [d] = await blocks();
    assert.equal((await blocks()).length, 1);
    assert.deepEqual([d.next.block.type, d.next.block.inputs.DY.block.type, d.next.block.inputs.DY.block.extraState], ["motion_changey", "argument_reporter_string_number", { param: P[1].param }]);

    // called, from the palette and on the workspace
    await category("自制积木");
    const [, y0] = await pos("莉莉娜");
    await take("自制积木", "procedures_call", { x: 360, y: 400 });
    assert.deepEqual((await page.locator(`${WS} .procedures_call text`).allTextContents()).filter((q) => q.trim()), ["跳", "高", "回来", "吗"], "each socket says what it is for");
    const typed = await page.locator(`${WS} .procedures_call .la_text`).boundingBox();
    await hand.press({ x: typed.x + typed.width / 2, y: typed.y + typed.height / 2 }); await page.waitForTimeout(300);
    await page.locator("dialog.source textarea").fill("25");
    await tap(page.locator("dialog.source .btn.main"));
    await page.waitForTimeout(700);
    await hand.twice(await onCode("procedures_call"));
    assert.deepEqual((await pos("莉莉娜"))[1], y0 + 25);
    assert.match(await page.locator("#say-block").textContent(), /空/, "the condition of the call is still empty, and that is said");
    await page.screenshot({ path: `tmp/custom-${how}.png` });

    // something in the true / false socket, then that parameter goes: it is put aside, and undo brings all of it back
    const hole = (await blocks()).find((b) => b.type === "procedures_call");
    await take("侦测", "sensing_mousedown", { x: 420, y: 560 });
    const h = await onCode("sensing_mousedown"), c = await onCode("procedures_call");
    const right = await page.evaluate(([w]) => { const t = [...document.querySelectorAll(`${w} .procedures_call text`)].find((q) => q.textContent.includes("吗")).getBoundingClientRect(); return t.x; }, [WS]);
    await hand.drag(h, { x: right - 34 + (h.x - h.left), y: c.top + 6 + (h.y - h.top) });
    await page.waitForTimeout(900);
    const full = await blocks();
    assert.equal(full.length, 2); assert.equal(full.find((b) => b.id === hole.id).inputs[`ARG_${P[2].param}`].block.type, "sensing_mousedown");
    await menu("procedures_call", "编辑这块积木");
    await chips.nth(1).fill("多高");
    await tap(page.locator("dialog.procedure .chip.boolean .drop"));
    await ok();
    let now = await blocks();
    assert.equal(now.length, 3); assert.deepEqual(Object.keys(now.find((b) => b.type === "procedures_call").inputs), [`ARG_${P[1].param}`]);
    assert.deepEqual((await page.locator(`${WS} .procedures_call text`).allTextContents()).filter((q) => q.trim() && !/\d/.test(q)), ["跳", "吗"], "the only one goes by the name of the block");
    assert.equal(await page.locator(`${WS} .argument_reporter_string_number text`).textContent(), "多高");
    await page.screenshot({ path: `tmp/custom-changed-${how}.png` });
    await tap(page.locator("#undo")); await page.waitForTimeout(900);
    assert.deepEqual(await blocks(), full);
    assert.equal(await page.locator(`${WS} .argument_reporter_string_number text`).textContent(), "高");
    await tap(page.locator("#redo")); await page.waitForTimeout(900);
    assert.deepEqual((await blocks()).length, 3);
    await tap(page.locator("#undo")); await page.waitForTimeout(900);
    if (!touch) { // found by typing what it says, with its sockets
      await page.mouse.move(600, 640);
      await page.keyboard.press("Tab"); await page.keyboard.type("跳吗"); await page.keyboard.press("Enter");
      await page.mouse.move(620, 650, { steps: 4 }); await hand.press({ x: 620, y: 650 }); await page.waitForTimeout(900);
      assert.deepEqual((await blocks()).filter((b) => b.type === "procedures_call").map((b) => b.extraState), [hole.extraState, hole.extraState]);
      await tap(page.locator("#undo")); await page.waitForTimeout(900);
      assert.deepEqual(await blocks(), full);
    }

    // a definition that is called is not deleted
    await menu("procedures_definition", "删除");
    await page.waitForTimeout(700);
    assert.match(await page.locator("#toast").textContent(), /还有积木在用它/);
    assert.deepEqual(new Set((await blocks()).map((b) => b.id)), new Set(full.map((b) => b.id)));

    // the same after a reload; the palette offers it again
    const before = await blocks();
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(700);
    assert.deepEqual(await blocks(), before);
    await category("自制积木"); assert.ok(await grip("procedures_call", ".blocklyFlyout"));
    if (!touch) {
      // a copied definition is a block of its own; a call taken to another sprite is grey and does nothing
      await hand.press(await onCode("procedures_definition")); await page.keyboard.press("Control+c"); await page.keyboard.press("Control+v"); await page.waitForTimeout(900);
      const defs = (await blocks()).filter((b) => b.type === "procedures_definition");
      assert.equal(new Set(defs.map((b) => b.extraState.id)).size, 2);
      await hand.press(await onCode("procedures_call")); await page.keyboard.press("Control+c");
      await page.locator(".card", { hasText: "锤子" }).click(); await page.waitForTimeout(300);
      await hand.press({ x: 420, y: 250 }); await page.keyboard.press("Control+v"); await page.waitForTimeout(900);
      assert.equal((await blocks(1))[0].type, "procedures_call");
      assert.equal(await page.locator(`${WS} .procedures_call.la-lost`).count(), 1);
      await page.screenshot({ path: `tmp/custom-lost.png` });
      await hand.twice(await onCode("procedures_call"));
      assert.match(await page.locator("#say-block").textContent(), /没有定义/);
      // even when the definition is gone everywhere
      const gone = await saved(); gone.sprites[0].scripts.blocks = [];
      await u.openText(JSON.stringify(gone)); await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700);
      await page.locator(".card", { hasText: "锤子" }).click(); await page.waitForTimeout(900);
      assert.deepEqual((await saved()).sprites[1].scripts.blocks, gone.sprites[1].scripts.blocks);
    }
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });
  // ---- blocks into a custom block where they stand, and back ----
  both("swap", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch);
    const { page, hand, tap, saved, openText } = u, how = touch ? "touch" : "mouse";
    const blocks = async () => { await page.waitForTimeout(800); return (await saved()).sprites[0].scripts.blocks; };
    /** What is typed into a socket gets its id when the page first saves, not from these files. */
    const as = (list) => JSON.parse(JSON.stringify(list, (k, v) => (v && /^(la|argument)_/.test(v.type) ? { ...v, id: undefined } : v))).sort((p, q) => (p.id < q.id ? -1 : 1)); // a script that was deleted and comes back is the last one
    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    const stack = (...list) => list.reduceRight((next, b) => ({ ...b, ...(next ? { next: { block: next } } : {}) }), null);
    const move = (id, n) => ({ id, type: "motion_move", inputs: { STEPS: num(n) } });
    const load = async (list) => {
      const q = JSON.parse(writeProject(newProject())); q.sprites[0].scripts = { languageVersion: 0, blocks: list }; q.sprites[1].scripts = { languageVersion: 0, blocks: [] };
      await openText(JSON.stringify(q)); if (await page.locator("dialog[open]").count()) await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700);
    };
    const shape = (list) => list.map((b) => { const out = []; for (let c = b; c; c = c.next?.block) out.push(c.inputs?.STEPS?.shadow?.fields.NUM ?? c.type.replace("procedures_", "")); return out.join(","); }).sort();
    const grip = (sel) => page.evaluate((q) => { const r = document.querySelector(`.blocklySvg > .blocklyWorkspace ${q} > .blocklyPath`).getBoundingClientRect(); return { x: r.x + 5, y: r.y + 14 }; }, sel);
    const menu = async (sel, item) => {
      const g = await grip(sel);
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await page.waitForTimeout(300); await page.screenshot({ path: `tmp/swap-menu-${how}.png` });
      await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: item })); await page.waitForTimeout(400);
    };
    const id = (q) => `[data-id="${q}"]`, name = async (text) => { await page.locator("dialog.procedure .chip input:not(.usual)").first().fill(text); await tap(page.locator("dialog .btn.main")); };

    // a finger takes a block and what is below it; a mouse can pick two in the middle
    const start = [{ ...stack({ id: "F", type: "event_onstage" }, move("A", 1), move("B", 2), move("C", 3), move("D", 4)), x: 60, y: 60 }];
    await load(start);
    const t0 = await blocks();
    if (touch) await menu(id("B"), "变成一块自制积木");
    else {
      await page.keyboard.down("Shift"); for (const q of ["B", "C"]) await hand.press(await grip(id(q))); await page.keyboard.up("Shift");
      await page.keyboard.press("Control+g"); await page.waitForTimeout(300);
    }
    await tap(page.locator("dialog .btn", { hasText: "取消" })); assert.deepEqual(as(await blocks()), as(t0), "given up: nothing happened");
    if (touch) await menu(id("B"), "变成一块自制积木");
    else {
      await page.keyboard.down("Shift"); for (const q of ["B", "C"]) await hand.press(await grip(id(q))); await page.keyboard.up("Shift");
      await menu(id("C"), "变成一块自制积木");
    }
    await name("走");
    const made = touch ? ["definition,2,3,4", "event_onstage,1,call"] : ["definition,2,3", "event_onstage,1,call,4"];
    assert.deepEqual(shape(await blocks()), made);
    await page.screenshot({ path: `tmp/swap-made-${how}.png` });
    await tap(page.locator("#undo")); assert.deepEqual(as(await blocks()), as(t0));
    await tap(page.locator("#redo")); assert.deepEqual(shape(await blocks()), made);

    // one use: straight back, and the definition goes. No question, nothing to report
    await menu(".procedures_call", "拆开这块自制积木");
    assert.deepEqual(shape(await blocks()), ["event_onstage,1,2,3,4"]);
    assert.equal(await page.locator("dialog[open], #bar-swap").count(), 0);
    await tap(page.locator("#undo")); assert.deepEqual(shape(await blocks()), made);

    // used in three places: asked
    const p = { id: "P", parts: [{ text: "跳" }, { param: "Q", name: "高", kind: "value" }] };
    const call = (q, TEXT) => ({ id: q, type: "procedures_call", extraState: { procedure: "P" }, inputs: { ARG_Q: { shadow: { type: "la_text", fields: { TEXT } } } } });
    const piece = { type: "argument_reporter_string_number", extraState: { param: "Q" } };
    await load([
      { ...stack({ id: "def", type: "procedures_definition", extraState: p }, { id: "m", type: "motion_move", inputs: { STEPS: { ...num(10), block: piece } } }, move("n", 9)), x: 400, y: 60 },
      { ...stack({ id: "F", type: "event_onstage" }, call("c1", "5"), move("A", 1), call("c2", "6"), { id: "R", type: "control_repeat", fields: { PACE: "frame" }, inputs: { TIMES: num(2), DO: { block: call("c3", "7") } } }), x: 40, y: 60 },
    ]);
    const t1 = await blocks();
    await menu(id("c1"), "拆开这块自制积木");
    assert.match(await page.locator("dialog").textContent(), /有 3 处在用它/);
    await page.screenshot({ path: `tmp/swap-ask-${how}.png` });
    await tap(page.locator("dialog .btn", { hasText: "只拆这一处" }));
    assert.deepEqual(shape(await blocks()), ["definition,10,9", "event_onstage,5,9,1,call,control_repeat"]);
    await tap(page.locator("#undo")); assert.deepEqual(as(await blocks()), as(t1));
    await menu(id("def"), "拆开这块自制积木");
    await tap(page.locator("dialog .btn", { hasText: "取消" })); assert.deepEqual(as(await blocks()), as(t1));
    await menu(id("c2"), "拆开这块自制积木");
    await tap(page.locator("dialog .btn.main"));
    const all = await blocks();
    assert.deepEqual(shape(all), ["event_onstage,5,9,1,6,9,control_repeat"]);
    const rep = [...walkBlocks(all)].find((q) => q.type === "control_repeat").inputs.DO.block;
    assert.deepEqual(shape([rep]), ["7,9"]);
    await tap(page.locator("#undo")); assert.deepEqual(as(await blocks()), as(t1));
    assert.equal(await page.locator("#toast:not([hidden])", { hasText: "没有删" }).count(), 0);

    // "stop this script" means something else outside: said. What cannot hang below any more is put aside
    await load([
      { ...stack({ id: "def", type: "procedures_definition", extraState: { ...p, parts: [{ text: "跳" }] } }, { type: "control_forever", fields: { PACE: "frame" }, inputs: { DO: { block: { type: "control_stop", fields: { WHAT: "this" } } } } }), x: 400, y: 60 },
      { ...stack({ id: "F", type: "event_onstage" }, { id: "c1", type: "procedures_call", extraState: { procedure: "P" } }, move("A", 1)), x: 40, y: 60 },
    ]);
    await menu(id("c1"), "拆开这块自制积木");
    assert.deepEqual(shape(await blocks()), ["1", "event_onstage,control_forever"]);
    assert.match(await page.locator("#bar-swap").textContent(), /「return」.*放到了旁边/);
    await page.screenshot({ path: `tmp/swap-told-${how}.png` });
    // the same blocks as a message to oneself; what is different now is said
    await load([{ ...stack({ id: "F", type: "event_onstage" }, move("A", 1), move("B", 2)), x: 60, y: 60 }]);
    const t2 = await blocks(), heard = async (id) => { const p = await saved(); return [p.sprites[0].scripts.blocks.find((q) => q.type === "event_received").fields.MESSAGE, id, p.messages.map((m) => m.name)]; };
    await menu(id("A"), "变成广播给自己");
    await tap(page.locator("dialog .btn", { hasText: "取消" })); assert.deepEqual(as(await blocks()), as(t2));
    await menu(id("A"), "变成广播给自己");
    await page.keyboard.type("走"); await tap(page.locator("dialog.ask .btn.main"));
    const sentOut = await blocks(), self = [...walkBlocks(sentOut)].find((q) => q.type === "event_broadcastself").inputs.MESSAGE.shadow.fields.MESSAGE;
    assert.deepEqual(shape(sentOut), ["event_onstage,event_broadcastself", "event_received,1,2"]);
    assert.deepEqual(await heard(self), [self, self, ["走"]]);
    assert.equal(await page.locator("#bar-swap").count(), 0, "it was the end of the script: nothing to say");
    await page.screenshot({ path: `tmp/swap-message-${how}.png` });
    await tap(page.locator("#undo")); assert.deepEqual(as(await blocks()), as(t2));
    await tap(page.locator("#redo")); assert.deepEqual(shape(await blocks()), ["event_onstage,event_broadcastself", "event_received,1,2"]);
    await load([{ ...stack({ id: "F", type: "event_onstage" }, { id: "R", type: "control_forever", fields: { PACE: "frame" }, inputs: { DO: { block: move("A", 1) } } }), x: 60, y: 60 }]);
    await menu(id("A"), "变成广播给自己");
    await page.keyboard.type("走"); await tap(page.locator("dialog.ask .btn.main")); await page.waitForTimeout(300);
    assert.match(await page.locator("#bar-swap").textContent(), /后面的积木不等.*从头重来/);
    await page.screenshot({ path: `tmp/swap-message-told-${how}.png` });
    if (!touch) { // on one line: the call stands where the blocks stood
      await load([{ ...stack({ id: "F", type: "event_onstage" }, move("A", 1), { ...move("B", 2), extraState: { sameLine: true } }, { ...move("C", 3), extraState: { sameLine: true } }), x: 60, y: 60 }]);
      const line = await blocks();
      await hand.press({ x: 700, y: 600 }); await page.keyboard.down("Shift"); await hand.press(await grip(id("B"))); await page.keyboard.up("Shift");
      await page.keyboard.press("Control+g"); await page.waitForTimeout(300); await name("走");
      let now = await blocks(), c = now.find((q) => q.type === "event_onstage").next.block.next.block;
      assert.deepEqual([c.type, c.extraState.sameLine, c.next.block.extraState], ["procedures_call", true, { sameLine: true }]);
      await page.keyboard.press("Control+Alt+g"); now = await blocks();
      const plain = (list) => JSON.stringify(list, (k, v) => (k === "id" ? undefined : v));
      assert.deepEqual(JSON.parse(plain(now)), JSON.parse(plain(line)));
    }
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- a custom block that is run in place of the one it stands in ----
  both("exit", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, hand, tap, category, saved, openText } = u, how = touch ? "touch" : "mouse", WS = ".blocklySvg > .blocklyWorkspace";
    const blocks = async () => { await page.waitForTimeout(800); return (await saved()).sprites[0].scripts.blocks; };
    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), stack = (...list) => list.reduceRight((next, b) => ({ ...b, ...(next ? { next: { block: next } } : {}) }), null);
    const move = (id, n) => ({ id, type: "motion_changex", inputs: { DX: num(n) } }), when = (id, ...list) => ({ id, type: "control_if", inputs: { COND: { block: { id: `${id}n`, type: "op_not" } }, DO: { block: stack(...list) } } });
    const exit = (id) => ({ id, type: "control_stop", fields: { WHAT: "this" } }), define = (id, name, ...list) => stack({ id, type: "procedures_definition", extraState: { id: `P${id}`, parts: [{ text: name }] } }, ...list);
    const load = async (...list) => {
      const q = JSON.parse(writeProject(newProject())); q.sprites[0].scripts = { languageVersion: 0, blocks: list }; q.sprites[1].scripts = { languageVersion: 0, blocks: [] };
      await openText(JSON.stringify(q)); if (await page.locator("dialog[open]").count()) await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700);
    };
    const types = (first) => { const out = []; for (let c = first; c; c = c.next?.block) out.push(c.type); return out; };
    const find = (list, id) => [...walkBlocks(list)].find((q) => q.id === id);
    const grip = (sel) => page.evaluate((q) => { const r = document.querySelector(`${q} > .blocklyPath`).getBoundingClientRect(); return { x: r.x + 5, y: r.y + 14 }; }, sel);
    const menu = async (id, item) => {
      const g = await grip(`${WS} [data-id="${id}"]`);
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await page.waitForTimeout(300); await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: item })); await page.waitForTimeout(400);
    };
    const wordsOn = (sel) => page.evaluate((q) => [...document.querySelectorAll(`${q} > text, ${q} > g:not(.blocklyDraggable) text`)].map((t) => t.textContent).join(""), sel);

    // two states that hand over to each other: both blocks are in the palette, side by side
    await load({ ...stack({ id: "F", type: "event_onstage" }, { id: "c", type: "procedures_call", extraState: { procedure: "PD" } }), x: 40, y: 40 }, { ...define("D", "巡逻", move("A", 3)), x: 40, y: 200 }, { ...define("E", "追", move("B", 4)), x: 40, y: 400 });
    await category("自制积木");
    const offered = await page.evaluate(() => [...document.querySelectorAll(".blocklyFlyout .procedures_call, .blocklyFlyout .procedures_tailcall")].map((g) => g.textContent.replace(/\s/g, "")));
    assert.deepEqual(offered, ["巡逻", "跳转到巡逻", "追", "跳转到追"]);
    await page.screenshot({ path: `tmp/exit-palette-${how}.png` });
    for (const [i, under] of [[1, "A"], [0, "B"]]) {
      await category("自制积木");
      const from = await page.evaluate((n) => { const r = document.querySelectorAll(".blocklyFlyout .procedures_tailcall > .blocklyPath")[n].getBoundingClientRect(); return { x: r.x + 5, y: r.y + 14 }; }, i);
      const to = await page.evaluate(([w, id]) => { const r = document.querySelector(`${w} [data-id="${id}"] > .blocklyPath`).getBoundingClientRect(); return { x: r.x + 5, y: r.bottom + 14 }; }, [WS, under]);
      await hand.drag(from, to);
    }
    let now = await blocks();
    assert.deepEqual([find(now, "A").next.block.type, find(now, "A").next.block.extraState, find(now, "B").next.block.extraState], ["procedures_tailcall", { procedure: "PE" }, { procedure: "PD" }]);
    await page.screenshot({ path: `tmp/exit-states-${how}.png` });
    await tap(page.locator("#flag")); await page.waitForTimeout(500);
    assert.equal(await page.locator(".say, #bar-warn").count(), 0);
    await tap(page.locator("#stop"));

    // blocks that end in an exit, with more of the script after them: nothing to report, and it is there again when taken apart
    await load({ ...stack({ id: "F", type: "event_onstage" }, when("I", move("A", 1), exit("X")), move("Z", 9)), x: 40, y: 40 });
    await menu("A", "变成一块自制积木");
    await page.locator("dialog.procedure .chip input:not(.usual)").first().fill("走"); await tap(page.locator("dialog .btn.main"));
    now = await blocks();
    const made = find(now, "I").inputs.DO.block, body = now.find((q) => q.type === "procedures_definition").next.block;
    assert.deepEqual([types(made), types(body)], [["procedures_tailcall"], ["motion_changex"]]);
    assert.equal(await page.locator("#bar-swap").count(), 0);
    assert.equal((await wordsOn(`${WS} [data-id="${made.id}"]`)).replace(/\s/g, ""), "跳转到走");
    await page.screenshot({ path: `tmp/exit-made-${how}.png` });
    await menu(made.id, "拆开这块自制积木");
    now = await blocks();
    assert.deepEqual([types(find(now, "I").inputs.DO.block), now.length], [["motion_changex", "control_stop"], 1]);
    assert.equal(await page.locator("#bar-swap").count(), 0);
    await tap(page.locator("#undo")); assert.deepEqual(types(find(await blocks(), "I").inputs.DO.block), ["procedures_tailcall"]);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- a part of a script with a name and names of its own, and the other ways to write it ----
  both("do", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, hand, tap, saved, openText, pos } = u, how = touch ? "touch" : "mouse", WS = ".blocklySvg > .blocklyWorkspace";
    const blocks = async () => { await page.waitForTimeout(800); return (await saved()).sprites[0].scripts.blocks; };
    const as = (list) => JSON.parse(JSON.stringify(list, (k, v) => (v && /^(la|argument)_/.test(v.type) ? { ...v, id: undefined } : v))).sort((p, q) => (p.id < q.id ? -1 : 1));
    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), stack = (...list) => list.reduceRight((next, b) => ({ ...b, ...(next ? { next: { block: next } } : {}) }), null);
    const move = (id, n) => ({ id, type: "motion_changex", inputs: { DX: num(n) } }), flag = { id: "F", type: "event_onstage" };
    const load = async (...list) => {
      const q = JSON.parse(writeProject(newProject())); q.sprites[0].scripts = { languageVersion: 0, blocks: list }; q.sprites[1].scripts = { languageVersion: 0, blocks: [] };
      await openText(JSON.stringify(q)); if (await page.locator("dialog[open]").count()) await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700);
    };
    const types = (first) => { const out = []; for (let c = first; c; c = c.next?.block) out.push(c.type.replace(/^[a-z]+_/, "")); return out.join(); };
    const all = (list) => [...walkBlocks(list)], find = (list, type) => all(list).find((q) => q.type === type);
    const grip = (id) => page.evaluate(([w, q]) => { const r = document.querySelector(`${w} [data-id="${q}"] > .blocklyPath`).getBoundingClientRect(); return { x: r.x + 5, y: r.y + 14, left: r.left, top: r.top, bottom: r.bottom }; }, [WS, id]);
    const menu = async (id, item) => {
      const g = await grip(id);
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await page.waitForTimeout(300); await page.screenshot({ path: `tmp/do-menu-${how}.png` });
      await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: item })); await page.waitForTimeout(400);
    };
    const chips = page.locator("dialog.procedure .chip input:not(.usual)"), yes = async () => { await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(300); };

    // around two blocks, with a name and something it knows by name
    await load({ ...stack(flag, move("A", 1), move("B", 2)), x: 40, y: 60 });
    const t0 = await blocks();
    await menu("A", "包成「做」");
    assert.equal(await page.locator("dialog.procedure input[type=checkbox]").count(), 0, "nothing about refreshing the screen");
    await tap(page.locator("dialog .btn", { hasText: "取消" })); assert.deepEqual(as(await blocks()), as(t0));
    await menu("A", "包成「做」");
    await chips.first().fill("走两下"); await tap(page.locator("dialog .btn", { hasText: "加局部变量：数字或文字" })); await chips.nth(1).fill("远"); await yes();
    let now = await blocks(), d = find(now, "procedures_do");
    const h = d.extraState.parts[1].param;
    assert.deepEqual([types(now[0]), types(d.inputs.DO.block), d.extraState.parts.map((q) => q.text ?? [q.name, q.kind])], ["onstage,do", "changex,changex", ["走两下", ["远", "value"]]]);
    await tap(page.locator("#undo")); assert.deepEqual(as(await blocks()), as(t0)); await tap(page.locator("#redo")); await page.waitForTimeout(300);

    // what it is, typed; the name dragged off into a socket
    const typed = await page.locator(`${WS} .procedures_do > .la_text`).boundingBox();
    await hand.press({ x: typed.x + typed.width / 2, y: typed.y + typed.height / 2 }); await page.waitForTimeout(300);
    await page.locator("dialog.source textarea").fill("30");
    await tap(page.locator("dialog.source .btn.main"));
    const tile = await page.locator(`${WS} .procedures_do .la-param`).boundingBox(), socket = await page.locator(`${WS} .motion_changex .la_number`).first().boundingBox();
    await hand.drag({ x: tile.x + 12, y: tile.y + tile.height / 2 }, { x: socket.x + 14, y: socket.y + tile.height / 2 + 4 });
    now = await blocks(); d = find(now, "procedures_do");
    const piece = find(now, "argument_reporter_string_number");
    assert.deepEqual([now.length, d.inputs[`ARG_${h}`].shadow.fields.TEXT, piece?.extraState], [1, "30", { param: h }]);
    await page.screenshot({ path: `tmp/do-made-${how}.png` });
    const [x0] = await pos("莉莉娜"); await tap(page.locator("#flag")); await page.waitForTimeout(400);
    assert.equal((await pos("莉莉娜"))[0], x0 + 32); assert.equal(await page.locator(".say, #bar-warn").count(), 0);

    // another name for it: the piece says so too
    await menu(d.id, "改名字和局部变量"); await chips.nth(1).fill("步子"); await yes();
    assert.equal(await page.evaluate((w) => document.querySelector(`${w} .argument_reporter_string_number text`).textContent, WS), "步子");
    const t1 = await blocks(), doing = async () => { const [x] = await pos("莉莉娜"); await tap(page.locator("#flag")); await page.waitForTimeout(400); return (await pos("莉莉娜"))[0] - x; };

    // a custom block: it has a name, so nothing is asked. And back into a "do"
    await menu(d.id, "变成一块自制积木");
    now = await blocks();
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.deepEqual([now.map(types).sort(), find(now, "procedures_call").inputs[`ARG_${h}`].shadow.fields.TEXT], [["definition,changex,changex", "onstage,call"], "30"]);
    await page.screenshot({ path: `tmp/do-procedure-${how}.png` });
    assert.equal(await doing(), 32);
    await menu(find(now, "procedures_call").id, "换成「做」");
    now = await blocks(); d = find(now, "procedures_do");
    assert.deepEqual([now.map(types), d.extraState.parts.map((q) => q.text ?? q.name), Object.keys(d.inputs).length], [["onstage,do"], ["走两下", "步子"], 2]);
    assert.equal(find(now, "argument_reporter_string_number").extraState.param, d.extraState.parts[1].param);
    assert.equal(await doing(), 32); assert.equal(await page.locator("#bar-swap, .say, #bar-warn").count(), 0);
    await tap(page.locator("#undo")); await tap(page.locator("#undo")); assert.deepEqual(as(await blocks()), as(t1));

    // a message to oneself, called what the "do" was called; and the blocks as they were
    d = find(t1, "procedures_do");
    await menu(d.id, "变成广播给自己"); assert.equal(await page.locator("dialog.ask input.field").inputValue(), "走两下"); await tap(page.locator("dialog.ask .btn.main"));
    now = await blocks(); assert.deepEqual(now.map(types).sort(), ["onstage,broadcastself", "received,do"]); assert.equal(await doing(), 32);
    await tap(page.locator("#undo")); await page.waitForTimeout(300);
    await menu(d.id, "拆开这个「做」");
    now = await blocks();
    assert.deepEqual([types(now[0]), all(now).filter((q) => q.type === "la_number").map((q) => q.fields.NUM).sort()], ["onstage,changex,changex", [2, 30]]);
    await tap(page.locator("#undo")); assert.deepEqual(as(await blocks()), as(t1));

    // from the palette, and what goes with a name that is taken away
    await u.take("控制", "procedures_do", { x: 640, y: 500 }); await page.screenshot({ path: `tmp/do-palette-${how}.png` });
    now = await blocks(); assert.deepEqual([now.length, now.find((q) => q.type === "procedures_do").extraState], [2, { parts: [] }]);
    await load({ id: "D", type: "procedures_do", extraState: { parts: [{ text: "走" }, { param: "h", name: "高", kind: "value" }] }, inputs: { ARG_h: { shadow: { type: "la_text", fields: { TEXT: "1" } }, block: { id: "X", type: "motion_x" } }, DO: { block: move("A", 1) } }, x: 60, y: 60 });
    const t2 = await blocks();
    await menu("D", "改名字和局部变量"); await tap(page.locator("dialog.procedure .chip .drop").nth(1)); await chips.first().fill(""); await yes();
    now = await blocks(); assert.deepEqual([now.length, now.find((q) => q.id === "D").extraState, types(now.find((q) => q.id === "D").inputs.DO.block)], [2, { parts: [] }, "changex"]);
    await tap(page.locator("#undo")); assert.deepEqual(as(await blocks()), as(t2));
    if (!touch) { // the keys of Blender: a frame around, a group, and back
      await load({ ...stack(flag, move("A", 1), move("B", 2), move("C", 3)), x: 40, y: 60 });
      await page.keyboard.down("Shift"); await hand.press(await grip("A")); await hand.press(await grip("B")); await page.keyboard.up("Shift");
      await page.keyboard.press("Control+j"); await page.waitForTimeout(300); await chips.first().fill("走"); await yes();
      now = await blocks(); assert.equal(types(now[0]), "onstage,do,changex");
      await page.keyboard.press("Control+g"); assert.deepEqual((await blocks()).map(types).sort(), ["definition,changex,changex", "onstage,call,changex"]);
      await page.keyboard.press("Control+Alt+g"); assert.deepEqual((await blocks()).map(types), ["onstage,changex,changex,changex"]);
    }
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- a part of a script that is given up when a message comes ----
  both("interrupt", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, hand, tap, saved, openText, pos } = u, how = touch ? "touch" : "mouse", WS = ".blocklySvg > .blocklyWorkspace";
    const blocks = async () => { await page.waitForTimeout(800); return (await saved()).sprites[0].scripts.blocks; };
    const num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), stack = (...list) => list.reduceRight((next, b) => ({ ...b, ...(next ? { next: { block: next } } : {}) }), null);
    const move = (id, n, way = "x") => ({ id, type: `motion_change${way}`, inputs: { [`D${way.toUpperCase()}`]: num(n) } }), exit = (id) => ({ id, type: "control_stop", fields: { WHAT: "this" } });
    const define = (id, name, ...list) => stack({ id, type: "procedures_definition", extraState: { id: `P${id}`, parts: [{ text: name }] } }, ...list);
    const until = (id, ...list) => ({ id, type: "control_interruptible", fields: { MESSAGE: "hit" }, inputs: { DO: { block: stack(...list) } } }), wait = (id, s) => ({ id, type: "control_wait", inputs: { SECS: num(s) } });
    const load = async (...list) => {
      const q = JSON.parse(writeProject(newProject())); q.messages = [{ id: "hit", name: "受击" }]; q.sprites[0].scripts = { languageVersion: 0, blocks: list }; q.sprites[1].scripts = { languageVersion: 0, blocks: [] };
      await openText(JSON.stringify(q)); if (await page.locator("dialog[open]").count()) await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(700);
    };
    const types = (first) => { const out = []; for (let c = first; c; c = c.next?.block) out.push(c.type.replace(/^[a-z]+_/, "")); return out.join(); };
    const find = (list, id) => [...walkBlocks(list)].find((q) => q.id === id);
    const menu = async (id, item) => {
      const g = await page.evaluate(([w, q]) => { const r = document.querySelector(`${w} [data-id="${q}"] > .blocklyPath`).getBoundingClientRect(); return { x: r.x + 5, y: r.y + 14 }; }, [WS, id]);
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await page.waitForTimeout(300); await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: item })); await page.waitForTimeout(400);
    };

    // two states that hand over to each other, interrupted from the script that called the first one: a click on the sprite is the hit
    await load({ ...stack({ id: "F", type: "event_onstage" }, { id: "R", type: "control_forever", fields: { PACE: "frame" }, inputs: { DO: { block: stack(until("U", { id: "C", type: "procedures_call", extraState: { procedure: "PD" } }), move("Y", 10, "y")) } } }), x: 40, y: 40 },
      { ...define("D", "巡逻", wait("W", 0.1), { id: "T", type: "procedures_tailcall", extraState: { procedure: "PE" } }), x: 40, y: 300 }, { ...define("E", "追", wait("V", 0.1), { id: "S", type: "procedures_tailcall", extraState: { procedure: "PD" } }), x: 40, y: 480 },
      { ...stack({ id: "K", type: "event_click" }, { id: "B", type: "event_broadcast", inputs: { MESSAGE: { shadow: { type: "la_message", fields: { MESSAGE: "hit" } } } } }), x: 400, y: 300 });
    await tap(page.locator(".blocklyToolboxCategory", { hasText: "协程和消息" })); await page.waitForTimeout(400);
    assert.equal(await page.locator(".blocklyFlyout .control_interruptible").count(), 1);
    await page.locator(".blocklyFlyout .control_interruptible").scrollIntoViewIfNeeded().catch(() => {});
    await page.screenshot({ path: `tmp/interrupt-palette-${how}.png` });
    await page.keyboard.press("Escape");
    assert.equal((await page.evaluate((w) => [...document.querySelectorAll(`${w} .control_interruptible > text, ${w} .control_interruptible > g:not(.blocklyDraggable) text`)].map((t) => t.textContent).join(""), WS)).replace(/[\s▾]/g, ""), "可以被受击打断");
    const [, y0] = await pos("莉莉娜"), hit = async () => { const r = await page.locator("#stage").boundingBox(), [x, y] = await pos("莉莉娜"); await hand.press({ x: r.x + r.width / 2 + (x * r.width) / 480, y: r.y + r.height / 2 - (y * r.height) / 360 }); await page.waitForTimeout(300); };
    await tap(page.locator("#flag")); await page.waitForTimeout(500); assert.equal((await pos("莉莉娜"))[1], y0);
    await hit(); assert.equal((await pos("莉莉娜"))[1], y0 + 10); await hit(); assert.equal((await pos("莉莉娜"))[1], y0 + 20);
    assert.equal(await page.locator(".say, #bar-warn").count(), 0); await page.screenshot({ path: `tmp/interrupt-states-${how}.png` });
    await tap(page.locator("#stop"));

    // what ends in an exit in there: as a custom block it can still be interrupted, so the exit stays outside
    await load({ ...stack({ id: "F", type: "event_onstage" }, until("U", move("A", 1), wait("W", 9), exit("X")), move("Y", 10, "y")), x: 40, y: 40 });
    await menu("A", "变成一块自制积木"); await page.locator("dialog.procedure .chip input:not(.usual)").first().fill("走"); await tap(page.locator("dialog .btn.main"));
    let now = await blocks(); const made = find(now, "U").inputs.DO.block;
    assert.deepEqual([types(made), now.map(types).sort()], ["call,stop", ["definition,changex,wait", "onstage,interruptible,changey"]]); assert.equal(await page.locator("#bar-swap").count(), 0);
    await menu(made.id, "拆开这块自制积木"); assert.equal(types(find(await blocks(), "U").inputs.DO.block), "changex,wait,stop"); assert.equal(await page.locator("#bar-swap").count(), 0);
    // "jump to" is out of it before it runs: taken apart, the blocks are in it, and that is told. A message is out of its reach
    await load({ ...stack({ id: "F", type: "event_onstage" }, until("U", { id: "T", type: "procedures_tailcall", extraState: { procedure: "PD" } }), move("Y", 10, "y")), x: 40, y: 40 }, { ...define("D", "走", move("A", 1)), x: 40, y: 300 });
    await menu("T", "拆开这块自制积木"); now = await blocks();
    assert.equal(types(find(now, "U").inputs.DO.block), "changex,stop"); assert.match(await page.locator("#bar-swap").textContent(), /跟着被打断/);
    await load({ ...stack({ id: "F", type: "event_onstage" }, until("U", move("A", 1))), x: 40, y: 40 });
    await menu("A", "变成广播给自己"); await page.locator("dialog.ask input.field").fill("走"); await tap(page.locator("dialog.ask .btn.main"));
    assert.equal(types(find(await blocks(), "U").inputs.DO.block), "broadcastself"); assert.match(await page.locator("#bar-swap").textContent(), /管不到/);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // ---- a hat says what its script is for ----
  both("alias", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, hand, tap, saved, openText } = u, how = touch ? "touch" : "mouse";
    const q = JSON.parse(writeProject(newProject()));
    q.sprites[0].scripts = { languageVersion: 0, blocks: [{ id: "F", type: "event_onstage", x: 60, y: 60, next: { block: { id: "H", type: "looks_hide" } } }] };
    await openText(JSON.stringify(q)); await page.waitForTimeout(700);
    const hat = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks[0]; };
    const words = () => page.evaluate(() => document.querySelector('.blocklySvg > .blocklyWorkspace [data-id="F"] .la-alias')?.textContent ?? null);
    const menu = async (item) => {
      const g = await page.evaluate(() => { const r = document.querySelector('.blocklySvg > .blocklyWorkspace [data-id="F"] > .blocklyPath').getBoundingClientRect(); return { x: r.x + 5, y: r.y + 30 }; });
      if (touch) await hand.press(g, 900); else await page.mouse.click(g.x, g.y, { button: "right" });
      await page.waitForTimeout(300); await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: item })); await page.waitForTimeout(400);
    };
    const say = async (text) => { await page.locator("dialog.ask input.field").fill(text); await tap(page.locator("dialog.ask .btn.main")); };
    assert.equal((await hat()).extraState, undefined);
    await menu("起个别名"); await say("开局清场");
    assert.deepEqual((await hat()).extraState, { alias: "开局清场" }); assert.equal(await words(), "开局清场"); assert.equal((await hat()).next.block.type, "looks_hide");
    await page.screenshot({ path: `tmp/alias-${how}.png` });
    await tap(page.locator("#undo")); assert.equal((await hat()).extraState, undefined); assert.equal(await words(), null);
    await tap(page.locator("#redo")); assert.deepEqual((await hat()).extraState, { alias: "开局清场" });
    await openText(JSON.stringify(await saved())); await page.waitForTimeout(400); if (await page.locator("dialog[open] .btn.danger").count()) await page.locator("dialog[open] .btn.danger").click();
    await page.waitForTimeout(700); assert.equal(await words(), "开局清场", "still there after opening the file");
    await menu("改别名"); await say(""); assert.equal((await hat()).extraState, undefined); assert.equal(await words(), null);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  // Observe the running VM in the offline editor and player, independently of storage.
  const observeGame = () => {
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args);
        this.addEventListener("message", ({ data }) => {
          for (const [name, now] of data) if (name === "frame") window.values = Object.fromEntries(now.variables.map((v) => [v.id, v.value]));
        });
      }
    };
  };
  part("meeting", async () => {
    const { meeting } = await import("../experiments/datetime/meeting.mjs");
    const size = { width: 1440, height: 960 }, u = await open(size, false);
    const text = writeProject(meeting());
    await writeFile("tmp/纽约约上海.json", text);
    await u.openText(text);
    // The time-zone lookup lives several screens away. Navigate there before checking its painted blocks.
    const lookup = u.page.locator(".blocklySvg > .blocklyWorkspace .control_ifitem").first();
    await lookup.waitFor({ state:"attached", timeout:6000 });
    await u.tap(u.page.locator(".block-map button"));
    const view = await u.page.locator(".block-map canvas").boundingBox();
    const target = await lookup.evaluate(e => {
      const all=e.closest(".blocklyBlockCanvas").getBoundingClientRect(), block=e.getBoundingClientRect();
      const scale=Math.min(168/all.width,108/all.height);
      return [(block.x+block.width/2-all.x-all.width/2)*scale,(block.y+block.height/2-all.y-all.height/2)*scale];
    });
    await u.hand.press({x:view.x+view.width/2+target[0], y:view.y+view.height/2+target[1]});
    await lookup.waitFor({ timeout: 6000 });
    await u.page.screenshot({ path: "tmp/meeting-code.png", scale: "css" });
    const play = new URL("../tmp/纽约约上海.html", import.meta.url), editor = new URL("../tmp/约会编辑器.html", import.meta.url);
    await writeFile(play, (await exportPlay(u, "纽约约上海")).html);
    await u.page.keyboard.press("Escape");
    await writeFile(editor, (await exportEditor(u)).html);
    assert.deepEqual(u.errors, []);

    const off = await open(size, false, "zh-CN", editor.href);
    await off.context.setOffline(true);
    await off.page.addInitScript(observeGame);
    await off.page.reload(); await off.page.waitForSelector("#app:not([inert])");
    await off.openText(text); await off.stageView("game");
    await off.tap(off.page.locator("#flag"));
    const disk = await off.context.newPage(), errors = [];
    disk.on("pageerror", (e) => errors.push(e.message));
    await disk.addInitScript(observeGame);
    await disk.goto(play.href);
    await disk.locator("#cover").click({ timeout: 5000 });
    for (const [page, index, name] of [[disk, 1, "player"], [off.page, 0, "editor"]]) {
      await page.bringToFront(); page.setDefaultTimeout(6000);
      const stage = page.locator("#stage");
      const shot = async (part) => stage.screenshot({ path: `tmp/meeting-${name}-${part}.png`, scale: "css" });
      const click = async (y) => {
        const r = await stage.boundingBox();
        await page.mouse.click(r.x + r.width / 2, r.y + r.height * y / 360, { delay: 80 });
        await page.waitForTimeout(350);
      };
      const until = (fn) => page.waitForFunction(fn, null, { timeout: 5000 });
      await until(() => window.values?.zone === "America/New_York");
      await page.waitForTimeout(500);
      await shot("days");
      const enter = async (text) => {
        await page.locator(".ask-box input").fill(text);
        await page.keyboard.press("Enter"); await page.waitForTimeout(400);
      };
      if (index) await click(170);
      else { await click(211); await enter("2027-11-07 01:30"); await click(109); }
      await until(() => window.values?.options?.items?.length === 2);
      assert.equal(await page.evaluate(() => window.values.chosen), "");
      await shot("options");
      await click(index ? 150 : 109);
      await until(() => !!window.values?.result);
      assert.equal(await page.evaluate(() => window.values.chosen), 1825565400 + index * 3600);
      assert.match(await page.evaluate(() => window.values.result), /纽约  2027年11月7日 01时30分/);
      await shot("chosen");
      await click(117); await click(129);
      await until(() => window.values?.result?.includes("跳过"));
      assert.deepEqual(await page.evaluate(() => window.values.options.items), []);
      await shot("gap");
      await click(129); await click(88);
      await until(() => window.values?.result?.includes("21时00分"));
      assert.deepEqual(await page.evaluate(() => window.values.options.items), [1814446800]);
      if (page === disk) {
        await click(117); await click(211); await enter("2027-02-30 09:00"); await click(109);
        await until(() => window.values?.result?.includes("公历"));
        await shot("date");
        await click(129); await click(211); await enter("2027-02-28 09:00"); await click(150); await enter("America/New_Yrok");
        await until(() => window.values?.result?.includes("认不出时区名"));
        await shot("zone");
      }
    }
    assert.deepEqual(off.errors, []); assert.deepEqual(errors, []);
    await off.context.close(); await u.context.close();
  });

  both("datetime", async (touch) => {
    const how = touch ? "touch" : "mouse", size = { width: 1440, height: 960 };
    const u = await open(size, touch, touch ? "en-US" : "zh-CN");
    const { page, take, tap, onCode, hand, saved } = u;
    page.setDefaultTimeout(5500);
    const stand = touch ? "Date" : "日期时间";
    const on = (what) => page.locator(".blocklySvg > .blocklyWorkspace " + what);
    await take(stand, "datetime_format", { x: 480, y: 180 });
    await tap(on(".datetime_format .la_zone .blocklyDropdownField").first());
    await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem").nth(1));
    await page.waitForTimeout(500);
    await hand.twice(await onCode("datetime_format"));
    assert.equal(await page.locator(".answer").textContent(), "2027-01-01 09:00:00");
    await take(stand, "datetime_part", { x: 480, y: 300 });
    await tap(on(".datetime_part .la_zone .blocklyDropdownField").first());
    await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem").nth(2));
    await page.waitForTimeout(450);
    const label = await on(".datetime_part text").filter({ hasText: touch ? /^in$/ : /^在$/ }).first().boundingBox();
    await hand.twice({ x: label.x + label.width / 2, y: label.y + label.height / 2 });
    assert.equal(await page.locator(".answer").textContent(), "22");
    await page.screenshot({ path: `tmp/datetime-${how}.png` });
    const cities = (blocks) => blocks.filter((b) => b.type === "datetime_format" || b.type === "datetime_part").map((b) => b.inputs.ZONE.shadow.fields.ZONE);
    assert.deepEqual(cities((await saved()).sprites[0].scripts.blocks), ["America/New_York", "Asia/Shanghai"]);

    await take(stand, "datetime_zone", { x: 490, y: 420 });
    await hand.twice(await onCode("datetime_zone"));
    assert.equal(await page.locator(".answer").textContent(), await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));

    const enterZone = async (zone) => {
      await tap(on(".datetime_format .la_zone .blocklyDropdownField").first());
      await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem").last());
      await page.locator("dialog.ask input").fill(zone);
      await tap(page.locator("dialog.ask .btn.main")); await page.waitForTimeout(550);
      await hand.twice(await onCode("datetime_format"));
    };
    await enterZone("Asia/Shanghi");
    await on(".datetime_format .la_zone.la-warned").first().waitFor();
    await enterZone("Asia/Kolkata");
    assert.equal(await page.locator(".answer").textContent(), "2027-01-01 19:30:00");
    await page.reload(); await page.waitForSelector("#app:not([inert])");
    assert.match(await on(".datetime_format .la_zone").first().textContent(), /Asia\/Kolkata/);

    const load = async (ui, body) => {
      await ui.openText(body);
      const sure = ui.page.locator("dialog[open] .btn.danger");
      if (await sure.count()) await ui.tap(sure);
      await ui.page.waitForTimeout(700);
    };
    const check = async (ui) => {
      await ui.tap(ui.page.locator("#flag"));
      await ui.page.waitForTimeout(1450);
      const vars = () => ui.page.evaluate(() => {
        const slot = Object.keys(localStorage).find((k) => /:project(:|$)/.test(k));
        return Object.fromEntries(JSON.parse(localStorage.getItem(slot)).variables.map((v) => [v.id, v.value]));
      });
      const v = await vars();
      assert.ok(Math.abs(Date.now() / 1000 - v.instant) < 60);
      assert.deepEqual(v.book.list, [v.instant]);
      await ui.page.keyboard.press("2"); await ui.page.waitForTimeout(800);
      const { ny, sh, hour } = await vars();
      assert.deepEqual([ny, sh, hour], ["2027年7月1日 09时00分00秒", "2027年7月1日 21时00分00秒", 21]);
      assert.deepEqual(ui.errors, []);
    };
    const { dateRow, twoCities, NY, winter } = await import("../experiments/datetime/work.mjs");
    const { at, b, game, stack } = await import("../experiments/hand-over/work.mjs");
    const { row, text: stamp } = dateRow(winter, NY), template = stamp(true);
    delete template.inputs.SLOT_时;
    await load(u, writeProject(game([at(40, 40, stack(b("event_onstage"), row, b("looks_say", { TEXT: template })))])));
    const tiles = on(".datetime_parts > .la-tile");
    assert.equal(await tiles.count(), 6);
    const middle = async (l) => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    await hand.drag(await middle(tiles.nth(3)), await middle(on(".op_format rect.la-hole:not(.la-hole-full)").first()));
    await page.waitForTimeout(750);
    const blocks = [...walkBlocks((await saved()).sprites[0].scripts.blocks)];
    assert.equal(blocks.find((b) => b.type === "op_format").inputs.SLOT_时.block.extraState.index,
      blocks.find((b) => b.type === "datetime_parts").extraState.outs.hour);
    await tap(page.locator("#flag")); await page.waitForTimeout(400);
    await page.screenshot({ path: `tmp/dateformat-${how}.png` });

    await load(u, writeProject(twoCities()));
    await check(u);
    const [file] = await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    const text = await readFile(await file.path(), "utf8");
    await load(u, text);
    assert.equal((await saved()).variables.find((v) => v.id === "instant").value, 1814446800);
    await check(u);
    await page.screenshot({ path: `tmp/two-cities-${how}.png` });
    if (!touch) {
      const player = new URL("../tmp/two-cities.html", import.meta.url);
      await writeFile(player, (await exportPlay(u, "两地同一刻")).html);
      await page.keyboard.press("Escape");
      const editor = new URL("../tmp/datetime-editor.html", import.meta.url);
      await writeFile(editor, (await exportEditor(u)).html);
      const offline = await open(size, false, "zh-CN", editor.href);
      await offline.context.setOffline(true);
      await offline.page.reload(); await offline.page.waitForSelector("#app:not([inert])");
      await load(offline, text);
      await check(offline);
      const disk = await offline.context.newPage();
      await disk.addInitScript(observeGame);
      await disk.goto(player.href);
      await disk.locator("#cover").click({ timeout: 5000 });
      await disk.waitForFunction(() => Math.abs(Date.now() / 1000 - window.values?.instant) < 60, null, { timeout: 5000 });
      await disk.waitForTimeout(1300); await disk.keyboard.press("1");
      await disk.waitForFunction(() => window.values?.instant === 1798812000, null, { timeout: 5000 });
      assert.deepEqual(await disk.evaluate(() => [values.ny, values.sh, values.hour]), ["2027年1月1日 09时00分00秒", "2027年1月1日 22时00分00秒", 22]);
      await disk.locator("#stage").screenshot({ path: "tmp/datetime-player.png" });
      await offline.context.close();
    }
    await u.context.close();
  });

  both("clocks", (touch) => clocks(open, touch, exportPlay, observeGame));
  both("placing", (touch) => placing(open, touch));
  both("clonecheck", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch, touch ? "en-US" : "zh-CN");
    const { page, take, saved, openText, tap } = u, p = cloneCheck(), branch = p.sprites[0].scripts.blocks[0].next.block;
    delete branch.inputs.COND;
    await openText(writeProject(p));
    const on = (selector) => page.locator(`.blocklySvg > .blocklyWorkspace ${selector}`);
    const hole = await on(`[data-id="${branch.id}"] > .la-tick`).first().boundingBox();
    await take(touch ? "Lifecycle" : "生命周期", "actor_isclone", { x: hole.x + hole.width / 2 - 8, y: hole.y + hole.height / 2 - 12 });
    await page.waitForTimeout(750);
    assert.equal((await saved()).sprites[0].scripts.blocks[0].next.block.inputs.COND.block.type, "actor_isclone");
    await page.reload(); await page.waitForSelector("#app:not([inert])");
    const label = await on(".control_if .actor_isclone").first().textContent();
    assert.equal(label.replace(/\u00a0/g, " "), touch ? "am I a clone?" : "我是克隆体吗？");
    await tap(page.locator("#flag")); await page.waitForTimeout(800);
    const badge = page.locator("#sprites .card .clone-count");
    assert.equal(await badge.textContent(), touch ? "1 clone" : "分身 1");
    assert.equal(await badge.isVisible(), true);
    assert.equal(await page.locator("#clone-total").textContent(), touch ? "1 clone total" : "共 1 个分身");
    await page.screenshot({ path: `tmp/clonecheck-${touch ? "touch" : "mouse"}.png` });
    assert.equal(await on(".la-warned").count(), 0); assert.deepEqual(u.errors, []);
    await tap(page.locator("#stop")); await badge.waitFor({ state: "visible" });
    assert.equal(await page.locator("#clone-total").textContent(), touch ? "1 clone total" : "共 1 个分身");
    await u.context.close();
  });

  // ---- spawn arguments: declared on the hat and filled in on the block that makes the clone ----
  both("spawnout", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, hand, tap, saved, openText } = u, how = touch ? "touch" : "mouse";
    const p = twoBirths(), blocks = [...walkBlocks(p.sprites[0].scripts.blocks)];
    const [first, second] = blocks.filter((b) => b.type.startsWith("control_clone")), adds = blocks.filter((b) => b.type === "list_add");
    for (const add of adds) delete add.inputs.VALUE.block;
    await openText(writeProject(p));
    const on = (selector) => page.locator(`.blocklySvg > .blocklyWorkspace ${selector}`);
    const of = (b, what) => on(`[data-id="${b.id}"] > .${what}`);
    const middle = async (field) => { const r = await field.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const wire = async (source, dest) => hand.drag(await middle(of(source, "la-tile")), await middle(of(dest, "la_text")));
    const wires = async () => {
      await page.waitForTimeout(600);
      const made = [...walkBlocks((await saved()).sprites[0].scripts.blocks)];
      assert.deepEqual(made.filter((b) => b.type.startsWith("control_clone")).map((b) => [b.extraState.outs.actor, b.inputs.GIVE_B.shadow.fields.TEXT]), [["first", "7"], ["second", "8"]]);
      return made.filter((b) => b.type === "list_add").map((b) => b.inputs.VALUE.block?.extraState.index);
    };
    for (const source of [first, second]) {
      assert.ok((await middle(of(source, "la-tile"))).y > (await middle(of(source, "la_birthvalue"))).y);
    }
    await wire(first, adds[0]); await wire(second, adds[1]); await wire(first, adds[2]);
    const expected = ["first", "second", "first"];
    assert.deepEqual(await wires(), expected);
    await tap(page.locator("#undo")); assert.deepEqual(await wires(), ["first", "second", undefined]);
    await tap(page.locator("#redo")); assert.deepEqual(await wires(), expected);
    // Changing how it is placed keeps the birth socket and the two wires from the same output.
    await tap(of(first, "la-swap")); await tap(page.locator(".blocklyDropDownDiv .blocklyMenuItem").first());
    assert.deepEqual(await wires(), expected);
    assert.equal(await on(".control_clone > .la-tile").count(), 1);
    await tap(page.locator("#undo")); assert.deepEqual(await wires(), expected);
    assert.equal(await on(".control_clonerelative > .la-tile").count(), 1);
    const text = JSON.stringify(await saved());
    await openText(text);
    const sure = page.locator("dialog[open] .btn.danger"); if (await sure.count()) await tap(sure);
    assert.deepEqual(await wires(), expected);
    await u.stageView("game"); await tap(page.locator("#flag")); await page.waitForTimeout(850);
    await page.screenshot({ path: `tmp/spawnout-${how}.png` });
    const vars = (await saved()).variables, list = (id) => vars.find((v) => v.id === id).value.list;
    const all = list("all");
    assert.equal(all.length, 2); assert.ok(all[0].lost && all[1].lost && all[0].lost !== all[1].lost);
    assert.deepEqual(list("team"), [all[0]]);
    assert.equal(await on(".la-warned").count(), 0); assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  both("spawn", async (touch) => {
    const { page, hand, tap, edit, turn, take, saved, openText, errors, context } = await open({ width: 1440, height: 900 }, touch), how = touch ? "touch" : "mouse";
    const WS = ".blocklySvg > .blocklyWorkspace", p = newProject(), [lilina, hammer] = p.sprites;
    const v = (id, name, s, more = {}) => ({ id, name, value: 0, shown: false, spriteId: s?.id ?? null, ...more });
    p.variables = [v("L", "层", lilina), v("W", "宽", lilina), v("S", "速度", hammer), v("A", "大家的", null)];
    const kept = (id, ...cells) => ({ id, type: "data_board", x: 40, y: 420, extraState: { cells } });
    lilina.scripts.blocks = [{ id: "F", type: "event_onstage", x: 40, y: 60, extraState: { alias: "铺平台" }, next: { block: { id: "C", type: "control_clone", extraState: { outs: { actor: "born" } }, fields: { TARGET: "_self_" } } } }, kept("BL", "L", "W")]; hammer.scripts.blocks = [kept("BH", "S"), { id: "FH", type: "event_onstage", x: 40, y: 620, fields: { BIRTH_S: "速度" }, extraState: { birth: ["S"] } }];
    const load = async (q) => { await openText(typeof q === "string" ? q : writeProject(q)); if (await page.locator("dialog[open] .btn.danger").count()) { await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(700); } };
    const now = async () => { await page.waitForTimeout(800); return saved(); }, block = async (id = "C", s = 0) => [...walkBlocks((await now()).sprites[s].scripts.blocks)].find((b) => b.id === id);
    const words = (id = "C") => page.evaluate(([w, q]) => [...document.querySelectorAll(`${w} [data-id="${q}"] > g > text`)].map((t) => t.textContent.trim()), [WS, id]);
    const socket = () => page.locator(`${WS} [data-id="C"] > .la_birthvalue`), middle = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const pick = async (name) => { await hand.press(await middle(page.locator(`${WS} [data-id="C"] > .blocklyDropdownField:not(.la-swap)`).first())); await page.waitForTimeout(300); await tap(page.locator(".blocklyMenuItem", { hasText: name })); await page.waitForTimeout(400); };
    const type = async (text) => { await hand.press(await middle(socket().first())); await page.waitForTimeout(300); await page.screenshot({ path: `tmp/spawn-type-${how}.png` });
      if (await page.locator("dialog input").count()) { await page.locator("dialog input").fill(text); await tap(page.locator("dialog .btn.main")); } else { await page.keyboard.type(text); await page.keyboard.press("Enter"); } await page.waitForTimeout(250); };
    // The interface starts on the hat. No board entry or costume setting is required.
    await load(p); assert.equal(await socket().count(), 0);
    const hat = (part) => page.locator(WS + ' [data-id="F"] > ' + part);
    const hit = async (l) => { await hand.press(await middle(l)); await page.waitForTimeout(350); };
    await hit(hat(".la-sign").first());
    assert.equal(await socket().count(), 1);
    const savedHat = await block("F");
    assert.deepEqual(errors, []);
    assert.equal(savedHat.extraState.alias, "铺平台");
    assert.ok(savedHat.extraState.birth);
    const [arg] = savedHat.extraState.birth, slot = "GIVE_" + arg;
    await hit(hat(".la-tile"));
    if (await page.locator("dialog[open] input").count()) {
      await page.locator("dialog[open] input").fill("层"); await tap(page.locator("dialog[open] .btn.main"));
    } else { await page.locator(".blocklyHtmlInput").fill("层"); await page.keyboard.press("Enter"); }
    assert.equal((await block("F")).fields["BIRTH_" + arg], "层");
    assert.equal((await now()).variables.length, 4);
    assert.ok((await words()).includes("层")); assert.match(await socket().textContent(), /0/);
    await hand.drag(await middle(hat(".la-tile")), await middle(socket()));
    assert.equal((await block()).inputs[slot].block.extraState.index, arg);
    await tap(page.locator("#undo")); assert.equal((await block()).inputs[slot].block, undefined);
    // typed, undone, and typed again
    await type("3"); assert.equal((await block()).inputs[slot].shadow.fields.TEXT, "3");
    await tap(page.locator("#undo")); assert.equal((await block()).inputs[slot].shadow.fields.TEXT, "");
    await tap(page.locator("#redo")); assert.equal((await block()).inputs[slot].shadow.fields.TEXT, "3");
    await page.screenshot({ path: `tmp/spawn-${how}.png` });
    // Removing the argument exposes the unbound value. Undo restores the same identity and wire.
    await hit(hat(".la-sign").last());
    assert.equal((await block()).inputs[slot].shadow.fields.TEXT, "3");
    assert.equal(await page.locator(WS + ' [data-id="C"].la-lost').count(), 1);
    await tap(page.locator("#undo")); assert.equal((await block("F")).extraState.birth[0], arg);
    assert.equal((await block()).inputs[slot].shadow.fields.TEXT, "3");
    // somebody else is picked: other variables, and what was typed is there again when undone
    await pick("锤子"); let b = await block(); assert.deepEqual([b.fields.TARGET, Object.keys(b.inputs).sort()], [hammer.id, ["GIVE_S"]]); assert.ok((await words()).includes("速度"));
    await tap(page.locator("#undo")); b = await block(); assert.deepEqual([b.fields.TARGET, b.inputs[slot].shadow.fields.TEXT, b.inputs.GIVE_S], ["_self_", "3", undefined]);
    // a block in the socket is put down next to it, not lost, and undo puts it back
    { const r = await socket().boundingBox(); await take("运算", "op_randomint", { x: r.x + 4, y: r.y + 2 }); }
    b = await block(); assert.equal(b.inputs[slot].block?.type, "op_randomint"); const filled = b.inputs;
    await pick("锤子"); let q = await now(); assert.deepEqual(q.sprites[0].scripts.blocks.map((t) => t.type).sort(), ["data_board", "event_onstage", "op_randomint"]);
    await tap(page.locator("#undo")); assert.deepEqual((await block()).inputs, filled); assert.equal((await now()).sprites[0].scripts.blocks.length, 2);
    // stored, opened and loaded again it is the same, and there is nothing in the file about how it looks
    assert.deepEqual((await block()).extraState, { outs: { actor: "born" } });
    const stored = (await now()).sprites[0].scripts; await load(JSON.stringify(await saved())); assert.deepEqual((await now()).sprites[0].scripts.blocks[0].next.block.inputs[slot].block, filled[slot].block);
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(500); assert.ok((await words()).includes("层")); assert.equal(stored.blocks.length, 2);
    // given to another sprite, "myself" is that one: the copied hat gets a new input id and takes its self-spawn with it
    { const r = await page.locator(`${WS} [data-id="F"] > .blocklyPath`).boundingBox(); const card = page.locator("#sprites .card", { hasText: "锤子" }); await hand.carry({ x: r.x + 6, y: r.y + 30 }, async (move) => move(await middle(card))); }
    q = await now();
    const copy = q.sprites[1].scripts.blocks.find((t) => t.type === "event_onstage" && t.next);
    const [other] = copy.extraState.birth;
    assert.notEqual(other, arg);
    assert.equal(copy.fields["BIRTH_" + other], "层");
    const theirs = copy.next.block;
    assert.equal(theirs.inputs["GIVE_" + other].block.type, "op_randomint"); assert.equal(theirs.inputs[slot], undefined);
    assert.deepEqual(q.sprites[1].scripts.blocks.filter((t) => t.type === "data_board").map((t) => t.extraState.cells), [["S"]]);
    await tap(page.locator("#sprites .card", { hasText: "锤子" })); await page.waitForTimeout(400); assert.equal(await page.locator(`${WS} .la-lost`).count(), 0);
    // the palette: one hat for coming on stage; its block that makes one has the sockets of who is open
    await page.locator(".blocklyToolboxCategory", { hasText: "生命周期" }).click(); await page.waitForTimeout(500);
    assert.deepEqual(await page.evaluate(() => document.querySelectorAll(".blocklyFlyout .event_onstage").length), 1);
    assert.deepEqual(errors, []);
    await context.close();
  });

  // ---- boards of variables: what one sprite or clone has, seen, changed and taken to the scripts ----
  const copyInitialHp = () => ({ type: "event_onstage", x: 60, y: 850, fields: { BIRTH_H: "初始血量" }, extraState: { birth: ["H"] },
    next: { block: { type: "control_if", inputs: { COND: { block: { type: "actor_isclone" } },
      DO: { block: { type: "data_setcell", inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id: "H" } } } }, VALUE: { block: { type: "op_index", extraState: { index: "H" } } } } } } } } } });
  both("board", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, hand, tap, take, saved, openText, errors, context, stageView } = u, how = touch ? "touch" : "mouse";
    const WS = ".blocklySvg > .blocklyWorkspace", p = newProject(), [lilina] = p.sprites;
    const v = (id, name, s, value = 0) => ({ id, name, value, shown: false, spriteId: s?.id ?? null });
    p.variables = [v("H", "血量", lilina, 10), v("S", "速度", lilina, 3), v("G", "分数", null, 0)];
    lilina.scripts.blocks = [{ id: "B", type: "data_board", x: 60, y: 60, fields: { TITLE: "战斗" }, extraState: { cells: ["H"] } }, { id: "E", type: "data_board", x: 60, y: 420, fields: { TITLE: "移动" }, extraState: { cells: ["S"] } }];
    const load = async (q) => { await openText(typeof q === "string" ? q : writeProject(q)); if (await page.locator("dialog[open] .btn.danger").count()) { await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(700); } };
    const now = async () => { await page.waitForTimeout(800); return saved(); }, blocks = async (s = 0) => (await now()).sprites[s].scripts.blocks;
    const middle = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    /** What the board says: its title and whose it is, then name and value of each line. */
    const board = (id = "B") => page.evaluate(([w, q]) => [...document.querySelectorAll(`${w} [data-id="${q}"] > g > text`)].map((t) => t.textContent.replace(/\u00a0/g, " ").trim()).filter((t) => t && t !== "＋" && t !== "放上来"), [WS, id]);
    const tile = (name, id = "B") => page.locator(`${WS} [data-id="${id}"] > .la-cell`, { hasText: name }), value = (i, id = "B") => page.locator(`${WS} [data-id="${id}"] > .la-value`).nth(i);
    const type = async (text) => { await page.locator("dialog input").fill(text); await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(300); };
    const palette = async () => { await page.locator(".blocklyToolboxCategory", { hasText: "变量" }).click(); await page.waitForTimeout(700); return page.evaluate(() => [...document.querySelectorAll(".blocklyFlyout .data_get")].map((b) => b.textContent.trim())); };

    // a board says what it is called, whose its variables are, and what each is
    await load(p);
    assert.deepEqual(await board(), ["战斗", "血量", "10"]);
    assert.deepEqual(await palette(), [], "no variable is in the palette, not even a shared one");
    await page.screenshot({ path: `tmp/board-${how}.png` });
    // a name dragged off the board is the block that names the variable: twice, two blocks for the same one, and no number in them
    for (const to of [{ x: 700, y: 420 }, { x: 700, y: 480 }]) await hand.drag(await middle(tile("血量")), to);
    let got = await blocks();
    assert.deepEqual(got.map((b) => [b.type, b.fields?.VAR?.id]), [["data_board", undefined], ["data_board", undefined], ["data_get", "H"], ["data_get", "H"]]);
    assert.deepEqual(await board(), ["战斗", "血量", "10"], "the board is as it was");
    // what it is to hold is said at its name; then the picture of that is in front of the name, on the board and on every block. Blocks of the stage have one of their own
    const pictures = () => page.locator(`${WS} :is(.la-cell, .data_get > g) > .la-icon`).count(), holds = async (what) => {
      await hand.press(await middle(tile("血量"))); await page.waitForTimeout(300); await tap(page.locator("dialog .btn", { hasText: "装什么" })); await page.waitForTimeout(300);
      await page.screenshot({ path: `tmp/board-holds-${how}.png` }); await tap(page.locator("dialog .btn", { hasText: what })); await page.waitForTimeout(300);
      return [await pictures(), (await now()).variables.find((q) => q.id === "H").holds];
    };
    assert.equal(await pictures(), 0); assert.deepEqual(await holds(/^数$/), [3, "number"]); await page.screenshot({ path: `tmp/board-held-${how}.png` });
    assert.deepEqual(await holds(/^真假$/), [3, "boolean"]); assert.deepEqual(await holds(/^什么都能装$/), [0, undefined]);
    // tapped, a value is asked for; what is typed is what the sprite has, and what is saved
    await hand.press(await middle(value(0))); await page.waitForTimeout(300);
    assert.equal(await page.locator("dialog input").inputValue(), "10");
    await type("6");
    assert.deepEqual(await board(), ["战斗", "血量", "6"]);
    assert.equal(String((await now()).variables.find((q) => q.id === "H").value), "6");
    await page.screenshot({ path: `tmp/board-edited-${how}.png` });
    // a name let go on another board: the variable is there now, in that line, and nothing is left of the block; one step
    const line = async (id, i) => { const r = await page.locator(`${WS} [data-id="${id}"] > .la-cell`).nth(i).boundingBox(); return { x: r.x + r.width / 2, top: r.y + 2, foot: r.y + r.height - 2 }; };
    const into = async () => { const q = await line("B", (await cells("B")).length - 1); return { x: q.x + 10, y: q.foot + 6 }; };
    const cells = async (id) => { const b = (await blocks()).find((q) => q.id === id); return b && (b.extraState?.cells ?? []); };
    await hand.drag(await middle(tile("速度", "E")), await into()); await page.screenshot({ path: `tmp/board-taken-${how}.png` });
    assert.deepEqual(await board(), ["战斗", "血量", "6", "速度", "3"]);
    assert.deepEqual([await cells("B"), await cells("E"), (await blocks()).length], [["H", "S"], [], 4], "nothing is left of the block that was let go");
    await tap(page.locator("#undo")); assert.deepEqual([await cells("B"), await cells("E")], [["H"], ["S"]], "one step");
    await tap(page.locator("#redo")); assert.deepEqual([await cells("B"), await cells("E")], [["H", "S"], []]);
    { const q = await line("B", 0); await hand.drag(await middle(tile("速度")), { x: q.x, y: q.top - 4 }); } assert.deepEqual(await cells("B"), ["S", "H"], "another line of the same board");
    await tap(page.locator("#undo")); assert.deepEqual(await cells("B"), ["H", "S"]);
    // a board with variables on it is not deleted, an empty one is; what is deleted and then its board come back in their places
    const title = (id) => middle(page.locator(`${WS} [data-id="${id}"] > .la-alias, ${WS} [data-id="${id}"] .la-alias`).first());
    const away = async (id) => { await hand.press(await title(id)); await page.keyboard.press("Delete"); await page.waitForTimeout(400); };
    await away("B"); assert.deepEqual(await cells("B"), ["H", "S"]); assert.match(await page.locator("#toast").textContent(), /还有变量/);
    // its name is words on it: a tap does nothing to them, the menu of the block renames it
    await hand.press(await title("B")); await page.waitForTimeout(200); assert.equal(await page.locator("dialog[open], .blocklyHtmlInput").count(), 0);
    if (touch) await hand.press(await title("B"), 900); else { const q = await title("B"); await page.mouse.click(q.x, q.y, { button: "right" }); }
    await page.waitForTimeout(300); await tap(page.locator(".blocklyContextMenu .blocklyMenuItem", { hasText: "给板改名" })); await page.waitForTimeout(300); await type("打架");
    assert.equal((await board())[0], "打架"); assert.equal((await blocks()).find((q) => q.id === "B").fields.TITLE, "打架");
    await tap(page.locator("#undo")); assert.equal((await board())[0], "战斗");
    // its right edge: wider, and narrower than its title, which is cut; one step each
    const wide = async () => (await page.locator(`${WS} [data-id="B"] > .blocklyPath`).boundingBox()).width, asked = async () => (await blocks()).find((q) => q.id === "B").extraState.width;
    const pull = async (dx) => { const r = await page.locator(`${WS} [data-id="B"] > .blocklyPath`).boundingBox(), y = r.y + r.height - 6; await hand.drag({ x: r.x + r.width - 4, y }, { x: r.x + r.width - 4 + dx, y }); };
    const usual = await wide(); assert.equal(await asked(), undefined);
    await pull(60); assert.ok(Math.abs(await wide() - usual - 60) < 4); assert.ok(await asked() > 0);
    await page.screenshot({ path: `tmp/board-wide-${how}.png` });
    await tap(page.locator("#undo")); assert.equal(await asked(), undefined); assert.ok(Math.abs(await wide() - usual) < 1);
    const plus = async (id, name) => { await hand.press(await middle(page.locator(`${WS} [data-id="${id}"] > .la-sign`))); await page.waitForTimeout(300); await type(name); };
    const cell = async (name, what, id) => { await hand.press(await middle(tile(name, id))); await page.waitForTimeout(300); await tap(page.locator("dialog .btn", { hasText: what })); await page.waitForTimeout(400); };
    await plus("E", "体力"); const [stamina] = await cells("E"); await cell("体力", "删除变量", "E"); await away("E"); assert.equal(await cells("E"), undefined);
    await tap(page.locator("#undo")); await tap(page.locator("#undo")); assert.deepEqual(await cells("E"), [stamina]);
    await tap(page.locator("#redo")); await tap(page.locator("#redo")); assert.equal(await cells("E"), undefined);
    // the plus: a new variable of this sprite, on this board
    await plus("B", "护甲");
    let file = await now(); const armour = file.variables.find((q) => q.name === "护甲");
    assert.deepEqual([armour.spriteId, await cells("B")], [lilina.id, ["H", "S", armour.id]]);
    assert.deepEqual(await board(), ["战斗", "血量", "6", "速度", "3", "护甲", "0"]);
    // a name that is tapped: renamed, and deleted, which undo takes back with its place on the board
    await cell("护甲", "改名"); await type("盔甲"); assert.deepEqual((await board()).slice(-2), ["盔甲", "0"]); assert.equal((await now()).variables.find((q) => q.id === armour.id).name, "盔甲");
    await cell("盔甲", "删除变量"); assert.deepEqual([(await board()).slice(-2), (await now()).variables.some((q) => q.id === armour.id)], [["速度", "3"], false]);
    await tap(page.locator("#undo")); assert.deepEqual([(await board()).slice(-2), (await now()).variables.find((q) => q.id === armour.id)?.spriteId], [["盔甲", "0"], lilina.id]);
    // "let … copy" has a socket and no menu: only a name fits, and it says which variable
    await take("变量", "data_setcell", { x: 640, y: 600 });
    const socket = async () => { const r = await page.locator(`${WS} .data_setcell > g > text`, { hasText: "让" }).boundingBox(); return { x: r.x + r.width + 8, y: r.y - 4 }; };
    await take("动作", "motion_x", await socket());
    const set = async () => (await blocks()).find((b) => b.type === "data_setcell");
    assert.equal((await set()).inputs.CELL, undefined, "a value that is no name does not go in");
    await hand.drag(await middle(tile("血量")), await (async () => { const q = await socket(); return { x: q.x + 14, y: q.y + 12 }; })());
    assert.deepEqual((await set()).inputs.CELL, { block: { type: "data_get", id: (await set()).inputs.CELL.block.id, fields: { VAR: { id: "H" } } } });
    await page.screenshot({ path: `tmp/board-set-${how}.png` });
    await hand.twice(await u.grip("data_setcell", WS)); await page.waitForTimeout(400);
    assert.deepEqual((await board()).slice(1, 3), ["血量", "0"], "run, it sets the variable in its socket");

    // ---- clones: each has its own, and the board shows the one that was tapped on the stage ----
    const q = newProject(), [she, hammer] = q.sprites, number = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), words = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } });
    const spawn = (x, y, hp, next) => ({ type: "control_cloneabsolute", extraState: { outs: { actor: `born-${hp}` } }, fields: { TARGET: "_self_" }, inputs: { X: number(x), Y: number(y), GIVE_H: { shadow: { type: "la_birthvalue", fields: { TEXT: String(hp) } } } }, ...(next ? { next: { block: next } } : {}) });
    q.variables = [v("H", "血量", she, 10)];
    she.scripts.blocks = [
      { type: "data_board", id: "B", x: 60, y: 320, extraState: { cells: ["H"] } },
      { type: "event_onstage", x: 60, y: 40, next: { block: { type: "control_if", inputs: { COND: { block: { type: "op_not", inputs: { A: { block: { type: "actor_isclone" } } } } }, DO: { block: spawn(0, 120, 7, spawn(150, 120, 4)) } } } } },
      copyInitialHp(),
    ];
    await load(q);
    await tap(page.locator("#flag")); await page.waitForTimeout(500); await stageView("editor"); await page.waitForTimeout(300);
    const st = await page.locator("#stage").boundingBox(), at = ([x, y]) => ({ x: st.x + (x / 480 + 0.5) * st.width, y: st.y + (0.5 - y / 360) * st.height });
    const one = at([0, 120]), two = at([150, 120]), hp = async () => (await board()).slice(1);
    assert.deepEqual(await hp(), ["血量", "10"]);
    await hand.press(one); await page.waitForTimeout(300); assert.deepEqual(await hp(), ["克隆体 1", "血量", "7"]);
    await page.screenshot({ path: `tmp/board-clone-${how}.png` });
    // the block that names it, tapped twice, answers for the same one
    await hand.drag(await middle(tile("血量")), { x: 760, y: 700 }); await hand.twice(await u.grip("data_get", `${WS} > .blocklyBlockCanvas >`)); await page.waitForTimeout(200);
    assert.equal(await page.locator(".answer").textContent(), "7");
    await hand.press(two); await page.waitForTimeout(300); assert.deepEqual(await hp(), ["克隆体 2", "血量", "4"]);
    // what is typed goes to the one that is looked at, and to no other
    await hand.press(one); await page.waitForTimeout(300); await hand.press(await middle(value(0))); await page.waitForTimeout(300); await type("6");
    assert.deepEqual(await hp(), ["克隆体 1", "血量", "6"]);
    await hand.press(two); await page.waitForTimeout(300); assert.deepEqual(await hp(), ["克隆体 2", "血量", "4"]);
    await tap(page.locator("#sprites .card", { hasText: "莉莉娜" })); await page.waitForTimeout(300); assert.deepEqual(await hp(), ["血量", "10"], "her card is the sprite itself");
    await hand.press(await middle(value(0))); await page.waitForTimeout(300); await type("12");
    await hand.press(one); await page.waitForTimeout(300); assert.deepEqual(await hp(), ["克隆体 1", "血量", "6"], "those that are born keep what they have");
    assert.equal(String((await now()).variables[0].value), "12", "only the sprite itself is saved");
    // the one that is looked at goes while a value is being typed for it: it is said, and what is typed goes nowhere
    await hand.press(await middle(value(0))); await page.waitForTimeout(300);
    await page.locator("#stop").evaluate((e) => e.click()); await page.waitForTimeout(300);
    assert.deepEqual(await hp(), ["克隆体 1","血量","6"], "red stop keeps the selected actor");
    await page.locator("#flag").evaluate(e => e.click()); await page.waitForTimeout(300);
    assert.match(await page.locator("#toast").textContent(), /克隆体不在了/);
    await type("99");
    assert.match(await page.locator("#toast").textContent(), /没有改/); assert.deepEqual(await hp(), ["血量", "12"]);
    assert.equal(String((await now()).variables[0].value), "12");

    // ---- kept: loaded again the board is as it was; found by typing; a copy is empty; given away, it comes with variables of the same names ----
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(600);
    assert.deepEqual(await board(), ["变量板", "血量", "12"]);
    await page.mouse.move(st.x + 20, st.y + 20); await page.keyboard.press("Tab"); await page.locator(".finder input").fill("血量"); await page.waitForTimeout(200);
    assert.match(await page.locator(".finder-row").first().textContent(), /血量/); await page.keyboard.press("Enter"); await page.waitForTimeout(400);
    assert.equal((await blocks()).filter((b) => b.type === "data_get" && b.fields.VAR.id === "H").length, 2, "what was found is one more block that names it");
    const label = () => middle(page.locator(`${WS} [data-id="B"] .la-alias`).first());
    await hand.press(await label()); for (const key of ["C", "V"]) await page.keyboard.press(`${touch ? "Meta" : "Control"}+${key}`);
    await page.waitForTimeout(1200); // it is not saved at once
    let all = (await blocks()).filter((b) => b.type === "data_board");
    assert.deepEqual(all.map((b) => b.extraState), [{ cells: ["H"] }, undefined], "a variable is on one board");
    await hand.carry(await label(), async (move) => move(await middle(page.locator("#sprites .card", { hasText: "锤子" }))));
    file = await now(); const theirs = file.variables.find((t) => t.spriteId === hammer.id);
    assert.deepEqual([theirs?.name, file.sprites[1].scripts.blocks.map((b) => [b.type, b.extraState])], ["血量", [["data_board", { cells: [theirs.id] }]]]);
    assert.deepEqual(await palette(), []);
    assert.deepEqual(errors, []);
    await context.close();
  });

  // ---- shared variables are imported by whoever makes the project; what is wired is another matter ----
  both("imports", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, hand, tap, take, saved, openText, errors, context } = u, how = touch ? "touch" : "mouse";
    const WS = ".blocklySvg > .blocklyWorkspace", p = newProject(), [slime, lilina] = p.sprites; slime.name = "史莱姆"; lilina.name = "莉莉娜";
    const v = (id, name, s = null, value = 0) => ({ id, name, value, shown: false, spriteId: s?.id ?? null });
    p.variables = [v("H", "当前血量", slime, 7), v("D", "难度", null, 2), v("S", "分数"), v("C", "连击"), v("V", "音量", null, 80), v("M", "最高分")];
    slime.scripts.blocks = [{ id: "B", type: "data_board", x: 560, y: 60, extraState: { cells: ["H"] } }];
    const now = async () => { await page.waitForTimeout(800); return saved(); }, blocks = async (s = 0) => (await now()).sprites[s].scripts.blocks;
    const middle = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const load = async (q) => { await openText(writeProject(q)); if (await page.locator("dialog[open] .btn.danger").count()) { await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(700); } };
    const type = async (text) => { await page.locator("dialog input").fill(text); await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(300); };
    const said = () => page.locator("#toast").textContent(), asked = () => page.locator("dialog[open]").textContent(), answer = async (text) => { await tap(page.locator("dialog .btn", { hasText: text })); await page.waitForTimeout(400); };
    const board = page.locator(`${WS} .data_importboard`), says = async () => (await board.locator("> g > text").evaluateAll((l) => l.map((t) => { const r = t.getBoundingClientRect(); return [Math.round((r.y + r.height / 2) / 8), r.x, t.textContent.replace(/\u00a0/g, " ").trim()]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((r) => r[2])));
    const tile = (name) => board.locator("> .la-cell", { hasText: name }), menu = async (name, what) => { await hand.press(await middle(tile(name))); await page.waitForTimeout(300); await answer(what); };
    const declared = async (s = 0) => { const b = (await blocks(s)).filter((q) => q.type === "data_importboard"); assert.ok(b.length < 2); return b[0]?.extraState?.cells ?? []; };
    const bring = async (name) => { const r = await middle(tile(name)), q = await board.locator("> .la-press", { hasText: /^导入$/ }).evaluateAll((l, y) => l.map((e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }).find((b) => Math.abs(b.y - y) < 8), r.y); await hand.press(q); await page.waitForTimeout(300); };
    const card = async (name) => { await tap(page.locator("#sprites .card", { hasText: name })); await page.waitForTimeout(500); await page.screenshot({ path: "tmp/scope-put.png" }); };
    const use = (name) => says().then((t) => t[t.indexOf(name) + 2]);
    await load(p);

    // the board out of the palette: everything that is shared is on it, and nothing is imported yet. Imported with nothing wired to it, in scripts that have nothing else
    await take("变量", "data_importboard", { x: 660, y: 130 });
    assert.deepEqual(await says(), ["全局变量导入板", "已导入 0", "＋", "未导入 5 ▾", "难度", "导入", "分数", "导入", "连击", "导入", "音量", "导入", "最高分", "导入"]);
    await page.screenshot({ path: `tmp/imports-none-${how}.png` });
    for (const name of ["难度", "分数", "连击"]) await bring(name);
    assert.deepEqual(await declared(), ["D", "S", "C"]);
    assert.deepEqual(await says(), ["全局变量导入板", "已导入 3", "难度", "2", "未接线 0 处", "分数", "0", "未接线 0 处", "连击", "0", "未接线 0 处", "＋", "未导入 2 ▾", "音量", "导入", "最高分", "导入"]);
    await tap(page.locator("#undo")); assert.deepEqual(await declared(), ["D", "S"]); await tap(page.locator("#redo")); assert.deepEqual(await declared(), ["D", "S", "C"]);
    // what is not imported can be out of the way; that is only for looking
    await hand.press(await middle(board.locator("> .la-press", { hasText: "未导入" }))); assert.deepEqual((await says()).slice(-1), ["未导入 2 ▸"]); assert.deepEqual(await declared(), ["D", "S", "C"]);
    await hand.press(await middle(board.locator("> .la-press", { hasText: "未导入" }))); assert.equal((await says()).at(-1), "导入");

    // wired: change 分数 by 1, and 难度 lies about by itself
    await take("变量", "data_changecell", { x: 290, y: 420 });
    const word = async () => page.locator(`${WS} .data_changecell > g > text`, { hasText: "将" }).boundingBox();
    { const r = await word(); await hand.drag(await middle(tile("分数")), { x: r.x + r.width + 22, y: r.y + 8 }); }
    await hand.drag(await middle(tile("难度")), { x: 340, y: 560 });
    assert.deepEqual([await use("难度"), await use("分数"), await use("连击")], ["读 1 处", "读写 1 处", "未接线 0 处"]);
    const used = () => page.evaluate((w) => [...document.querySelectorAll(`${w} .la-used`)].map((e) => [...e.classList].find((c) => /^data_/.test(c))), WS);
    if (touch) await hand.press(await middle(board.locator("> .la-press", { hasText: "读写" }))); else { const q = await middle(tile("分数")); await page.mouse.move(q.x, q.y); await page.waitForTimeout(100); }
    assert.deepEqual(await used(), ["data_changecell"], "what is wired to it is lit"); await page.screenshot({ path: `tmp/imports-${how}.png` });
    if (!touch) { await page.mouse.move(700, 800); await page.waitForTimeout(100); assert.deepEqual(await used(), []); }
    // out of sight, behind the palette, it is brought back
    { const h = await page.locator("#blockly").boundingBox(), r = await word(); await page.mouse.move(h.x + h.width - 30, h.y + 40); await page.mouse.wheel(touch ? 500 : 250, 0); await page.waitForTimeout(300);
      const edge = (await page.locator(".palette-edge").boundingBox()).x; assert.ok((await word()).x < edge && r.x > edge, "gone");
      await hand.press(await middle(board.locator("> .la-press", { hasText: "读写" }))); await page.waitForTimeout(200); assert.ok((await word()).x > edge, "and back"); }

    // three things that are not the same: a block goes, the import goes, the variable goes
    await menu("分数", "移除导入"); assert.match(await said(), /还有 1 处在用/); assert.deepEqual(await used(), ["data_changecell"]); assert.deepEqual(await declared(), ["D", "S", "C"]);
    { const r = await word(); await hand.press({ x: r.x + 3, y: r.y + 4 }); } await page.keyboard.press("Delete"); await page.waitForTimeout(300);
    assert.equal(await use("分数"), "未接线 0 处"); assert.deepEqual(await declared(), ["D", "S", "C"], "the import is still there");
    await tap(page.locator("#undo")); assert.equal(await use("分数"), "读写 1 处"); await tap(page.locator("#redo")); assert.equal(await use("分数"), "未接线 0 处");
    await menu("分数", "移除导入"); assert.deepEqual(await declared(), ["D", "C"]); assert.ok((await now()).variables.some((q) => q.id === "S"), "the variable itself is still there");
    await tap(page.locator("#undo")); assert.deepEqual(await declared(), ["D", "S", "C"]); await tap(page.locator("#redo"));
    // a variable goes only when nobody imports it, wired or not
    await card("莉莉娜"); await take("变量", "data_importboard", { x: 660, y: 130 }); await bring("连击"); assert.deepEqual(await declared(1), ["C"]);
    await card("史莱姆"); await menu("连击", "删除全局变量"); assert.match(await said(), /「史莱姆」「莉莉娜」导入了「连击」/);
    await menu("连击", "移除导入"); await menu("连击", "删除全局变量"); assert.match(await said(), /^「莉莉娜」导入了「连击」/); assert.ok((await now()).variables.some((q) => q.id === "C"));
    { const q = await now(); assert.deepEqual([await declared(), await declared(1)], [["D"], ["C"]]); await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(600); assert.deepEqual((await saved()).sprites, q.sprites, "there after loading"); assert.equal(await page.locator("#bar-slot").count(), 0); }
    await card("莉莉娜"); await menu("连击", "移除导入"); await menu("连击", "删除全局变量"); assert.ok(!(await now()).variables.some((q) => q.id === "C"));
    await tap(page.locator("#undo")); assert.ok((await now()).variables.some((q) => q.id === "C"));
    // renamed for everybody
    await card("史莱姆"); await menu("难度", "改名"); await type("等级"); assert.equal((await now()).variables.find((q) => q.id === "D").name, "等级"); assert.deepEqual(await declared(), ["D"]);

    // blocks that come from elsewhere: it is asked, and "no" leaves neither the blocks nor an import
    const loose = async () => page.locator(`${WS} > .blocklyBlockCanvas > .data_get`);
    const over = async () => { await hand.carry(await middle(await loose()), async (move) => move(await middle(page.locator("#sprites .card", { hasText: "莉莉娜" })))); };
    await over(); assert.match(await asked(), /「等级」.*「莉莉娜」/); await page.screenshot({ path: `tmp/imports-ask-${how}.png` }); await answer("取消"); assert.deepEqual([(await blocks(1)).length, await declared(1)], [1, []]);
    await over(); await answer("导入"); assert.deepEqual([(await blocks(1)).length, await declared(1)], [2, ["D"]]);
    await over(); assert.equal(await page.locator("dialog[open]").count(), 0); assert.equal((await blocks(1)).length, 3);
    if (!touch) { // copied, and pasted where it is not imported and there is no board
      await hand.press(await middle(await loose())); await page.keyboard.press("Control+c"); await tap(page.locator(".director").first()); await page.waitForTimeout(500);
      const at = (await now()).sprites.findIndex((s) => s.kind === "app");
      await hand.press({ x: 700, y: 700 }); await page.keyboard.press("Control+v"); await page.waitForTimeout(400); assert.match(await asked(), /「等级」.*「导演」/); await answer("取消"); assert.deepEqual(await blocks(at), []);
      await page.keyboard.press("Control+v"); await page.waitForTimeout(400); await answer("导入"); assert.deepEqual([(await blocks(at)).map((b) => b.type).sort(), await declared(at)], [["data_get", "data_importboard"], ["D"]]);
      await page.screenshot({ path: "tmp/imports-pasted.png" });
      await tap(page.locator("#undo")); assert.deepEqual(await blocks(at), [], "one step");
    }
    // a new one, with the plus; it is not found by typing where it is not imported, and a board with imports is not deleted
    await card("史莱姆"); await hand.press(await middle(board.locator("> .la-sign", { hasText: "＋" }))); await page.waitForTimeout(300); await type("金币");
    const coin = (await now()).variables.find((q) => q.name === "金币"); assert.equal(coin.spriteId, null); assert.deepEqual(await declared(), ["D", coin.id]);
    await tap(page.locator("#undo")); assert.ok(!(await now()).variables.some((q) => q.id === coin.id)); await tap(page.locator("#redo")); assert.deepEqual(await declared(), ["D", coin.id]);
    const find = async (text) => { const s = await page.locator("#stage").boundingBox(); await page.mouse.move(s.x + 20, s.y + 20); await page.keyboard.press("Tab"); await page.locator(".finder input").fill(text); await page.waitForTimeout(200); const l = await page.locator(".finder-row").allTextContents(); await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); return l; };
    assert.deepEqual([(await find("金币")).length, (await find("最高分")).length], [1, 0]);
    await hand.press(await middle(board.locator(".la-alias").first())); await page.keyboard.press("Delete"); await page.waitForTimeout(400); assert.match(await said(), /还有导入的变量/); assert.deepEqual(await declared(), ["D", coin.id]);

    // a file that uses one without saying so is refused, and what is on screen stays
    const bad = await now(), before = bad.sprites; bad.sprites = structuredClone(before); for (const b of bad.sprites[0].scripts.blocks) if (b.type === "data_importboard") delete b.extraState;
    await openText(JSON.stringify(bad)); assert.match(await asked(), /「史莱姆」的积木用了全局变量「等级」，但是没有导入它/); await tap(page.locator("dialog .btn.main")); assert.deepEqual((await now()).sprites, before);
    assert.deepEqual(errors, []);
    await context.close();
  });

  // ---- the palette: as wide as it is made, scrolled sideways, and remembered ----
  both("palette", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, hand, grip } = u;
    const right = async () => { const r = await page.locator(".palette-edge").boundingBox(); return r.x + 5; }, pull = async (dx) => { const x = await right() + 2; await hand.drag({ x, y: 500 }, { x: x + dx, y: 500 }); };
    const usual = await right(), left = (await grip("sensing_touchingcategory", ".blocklyFlyout")).left;
    assert.ok((await grip("sensing_touchingcategory", ".blocklyFlyout")).right > usual, "a wide one sticks out"); assert.ok((await grip("motion_move", ".blocklyFlyout")).right < usual);
    await page.mouse.move(left + 20, 400); await page.mouse.wheel(300, 0); await page.waitForTimeout(300);
    const g = await grip("sensing_touchingcategory", ".blocklyFlyout"); assert.ok(g.left < left && g.right <= usual, "scrolled to its end");
    await u.category("声音"); await u.category("侦测"); assert.ok(Math.abs((await grip("sensing_touchingcategory", ".blocklyFlyout")).left - left) < 2);
    // what is planned is there to be seen: not taken out, not found
    await u.category("外观"); const planned = () => page.locator(".la-soon-pen").boundingBox(); { const q = await planned(); await hand.drag({ x: q.x + 20, y: q.y + 10 }, { x: q.x + 420, y: q.y + 60 }); } await page.waitForTimeout(300); { const q = await planned(); await hand.press({ x: q.x + 20, y: q.y + 10 }); } // a finger may have scrolled it
    assert.equal(await page.locator(".blocklySvg > .blocklyWorkspace > .blocklyBlockCanvas > .blocklyDraggable").count(), 0); assert.equal(await page.locator("dialog[open]").count(), 0);
    const [plus, minus] = [await grip("op_add", ".blocklyFlyout"), await grip("op_subtract", ".blocklyFlyout")]; assert.ok(Math.abs(plus.top - minus.top) < 2 && minus.left > plus.right, "side by side");
    await pull(60); assert.ok(Math.abs(await right() - usual - 60) < 4);
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(500); assert.ok(Math.abs(await right() - usual - 60) < 4, "remembered");
    await pull(-1000); assert.ok(await right() - left > 40, "never quite shut");
    await page.locator(".palette-edge").dispatchEvent("dblclick"); await page.waitForTimeout(200); assert.ok(Math.abs(await right() - usual) < 2);
    // one place for everybody's scripts, also past the director, who has fewer stands, and after a reload
    const height = async () => { await page.waitForTimeout(500); return (await grip("sound_play", ".blocklyFlyout")).top; }, card = (name) => u.tap(page.locator(".card", { hasText: name }));
    await u.category("声音"); await page.mouse.move(left + 20, 400); await page.mouse.wheel(0, 60); const there = await height(); assert.ok(there < 300, `scrolled to: ${there}`);
    for (const who of ["锤子", "导演", "莉莉娜"]) { await card(who); if (who !== "导演") assert.ok(Math.abs(await height() - there) < 3, who); else await page.waitForTimeout(500); }
    await page.reload(); await page.waitForSelector("#app:not([inert])"); assert.ok(Math.abs(await height() - there) < 3, "remembered");
    // what is there already is used again, and what goes by whose scripts are open is not another's
    const marks = () => page.evaluate(() => { const l = [...document.querySelectorAll(".blocklyFlyout .blocklyBlockCanvas > .blocklyDraggable")], old = l.filter((e) => e.marked).length; for (const e of l) e.marked = true; return [old, l.length]; });
    const costume = () => page.locator(".blocklyFlyout .looks_costume").first().textContent();
    await card("莉莉娜"); await page.waitForTimeout(500); const own = await costume(); await marks();
    await card("锤子"); await page.waitForTimeout(500); const other = await costume(), [old, all] = await marks(); assert.notEqual(other, own); assert.ok(old > all * 0.8 && old < all, `${old} of ${all}`);
    await card("莉莉娜"); await page.waitForTimeout(500); assert.equal(await costume(), own); assert.equal((await marks())[1], all);
    // Zoom the scripts with two fingers or the buttons. Even the captions on the scrolled shelf stay put.
    const scale = () => page.locator(".blocklySvg > .blocklyWorkspace > .blocklyBlockCanvas").evaluate((e) => e.getScreenCTM().a);
    const before = await scale(), sound = await grip("sound_play", ".blocklyFlyout"), caption = await page.locator(".la-caption").first().elementHandle();
    if (touch) {
      const cdp = await u.context.newCDPSession(page);
      const fingers = (type, d) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: d ? [{ id: 1, x: 400, y: 400 }, { id: 2, x: 400 + d, y: 400 }] : [] });
      await fingers("touchStart", 80);
      for (const d of [90, 110, 130, 150]) await fingers("touchMove", d);
      await fingers("touchEnd");
    } else {
      await u.tap(page.locator(".blocklyZoomIn .blocklyFocusRing"));
      await u.tap(page.locator(".blocklyZoomIn .blocklyFocusRing"));
    }
    assert.ok(await scale() > before * 1.1, "the scripts grew");
    assert.deepEqual(await grip("sound_play", ".blocklyFlyout"), sound);
    assert.ok(await caption.evaluate((e) => e.isConnected), "zoom did not lay out the palette again");
    await hand.drag(sound, { x: 460, y: 350 });
    const placed = await u.onCode("sound_play");
    assert.ok(placed && Math.abs(placed.x - 460) < 5 && Math.abs(placed.y - 350) < 5, "drops under the hand");
    assert.ok(placed.right - placed.left > sound.right - sound.left, "the new block takes the scale of the scripts");
    assert.deepEqual(u.errors, []); await u.context.close();
  });

  both("follow", async (touch) => {
    const u = await open({ width: 1133, height: 744 }, touch), { page, tap } = u;
    const now = async () => { await page.waitForTimeout(400); return page.evaluate(() => [document.querySelector(".tab.front span").textContent, [...document.querySelectorAll(".tab")].find((e) => !/^没/.test(e.querySelector("i").textContent)).querySelector("span").textContent, document.querySelector("#whose b").textContent]); };
    const q = JSON.parse(writeProject(sceneJump())), hammer = q.sprites.find((s) => s.name === "锤子");
    await u.openText(JSON.stringify(q)); if (await page.locator("dialog[open]").count()) await tap(page.locator("dialog .btn.danger"));
    await tap(page.locator("#flag")); assert.deepEqual(await now(), ["标题", "标题", "锤子"]);
    const r = await page.locator("#stage").boundingBox(), start = () => u.hand.press({ x: r.x + (hammer.x / q.stage.width + 0.5) * r.width, y: r.y + (0.5 - hammer.y / q.stage.height) * r.height }, 80);
    // the game goes to another scene: the box with it, the scripts not
    await start(); assert.deepEqual(await now(), ["一局", "一局", "锤子"]);
    // looked at another one meanwhile: that stays, until the game goes on again
    await tap(page.locator(".tab", { hasText: "标题" })); assert.deepEqual(await now(), ["标题", "一局", "标题"]);
    await tap(page.locator(".tab", { hasText: "一局" })); await page.locator("#flag").evaluate((e) => e.click()); assert.deepEqual(await now(), ["标题", "标题", "一局"]);
    // not while a hand is on the page: when it lets go
    const hand = (type) => page.evaluate((t) => { document.querySelector("#sprites").dispatchEvent(new PointerEvent(t, { bubbles: true })); }, type);
    await start(); await hand("pointerdown"); await page.locator("#flag").evaluate((e) => e.click()); assert.deepEqual((await now()).slice(0, 2), ["一局", "标题"]);
    await hand("pointerup"); assert.deepEqual((await now()).slice(0, 2), ["标题", "标题"]);
    assert.deepEqual(u.errors, []); await u.context.close();
  });

  // ---- boards of constants: one number for a sprite and its clones, changed on the board, only read by scripts ----
  both("constants", async (touch) => {
    const u = await open({ width: 1440, height: 900 }, touch), { page, hand, tap, take, saved, openText, errors, context, stageView } = u, how = touch ? "touch" : "mouse";
    const WS = ".blocklySvg > .blocklyWorkspace", p = newProject(), [she, hammer] = p.sprites, number = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } }), words = (TEXT) => ({ shadow: { type: "la_text", fields: { TEXT } } });
    const spawn = (x, hp, next) => ({ type: "control_cloneabsolute", extraState: { outs: { actor: `born-${hp}` } }, fields: { TARGET: "_self_" }, inputs: { X: number(x), Y: number(120), GIVE_H: { shadow: { type: "la_birthvalue", fields: { TEXT: String(hp) } } } }, ...(next ? { next: { block: next } } : {}) });
    p.variables = [{ id: "H", name: "当前血量", value: 10, shown: false, spriteId: she.id }];
    she.scripts.blocks = [
      { id: "B", type: "data_board", x: 60, y: 360, extraState: { cells: ["H"] } },
      { type: "event_onstage", x: 60, y: 40, next: { block: { type: "control_if", inputs: { COND: { block: { type: "op_not", inputs: { A: { block: { type: "actor_isclone" } } } } }, DO: { block: spawn(0, 7, spawn(150, 4)) } } } } },
      copyInitialHp(),
    ];
    const now = async () => { await page.waitForTimeout(800); return saved(); }, blocks = async (s = 0) => (await now()).sprites[s].scripts.blocks;
    const middle = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const type = async (text) => { await page.locator("dialog input").fill(text); await tap(page.locator("dialog .btn.main")); await page.waitForTimeout(300); };
    const said = () => page.locator("#toast").textContent();
    await openText(writeProject(p)); if (await page.locator("dialog[open] .btn.danger").count()) { await tap(page.locator("dialog[open] .btn.danger")); await page.waitForTimeout(700); }

    // a board out of the palette, and a constant on it with the plus
    await take("变量", "data_constantboard", { x: 700, y: 415 }); // clear of the scripts
    const C = (await blocks()).find((b) => b.type === "data_constantboard").id, on = (what, id = C) => page.locator(`${WS} [data-id="${id}"] > ${what}`);
    const values = (id) => on(".la-value", id).allTextContents(), make = async (name) => { await hand.press(await middle(on(".la-sign"))); await page.waitForTimeout(300); await type(name); };
    const edit = async (text) => { await hand.press(await middle(on(".la-value").first())); await page.waitForTimeout(300); await page.screenshot({ path: `tmp/constants-edit-${how}.png` }); await type(text); };
    await make("当前血量"); assert.match(await said(), /已经有叫「当前血量」的变量/); assert.deepEqual(await values(), []);
    await make("基础血量"); await edit("10");
    const base = (await now()).variables.find((v) => v.name === "基础血量");
    assert.deepEqual([base.value, base.constant, base.shown, base.spriteId], [10, true, false, she.id]);
    await edit("很多"); assert.match(await said(), /只能是数/); assert.deepEqual(await values(), ["10"]);

    // let go on a board of variables it does not move there, nor a variable onto this one: the block just lies there
    for (const [from, to] of [[C, "B"], ["B", C]]) {
      const r = await on(".la-cell", to).first().boundingBox(); await hand.drag(await middle(on(".la-cell", from)), { x: r.x + r.width / 2, y: r.y + r.height + 6 });
      assert.deepEqual((await blocks()).filter((b) => b.extraState?.cells).map((b) => b.extraState.cells).flat().sort(), ["H", base.id].sort()); assert.equal((await values(from)).length, 1);
      await tap(page.locator("#undo"));
    }

    // its name dragged off reads it; it goes where a value goes, and not where it is said what is changed
    await take("变量", "data_setcell", { x: 640, y: 660 });
    const word = async (text) => (await page.locator(`${WS} .blocklyBlockCanvas > .data_setcell > g > text`, { hasText: text }).boundingBox()), set = async () => (await blocks()).find((b) => b.type === "data_setcell");
    const target = async () => { const r = await word("让"); return { x: r.x + r.width + 22, y: r.y + 8 }; };
    await hand.drag(await middle(on(".la-cell")), await target());
    assert.equal((await set()).inputs.CELL, undefined); assert.equal((await blocks()).filter((b) => b.type === "data_constant").length, 1, "it lies beside it");
    await page.screenshot({ path: `tmp/constants-loose-${how}.png` });
    await tap(page.locator("#undo"));
    await hand.drag(await middle(on(".la-cell", "B")), await target()); assert.equal((await set()).inputs.CELL.block.fields.VAR.id, "H");
    { const r = await word("抄"); await hand.drag(await middle(on(".la-cell")), { x: r.x + r.width + 31, y: r.y + 8 }); } // its padlock makes it 18 wider, half of that to the left
    assert.deepEqual([(await set()).inputs.VALUE.block.type, (await set()).inputs.VALUE.block.fields.VAR.id], ["data_constant", base.id]);
    // and into what a new one is given
    { const r = await page.locator(`${WS} .la_birthvalue`).last().boundingBox(); await hand.drag(await middle(on(".la-cell")), { x: r.x + r.width / 2 + 9, y: r.y + r.height / 2 }); }
    { const hat = (await blocks()).find((b) => b.type === "event_onstage"); assert.equal(hat.next.block.inputs.DO.block.next.block.inputs.GIVE_H.block?.type, "data_constant"); }
    await tap(page.locator("#undo"));

    // seven and four: both read the same number; what was set from it does not follow
    await tap(page.locator("#flag")); await page.waitForTimeout(500); await stageView("editor"); await page.waitForTimeout(300);
    const st = await page.locator("#stage").boundingBox(), look = async (x) => { await hand.press({ x: st.x + (x / 480 + 0.5) * st.width, y: st.y + (0.5 - 120 / 360) * st.height }); await page.waitForTimeout(300); return [...await values(), ...await values("B")]; };
    assert.deepEqual([await look(0), await look(150)], [["10", "7"], ["10", "4"]]);
    await edit("12"); assert.deepEqual([await look(0), await look(150)], [["12", "7"], ["12", "4"]]);
    await page.screenshot({ path: `tmp/constants-${how}.png` });
    await hand.twice(await u.grip("data_setcell", WS + " .blocklyBlockCanvas >")); await page.waitForTimeout(400); // that runs on the sprite itself
    await tap(page.locator("#sprites .card", { hasText: "莉莉娜" })); await page.waitForTimeout(300); assert.deepEqual([...await values(), ...await values("B")], ["12", "12"]);
    await edit("15"); assert.deepEqual([...await values(), ...await values("B")], ["15", "12"]);

    // used, it is not deleted, and it is shown where; renamed, what reads it still does; the board stays too
    const cell = async (what) => { await hand.press(await middle(on(".la-cell").first())); await page.waitForTimeout(300); await tap(page.locator("dialog .btn", { hasText: what })); await page.waitForTimeout(400); };
    const was = await middle(on(".la-cell")); await cell("删除常量"); assert.match(await said(), /还有 1 处在用/); assert.deepEqual(await values(), ["15"]);
    { const r = await word("抄"), h = await page.locator("#blockly").boundingBox(), to = await middle(on(".la-cell")); assert.ok(Math.abs(r.y - h.y - h.height / 2) < 40, "the place that uses it is in the middle"); // and back again
      await page.mouse.move(h.x + h.width - 60, h.y + 60); await page.mouse.wheel(to.x - was.x, to.y - was.y); await page.waitForTimeout(300); }
    assert.ok((await now()).variables.some((v) => v.id === base.id));
    await cell("改名"); await type("满血"); assert.equal((await now()).variables.find((v) => v.id === base.id).name, "满血"); assert.match(await page.locator(`${WS} .blocklyBlockCanvas > .data_setcell`).textContent(), /满血/);

    // kept, and changed again after loading; found by typing
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(600);
    assert.deepEqual(await values(), ["15"]); await edit("20"); assert.equal((await now()).variables.find((v) => v.id === base.id).value, 20);
    await page.mouse.move(st.x + 20, st.y + 20); await page.keyboard.press("Tab"); await page.locator(".finder input").fill("满血"); await page.waitForTimeout(200);
    await page.keyboard.press("Enter"); await page.waitForTimeout(400); assert.equal((await blocks()).filter((b) => b.type === "data_constant").length, 1);
    await tap(page.locator("#undo"));

    // to another sprite: a constant of its own, with the number, on a board of constants
    await hand.carry(await u.grip("data_setcell", WS + " .blocklyBlockCanvas >"), async (move) => move(await middle(page.locator("#sprites .card", { hasText: "锤子" }))));
    const file = await now(), theirs = file.variables.find((v) => v.spriteId === hammer.id && v.constant);
    assert.deepEqual([theirs.name, theirs.value], ["满血", 20]);
    assert.deepEqual(file.sprites[1].scripts.blocks.filter((b) => b.type === "data_constantboard").map((b) => b.extraState), [{ cells: [theirs.id] }]);
    assert.equal(file.sprites[1].scripts.blocks.find((b) => b.type === "data_setcell").inputs.VALUE.block.fields.VAR.id, theirs.id);

    // nothing reads it any more: deleted, and undo brings it back with its number
    await hand.press(await u.grip("data_setcell", WS + " .blocklyBlockCanvas >")); await page.keyboard.press("Delete"); await page.waitForTimeout(300);
    await cell("删除常量"); assert.deepEqual(await values(), []); assert.ok(!(await now()).variables.some((v) => v.id === base.id));
    await tap(page.locator("#undo")); await page.waitForTimeout(300); assert.deepEqual(await values(), ["20"]); assert.equal((await now()).variables.find((v) => v.id === base.id).constant, true);
    assert.deepEqual(errors, []);
    await context.close();
  });

  // ---- other screens: nothing sticks out ----
  // ---- scenes: rows of cards, on stage and off, the three blocks, what the green flag is for ----
  part("fingers", async () => {
    const u=await open({width:1133,height:744},true,"zh-CN",process.env.WORLD_URL || server.url);
    const {page,context,hand,errors,saved}=u;
    const p=newProject(), original=p.sprites[0];
    for(let i=1;i<=14;i++){
      const costumeId="look"+i;
      p.costumes.push({...p.costumes.find(c=>c.id===original.costumeId),id:costumeId});
      p.sprites.push({...structuredClone(original),id:"copy"+i,name:"角色"+i,onStage:false,soundIds:[],costumeIds:[costumeId],costumeId});
    }
    original.onStage=false;
    await u.openText(writeProject(p));
    await u.stageView("editor");
    const box=page.locator("#sprites"), card=box.locator(".card[data-sort]").first(), stage=page.locator("#stage");
    const midpoint=async l=>{const {x,y,width,height}=await l.boundingBox();return {x:x+width/2,y:y+height/2,id:1};};
    const state=()=>card.locator("i").textContent();
    const cdp=await context.newCDPSession(page), send=(type,...touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
    await box.evaluate(e=>e.scrollTop=0);
    const from=await midpoint(card), to=await midpoint(stage);
    assert.equal(await state(),"在箱子里");
    await hand.drag(from,{x:from.x,y:from.y-94});
    assert.ok(await box.evaluate(e=>e.scrollTop)>10);
    assert.equal(await state(),"在箱子里");
    await box.evaluate(e=>e.scrollTop=0);
    for (const how of ["lost","second","blur","escape","cancel"]) {
      await send("touchStart",from);await send("touchMove",to);
      await page.locator("body > .standing").waitFor({timeout:2200});
      if (how==="lost") {
        await send("touchMove",{...to,x:to.x+10});
        await box.evaluate(el=>{for (let i=1;i<50;i++) if (el.hasPointerCapture(i))el.releasePointerCapture(i);});
        await send("touchMove",{...to,x:to.x+20});
      } else if(how==="second")await send("touchStart",to,{...to,x:to.x+80,id:2});
      else if(how==="blur")await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
      else if(how==="escape")await page.keyboard.press("Escape");
      else await send("touchCancel");
      await page.locator("body > .standing").waitFor({state:"detached",timeout:2000});
      if(how!=="cancel")await send("touchEnd");
      assert.equal(await state(),"在箱子里",how);
      assert.equal(await page.locator(".held,.away,.into").count(),0,how);
    }
    await hand.drag(from,to);await page.waitForTimeout(680);
    assert.equal(await state(),"在台上");
    assert.equal((await saved()).sprites[0].onStage,true);
    await hand.drag(to,from);
    assert.equal(await state(),"在箱子里");
    await hand.carry(from,move=>move(to));
    assert.equal(await state(),"在台上");
    assert.deepEqual(errors,[]);await context.close();
  });
  both("toybox", async touch => {
    const u = await open({width:1133,height:744}, touch, "zh-CN", process.env.WORLD_URL || server.url);
    const {page, hand, stageView, errors, context, saved} = u;
    const card = page.locator("#sprites .card[data-sort]").first(), state = () => card.locator("i").textContent();
    const onStage = async (x,y) => {
      const r = await page.locator("#stage").boundingBox();
      return { x:r.x + (x/480+.5)*r.width, y:r.y + (.5-y/360)*r.height };
    };
    const point = async (l, v=.5) => {
      const r = await l.boundingBox();
      return {x:r.x+r.width/2,y:r.y+r.height*v};
    };
    await stageView("editor");
    await hand.drag(await onStage(-80,0), await point(card));
    assert.equal(await state(),"在箱子里");
    await hand.drag(await point(card), await onStage(50,60));
    assert.equal(await state(),"在台上","a finger can take the card straight back out");
    await page.waitForTimeout(650);
    const person = (await saved()).sprites[0];
    assert.ok(person.onStage && Math.abs(person.x-50)<3 && Math.abs(person.y-60)<3);
    assert.deepEqual(errors,[]);
    await context.close();
  });
  both("scene", async (touch) => {
    const u = await open(touch ? { width: 1133, height: 744 } : { width: 1440, height: 900 }, touch);
    const { page, tap, take, onCode, saved, openText, hand, pos, stageView } = u, how = touch ? "touch" : "mouse";
    const now = async () => { await page.waitForTimeout(700); return saved(); };
    const one = (q, name) => q.sprites.find((s) => s.name === name);
    const tab = (name) => page.locator(".tab").filter({ has: page.getByText(name, { exact: true }) }), turn = (name) => tap(tab(name)), card = (name) => page.locator(".card", { hasText: name });
    const tabs = () => page.locator(".tab span").allTextContents(), box = () => page.locator("#sprites .card[data-id] > span").allTextContents();
    const front = () => page.locator(".tab.front span").textContent(), whose = () => page.locator("#whose > :not(img, button)").allTextContents();
    const state = (name) => card(name).locator("i").textContent(), lit = () => page.locator(".tab").evaluateAll((l) => l.filter((e) => !/^没/.test(e.querySelector("i").textContent)).map((e) => e.querySelector("span").textContent)), opening = () => page.locator(".tab:has(svg) span").allTextContents();
    const editScene = async (name) => { if (!(await page.locator(".tab.on", { hasText: name }).count())) await turn(name); await u.turn("looks"); await page.waitForTimeout(200); }, director = page.locator(".director"), addScene = page.locator("#scenes .add");
    const colour = (l) => l.evaluate((e) => getComputedStyle(e).getPropertyValue("--c"));
    const ok = () => tap(page.locator("dialog .sheet-row .btn.main"));
    const view = () => page.locator('#tabs [aria-pressed="true"]').getAttribute("data-value"), said = () => page.locator("#toast").textContent();
    const middle = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const at = async (x, y) => { const r = await page.locator("#stage").boundingBox(); return { x: r.x + (x / 480 + 0.5) * r.width, y: r.y + (0.5 - y / 360) * r.height }; };
    /** Whether anything but the ground is drawn there. */
    const drawn = async (x, y) => { await page.waitForTimeout(100); return page.evaluate(([fx, fy]) => { const c = document.querySelector("#stage"), g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d"); g.drawImage(c, -Math.round(fx * c.width), -Math.round(fy * c.height)); const d = g.getImageData(0, 0, 1, 1).data; return d[0] < 180 || d[1] < 200 || d[2] < 200; }, [x / 480 + 0.5, 0.5 - y / 360]); };
    const near = (a, b, what) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) <= 3), `${what}: ${a}, not ${b}`);
    /** From the box to a spot on the page. */
    const carry = async (name, goal, look) => {
      await card(name).scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      await hand.carry(await middle(card(name)), (move) => move(goal), look);
    };
    const load = async (q) => { await openText(JSON.stringify(q)); if (await page.locator("dialog[open]").count()) { await tap(page.locator("dialog .btn.danger")); await page.waitForTimeout(700); } };

    // a new project is one scene with everybody in it, and it plays; the only scene stays
    assert.deepEqual([await tabs(), await front(), await box(), await whose(), await opening()], [["舞台"], "舞台", ["莉莉娜", "锤子"], ["莉莉娜", "舞台"], ["舞台"]]);
    await tap(page.locator("#whose button")); await page.locator("dialog input").fill("小莉"); await ok(); assert.deepEqual([await box(), await whose()], [["小莉", "锤子"], ["小莉", "舞台"]]);
    await tap(page.locator("#whose button")); await page.locator("dialog input").fill("莉莉娜"); await ok(); assert.deepEqual(await box(), ["莉莉娜", "锤子"]);
    await tap(page.locator("#flag")); await page.waitForTimeout(200);
    assert.deepEqual([await lit(), await view()], [["舞台"], "game"]);
    await tap(page.locator("#stop")); await stageView("editor");
    await editScene("舞台");
    assert.equal(await page.locator("#page .costume").count(), 0);
    assert.ok(await page.locator("#page .btn.danger", { hasText: "删除场景" }).isDisabled());
    assert.match(await page.locator("#page").textContent(), /只剩这一个场景/);
    await u.turn("scripts");
    // every card is a square, and all are of one size
    const sizes = await page.locator(".card").evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }));
    assert.equal(sizes.length, 6); assert.ok(sizes.flat().every((v) => Math.abs(v - sizes[0][0]) < 0.5), String(sizes));

    await tap(addScene);
    let q = await now();
    assert.equal(one(q, "场景").kind, "scene");
    assert.deepEqual([await tabs(), await front(), await box(), await whose()], [["舞台", "场景"], "场景", [], ["场景"]]);
    assert.deepEqual([await opening(), "openingSceneId" in q], [["舞台"], false], "the game still begins with the first one");
    // each has a colour of its own: the card, the box and the strip over the scripts; it is chosen in its window, and kept
    assert.notEqual(one(q, "场景").colour, one(q, "舞台").colour);
    for (const l of [tab("场景"), page.locator("#folder"), page.locator("#strip")]) assert.equal(await colour(l), one(q, "场景").colour);
    await u.turn("looks"); await tap(page.locator(".colours button").nth(3)); await u.turn("scripts");
    q = await now(); for (const l of [tab("场景"), page.locator("#folder"), page.locator("#strip")]) assert.equal(await colour(l), one(q, "场景").colour);
    assert.equal(await colour(tab("舞台")), one(q, "舞台").colour);
    await tap(page.locator("#sprites .add"));
    await tap(page.locator(".gallery .btn", { hasText: "平台" }));
    q = await now();
    const scene = one(q, "场景").id;
    assert.equal(one(q, "平台").parentId, scene, "it goes into the box in front");
    assert.deepEqual([await box(), await whose()], [["平台"], ["平台", "场景"]]);
    assert.ok(await drawn(0, 0)); assert.ok(!(await drawn(110, 0)), "nothing of the other scene's on this one's stage");
    await page.screenshot({ path: `tmp/scene-${how}.png` });

    // one tap on a scene: its box, its stage and its scripts. What is played stays
    await turn("舞台");
    assert.deepEqual([await box(), await whose(), await lit(), await page.locator(".tab.front.on").count(), await page.locator(".card.on").count()], [["莉莉娜", "锤子"], ["舞台"], ["舞台"], 1, 1]);
    assert.ok(await drawn(110, 0), "the hammer");
    assert.deepEqual((await now()).sprites, q.sprites);
    // the director: only the scripts are others; the box and the stage stay as they are
    await tap(card("锤子")); await tap(director);
    assert.deepEqual([await front(), await box(), await whose(), await page.locator(".card.on").count(), await page.locator(".director.on").count()], ["舞台", ["莉莉娜", "锤子"], ["导演"], 1, 1]);
    assert.notEqual(await colour(page.locator("#strip")), await colour(page.locator("#folder")));
    assert.ok(await drawn(110, 0), "still the hammer");
    // once more on what is chosen changes nothing
    await page.waitForTimeout(500); await turn("舞台"); await page.waitForTimeout(500); await turn("舞台"); assert.deepEqual([await front(), await whose(), await page.locator("dialog[open]").count()], ["舞台", ["舞台"], 0]);
    await turn("场景"); await tap(card("平台"));
    q = await now();
    assert.equal(one(q, "锤子").onStage, true);

    // off the stage into the box, where she keeps her place; out of the box to where she is let go. On the way the picture leaves the stage with the hand
    const outside = page.locator(".outside .standing"), goal = await middle(card("平台"));
    await hand.carry(await at(0, 0), async (move) => move(goal), async () => {
      await page.waitForTimeout(150);
      const m = await middle(outside); assert.ok(Math.hypot(m.x - goal.x, m.y - goal.y) < 4, `with the hand: ${m.x}, ${m.y}, not ${goal.x}, ${goal.y}`);
      await page.screenshot({ path: `tmp/scene-out-${how}.png` });
    });
    assert.equal(await outside.count(), 0);
    assert.equal(await state("平台"), "在箱子里");
    q = await now();
    assert.deepEqual([one(q, "平台").onStage, one(q, "平台").x, one(q, "平台").y], [false, 0, 0]);
    assert.ok(!(await drawn(0, 0)), "not even faintly");
    await page.screenshot({ path: `tmp/scene-box-${how}.png` });
    await carry("平台", await at(100, 60), async () => { assert.deepEqual([await page.locator(".standing").count(), await page.locator(".held").isVisible()], [1, false], "the picture itself, where it will stand"); await page.screenshot({ path: `tmp/scene-carry-${how}.png` }); });
    assert.equal(await state("平台"), "在台上"); near(await pos("平台"), [100, 60], "where she was let go");
    assert.equal(one(await now(), "平台").onStage, true); assert.ok(await drawn(100, 60));
    assert.equal(await page.locator(".held, .standing, .into").count(), 0);
    // given up half way, and with the game on the stage
    await carry("平台", await at(-100, 0), () => page.keyboard.press("Escape")); near(await pos("平台"), [100, 60], "Esc");
    await stageView("game");
    await carry("平台", await at(-100, 0)); near(await pos("平台"), [100, 60], "the game is not where things are put");
    assert.match(await said(), /摆放/);

    // tapped twice: the stage goes to where she is. Once: only her scripts
    q = await now(); one(q, "平台").x = 1500; one(q, "平台").y = -700; await load(q);
    assert.equal(await front(), "舞台", "the one that the game begins with");
    await turn("场景");
    await stageView("game");
    await tap(card("平台")); await page.waitForTimeout(500); assert.equal(await view(), "game");
    await hand.twice(await middle(card("平台")));
    await page.screenshot({ path: `tmp/scene-find-${how}.png` });
    assert.deepEqual([await view(), await page.locator("dialog[open]").count()], ["editor", 0]);
    await page.waitForTimeout(900); assert.ok(await drawn(0, 0), "in the middle");
    await turn("舞台"); assert.equal(one(await now(), "舞台").camera.x, 0);
    await turn("场景"); assert.equal(one(await now(), "场景").camera.x, 1500);
    await tap(page.locator("#undo")); await page.waitForTimeout(650);

    // the blocks: bring the scene on by its name, from the director's own scripts
    await tap(director);
    q = await now();
    assert.equal(q.sprites.filter((s) => s.kind === "app").length, 1); assert.deepEqual(await whose(), ["导演"]);
    const palette = (await page.locator(".blocklyToolboxCategory").allTextContents()).map((t) => t.trim());
    assert.ok(!palette.some((t) => ["动作", "外观", "镜头", "对话"].includes(t)), palette.join()); await u.category("生命周期"); // the blocks of a place, of looks and of the camera are not offered
    assert.deepEqual(await Promise.all(["motion_move", "looks_say", "camera_x", "scene_enter"].map(async (t) => !!(await u.grip(t, ".blocklyFlyout")))), [false, false, false, true], "it has no place, no looks and no camera");
    await take("生命周期", "scene_enter", { x: 520, y: 200 });
    await page.screenshot({ path: `tmp/scene-blocks-${how}.png` });
    await tap(page.locator(".blocklySvg > .blocklyWorkspace .scene_enter .blocklyDropdownField:not(.la-swap) .blocklyDropdownRect, .blocklySvg > .blocklyWorkspace .scene_enter .blocklyDropdownField:not(.la-swap)").first());
    await page.waitForTimeout(300);
    assert.deepEqual((await page.locator(".blocklyMenuItem").allTextContents()).map((t) => t.trim()), ["我", "我所在的场景", "舞台", "场景"], "nobody is in a scene with it");
    await tap(page.locator(".blocklyMenuItem").last());
    q = await now();
    assert.equal(q.sprites.find((s) => s.kind === "app").scripts.blocks[0].fields.TARGET, scene);
    await turn("场景"); await tap(card("平台"));
    await take("生命周期", "scene_leave", { x: 520, y: 300 });
    await hand.twice(await onCode("scene_leave")); // "myself"
    assert.equal(await state("平台"), "在箱子里", "the box goes along with the scripts");

    // the flags: a scene's plays that one and leaves the director alone, the director's is the whole game
    const start = (id) => ({ type: "event_onstage", id: `f${id}`, x: 60, y: 60, next: { block: { type: "data_changecell", id, inputs: { CELL: { block: { type: "data_get", fields: { VAR: { id } } } }, VALUE: { shadow: { type: "la_number", fields: { NUM: 1 } } } } } } });
    q = await now();
    q.variables = ["director", "one", "two"].map((id) => ({ id, name: id, value: 0, shown: true, spriteId: null }));
    q.sprites.find((s) => s.kind === "app").scripts.blocks = [start("director"), imports(300, "director")]; one(q, "舞台").scripts.blocks = [start("one"), imports(300, "one")]; one(q, "场景").scripts.blocks = [start("two"), imports(300, "two")];
    await load(q);
    const counts = async () => (await now()).variables.map((v) => v.value);
    await turn("场景"); await tap(page.locator("#flag-scene"));
    assert.deepEqual([await counts(), await lit(), await front(), await view()], [[0, 0, 1], ["舞台","场景"], "场景", "game"]);
    assert.deepEqual([await state("舞台"), await state("场景")].map((t) => /^没/.test(t)), [false, false]);
    await turn("舞台"); await tap(page.locator("#flag-scene"));
    assert.deepEqual([await counts(), await lit()], [[0, 1, 1], ["舞台","场景"]]);
    await tap(page.locator("#flag"));
    assert.deepEqual([await counts(), await lit()], [[1, 2, 1], ["舞台"]], "from the opening on");
    // the opening is the first card: another one is dragged there, and it is kept
    await hand.carry(await middle(tab("场景")), async (move) => move(await middle(tab("舞台"))), () => page.screenshot({ path: `tmp/scene-sort-${how}.png` }));
    assert.deepEqual([await tabs(), await opening(), await front(), await whose()], [["场景", "舞台"], ["场景"], "舞台", ["舞台"]]);
    await tap(page.locator("#flag"));
    assert.deepEqual([await counts(), await lit()], [[2, 2, 2], ["场景"]]);
    await page.reload(); await page.waitForSelector("#app:not([inert])"); await page.waitForTimeout(400);
    assert.deepEqual([await tabs(), await opening(), await front()], [["场景", "舞台"], ["场景"], "场景"]);

    // a scene with someone in it stays; empty, and with no block for it, it goes
    await editScene("场景");
    await tap(page.locator("#page .btn.danger", { hasText: "删除场景" }));
    assert.match(await said(), /还有角色/);
    await tap(page.locator("#whose button")); await page.locator("dialog .field").fill("一局");
    await ok(); await page.waitForTimeout(200);
    assert.deepEqual(await tabs(), ["一局", "舞台"]);
    await u.turn("scripts"); await tap(addScene); assert.equal(await front(), "场景");
    await editScene("场景");
    await tap(page.locator("#page .btn.danger", { hasText: "删除场景" })); await page.waitForTimeout(150);
    await tap(page.locator("dialog .btn.danger", { hasText: "删除场景" })); await page.waitForTimeout(300); await u.turn("scripts");
    assert.deepEqual([await tabs(), await front(), await opening()], [["一局", "舞台"], "一局", ["一局"]]);

    // the bin: a press only says what it is for; from the box or from the stage it asks, and she is as she was if the answer is no
    await turn("舞台"); const bin = page.locator("#bin"), danger = page.locator("dialog .btn.danger");
    await tap(bin); assert.match(await said(), /垃圾桶/); assert.equal(await page.locator("dialog[open]").count(), 0);
    await tap(page.locator("#sprites .add")); await tap(page.locator(".gallery .btn", { hasText: "平台" })); await page.waitForTimeout(300);
    const [thrown] = (await box()).slice(-1), before = (await now()).sprites;
    await tap(card("莉莉娜")); await stageView("editor");
    await carry(thrown, await middle(bin), async () => { assert.equal(await page.locator("#bin.into").count(), 1); await page.screenshot({ path: `tmp/scene-bin-${how}.png` }); });
    assert.match(await page.locator("dialog").textContent(), new RegExp(thrown)); assert.equal(await page.locator("#bin.into").count(), 0);
    await tap(page.locator("dialog .btn", { hasText: "取消" })); assert.deepEqual((await now()).sprites, before);
    await hand.carry(await at(0, 0), async (move) => move(await middle(bin)), async () => { await page.waitForTimeout(150); assert.deepEqual([await page.locator("#bin.into").count(), await page.locator("#folder.into").count()], [1, 0]); });
    await tap(page.locator("dialog .btn", { hasText: "取消" })); assert.deepEqual((await now()).sprites, before, "back where it stood");
    await tap(card("莉莉娜")); await carry(thrown, await middle(bin)); await tap(danger); await page.waitForTimeout(300);
    assert.deepEqual([await box(), await whose()], [["莉莉娜", "锤子"], ["莉莉娜", "舞台"]], "who was chosen still is");
    // let go past the edge, where nothing is: she stays at the edge
    await hand.drag(await at(110, 0), { x: (await at(110, 0)).x, y: 3 }); assert.equal(one(await now(), "锤子").onStage, true); assert.ok((await pos("锤子"))[1] <= 190, "within reach");
    // the cards in the box change places as well, which is also who is drawn over whom; given up it is as it was
    await turn("舞台");
    await hand.carry(await middle(card("锤子")), async (move) => move(await middle(card("莉莉娜"))), () => page.keyboard.press("Escape")); assert.deepEqual(await box(), ["莉莉娜", "锤子"]);
    await hand.carry(await middle(card("锤子")), async (move) => move(await middle(card("莉莉娜"))));
    q = await now(); assert.deepEqual([await box(), q.sprites.filter((s) => s.parentId === one(q, "舞台").id).map((s) => s.name)], [["锤子", "莉莉娜"], ["锤子", "莉莉娜"]]);
    await hand.carry(await middle(card("锤子")), async (move) => move(await middle(page.locator("#sprites .add")))); assert.deepEqual(await box(), ["莉莉娜", "锤子"], "to the end");

    // onto the card of a scene: she belongs there from now on. Her own is no news
    await tap(card("锤子")); await page.waitForTimeout(500);
    const into = () => page.locator(".tab.into span").allTextContents();
    await carry("锤子", await middle(tab("舞台")), async () => assert.deepEqual(await into(), []));
    // nor is the director's a place for anybody
    await carry("锤子", await middle(director), async () => assert.deepEqual(await into(), []));
    assert.deepEqual([await box(), await page.locator("dialog[open]").count()], [["莉莉娜", "锤子"], 0]);
    await carry("锤子", await middle(tab("一局")), async () => { assert.deepEqual(await into(), ["一局"]); await page.screenshot({ path: `tmp/scene-move-${how}.png` }); });
    q = await now();
    assert.equal(one(q, "锤子").parentId, scene);
    assert.match(await said(), /锤子.*一局/);
    assert.deepEqual([await front(), await box(), await whose()], ["一局", ["锤子", "平台"], ["锤子", "一局"]], "she was the chosen one: the box goes along with the scripts");
    await turn("舞台"); assert.deepEqual(await box(), ["莉莉娜"]);

    // blocks held on the card of a scene: its box opens, someone in it gets a copy, and then it is as before
    await tap(card("莉莉娜")); await take("外观", "looks_hide", { x: 520, y: 300 }); await page.waitForTimeout(700);
    const g = await onCode("looks_hide");
    await hand.carry({ x: g.x, y: g.y }, async (move) => { await move(await middle(tab("一局"))); await page.waitForTimeout(700); assert.equal(await front(), "一局"); await move(await middle(card("锤子"))); },
      async () => { assert.equal(await page.locator(".card.drop").count(), 1); await page.screenshot({ path: `tmp/scene-give-${how}.png` }); });
    q = await now();
    assert.deepEqual([one(q, "锤子").scripts.blocks.map((b) => b.type), one(q, "莉莉娜").scripts.blocks.map((b) => b.type), await whose()], [["looks_hide"], ["looks_hide"], ["莉莉娜", "舞台"]]); assert.equal(await front(), "舞台");
    // let go on the card of another scene itself: nothing is given, and here it is back in its place
    await hand.carry({ x: g.x, y: g.y }, async (move) => move(await middle(tab("一局"))));
    q = await now();
    assert.deepEqual([q.sprites.map((s) => s.scripts.blocks.length).reduce((a, b) => a + b), Math.round((await onCode("looks_hide")).x)], [9, Math.round(g.x)]);
    if (touch) { // a finger that does not wait scrolls
      await turn("一局");
      for (let i = 0; i < 3; i++) { await tap(page.locator("#sprites .add")); await tap(page.locator(".gallery .btn", { hasText: "平台" })); await page.waitForTimeout(300); }
      q = await now();
      const list = page.locator("#sprites"); await list.evaluate((e) => { e.scrollTop = 0; });
      const c = await middle(card("锤子")); await hand.drag(c, { x: c.x, y: c.y - 120 }); await page.waitForTimeout(700);
      assert.ok(await list.evaluate((e) => e.scrollTop) > 10);
      assert.deepEqual((await now()).sprites, q.sprites);
    }

    // the platform game with a title: the hammer starts a round
    await load(JSON.parse(writeProject(sceneJump())));
    assert.deepEqual([await tabs(), await front(), await box(), await whose()], [["标题", "一局"], "标题", ["锤子"], ["锤子", "标题"]]);
    await tap(page.locator("#flag"));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `tmp/scene-title-${how}.png` });
    await tap(page.locator("#stage")); await page.waitForTimeout(500);
    assert.deepEqual(await lit(), ["一局"]); assert.equal(await front(), "一局", "the box goes along with the game");
    assert.deepEqual([await box(), await state("平台"), await state("莉莉娜")], [["平台", "铺台阶的", "莉莉娜"], "在箱子里", "在台上"]);
    await page.screenshot({ path: `tmp/scene-round-${how}.png` });
    await tap(page.locator("#stop"));
    q = await now(); // saved once it has come to rest
    assert.deepEqual([one(q, "标题").onStage, one(q, "一局").onStage, one(q, "平台").onStage], [false, true, false]);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  part("pace", async () => { // what a round of a loop takes: its menu, its number, where they go when it becomes another loop; the tempo, and who sets it
    const u = await open({ width: 1366, height: 1024 }), { page, saved, errors } = u, WS = ".blocklySvg > .blocklyWorkspace", num = (NUM) => ({ shadow: { type: "la_number", fields: { NUM } } });
    const blocks = async () => { await page.waitForTimeout(700); return (await saved()).sprites[0].scripts.blocks; }, loop = async () => (await blocks()).find((b) => b.id === "hat").next.block;
    const menu = async (id, css, text) => { await page.locator(`${WS} [data-id="${id}"] > ${css}`).first().click(); await page.locator(".blocklyDropDownDiv .blocklyMenuItem").first().waitFor(); const all = await page.locator(".blocklyDropDownDiv .blocklyMenuItem").allTextContents(); await page.locator(".blocklyDropDownDiv .blocklyMenuItem", { hasText: text }).first().click(); await page.waitForTimeout(200); return all.map((t) => t.trim()); };
    const pace = async (text) => { const r = await page.locator(`${WS} [data-id="loop"] > .blocklyPath`).first().boundingBox(); await page.mouse.click(r.x + 3, r.y + r.height / 2); await page.waitForTimeout(500); return menu("loop", ".blocklyDropdownField:not(.la-swap)", text); }, clocks = (id) => page.locator(`${WS} [data-id="${id}"] > .la-sign-of .la-icon`).count();
    const q = newProject(), count = { id: "count", type: "op_abs", inputs: { A: num(-4) } }, wait = (id, type, inputs, fields = {}) => ({ id, type, inputs, fields });
    const list = [wait("w1", "control_wait", { SECS: num(1) }), wait("w2", "control_waitframes", { FRAMES: num(1) }), wait("w3", "control_waitbeats", { BEATS: num(0.5) }), wait("w4", "looks_sayfor", { TEXT: { shadow: { type: "la_text", fields: { TEXT: "啊" } } }, SECS: num(2) }), wait("w5", "motion_move", { STEPS: num(10) })];
    q.sprites[0].scripts.blocks = [{ id: "hat", type: "event_onstage", x: 60, y: 60, next: { block: { id: "loop", type: "control_repeat", fields: { PACE: "beats" }, inputs: { TIMES: num(3), EVERY: { ...num(1), block: count }, DO: { block: list.reduceRight((next, b) => ({ ...b, ...(next ? { next: { block: next } } : {}) }), null) } } } } },
      ...["frame", "none"].flatMap((PACE, i) => ["control_forever", "control_while", "control_dountil"].map((type, k) => ({ id: `${type}${PACE}`, type, x: 400, y: 60 + 130 * (k + 3 * i), fields: { PACE }, inputs: {} })))];
    await u.openText(writeProject(q)); await page.waitForTimeout(900);
    await page.screenshot({ path: "tmp/pace.png" });
    for (const [id, n] of [["loop", 1], ["w1", 1], ["w2", 1], ["w3", 1], ["w4", 1], ["w5", 0], ["control_foreverframe", 1], ["control_forevernone", 0]]) assert.equal(await clocks(id), n, id);
    // in the same place on all of them: right at the beginning
    const lead = (id) => page.evaluate(([w, i]) => { const b = document.querySelector(`${w} [data-id="${i}"]`); return Math.round(b.querySelector(":scope > .la-sign-of .la-icon").getBoundingClientRect().x - b.querySelector(":scope > .blocklyPath").getBoundingClientRect().x); }, [WS, id]);
    const at = await lead("w1"); for (const id of ["loop", "control_foreverframe", "control_whileframe", "control_dountilframe"]) assert.ok(Math.abs(await lead(id) - at) <= 1, `${id}: ${await lead(id)}, not ${at}`);

    // nothing to count: the socket is gone, and the block in it is put next to it. One undo
    assert.deepEqual(await pace("不等"), ["不等", "每一帧", "每一拍", "每几帧", "每几拍"]);
    let b = await loop(); assert.deepEqual([b.fields.PACE, b.inputs.EVERY, b.inputs.TIMES.shadow.fields.NUM], ["none", undefined, 3]); assert.ok((await blocks()).some((k) => k.id === "count")); assert.equal(await clocks("loop"), 0);
    await page.screenshot({ path: "tmp/pace-none.png" });
    await page.keyboard.press("Control+z"); b = await loop(); assert.deepEqual([b.fields.PACE, b.inputs.EVERY.block.id, b.inputs.DO.block.id], ["beats", "count", "w1"]);
    await pace("每几帧"); b = await loop(); assert.deepEqual([b.fields.PACE, b.inputs.EVERY.block.id], ["frames", "count"]);
    // another loop: what its rounds take goes with it, also when that is nothing
    await menu("loop", ".la-swap", "当"); b = await loop(); assert.deepEqual([b.type, b.fields.PACE, b.inputs.EVERY.block.id, b.inputs.DO.block.id], ["control_while", "frames", "count", "w1"]);
    await pace("不等"); await menu("loop", ".la-swap", "一直重复"); b = await loop(); assert.deepEqual([b.type, b.fields.PACE, b.inputs.EVERY], ["control_forever", "none", undefined]);
    // that one is called by it, and its menu has the other loops as well
    assert.deepEqual(await pace("每几拍"), ["每一帧", "每一拍", "每几帧", "每几拍", "一直重复", "重复 … 次", "当 … 时重复", "重复，直到 …", "让 i 从 … 数到 …"]); b = await loop(); assert.deepEqual([b.fields.PACE, b.inputs.EVERY.shadow.fields.NUM, b.inputs.DO.block.id], ["beats", 2, "w1"]);
    await pace("每一帧"); b = await loop(); assert.deepEqual([b.type, b.fields.PACE, b.inputs.EVERY], ["control_forever", "frame", undefined]); await page.screenshot({ path: "tmp/pace-frame.png" });

    // out of the palette: forever takes a frame, the others nothing
    await u.take("控制", "control_forever", { x: 300, y: 660 }); await u.take("控制", "control_repeat", { x: 300, y: 800 });
    await page.screenshot({ path: "tmp/pace-palette.png" });
    const fresh = (await blocks()).filter((k) => /control_(forever|repeat)$/.test(k.type) && !/none|frame/.test(k.id)); assert.deepEqual(fresh.map((k) => [k.type, k.fields.PACE]).sort(), [["control_forever", "frame"], ["control_repeat", "none"]]);

    // the tempo is a setting of the project, and only the director has the block
    await u.category("协程和消息"); const has = (type) => page.locator(`.blocklyFlyout .${type}`).count();
    assert.deepEqual([await has("control_settempo"), await has("control_beat")], [0, 1]); await page.screenshot({ path: "tmp/pace-messages.png" });
    await u.menu("project"); const field = page.getByLabel("一分钟几拍");
    await page.screenshot({ path: "tmp/pace-settings.png" });
    await field.fill("9000"); await field.press("Enter"); assert.equal(await field.inputValue(), "120"); await field.fill("90.5"); await field.press("Enter"); await page.waitForTimeout(700);
    assert.equal((await saved()).beatsPerMinute, 90.5);
    assert.deepEqual(errors, []);
    await u.context.close();
  });
  part("loops", async () => { // where a sound loops: dragged, typed, listened to, saved, and played like that by the block
    const u = await open({ width: 744, height: 1133 }, true), { page, tap, hand, saved, openText } = u;
    const rate = 8000, n = rate * 4, wav = Buffer.alloc(44 + n * 2); // four seconds that get louder each second
    wav.write("RIFF", 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.sin(i / 6) * 7000 * (1 + Math.floor(i / rate))), 44 + i * 2);
    const q = newProject(), her = q.sprites.find((s) => s.name === "莉莉娜"), id = her.soundIds[0], one = () => saved().then((p) => p.sounds.find((s) => s.id === id));
    q.sounds.find((s) => s.id === id).data = `data:audio/wav;base64,${wav.toString("base64")}`;
    her.scripts.blocks = [{ type: "event_onstage", x: 40, y: 40, next: { block: { type: "sound_playloop", inputs: { SOUND: { shadow: { type: "la_sound", fields: { SOUND: id } } } } } } }];
    await openText(JSON.stringify(q));
    if (await page.locator("dialog[open]").count()) { await page.locator("dialog .btn.danger").click(); await page.waitForTimeout(800); }
    const heard = () => page.evaluate(() => window.heard.at(-1)), flag = () => tap(page.locator("#flag"));
    await u.edit("莉莉娜", "sounds"); await page.waitForTimeout(300);
    const loop = page.locator(".costume.sound .btn", { hasText: "循环" }), window_ = page.locator("dialog").last(), end = (name) => window_.locator(".btn", { hasText: name });
    await loop.scrollIntoViewIfNeeded(); await tap(loop); await page.waitForTimeout(300);
    assert.equal(await end("循环整个声音").isDisabled(), true);
    const r = await window_.locator(".loop-view").first().boundingBox(), y = r.y + 40;
    await hand.drag({ x: r.x + 4, y }, { x: r.x + 4 + r.width / 4, y });
    await page.waitForTimeout(600);
    assert.ok(Math.abs((await one()).loop.from - 1) < 0.03, JSON.stringify((await one()).loop)); assert.equal((await one()).loop.to, 4);
    await tap(end("循环终点")); await page.locator("dialog.ask input").fill("3"); await tap(page.locator("dialog.ask .btn.main")); await page.waitForTimeout(600);
    assert.equal((await one()).loop.to, 3);
    // the wave under the finger goes with it: to the left on the right side is later
    const j = await window_.locator(".loop-view.join").boundingBox(), from = (await one()).loop.from;
    await hand.drag({ x: j.x + j.width * 0.9, y: j.y + 40 }, { x: j.x + j.width * 0.7, y: j.y + 40 }); await page.waitForTimeout(600);
    assert.ok(Math.abs((await one()).loop.from - from - 0.1) < 0.01, `${from} → ${(await one()).loop.from}`);
    await tap(end("听接头")); await page.waitForTimeout(200);
    const { from: a, to: b } = (await one()).loop, near = (x, w) => assert.ok(Math.abs(x - w) < 0.001, `${x}, not ${w}`);
    let h = await heard(); near(h.loop[0], a); near(h.loop[1], b); near(h.at, Math.max(a, b - 2)); assert.equal(h.ended, false);
    await page.screenshot({ path: "tmp/loops.png" });
    await tap(window_.locator(".btn.main")); await page.waitForFunction(() => window.heard.at(-1).ended, null, { timeout: 5000 }); // shut: silent
    assert.match(await loop.getAttribute("class"), /has/);
    await page.screenshot({ path: "tmp/loops-row.png" });
    await u.turn("scripts"); await flag(); await page.waitForTimeout(400);
    h = await heard(); near(h.loop[0], a); near(h.loop[1], b); assert.equal(h.at, 0, "from the beginning of the sound"); assert.equal(h.ended, false);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });
  part("film", async () => { // the stage as a video: fixed size, with sound, whatever happens to the stage on screen
    const u = await open({ width: 1133, height: 744 }, false);
    const { page, tap, take, onCode, hand } = u, button = page.locator("#film");
    await take("声音", "sound_play", { x: 420, y: 200 });
    const before = await button.boundingBox();
    await page.evaluate(() => { const o = HTMLCanvasElement.prototype.captureStream; HTMLCanvasElement.prototype.captureStream = function (...a) { window.filmed = this; return o.apply(this, a); }; });
    await tap(button); await page.waitForTimeout(300);
    assert.equal(await button.getAttribute("aria-pressed"), "mixed", "nothing runs yet: it waits");
    assert.equal(await page.evaluate(() => window.filmed), undefined);
    await page.screenshot({ path: "tmp/film-ready.png" });
    await tap(button);
    assert.equal(await button.getAttribute("aria-pressed"), "false", "changed one's mind");
    await tap(button);
    await hand.twice(await onCode("sound_play")); // a script of a single frame is enough
    // with alpha the MP4 of Edge on Windows comes out too light; this browser makes no MP4, so ask the canvas
    assert.equal(await page.evaluate(() => window.filmed.getContext("2d").getContextAttributes().alpha), false);
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    assert.deepEqual(await button.boundingBox(), before, "the button stays where it is");
    assert.match(await button.locator("small").textContent(), /^0:0\d$/, "a clock");
    await page.waitForTimeout(800);
    await tap(page.locator("#big")); await page.waitForTimeout(700); // the stage on screen changes size half way
    await tap(page.locator("#big")); await hand.twice(await onCode("sound_play")); await page.waitForTimeout(700); // a second sound after the first is over
    await tap(page.locator("#big")); await page.waitForTimeout(300);
    await page.screenshot({ path: "tmp/film-running.png" });
    await tap(button);
    const box = page.locator("dialog[open]");
    await box.waitFor();
    await page.screenshot({ path: "tmp/film-done.png" });
    await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
    await page.mouse.click(5, 5);
    assert.ok(await box.isVisible(), "only a button puts the film away");
    const [d] = await Promise.all([page.waitForEvent("download"), tap(box.locator(".btn.main"))]);
    assert.match(d.suggestedFilename(), /^莉莉娜的大冒险-\d{8}-\d{4}\.(mp4|webm)$/);
    const path = `tmp/film.${d.suggestedFilename().split(".").pop()}`;
    await d.saveAs(path);
    assert.ok(await box.isVisible(), "the other one can still be saved");
    await box.locator(".btn:enabled", { hasText: "存 GIF" }).waitFor();
    assert.match(await box.textContent(), /GIF：[\d.]+ [KM]B，480 × 360，一秒 15 帧/);
    await page.screenshot({ path: "tmp/film-gif.png" });
    const [e] = await Promise.all([page.waitForEvent("download"), tap(box.locator(".btn", { hasText: "存 GIF" }))]);
    assert.match(e.suggestedFilename(), /\.gif$/);
    await e.saveAs("tmp/film.gif");
    await tap(box.locator(".btn").first());
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.equal(await button.locator("small").textContent(), "录制");
    const data = (await readFile(path)).toString("base64"), other = await u.context.newPage(); // away from the page's own rules on what may load
    const seen = await other.evaluate(async (b64) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), v = document.createElement("video");
      v.muted = true; v.src = URL.createObjectURL(new Blob([bytes]));
      await new Promise((r, no) => { v.onloadeddata = r; v.onerror = () => no(new Error(v.error.message)); });
      const sound = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes.buffer);
      const d = sound.getChannelData(0), loud = [];
      for (let i = 0; i < d.length; i += 4800) if (d.slice(i, i + 4800).some((x) => Math.abs(x) > 0.01)) loud.push(i / 48000);
      const g = Object.assign(document.createElement("canvas"), { width: 960, height: 720 }).getContext("2d");
      await new Promise((r) => { v.onseeked = r; v.currentTime = 1; });
      if (v.requestVideoFrameCallback) await Promise.race([new Promise((r) => v.requestVideoFrameCallback(r)), new Promise((r) => setTimeout(r, 500))]);
      g.drawImage(v, 0, 0);
      return { w: v.videoWidth, h: v.videoHeight, seconds: sound.duration, loud, sky: [...g.getImageData(480, 700, 1, 1).data].slice(0, 3) };
    }, data);
    assert.deepEqual([seen.w, seen.h], [960, 720]);
    assert.ok([0xe6, 0xf3, 0xfb].every((x, i) => Math.abs(x - seen.sky[i]) <= 3), `the sky keeps its colour: ${seen.sky}`);
    assert.ok(seen.seconds > 1.5, `${seen.seconds} s`);
    assert.ok(seen.loud.at(-1) - seen.loud[0] > 1, `both sounds are in it: ${seen.loud}`);
    const gif = await page.evaluate(async (b64) => {
      const d = new ImageDecoder({ type: "image/gif", data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)) });
      await d.tracks.ready; await d.completed;
      let ms = 0, sky;
      for (let i = 0; i < d.tracks.selectedTrack.frameCount; i++) {
        const { image } = await d.decode({ frameIndex: i });
        ms += image.duration / 1000;
        if (!sky) { const g = Object.assign(document.createElement("canvas"), { width: 480, height: 360 }).getContext("2d"); g.drawImage(image, 0, 0); sky = [...g.getImageData(240, 350, 1, 1).data]; }
        image.close();
      }
      return { ms, sky };
    }, (await readFile("tmp/film.gif")).toString("base64"));
    assert.ok(Math.abs(gif.ms / 1000 - seen.seconds) < 0.5, `the GIF lasts as long as the film: ${gif.ms} ms, ${seen.seconds} s`);
    assert.deepEqual(gif.sky, [0xe6, 0xf3, 0xfb, 255]);
    await other.close();

    await tap(button); await tap(page.locator("#flag")); await page.waitForTimeout(500); // no script waits for the flag here; it is the cue all the same
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    await tap(page.locator("#stop")); // stopping the game ends the film
    await box.waitFor();
    await tap(box.locator(".btn.danger"));

    await tap(button); await tap(page.locator("#flag")); await page.waitForTimeout(500); // going away ends it, and says so
    await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); delete document.visibilityState; });
    await box.waitFor();
    assert.match(await box.textContent(), /只录到那一刻/);
    await tap(box.locator(".btn.danger"));
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.equal(await button.getAttribute("aria-pressed"), "false");
    assert.deepEqual(u.errors, []);
    await u.context.close();
  });

  part("english", async () => {
    const other = /\p{Script=Han}|[「」，。（）]/u, KEY = "lilinas-adventure-7c1e5b0f42a94d63";
    for (const [name, w, h, touch] of [["pc", 1440, 860, false], ["ipad", 1133, 744, true], ["ipad-tall", 744, 1133, true]]) {
      const u = await open({ width: w, height: h }, touch, "en-US"), { page, tap, errors } = u;
      /** All that can be read on the page, seen or read aloud, but for the names of the languages. */
      const left = async (where) => {
        const all = await page.evaluate(() => {
          const out = [], skip = (e) => e.closest('script, style, .pick[data-key="language"]');
          const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n; (n = walk.nextNode());) if (n.textContent.trim() && !skip(n.parentElement)) out.push(n.textContent);
          for (const e of document.querySelectorAll("[title], [aria-label], [placeholder], [alt]")) if (!skip(e)) for (const a of ["title", "aria-label", "placeholder", "alt"]) out.push(e.getAttribute(a) ?? "");
          return out;
        });
        assert.ok(all.length > 50);
        assert.deepEqual(all.filter((q) => other.test(q)), [], `${name}: ${where}`);
      };
      assert.equal(await page.evaluate(() => document.documentElement.lang), "en");
      assert.equal(await page.title(), "Lilina’s Adventures");
      await left("page");
      await page.screenshot({ path: `tmp/english-${name}.png` });
      await u.turn("looks"); await page.waitForTimeout(300); await left("sprite");
      await page.screenshot({ path: `tmp/english-${name}-sprite.png` });
      await u.menu("project"); await left("project"); await u.turn("sounds"); await left("sounds"); await u.turn("scripts"); await tap(page.locator("#sprites .card").first()); await u.sight(() => left("stage"));
      await tap(page.locator("#guard")); await left("safety"); await page.keyboard.press("Escape"); await u.menu("settings"); await left("settings"); await page.keyboard.press("Escape"); await page.waitForTimeout(200);
      await u.menu("about"); await page.waitForTimeout(200); await left("about");
      await page.screenshot({ path: `tmp/english-${name}-about.png` });
      await page.keyboard.press("Escape"); await page.waitForTimeout(200);
      if (name === "pc") {
        for (const c of ["Control", "Vars", "My blocks", "Lifecycle", "Motion", "Sound", "Higher", "micro:bit"]) { await u.category(c); await left(c); await page.screenshot({ path: `tmp/english-${c.replace(":", "")}.png` }); }
        await page.mouse.move(700, 300); await page.keyboard.press("Tab"); await page.waitForSelector(".finder"); await left("finder");
        await page.screenshot({ path: "tmp/english-find.png" });
        await page.keyboard.type("重复"); // by the words of the other language as well
        assert.match(await page.locator(".finder-row").first().textContent(), /^(every frame|repeat)/);
        await page.locator(".finder input").fill("move st"); await page.keyboard.press("Tab");
        assert.equal(await page.locator(".finder input").inputValue(), "move steps");
        await page.keyboard.press("Enter"); await u.hand.press({ x: 700, y: 300 }); await page.waitForTimeout(700);
        const before = await u.saved();
        assert.equal(before.sprites[0].name, "Lilina");
        const pick = async (l) => { await u.menu("settings"); await tap(page.locator(`.pick[data-key="language"] [data-value="${l}"]`)); };
        // while nothing is autosaved it asks first; "not now" leaves the page alone
        await u.menu("settings"); await page.screenshot({ path: "tmp/english-settings.png" }); await page.keyboard.press("Escape");
        await page.evaluate((k) => window.dispatchEvent(new StorageEvent("storage", { key: `${k}:project`, newValue: "{}" })), KEY);
        await page.waitForSelector("#bar-slot"); await page.waitForTimeout(200);
        await pick("zh"); await page.waitForSelector("dialog[open]"); await left("asked");
        await page.keyboard.press("Escape"); await page.waitForTimeout(300);
        assert.equal(await page.evaluate(() => document.documentElement.lang), "en");
        await pick("en"); await page.keyboard.press("Escape");
        await tap(page.locator("#bar-slot .btn", { hasText: "Keep" }));
        // now it goes at once, and the project is the same to the letter
        await pick("zh"); await page.waitForFunction(() => document.documentElement.lang === "zh-CN" && !document.getElementById("app").inert);
        await page.waitForTimeout(700);
        assert.match(await page.locator(".blocklyBlockCanvas .motion_move").first().textContent(), /移动.*步/);
        
        assert.deepEqual(await u.saved(), before);
        await page.reload(); await page.waitForSelector("#app:not([inert])");
        assert.equal(await page.evaluate(() => document.documentElement.lang), "zh-CN", "it is remembered");
        await page.screenshot({ path: "tmp/english-back.png" });
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} does not scroll sideways`);
      const cut = await page.locator("#run button small, #strip button").evaluateAll((l) => l.filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
      assert.deepEqual(cut, [], `${name}: whole words`);
      assert.deepEqual(errors, []);
      await u.context.close();
    }
  });

  // ---- the game and the editor, each in its own time ----
  part("apart", async () => {
    const { page, context, openText, pos, errors } = await open({ width: 1366, height: 860 }, false), at = async () => (await pos("莉莉娜"))[0];
    const of = (blocks) => { const p = newProject(); p.sprites[0].x = -200; p.sprites[0].scripts.blocks = blocks; p.sprites[1].scripts.blocks = []; return writeProject(p); };
    const go = (...DO) => ({ id: "go", type: "event_onstage", x: 40, y: 40, next: { block: { id: "round", type: "control_forever", fields: { PACE: "frame" }, inputs: { DO: { block: DO.reduceRight((next, b) => ({ ...b, ...(next ? { next: { block: next } } : {}) }), null) } } } } });
    const step = { id: "step", type: "motion_changex", inputs: { DX: { shadow: { type: "la_number", fields: { NUM: 1 } } } } };

    // the page is at something for a second and hears nothing: the game went on all the while. It goes 30 steps a second.
    await openText(of([go(step)])); await page.locator("#flag").click(); await page.waitForTimeout(500);
    const before = await at();
    const [ms, after] = await page.evaluate(async () => {
      const began = performance.now(); while (performance.now() - began < 1000);
      const ms = performance.now() - began; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return [ms, Number(document.querySelector("#sprites .card small").textContent.match(/-?\d+/)[0])];
    });
    assert.ok(after - before > 25, `${after - before} steps in ${ms} ms`);
    await page.locator("#stop").click(); await page.waitForTimeout(200);
    const still = await at(); await page.waitForTimeout(300); assert.equal(await at(), still, "stop is heard after that");

    // a frame that never ends: the editor goes on as ever, until it is told of it
    const busy = { id: "D", type: "procedures_definition", x: 40, y: 300, extraState: { id: "D", parts: [{ text: "忙" }] }, next: { block: { id: "endless", type: "control_forever", fields: { PACE: "none" }, inputs: { DO: { block: { id: "turn", type: "motion_turnright", inputs: { DEGREES: { shadow: { type: "la_number", fields: { NUM: 1 } } } } } } } } } };
    await openText(of([go({ id: "call", type: "procedures_call", extraState: { procedure: "D" } }), busy])); await page.waitForTimeout(500); await page.screenshot({ path: "tmp/apart.png" }); await page.locator("dialog .danger").click({ timeout: 3000 }); await page.waitForTimeout(500);
    const [longest, frames, whose] = await page.evaluate(async () => {
      const turn = () => new Promise((r) => requestAnimationFrame(r)), began = performance.now();
      document.querySelector("#flag").click();
      let last = began, longest = 0, frames = 0, whose = "";
      while (!document.querySelector("#bar-slow") && last - began < 8000) {
        await turn(); const now = performance.now(); longest = Math.max(longest, now - last); last = now; frames++;
        if (frames === 10) [...document.querySelectorAll("#sprites .card")].find((c) => c.textContent.includes("锤子")).click();
        if (frames === 12) whose = document.querySelector("#whose b").textContent;
      }
      return [longest, frames, whose];
    });
    assert.ok(frames > 40 && longest < 250, `${frames} frames of the page, the longest ${longest} ms`);
    assert.equal(whose, "锤子", "a press is answered at once");
    await page.locator("#bar-slow button", { hasText: "接着跑" }).click(); await page.waitForTimeout(300); assert.equal(await page.locator("#bar-slow").count(), 0);
    await page.locator("#bar-slow").waitFor({ timeout: 9000 }); // gone on with, and no nearer to its end
    await page.locator("#bar-slow button", { hasText: "停" }).click(); await page.waitForTimeout(700);
    assert.equal(await page.locator("#bar-slow").count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });

  part("sizes", async () => { // on a telephone one only has to be able to play
  for (const [name, w, h] of [["phone", 390, 844], ["ipad-tall", 744, 1133], ["ipad-wide", 1133, 744]]) {
    const u = await open({ width: w, height: h }, true);
    await u.page.screenshot({ path: `tmp/${name}.png` });
    if (w >= 744) {
      for (const id of ["save", "save-here"]) {
        const save = u.page.locator("#" + id);
        assert.equal(await save.getAttribute("aria-label"), "存成文件");
        const [file] = await Promise.all([u.page.waitForEvent("download"), u.tap(save)]);
        assert.ok((await u.page.locator("#bar-save").textContent()).includes(file.suggestedFilename()));
        assert.ok(JSON.parse(await readFile(await file.path(), "utf8")).sprites.length);
        await u.tap(u.page.locator("#whole"));
      }
    }
    const tools = await u.page.locator("#run > *:visible").evaluateAll((l) => l.map((e) => { const q = e.getBoundingClientRect(); return [q.left, q.right]; })), stage = await u.page.locator("#stage").boundingBox();
    assert.ok(tools.every(([l, q], i) => l >= stage.x - 1 && q <= stage.x + stage.width + 1 && (!i || l >= tools[i - 1][1])), `${name}: what is over the stage fits: ${tools}`);
    const big = await u.page.locator("#big").boundingBox();
    assert.ok(big.x + big.width <= w, `${name}: the button that enlarges is on the screen`);
    await u.tap(u.page.locator("#big")); await u.page.waitForTimeout(200);
    await u.page.screenshot({ path: `tmp/${name}-play.png` });
    assert.equal(await u.page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} does not scroll sideways`);
    assert.deepEqual(u.errors, []);
    await u.context.close();
  }
  });

// GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
both("frames", async touch => {
  const u = await open({width:1133,height:744},touch,touch?"zh-CN":"en-US",process.env.WORLD_URL || server.url);
  const {page,hand,tap,context,errors} = u;
  const stage = page.locator("#stage");
  const click = sel => tap(page.locator(sel));
  const at = async (x,y) => {
    const r = await stage.boundingBox();
    return {x:r.x+(.5+x/480)*r.width,y:r.y+(.5-y/360)*r.height};
  };
  // Read the rendered edge. A second frame of either colour, or a dash leaking to another draw, fails.
  async function check(which) {
    await page.waitForTimeout(330);
    const png = await stage.screenshot({path:"tmp/frame-"+which+"-"+(touch?"touch":"mouse")+".png"});
    const edges = await page.evaluate(async data=>{
      const pic = await createImageBitmap(new Blob([data],{type:"image/png"}));
      const {width:w,height:h}=pic, g=new OffscreenCanvas(w,h).getContext("2d");
      g.drawImage(pic,0,0);
      const pixels=g.getImageData(0,0,w,h).data;
      return [0xffd43b,0xc6d1df].map(colour=>{
        let left=w,right=-1,top=h,bottom=-1,longest=0;
        for(let y=0;y<h;y++){
          let run=0;
          for(let x=0;x<w;x++){
            const i=(y*w+x)*4;
            if((pixels[i]*65536+pixels[i+1]*256+pixels[i+2])!==colour){run=0;continue;}
            left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
            longest=Math.max(longest,++run);
          }
        }
        return {width:(right-left+1)/w, height:(bottom-top+1)/h, longest:longest/w};
      });
    },new Uint8Array(png));
    const expected = which==="original" ? 0 : which==="play" ? -1 : 1;
    edges.forEach(({width,height,longest},i)=>{
      const note=JSON.stringify({which,edges});
      if (i!==expected) assert.equal(longest,0,note);
      else {
        assert.ok(width>.08 && width<.19 && height>.09 && height<.25,note);
        assert.ok(which==="temporary" ? longest<.04 : longest>.08,note);
      }
    });
  }
  await u.openText(writeProject(cloneCheck()));
  await click("#flag");await page.waitForTimeout(650);
  await click("#stop");await u.stageView("editor");
  await hand.press(await at(80,0));await check("temporary");
  assert.match(await page.locator(".actor-name").textContent(),/临时分身|Temp copy/);
  await hand.press(await at(-80,0));await check("original");
  await click("#instances");await click(".new-copy");await hand.press(await at(0,-105));
  await check("persistent");
  assert.match(await page.locator(".actor-name").textContent(),/分身 2|Copy 2/);
  await u.stageView("game");await check("play");
  assert.deepEqual(errors,[]);
  await context.close();
});

both("cabin", async touch => {
  const u=await open(touch ? {width:1133,height:744} : {width:1360,height:880},touch,touch?"en-US":"zh-CN",process.env.WORLD_URL || server.url);
  const {page,tap,hand,saved,errors,context}=u;
  const press = async sel => { const l=page.locator(sel); await l.first().waitFor({timeout:4000}); await tap(l.first()); };
  const copies = async () => { await page.waitForTimeout(740); return (await saved())?.instances ?? []; };
  const at = async (x,y) => {const r=await page.locator("#stage").boundingBox();return {x:r.x+(.5+x/480)*r.width,y:r.y+(.5-y/360)*r.height};};
  const mid = async sel => {const r=await page.locator(sel).first().boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};};
  const identity=async () => (await page.locator(".actor-name").textContent()).trim();
  await press("#instances");
  assert.equal(await page.locator("dialog[open]").count(),0);
  await hand.drag(await mid(".new-copy"),await at(-112,92));
  assert.equal((await copies()).length,1);
  await press(".new-copy");await hand.press(await at(112,92));
  const pair=await copies();
  assert.equal(pair.length,2);assert.equal(pair[0].id,pair[1].id);assert.notEqual(pair[0].actor,pair[1].actor);
  const near=(q,x,y)=>assert.ok(Math.abs(q.x-x)<=3 && Math.abs(q.y-y)<=3,JSON.stringify([x,y,q.x,q.y]));
  near(pair[0],-112,92);near(pair[1],112,92);
  assert.match(await identity(),/2$/);
  await page.screenshot({path:"tmp/copies-"+(touch?"touch":"mouse")+".png",scale:"css"});
  await hand.press(await at(-80,0));await page.waitForTimeout(240);
  assert.match(await identity(),/本体|[Oo]riginal/);
  await hand.press(await at(112,92));await page.waitForTimeout(240);
  assert.match(await identity(),/2$/);
  await press("#instances");
  await hand.drag(await at(112,92),await mid("#sprites"));assert.equal((await copies())[1].onStage,false);
  assert.equal(await page.locator("#instances").getAttribute("aria-expanded"),"true");
  const second = '.copy-tile[data-actor="'+pair[1].actor+'"]';
  await hand.drag(await mid(second),await at(112,92));
  const back=await copies();assert.equal(back[1].onStage,true);assert.equal(back[1].actor,pair[1].actor);
  near(back[1],112,92);assert.deepEqual(back[0],pair[0]);
  await press(".put-copy");assert.equal((await copies())[1].onStage,false);
  await press(".put-copy");assert.deepEqual(await copies(),back);
  await press(".delete-copy");assert.deepEqual(await copies(),pair.slice(0,1));
  await press("#undo");const restored=await copies();assert.equal(restored.length,2);
  assert.equal(restored[1].actor,pair[1].actor);near(restored[1],112,92);
  await press("#redo");assert.equal((await copies()).length,1);
  await press("#undo");const again=await copies();assert.equal(again.length,2);assert.equal(again[1].actor,pair[1].actor);
  await page.reload();await page.waitForSelector("#app:not([inert])");await press("#instances");await press(second);
  assert.deepEqual(await copies(),again);
  const original = '.copy-tile[data-id-of="'+pair[1].id+'"]';
  await hand.drag(await mid(original),await at(0,130));
  await page.waitForTimeout(800);
  near((await saved()).sprites.find(s=>s.id===pair[1].id),0,130);
  assert.deepEqual(await copies(),again);assert.deepEqual(errors,[]);
  await context.close();
});

both("stopworld", async touch=>{
  const {stopTrial}=await import("../experiments/world.mjs");
  for(const mode of ["empty","apple","actor"]){
    const u=await open({width:1360,height:900},touch,"zh-CN",process.env.WORLD_URL||server.url);
    const {page,errors,tap,hand,saved,context}=u, press=sel=>tap(page.locator(sel));
    await page.evaluate(()=>{window.long=[]; new PerformanceObserver(l=>window.long.push(...l.getEntries().map(e=>e.duration))).observe({type:"longtask"});});
    await u.openText(writeProject(stopTrial(mode)));
    assert.equal(await page.locator("dialog[open]").count(),0,await page.locator("dialog[open]").allTextContents()+"");
    await press("#flag");await page.waitForTimeout(720);
    await page.keyboard.down("a");await page.waitForTimeout(150);
    await press("#stop");await page.waitForTimeout(720);
    const pose=()=>u.pos("莉莉娜"), before=await pose();
    await page.waitForTimeout(650);await page.keyboard.up("a");await page.keyboard.press("a");
    const r=await page.locator("#stage").boundingBox(), centre={x:r.x+r.width/2,y:r.y+r.height/2};
    await hand.press(centre);await page.waitForTimeout(300);assert.deepEqual(await pose(),before);
    const old=await u.onCode("motion_move");
    await hand.drag(old,{x:old.x+90,y:old.y-18});await page.waitForTimeout(500);
    const now=await u.onCode("motion_move");assert.ok(now.x-old.x>50,JSON.stringify({old,now}));
    await u.take("动作","motion_move",{x:640,y:355});
    await page.waitForTimeout(900);
    const p=await saved();assert.equal(p.sprites[0].scripts.blocks.filter(q=>q.type==="motion_move").length,2);
    assert.equal(p.variables[0].value.list.length,mode==="empty"?0:320);
    assert.match(await page.locator("#clone-total").textContent(),/320/);
    await hand.twice(await u.onCode("motion_move"));await page.waitForTimeout(500);
    const tried=await pose();assert.equal(tried[0],before[0]+10);
    await page.keyboard.press("a");await page.waitForTimeout(450);assert.deepEqual(await pose(),tried);
    if(mode==="apple"){
      await page.waitForTimeout(650);await page.reload();await page.waitForSelector("#app:not([inert])");
      await page.keyboard.press("a");await page.waitForTimeout(600);assert.deepEqual(await pose(),tried);
    }
    await u.stageView("game");await page.keyboard.press("a");await page.waitForTimeout(400);assert.equal((await pose())[0],tried[0]+1);
    console.log({touch,mode,before,tried,long:await page.evaluate(()=>window.long)});
    assert.deepEqual(errors,[]);await context.close();
  }
});

both("msgworld", async touch=>{
  const {b,at,stack,game}=await import("../experiments/hand-over/work.mjs");
  const {send,hat,enter}=await import("../experiments/world.mjs");
  const u=await open({width:1360,height:900},touch,touch?"en-US":"zh-CN",process.env.WORLD_URL||server.url);
  const {page,errors,tap,hand,saved,context}=u;
  const p=game([at(35,40,stack(enter(),send("event_broadcastwait"))),at(35,235,stack(hat(),b("looks_say",{TEXT:""})))]);
  p.messages=[{id:"land",name:"落地"}];
  await u.openText(writeProject(p));
  const ws=css=>page.locator(".blocklySvg > .blocklyWorkspace "+css);
  const mid=async loc=>{const r=await loc.first().boundingBox({timeout:2400});return {x:r.x+r.width/2,y:r.y+r.height/2};};
  const click=async l=>{await hand.press(await mid(l));await page.waitForTimeout(300);};
  const dialog=css=>page.locator("dialog[open] "+css);
  const sign=()=>click(ws(".event_received > .la-sign"));
  const add=async name=>{await tap(dialog(".sheet-row button").first());await dialog("input").last().fill(name);};
  const ok=async()=>{await tap(dialog(".main"));await page.waitForTimeout(550);};
  await sign();await add("层号");await add("平台");await dialog("select").last().selectOption("actor");await ok();
  assert.equal(await ws(".event_received > .la-tile").count(),2,JSON.stringify(errors));
  const tile=ws(".event_received > .la-tile").first();
  await hand.drag(await mid(tile),await mid(ws(".looks_say > .la_text")));await page.waitForTimeout(680);
  assert.equal(await ws(".looks_say > .op_index").count(),1);
  await sign();await dialog("input").first().fill("楼层");
  const row = dialog(".copy-line").first();
  const kind = await row.locator("select").boundingBox(), reorder = await row.locator("button").first().boundingBox();
  assert.ok(Math.abs(kind.y+kind.height/2-reorder.y-reorder.height/2)<2, "parameter type and ordering stay in the same row");
  await tap(dialog(".copy-line button").first());await ok();
  assert.equal((await saved()).messages[0].params[1].name,"楼层");
  await tap(page.locator("#undo"));await page.waitForTimeout(710);
  assert.equal((await saved()).messages[0].params[0].name,"层号");
  await sign();await tap(dialog(".copy-line").last().locator("button").last());await ok();
  await page.reload();await page.waitForSelector("#app:not([inert])");
  assert.equal(await ws(".looks_say > .op_index").count(),1);
  assert.equal(await ws(".event_broadcastwait > .la_text").count(),1);
  assert.deepEqual(errors,[]); await context.close();
});
async function worldEditor(touch,name) {
  const u=await open({width:1360,height:900},touch,"zh-CN",process.env.WORLD_URL||server.url);
  const {page,tap,hand,saved,errors}=u;
  page.setDefaultTimeout(6500);
  const idle=(n=780)=>page.waitForTimeout(n);
  const press=sel=>tap(page.locator(sel));
  const load=async text=>{
    await u.openText(text);
    if(await page.locator("dialog[open] .btn.danger").count()){await press("dialog[open] .btn.danger");await idle(920);}
    assert.equal(await page.locator("dialog[open]").count(),0,(await page.locator("dialog[open]").allTextContents()).join()+errors.join());
  };
  const download=async()=>{
    const [d]=await Promise.all([page.waitForEvent("download"), u.menu("save")]);
    const text=await readFile(await d.path(),"utf8");
    assert.equal(JSON.parse(text).formatVersion,"1.103.0");
    return text;
  };
  const stage=async(x=0,y=0)=>{
    const r=await page.locator("#stage").boundingBox();
    await hand.press({x:r.x+(x/480+.5)*r.width,y:r.y+(.5-y/360)*r.height},80);
  };
  const ws=css=>page.locator(".blocklySvg > .blocklyWorkspace "+css);
  const number=async(l,n)=>{
    const r=await l.boundingBox();
    await hand.press({x:r.x+r.width/2,y:r.y+r.height/2});await idle(330);
    if(await page.locator("dialog[open] input").count()){
      await page.locator("dialog[open] input").fill(String(n));await press("dialog[open] .main");
    } else {await page.keyboard.press("Control+a");await page.keyboard.type(String(n));await page.keyboard.press("Enter");}
    await idle();
  };
  const card=async name=>{await tap(page.locator("#sprites .card",{hasText:name}));await idle(400);};
  const turn=async name=>{await tap(page.locator("#scenes .tab",{hasText:name}));await idle(450);};
  const now=async()=>{await idle();return saved();};
  const value=(p,id)=>p.variables.find(v=>v.id===id).value;
  await load(await readFile("experiments/outputs/world-"+name+".json","utf8"));
  return {...u,press,idle,download,load,stage,ws,number,card,turn,now,value};
}
both("jumpworld", async touch=>{
  const u=await worldEditor(touch,"jump");
  const {page,errors,context,press,idle,download,load,stage,ws,number,card,turn,now,value}=u;
  await turn("一局");await card("铺台阶的");
  assert.equal(await ws(".event_received > .la-tile").count(),2,JSON.stringify(errors));
  await number(ws(".control_cloneabsolute > .la_number").last(),3);
  const played=async()=>{
    const start=await page.evaluate(()=>window.heard.length);
    await press("#flag");await idle(450);await stage();
    await page.waitForFunction(n=>window.heard.length>=n+3,start,{timeout:8000});
    await page.keyboard.down("ArrowRight");await press("#stop");await page.keyboard.up("ArrowRight");
    const p=await now(), q=p.sprites.find(s=>s.name==="莉莉娜"), heard=await page.evaluate(()=>window.heard.length)-start;
    const counts=["score","jumps","pops","count"].map(k=>value(p,k));
    console.log("jump",page.url(),touch,counts,heard,q.x,q.y,errors);
    assert.deepEqual(counts,[3,heard,heard,heard]);
    const pose=async()=>{const s=(await now()).sprites.find(s=>s.id===q.id);return [s.x,s.y];};
    await page.keyboard.press("ArrowRight");await stage(q.x,q.y);
    assert.deepEqual(await pose(),[q.x,q.y]);
    await u.stageView("game");await idle(330);await stage(q.x,q.y);
    assert.deepEqual(await pose(),[q.x,q.y+36]);await press("#stop");
  };
  await played();const text=await download();await load(text);await played();
  assert.deepEqual(errors,[]);await context.close();
});
both("homeworld", async touch=>{
  const u=await worldEditor(touch,"house");
  const {page,errors,context,press,idle,download,load,stage,ws,number,now,value}=u;
  const seats=p=>p.instances.map(q=>q.own.cushions);
  const key=async k=>{await page.keyboard.press(k);return now();};
  const original=await now();
  assert.deepEqual(seats(original),[1,2]);
  const ids=original.instances.map(q=>q.actor);
  await number(ws(".procedures_tell > .la_number").first(),4);
  await press("#instances");
  await page.locator(".copy-top select").selectOption(original.instances[0].id);await idle(350);
  await press(".copy-tile[data-actor='"+ids[1]+"']");
  await page.locator(".copy-foot select").selectOption("oak");
  await press("#instances");
  await idle();await press("#flag");await idle(450);
  const after=await key("a");
  console.log("house",page.url(),touch,seats(after),value(after,"last"),errors);
  assert.deepEqual([seats(after),value(after,"last")],[[1,6],6]);
  const first=await key("f");
  assert.ok(first.sprites.find(s=>s.name==="森林").onStage);
  const inForest=await download();assert.deepEqual(seats(JSON.parse(inForest)),[1,6]);
  await press("#stop");await stage();assert.equal(value(await key("s"),"loot"),0);
  await u.stageView("game");await idle(310);await stage();
  assert.equal(value(await now(),"loot"),7);
  await key("h");await key("f");await key("s");await key("h");
  await press("#stop");await stage(-138,0);
  assert.deepEqual(seats(await key("a")),[1,6]);
  const text=await download(), p=JSON.parse(text);
  assert.deepEqual(p.instances.map(q=>q.actor),ids);
  assert.equal(p.instances[1].costumeId,"oak");
  await load(text);
  await press("#flag");await idle(460);
  const again=await key("a");
  assert.deepEqual([seats(again),value(again,"last"),value(again,"loot")],[[1,10],10,7]);
  await press("#stop");await press("#instances");
  await page.locator(".copy-top select").selectOption(p.instances[0].id);await idle(350);
  assert.equal(await page.locator(".copy-tile[data-actor]").count(),3);
  assert.deepEqual(errors,[]);await context.close();
});
both("shelfworld", async touch=>{
  const u=await worldEditor(touch,"jump");
  const {page,errors,context,turn,card,category,ws}=u;
  await turn("一局");await card("莉莉娜");
  const fly=css=>page.locator(".blocklyFlyout "+css);
  for(const [stand,want] of [
    ["生命周期",["scene_enter","scene_leave","actor_clones","control_clone"]],
    ["协程和消息",["event_received","event_broadcast","event_broadcastwait","event_broadcastself"]],
    ["侦测",["control_iftouch","sensing_raycast"]],
    ["自制积木",["procedures_tell"]]]){
    await category(stand);
    for(const t of want) assert.ok(await fly("."+t).count(),stand+" "+t);
    if(stand==="生命周期"){
      const faces=fly(".control_clone:not(.la-behind)");
      assert.equal(await faces.count(),2);
      assert.ok((await faces.allTextContents()).some(text=>text.includes("下次来还在")));
      assert.ok((await faces.allTextContents()).some(text=>text.includes("只留这一场")));
    }
    if(stand==="侦测") assert.ok(await fly(".sensing_raycast > .la-tile").count()>=5);
  }
  assert.equal(await ws(".control_iftouch > .la-tile").count(),1);
  assert.ok(await ws(".procedures_tell > .la-tile").count());
  await card("平台");await category("自制积木");
  assert.ok(await fly(".procedures_return").count());
  assert.ok(await ws(".procedures_return").count());
  await u.menu("new"); await u.press("dialog[open] .btn.danger"); await u.idle();
  for(const [word,y] of [["只留这一场",160],["下次来还在",390]]){
    await category("生命周期");
    const i=(await fly(".control_clone").allTextContents()).findIndex(t=>t.includes(word));
    assert.ok(i>=0);
    const area=await page.locator(".blocklySvg").first().boundingBox();
    await u.take("生命周期","control_clone",{x:area.x+area.width-380,y},i);
    assert.equal(await ws(".control_clone").count(),word==="只留这一场"?1:2);
  }
  const blocks=(await u.now()).sprites[0].scripts.blocks;
  assert.deepEqual(blocks.map(q=>q.fields.LIFE).sort(),["keep","scene"]);
  assert.deepEqual(errors,[]);await context.close();
});
part("packworld",async()=>{
  for (const [name,editable] of [["jump",false],["jump",true],["house",true]]) {
    const u=await worldEditor(false,name), {page,errors,context,tap,menu,press,idle,download,value}=u;
    page.setDefaultTimeout(20000);
    await menu("take-away");
    if(editable){
      await page.locator(".take-options summary").last().click();
      for(const item of await page.locator(".pack-choices input:enabled").all())await item.uncheck();
    }
    const [d]=await Promise.all([page.waitForEvent("download"),page.locator("dialog .take button").nth(editable?0:1).click()]);
    const file=new URL("../tmp/world-"+name+"-"+editable+".html",import.meta.url);
    await writeFile(file,await readFile(await d.path()));
    await context.setOffline(true);
    await page.goto(file.href);await page.locator("#cover").click();await idle(420);
    await page.keyboard.press(name==="jump"?"Space":"a");
    if(name==="jump")await page.waitForFunction(()=>window.heard.length>=2);
    if(!editable){assert.equal(await page.locator("#edit:visible").count(),0);}
    else{
      await idle(420);await press("#edit");await page.waitForSelector("#app:not([inert])");
      if(name==="house"){
        await press("#flag");await idle(420);await page.keyboard.press("a");await idle();
        const changed=JSON.parse(await download());
        assert.equal(changed.instances[1].own.cushions,value(changed,"last"));
        assert.ok(value(changed,"last")>=3);
        await menu("restore");await press("dialog[open] .btn.danger");await idle();
        const restored=JSON.parse(await download());
        assert.deepEqual(restored.instances.map(q=>q.own.cushions),[1,2]);
      }else{
        await u.turn("一局");await u.card("莉莉娜");
        assert.ok(await u.ws(".procedures_tell > .la-tile").count());
        assert.ok(await u.ws(".control_iftouch > .la-tile").count());
      }
    }
    assert.deepEqual(errors,[]);await context.close();
  }
});
process.exitCode = await run(parts, process.argv.slice(2));
server.close();
