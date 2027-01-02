// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chase, trialPage } from "../experiments/stage-lab.mjs";
import { fromScreen, toScreen } from "../src/geometry.ts";
import { writeProject } from "../src/project.ts";

const size = { width: 1440, height: 900 };
const inside = async (page, x, y) => {
  const r = await page.locator("#stage").boundingBox();
  return { x: r.x + (0.5 + x / 480) * r.width, y: r.y + (0.5 - y / 360) * r.height };
};
const near = (a, b) => assert.ok(a.every((n, i) => Math.abs(n - b[i]) <= 2), `${a} expected near ${b}`);
export async function placing(open, touch) {
  const how = touch ? "touch" : "mouse", file = new URL(`../tmp/trial-${how}.html`, import.meta.url);
  const p = chase(), [girl, hammer, scene] = p.sprites;
  const c = scene.camera = { x: 600, y: 200, zoom: 200, angle: touch ? 37 : 90 };
  Object.assign(girl, fromScreen(c, { x: -85, y: 0 }), { size: 55 });
  Object.assign(hammer, { goesWith: "screen", scripts: { languageVersion: 0, blocks: [] } });
  await writeFile(file, await trialPage(p));
  const u = await open(size, touch, touch ? "en-US" : "zh-CN", file.href);
  const { page, hand, tap, stageView } = u;
  const press = (selector) => tap(page.locator(selector));
  const saved = () => page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.includes(":project:") && k.endsWith(":stage-trial"))[1]));
  const camera = async () => { await page.waitForTimeout(650); return (await saved()).sprites[2].camera; };
  const pair = ({ x, y }) => [x, y], world = (eye, x, y) => pair(fromScreen(eye, { x, y }));
  const at = (x, y) => inside(page, x, y), editor = () => page.locator("#zoom").isVisible();
  const pos = () => u.pos("莉莉娜");
  await page.screenshot({ path: `tmp/trial-${how}.png`, scale: "css" });
  await hand.drag(await at(-85, 0), await at(-105, -32));
  const start = await pos();
  near(start, world(c, -105, -32));
  await hand.drag(await at(160, 130), await at(210, 140));
  const moved = await camera();
  near(pair(moved), world(c, -50, -10));
  assert.equal(moved.zoom, 200); assert.equal(moved.angle, c.angle);
  assert.deepEqual(await pos(), start);
  await press("#undo"); assert.deepEqual(await camera(), c);
  await press("#redo"); assert.deepEqual(await camera(), moved);
  await press("#flag"); assert.equal(await editor(), false);
  await hand.press(await at(-55, -22)); near(await pos(), [start[0], start[1] + 48]);
  await page.waitForTimeout(600);
  await press("#big"); await press("#big"); assert.ok(!await editor());
  await hand.carry(await at(180, -120), async (move) => move(await at(-150, -120)));
  await stageView("editor"); assert.ok(await editor());
  assert.deepEqual(await pos(), start);
  await hand.drag(await at(-55, -22), await at(-30, 18));
  near(await pos(), world(moved, -30, 18));
  await hand.drag(await at(110, 0), await at(90, 70)); near(await u.pos("锤子"), [90, 70]);
  await press("#stop"); assert.ok(await editor());
  assert.deepEqual(await camera(), moved);
  const readings = Object.fromEntries((await saved()).variables.map((v) => [v.id, v.value]));
  assert.equal(readings.jumps, 1);
  assert.ok(readings.aim < 600, JSON.stringify(readings));
  assert.ok(readings.time > 0);
  await press("#big"); await press("#big"); assert.ok(await editor());
  await press("#locate"); await press("dialog[open] .btn.main");
  assert.deepEqual(await camera(), moved); near(await u.pos("锤子"), [90, 70]);
  await press("#locate"); await press("dialog[open] .btn:last-child"); near(await u.pos("锤子"), [0, 0]);
  await press("#undo"); near(await u.pos("锤子"), [90, 70]);
  const stopped = await pos();
  await press("#trial-keys button:first-child"); await page.waitForTimeout(300);
  assert.deepEqual(await pos(), stopped, "after red stop the screen keys stay quiet");
  await stageView("game");
  await press("#trial-keys button:first-child"); await page.waitForTimeout(650);
  await stageView("editor");
  assert.deepEqual(await pos(), [3400, 2200]);
  await press("#sprites .card:first-child"); await press("#locate"); await press("dialog[open] .btn.main");
  const found = { ...moved, x: 3400, y: 2200 };
  assert.deepEqual(await camera(), found);
  assert.deepEqual(await pos(), [3400, 2200]);
  await page.screenshot({ path: `tmp/found-${how}.png`, scale: "css" });
  await press("#undo"); assert.deepEqual(await camera(), moved);
  await press("#locate"); await press("dialog[open] .btn:last-child");
  assert.deepEqual(await camera(), moved); near(await pos(), pair(moved));
  await press("#undo"); await page.waitForTimeout(300); assert.deepEqual(await pos(), [3400, 2200]);
  await press("#redo"); assert.deepEqual(await camera(), moved); near(await pos(), pair(moved));
  await press("#trial-keys button:nth-child(2)");
  // A random spot near the edge starts a one-second speech before autosave.
  await page.waitForFunction(([x, y]) => {
    const storage = Object.entries(localStorage).find(([k]) => k.includes(":project:") && k.endsWith(":stage-trial"));
    const sprite = JSON.parse(storage[1]).sprites[0];
    return Math.round(sprite.x) === x && Math.round(sprite.y) === y;
  }, await pos());
  assert.deepEqual(await camera(), moved);
  const random = (await saved()).sprites[0], spot = toScreen(moved, random);
  assert.ok(Math.abs(spot.x) <= 240 && Math.abs(spot.y) <= 180);
  await page.reload(); await page.waitForSelector("#app:not([inert])");
  near(await pos(), pair(random)); assert.deepEqual(await camera(), moved);
  assert.deepEqual(u.errors, []);
  await u.context.close();
}

export async function clocks(open, touch, exportPlay, observeGame) {
  const u = await open(size, touch, touch ? "en-US" : "zh-CN");
  const { page, tap, saved, take } = u;
  const ws = ".blocklySvg > .blocklyWorkspace", on = (name) => page.locator(`${ws} .${name}`).first();
  const press = (selector) => tap(page.locator(selector));
  const choose = async (name, option, count) => {
    await tap(on(name).locator("> .blocklyDropdownField:not(.la-swap)").last());
    const list = page.locator(".blocklyDropDownDiv .blocklyMenuItem");
    await list.first().waitFor();
    if (count) assert.equal(await list.count(), count);
    await tap(list.filter({ hasText: option }).first());
    await page.waitForTimeout(250);
  };
  const time = touch ? "Msgs" : "协程和消息";
  for (const [category, type, y] of [[time, "control_stopwatch", 180], [time, "control_stopscripts", 300],
    [touch ? "Motion" : "动作", "motion_gototarget", 420], [touch ? "Sense" : "侦测", "sensing_touching", 540]]) {
    await take(category, type, { x: 520, y });
    await page.waitForTimeout(300); assert.ok(await on(type).isVisible(), type);
    await page.waitForTimeout(500);
    await press("#undo"); await on(type).waitFor({ state: "hidden", timeout: 2200 });
    await press("#redo"); await on(type).waitFor();
  }
  await choose("control_stopscripts", touch ? "me" : "我", 1);
  await choose("motion_gototarget", touch ? "random position" : "镜头内随机位置");
  await choose("sensing_touching", touch ? "edge of view" : "镜头边缘");
  await press("#scenes .tab.front");
  await take(time, "control_stopscripts", { x: 530, y: 335 });
  await choose("control_stopscripts", touch ? "children" : "全部孩子", 2);
  await page.waitForTimeout(700);
  const work = await saved(), [girl] = work.sprites;
  const field = (type) => girl.scripts.blocks.find((q) => q.type === type).fields;
  assert.equal(field("motion_gototarget").TARGET, "_random_");
  assert.equal(field("sensing_touching").TARGET, "_edge_");
  assert.equal(field("control_stopscripts").WHO, "self");
  assert.equal(work.sprites.find((s) => s.kind === "scene").scripts.blocks[0].fields.WHO, "tree");
  await page.reload(); await page.waitForSelector("#app:not([inert])");
  assert.ok(await on("control_stopwatch").isVisible());
  await page.screenshot({ path: `tmp/clocks-${touch ? "touch" : "mouse"}.png`, scale: "css" });
  await u.openText(writeProject(chase()));
  await press("dialog[open] .btn.danger"); await page.waitForTimeout(550);
  await press("#flag"); await page.waitForTimeout(1200); await page.keyboard.press("s"); await page.waitForTimeout(950);
  assert.ok((await saved()).variables.find((v) => v.id === "time").value >= 1);
  const { html } = await exportPlay(u, "Five seconds");
  const out = new URL(`../tmp/play-clocks-${touch}.html`, import.meta.url);
  await writeFile(out, html);
  await page.addInitScript(observeGame);
  await page.goto(out.href); await page.locator("#cover").waitFor();
  await press("#cover"); await page.waitForFunction(() => window.values?.time > 0);
  await u.hand.press(await inside(page, -80, 0)); await page.waitForFunction(() => window.values.jumps === 1);
  await page.keyboard.press("s"); await page.waitForTimeout(300);
  const last = await page.evaluate(() => window.values.time);
  await page.waitForTimeout(350); assert.equal(await page.evaluate(() => window.values.time), last);
  assert.deepEqual(u.errors, []); await u.context.close();
}
