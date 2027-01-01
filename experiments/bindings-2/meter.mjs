// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// bindings-2. Two ordinary projects. Only the bench can route a reader to an independent Trace.
import { importsOf, parseProject, variableOf, writeProject } from "../../src/project.ts";
import { Trace } from "../../src/scope.ts";
import { newProject } from "../../src/starter.ts";
import { STARTER_ART } from "../../src/starter-art.ts";
import { flatten, Vm } from "../../src/vm.ts";
import { expression, preview } from "../expression-ports/expression.mjs";

export function example() {
  const p = newProject(), [lilina, slime] = p.sprites;
  const art = STARTER_ART[3];
  p.costumes.push(...art.costumes);
  Object.assign(slime, { id: "slime", name: "史莱姆", costumeIds: art.costumes.map(c => c.id), costumeId: art.costumes[0].id });
  lilina.id = "lilina";
  p.variables.push(
    { id: "coins", name: "金币", value: 10, spriteId: null, shown: true },
    { id: "pocket", name: "私房钱", value: 4, spriteId: slime.id, shown: true },
  );
  for (const who of [lilina, slime]) {
    const read = (slot, id) => ({ block: { type: "data_get", id: who.id + slot, fields: { VAR: { id } } } });
    const inputs = { CH_1: read("-coin", "coins") };
    const blocks = who.scripts.blocks;
    blocks.push({ type: "data_importboard", id: who.id + "-imports", extraState: { cells: ["coins"] }, x: 40, y: 40 });
    if (who === slime) {
      blocks.push({ type: "data_board", id: "own", extraState: { cells: ["pocket"] }, x: 40, y: 210 });
      inputs.CH_2 = { block: { type: "op_add", id: "sum", inputs: { A: read("-a", "coins"), B: read("-b", "pocket") } } };
    }
    blocks.push({ type: "signal_scope", id: who.id + "-scope", inputs, fields: { VIEW: "time" },
      extraState: { plot: who.id + "-plot", number: 1 }, x: 40, y: 400 });
  }
  return p;
}

function open(file, machine) {
  const p = parseProject(file), vm = new Vm(p, new Map());
  const [lilina, slime] = p.sprites;
  // Read the actual socket and declaration in the file. captureCell alone does not check imports.
  function wiring(sprite) {
    const blocks = sprite.scripts.blocks, scope = blocks.find(b => b.type === "signal_scope");
    const id = variableOf(scope.inputs.CH_1.block);
    if (!importsOf(blocks).has(id)) throw Error("missing import");
    return { scope, id, blocks, owner: vm.sprite(sprite.id) };
  }
  const target = wiring(lilina), sender = wiring(slime);
  const warnings = [];
  vm.onDiagnostic = d => warnings.push(d);
  function socket({ owner, scope }, name = "CH_1") {
    warnings.length = 0;
    const value = vm.readSocket(owner, scope.id, name);
    return { value, warning: warnings[0]?.why };
  }
  return { machine, vm, target, sender, socket };
}

// Number cells by the identity of the VM's stable read-only view, never by name, value or declaration ID.
export function bench(file = writeProject(example())) {
  const a = open(file, "甲"), b = open(file, "乙");
  const { vm, sender } = a, id = sender.id, original = vm.variables.get(id);
  b.vm.setValueIn(undefined, b.vm.variables.get(b.target.id), 99);
  const once = a.socket(sender).value;
  const program = flatten([sender.scope]);
  const sum = expression(program, sender.scope.inputs.CH_2.block.id);
  const readers = new Map(sum.ports.map(key => [key, vm.captureCell(sender.owner, key)]));
  const bound = sum.bind(readers);
  const coin = vm.captureCell(sender.owner, id);
  const privateId = variableOf(sender.scope.inputs.CH_2.block.inputs.B.block);
  const own = readers.get(privateId), privateVar = vm.variables.get(privateId);
  if (original.spriteId !== null || privateVar.spriteId !== sender.owner.id || readers.get(id) !== coin) {
    throw Error("expected one shared coin cell and this slime's pocket");
  }
  const trace = new Trace();
  let here = a, serial = 0;
  const labels = new WeakMap();
  function label(reader) {
    if (!labels.has(reader)) labels.set(reader, ++serial);
    return labels.get(reader);
  }
  const direct = { machine: a.machine, id, cell: label(coin) };
  const pocket = { machine: a.machine, id: privateId, name: privateVar.name, cell: label(own), owner: sender.owner.actor };
  function board(m) {
    const { vm, target, machine } = m;
    const reader = vm.captureCell(target.owner, target.id);
    return { machine, id: target.id, name: vm.variables.get(target.id)?.name,
      cell: reader && label(reader), ...m.socket(target) };
  }

  // One independent bench pulse. Each VM completes one frame. Neither sprite drives the meter.
  // The ordinary scopes remain in their own programs, so we can still probe A after moving to B.
  function pulse() {
    vm.tick();
    b.vm.tick();
    const left = coin.read(), right = own.read();
    const lost = [];
    if (left === undefined) lost.push(id);
    if (right === undefined) lost.push(pocket.id);
    const total = lost.length ? undefined : preview(bound.sample(), block => vm.report(a.target.owner.id, block));
    const home = board(a), away = board(b), local = here === a ? home : away;
    const values = [once, left, local.value, total];
    const frame = trace.count;
    trace.push(new Map(values.flatMap((n, i) => n === undefined ? [] : [[String(i + 1), n]])),
      { frames: 12, trigger: "none", level: 0 }, "1");
    const current = vm.variables.get(id) ?? vm.variables.get("new-coins");
    return {
      frame, home, away, local, lost,
      values: values.map((_, i) => trace.at(String(i + 1), frame)),
      direct: { ...direct, name: original.name, value: left },
      pocket: { ...pocket, value: right },
      // A control still attached to the sender. A missing block has no input, not a zero.
      sender: a.socket(sender, "CH_2").value,
      source: current && { id: current.id, name: current.name, value: current.value, cell: label(vm.captureCell(a.target.owner, current.id)) },
    };
  }

  function add(machine, amount) {
    const m = machine === "甲" ? a : b;
    const v = m.vm.variables.get(m.target.id) ?? m.vm.variables.get("new-coins");
    m.vm.setValueIn(undefined, v, v.value + amount);
  }
  function addPocket() {
    const v = vm.variables.get(pocket.id);
    vm.setValueIn(sender.owner, v, vm.valueIn(sender.owner, v) + 1);
  }
  // Deliberately step around the editor's protection for imported globals. Restore even the
  // original JS declaration object, not just a copy of its fields. This is not editor undo.
  function replace(next) {
    vm.dropVariable(id);
    vm.dropVariable("new-coins");
    if (next) vm.setVariable(next);
  }
  return {
    pulse, trace, add, addPocket, move: machine => { here = machine === "甲" ? a : b; },
    rename: () => { original.name = "金库"; },
    showSenderProgram: on => vm.setScripts(sender.owner.id, on ? sender.blocks : []),
    remove: () => vm.removeSprite(sender.owner.id),
    drop: () => replace(),
    rebuild: () => replace({ ...original, id: "new-coins", value: 55 }),
    reuseId: () => replace({ ...original, value: 42 }),
    restore: () => replace(original),
  };
}
