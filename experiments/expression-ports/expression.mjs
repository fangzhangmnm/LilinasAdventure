// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
// Standalone experiment. Only a scalar arithmetic fragment, not a project format.
import { calcOf, inputsOf } from "../../src/calc.ts";
import { gradients } from "../../src/learning.ts";
import { readNumber } from "../../src/values.ts";

const supported = new Set(["data_get", "la_number", "op_weight", "op_curve",
  "op_add", "op_subtract", "op_multiply", "op_squareloss"]);

// Keep the captured cells out of the graph a consumer can inspect.
const environments = new WeakMap();

// Two independent wires to one location receive the same read-only view from the VM.
export function captureCell(vm, owner, id) {
  const handle = vm.captureCell(owner,id);
  if (!handle) throw Error("wrong owner or missing cell");
  return handle;
}

// Extract just this expression. Do not retain the editor, VM or unrelated scripts.
export function expression(program, root) {
  const graph = new Map(), needs = new Set(), visiting = new Set();
  function visit(id) {
    if (graph.has(id)) return;
    if (visiting.has(id)) throw Error("cycle");
    const node = program.nodes.get(id);
    if (!node || !supported.has(node.type)) throw Error("unsupported expression: " + node?.type);
    visiting.add(id);
    const calc = calcOf(node.type);
    const names = calc ? inputsOf(calc,node.fields.FN) : node.type === "op_weight" ? ["CELL"] :
      ["data_get","la_number"].includes(node.type) ? [] : ["A","B"];
    if (Object.keys(node.inputs).length !== names.length || names.some(k => !node.inputs[k])) {
      throw Error("unexpected sockets on " + node.type);
    }
    const inputs = Object.freeze({...node.inputs});
    for (const child of Object.values(inputs)) visit(child);
    const port = node.type === "data_get" ? node.fields.VAR?.id : undefined;
    if (node.type === "data_get" && !port) throw Error("missing declaration");
    if (port !== undefined) needs.add(port);
    const fields = Object.freeze({FN: node.fields.FN, NUM: node.fields.NUM});
    graph.set(id, Object.freeze({type:node.type, inputs, fields, port}));
    visiting.delete(id);
  }
  visit(root);
  const ports = Object.freeze([...needs]);
  const get = id => graph.get(id);
  const bind = wires => connect(root, get, new Map(ports.map(p => [p,wires.get(p)])));
  return Object.freeze({root, get, ports, bind});
}

// Plug in either a read handle or another bound expression. For the existing walker,
// build a temporary inline view. A graph can appear twice under different bindings.
// Use fresh local node and port IDs. They are meaningful only within this view.
function connect(root, get, links) {
  const graph = new Map(), cells = new Map();
  function include(root, lookup, env) {
    const ids = new Map(), ports = new Map();
    function add(id) {
      if (ids.has(id)) return ids.get(id);
      const n = lookup(id);
      let port;
      if (n.port !== undefined) {
        const source = env.get(n.port);
        if (environments.has(source)) {
          const child = include(source.root, source.get, environments.get(source));
          ids.set(id,child);
          return child;
        }
        if (!ports.has(n.port)) ports.set(n.port,"p"+cells.size);
        port = ports.get(n.port);
        cells.set(port,source);
      }
      const inputs = Object.fromEntries(Object.entries(n.inputs).map(([k,v]) => [k,add(v)]));
      if (n.type === "op_weight") {
        const target = graph.get(inputs.CELL);
        if (target?.type !== "data_get" || cells.get(target.port)?.constant) throw Error("weight needs a variable");
      }
      const local = "n"+graph.size;
      graph.set(local,Object.freeze({...n, port, inputs:Object.freeze(inputs)}));
      ids.set(id,local);
      return local;
    }
    return add(root);
  }
  const top = include(root,get,links);
  const lookup = id => graph.get(id);
  const open = Object.freeze([...cells].filter(([,cell]) => !cell).map(([port]) => port));
  function sample() {
    if (open.length) throw Error("unwired input: " + open.join(", "));
    const values = new Map(), keys = new Map();
    const byPort = new Map();
    for (const [port, cell] of cells) {
      if (!keys.has(cell)) {
        const current = cell.read();
        if (current === undefined) throw Error("lost cell: " + port);
        const value = readNumber(current);
        if (!Number.isFinite(value)) throw Error("invalid input: " + port);
        keys.set(cell,port);
        values.set(port,value);
      }
      byPort.set(port,keys.get(cell));
    }
    const key = id => byPort.get(lookup(id)?.port);
    const read = id => {
      const n = lookup(id);
      return n.type === "la_number" ? Number(n.fields.NUM) : values.get(key(id));
    };
    return Object.freeze({root:top, get:lookup, read, key, valueOfCell:id=>values.get(id)});
  }
  const bound = Object.freeze({root:top, get:lookup, open, sample});
  environments.set(bound,cells);
  return bound;
}

// Consumer 1. The actual reverse-mode walker sees no VM and has no write handle.
export function differentiate({root, get, read, key}) {
  const result = gradients({get}, root, read, id => ({key:key(id), value:read(id)}));
  if (!result) throw Error("no gradient");
  return result.by;
}

// Consumer 2. Rebuild a scalar expression with trial values, without touching live state.
export function preview({root, get, read, key}, report, overrides = new Map()) {
  function build(id) {
    const n = get(id);
    if (n.type === "data_get") return {type:"la_number", fields:{NUM:overrides.get(key(id)) ?? read(id)}};
    if (n.type === "op_weight") return build(n.inputs.CELL);
    const inputs = Object.fromEntries(Object.entries(n.inputs).map(([k, child]) => [k, {block:build(child)}]));
    return {type:n.type, fields:n.fields, inputs};
  }
  return report(build(root));
}
