// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// 只试单个变量接到示波器的情形。对照 readSocket 的值和诊断，不计时。
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseProject, variableOf, writeProject } from "../../src/project.ts";
import { Vm } from "../../src/vm.ts";
import { b, get, me } from "../actor-ref/work.mjs";
import { example } from "../bindings-2/meter.mjs";
import { Trial, nil } from "../bindings-4/trial.mjs";

// 只给找法缓存读口。已递出的口直接拿原 reader，绝不进这里。
// 借看 VM 内的程序对象。setScripts 换整份程序，连同输入和空槽一起重认。
function directSocket(scope, channel, observe) {
  let program, receiver, id, reader;
  return (vm, who) => {
    const current = vm.programs.get(who.id);
    if (current !== program || who !== receiver) {
      program = current;
      receiver = who;
      const input = program?.nodes.get(scope)?.inputs[channel];
      const node = program?.nodes.get(input);
      id = node?.type === "data_get" ? variableOf(node) : undefined;
      reader = undefined;
    }
    if (id !== undefined) {
      let raw = reader?.read();
      if (raw === undefined) {
        reader = vm.captureCell(who, id);
        raw = reader?.read();
      }
      if (raw !== undefined) return observe(vm, raw);
    }
    // 找不到格时由原解释器报告具体的读块。空槽和复杂表达式也交回去。
    return vm.readSocket(who, scope, channel);
  };
}

function compare(scope, channel, observe = (_, value) => value) {
  const direct = directSocket(scope, channel, observe);
  return (vm, who, expected, warning) => {
    const diagnostics = [];
    vm.onDiagnostic = d => diagnostics.push(d);
    const actual = vm.readSocket(who, scope, channel);
    assert.equal(actual, expected);
    assert.deepEqual(diagnostics.map(d => d.why), warning ? [warning] : []);
    const reference = diagnostics.splice(0);
    assert.equal(direct(vm, who), actual);
    assert.deepEqual(diagnostics, reference);
  };
}

const open = (Machine = Vm) => new Machine(parseProject(writeProject(example())), new Map());
function spawn(vm) {
  vm.runLoose("lilina", b("control_clone", {}, { TARGET: "slime" }));
  vm.tick();
  const child = vm.sprites.find(s => s.clone);
  assert.ok(child);
  return child;
}

test("换机器、换声明和放回原对象。原口只认原格，找法保留读数和报警", () => {
  const sample = compare("lilina-scope", "CH_1");
  const vm = open(), other = open(), a = vm.sprite("lilina"), b = other.sprite("lilina");
  const v = vm.variables.get("coins"), held = vm.captureCell(vm.sprite("slime"), v.id);
  sample(vm, a, 10);
  other.setValueIn(undefined, other.variables.get("coins"), 99);
  sample(other, b, 99);
  v.name = "金库";
  vm.setValueIn(undefined, v, 21);
  vm.removeSprite("slime");
  sample(vm, a, 21);
  assert.equal(held.read(), 21);
  // 两次采样之间直接替换，观察者看不到中间的删除。
  vm.setVariable({ ...v, value: 42 });
  sample(vm, a, 42);
  assert.equal(held.read(), undefined);
  vm.dropVariable(v.id);
  vm.setVariable({ ...v, id: "new-coins", value: 55 });
  sample(vm, a, 0, "nobody");
  vm.dropVariable("new-coins");
  vm.setVariable(v);
  sample(vm, a, 21);
  assert.equal(held.read(), undefined);
  assert.notEqual(vm.captureCell(a, v.id), held);
  vm.setValueIn(undefined, v, 0);
  sample(vm, a, 0);
});

test("本体和克隆用同一份程序。热换输入、拔线和接回不改已递出的口", () => {
  const vm = open(), parent = vm.sprite("slime"), child = spawn(vm);
  const held = vm.captureCell(child, "pocket"), sample = compare("slime-scope", "CH_1");
  const wire = input => vm.setScripts(parent.id, [b("signal_scope", input, {}, {
    id: "slime-scope", extraState: { plot: "slime-plot", number: 1 },
  })]);
  vm.setValueIn(child, vm.variables.get("pocket"), 8);
  sample(vm, parent, 10);
  wire({ CH_1: get("pocket") });
  sample(vm, parent, 4);
  sample(vm, child, 8);
  sample(vm, parent, 4);
  wire({});
  sample(vm, child, null);
  wire({ CH_1: get("coins") });
  sample(vm, child, 10);
  assert.equal(held.read(), 8);
});

test("格还在，格中目标已强删。直读同样要观察值，后来主动改写仍能读", () => {
  const vm = open(Trial), a = vm.sprite("lilina"), s = spawn(vm);
  // 沿用第 2 刀同一个共享格，先存角色句柄，最后再存数字。
  const cell = vm.variables.get("coins"), held = vm.captureCell(s, cell.id);
  const sample = compare("lilina-scope", "CH_1", (vm, raw) => vm.read(raw));
  const old = vm.report(s.id, me(), s);
  vm.setValueIn(undefined, cell, old);
  sample(vm, a, old);
  vm.force(s);
  assert.equal(vm.captureCell(a, cell.id), held);
  assert.equal(held.read(), old);
  assert.equal(vm.read(held.read()), nil);
  sample(vm, a, nil);
  const next = spawn(vm);
  assert.notEqual(next.actor, s.actor);
  sample(vm, a, nil);
  const fresh = vm.report(next.id, me(), next);
  vm.setValueIn(undefined, cell, fresh);
  sample(vm, a, fresh);
  assert.equal(vm.read(old), nil);
  vm.setValueIn(undefined, cell, 21);
  sample(vm, a, 21);
});
