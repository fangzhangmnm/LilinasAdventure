// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { work } from "../experiments/copy-values/work.mjs";
import { b, call, define, gap, get, param, press, set, stack, word } from "../experiments/hand-over/work.mjs";
import { parseProject, writeProject } from "../src/project.ts";
import { otherNames } from "../src/strings.ts";
import { actions, actors, isEqual, textOf } from "../src/values.ts";
import { Vm } from "../src/vm.ts";
import { listen } from "./told.mjs";

const file = readFileSync(new URL("../experiments/copy-values/seven.json", import.meta.url), "utf8");
const x = (WHO) => b("actor_x", { WHO });
const first = (id) => b("list_item", { LIST: get(id), INDEX: 0 });
function open(source = file) {
  const p = parseProject(source, null), vm = new Vm(p, new Map()), told = [], ended = [];
  listen(vm, told);
  vm.onEnd = (s) => ended.push(s);
  const owner = vm.sprite(p.sprites[0].id);
  const read = (id) => vm.valueOf(vm.variables.get(id));
  const report = (block) => vm.report(owner.id, block);
  const run = (...blocks) => { vm.runLoose(owner.id, stack(...blocks)); vm.tick(); };
  const start = () => {
    vm.greenFlag();
    for (let i = 0; i < 6; i++) vm.tick();
    assert.deepEqual(told, []);
    return vm.sprites.filter((s) => s.clone).sort((a, b) => a.own.get("number") - b.own.get("number"));
  };
  return { vm, p, told, ended, owner, read, report, run, start };
}

test("the saved work and its generator: a number stays, a copied actor and a copied action still reach seven", () => {
  for (const source of [file, writeProject(work())]) {
    const { vm, owner, read, report, start, told } = open(source);
    const [seven, eight] = start();
    assert.equal(seven.id, eight.id);
    assert.notEqual(seven.actor, eight.actor);
    assert.equal(vm.whoIs(read("who")), seven);
    assert.equal(vm.whoIs(read("selected")), eight);
    assert.equal(vm.whoIs(read("step").receiver), seven);
    assert.equal(vm.whoIs(read("offered").receiver), eight);
    assert.deepEqual([seven.x, read("then"), report(x(get("selected")))], [12, 10, 140]);
    assert.equal(read("now"), 12, "copying the action never ran it");
    const [a, b] = [read("who"), read("selected")];
    assert.deepEqual(read("copy").items, [a]);
    assert.deepEqual(read("original").items, [a, a, b]);
    assert.deepEqual(seven.own.get("received").items, []);
    assert.deepEqual(eight.own.get("received").items, [a, a], "the birth argument predates eight appending itself");
    assert.equal(vm.captureCell(owner, "original"), vm.captureCell(eight, "original"), "same import, same list cell");
    vm.clickSprite(owner); vm.tick();
    assert.deepEqual([seven.x, eight.x, read("then"), read("now")], [13, 140, 10, 13]);
    for (const id of ["copy", "original"]) assert.equal(report(x(first(id))), 13);
    assert.deepEqual(told, []);
  }
});

test("a reader follows the selection, never a replacement cell even of the same name and id", () => {
  const { vm, owner, read, report } = open();
  const selection = vm.captureCell(owner, "selected");
  vm.greenFlag(); vm.tick();
  const seven = selection.read();
  assert.equal(vm.whoIs(seven).x, 10);
  for (let i = 0; i < 5; i++) vm.tick();
  const eight = selection.read();
  assert.equal(vm.whoIs(eight).x, 140);
  assert.ok(!isEqual(seven, eight));
  const declaration = vm.variables.get("selected");
  vm.dropVariable("selected");
  assert.equal(selection.read(), undefined);
  vm.setVariable({ ...declaration, value: seven });
  assert.equal(selection.read(), undefined);
  assert.deepEqual(vm.captureCell(owner, "selected").read(), seven);
  assert.equal(report(x(get("who"))), 12);
  assert.deepEqual(read("step").receiver, seven);
  assert.equal(vm.whoIs(eight).x, 140);
});

test("arguments keep the values from the call when the caller's list and selection change", () => {
  const p = work();
  p.sprites[0].scripts.blocks.push(define("hold", [word("记住"), gap("actor", "谁"), gap("names", "名单")],
    set("selected", get("who")), b("list_delete", { CELL: get("original"), INDEX: 0 }),
    set("who", param("actor")), set("copy", param("names"))));
  const { read, run, start, told } = open(writeProject(p));
  start();
  const seven = read("who"), eight = read("selected");
  run(call("hold", { actor: get("selected"), names: get("original") }));
  assert.deepEqual([read("selected"), read("who")], [seven, eight]);
  assert.deepEqual(read("copy").items, [seven, seven, eight]);
  assert.deepEqual(read("original").items, [seven, eight]);
  assert.deepEqual(told, []);
});

test("digits, names, actors and actions cannot stand in for one another", (t) => {
  const { vm, p, read, report, run, start, told } = open();
  const [seven, eight] = start();
  t.mock.method(actors, "nameOf", (id) => p.sprites.find((s) => s.id === id)?.name);
  t.mock.method(actions, "nameOf", (id) => vm.titleOf(id));
  assert.equal(textOf(read("who")), textOf(read("selected")), "identical labels on distinct clones");
  for (const value of [7, "7", p.sprites[1].name, textOf(read("who")), textOf(read("step"))]) {
    const literal = () => typeof value === "number" ? value : b("la_text", {}, { TEXT: value });
    assert.ok(!isEqual(value, read("who")) && !isEqual(value, read("step")));
    assert.ok(Number.isNaN(report(x(literal()))));
    run(press(literal()));
    assert.match(told.at(-2), /要接一只角色/);
    assert.match(told.at(-1), /要接一个动作/);
  }
  assert.ok(Number.isNaN(report(x(get("step")))));
  run(press(get("who")));
  assert.deepEqual([seven.x, eight.x], [12, 140]);
});

  test("stop keeps x readable, exit invalidates an action even with holders", () => {
  const { vm, start, run, told, report, ended } = open();
  const [seven] = start();
  vm.stopAll();
  assert.ok(vm.has(seven));
  assert.equal(report(x(get("who"))), 12);
  vm.remove(seven); assert.ok(Number.isNaN(report(x(get("who"))))); run(press(get("step")));
  assert.match(told.at(-1), /不在.*没有调用/);
  assert.equal(seven.x, 12);
  const count = () => ended.filter((s) => s === seven).length;
  // Eight's birth list also holds seven. Release eight and both lists before the last action.
  run(...["selected", "offered", "original", "copy", "who"].map((id) => set(id, 0)));
  assert.equal(count(), 1);
  run(set("step", 0)); assert.equal(count(), 1);
  run(set("step", 0)); assert.equal(count(), 1);
});

test("saved clone references stay lost across reopening, then the flag binds two new actors", () => {
  const { vm, p, read, start } = open();
  start();
  const back = open(writeProject({ ...p, ...vm.state() }));
  const seven = back.read("who"), eight = back.read("selected");
  assert.deepEqual(seven, { ...read("who"), lost: true });
  assert.deepEqual(eight, { ...read("selected"), lost: true });
  assert.deepEqual(back.read("step").receiver, seven);
  assert.deepEqual(back.read("original").items, [seven, seven, eight]);
  assert.ok(Number.isNaN(back.report(x(get("who")))));
  back.run(press(get("step")));
  assert.match(back.told[0], /不在这份作品里/);
  assert.match(back.told[1], /没有调用/);
  back.told.length = 0;
  const [fresh] = back.start();
  assert.notEqual(fresh.actor, seven.actor);
  assert.equal(back.vm.whoIs(seven), undefined);
  assert.equal(back.vm.whoIs(back.read("who")), fresh);
  assert.deepEqual([back.read("now"), back.read("then")], [12, 10]);
});

test("the assignment remains searchable by its previous names", () => {
  const names = otherNames("data_setcell").all;
  for (const name of ["赋值", "设为", "set to", "assign"]) assert.ok(names.includes(name), name);
});
