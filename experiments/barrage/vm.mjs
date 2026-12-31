// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
// Temporary adapter to Vm internals. No file format, editor hooks or production Value changes.
import { Vm } from "../../src/vm.ts";
import { List } from "../collections/values.mjs";

// Closed fragment for an immediate answer. Check before running the first statement.
// This is deliberately smaller than the set of all non-suspending scripts.
const numeric = {
  motion_changex: "DX", motion_changey: "DY",
  looks_setsize: "SIZE", looks_changesize: "DELTA",
};
function definition(vm, receiver, slot) {
  if (!vm.sprites.includes(receiver)) throw Error("receiver gone");
  const program = vm.programs.get(receiver.id);
  const action = program?.nodes.get(slot);
  if (action?.type !== "trial_action" || !program.tops.includes(slot)) throw Error("unwired action");
  function check(id, kind) {
    const node = program.nodes.get(id);
    if (!node || node.next) throw Error("missing or chained " + kind);
    const { type, fields, inputs } = node;
    if (kind === "bool") {
      if (type === "sensing_touching" && vm.sprites.some(s => s.id === fields.TARGET)) return;
      if (["op_ge", "op_gt", "op_le", "op_equals", "op_lt"].includes(type)) {
        check(inputs.A, "number"); check(inputs.B, "number"); return;
      }
    } else {
      if (type === "la_number" && Number.isFinite(fields.NUM)) return;
      if (["motion_x", "motion_y", "looks_size"].includes(type)) return;
      if (type === "data_get") {
        const cell = vm.variables.get(fields.VAR?.id);
        if (!cell || cell.spriteId !== receiver.id || cell.constant) throw Error("unbound private cell");
        if (typeof vm.valueIn(receiver,cell) === "number") return;
      }
    }
    throw Error("expected " + kind + ", got " + type);
  }
  function body(id) {
    for (let n; id; id = n.next) {
      n = program.nodes.get(id);
      const {type,inputs} = n;
      if (Object.hasOwn(numeric,type)) check(inputs[numeric[type]],"number");
      else if (type === "data_changecell") {
        if (program.nodes.get(inputs.CELL)?.type !== "data_get") throw Error("missing cell");
        check(inputs.CELL,"number"); check(inputs.VALUE,"number");
      } else if (type === "control_if" && !n.cases.length && !inputs.ELSE) {
        check(inputs.COND,"bool"); body(inputs.DO);
      } else if (type !== "trial_add") {
        throw Error("outside immediate fragment: " + type);
      }
    }
  }
  check(action.inputs.OUT,"bool");
  body(action.inputs.BODY);
  return {program, ...action.inputs};
}

export class ActionVm extends Vm {
  #lists = new Map();
  #items = new WeakMap();
  #list(id) {
    const list = this.#lists.get(id);
    if (!list) throw Error("unwired list");
    return list;
  }
  newList(id) {
    if (this.#lists.has(id)) throw Error("duplicate list");
    this.#lists.set(id,new List());
  }
  length(id) { return this.#list(id).length; }

  // One stable link into one actor. The next invocation sees a replacement body.
  #invoke({receiver,slot}) {
    const {program,BODY,OUT} = definition(this,receiver,slot);
    const saved = this.args;
    try {
      if (BODY) {
        const child = this.thread(receiver,BODY,()=>program,true);
        this.step(child);
        if (!child.dead) throw Error("unexpected suspension");
      }
      const answer = this.value(receiver,program,OUT);
      if (typeof answer !== "boolean") throw Error("expected boolean answer");
      return answer;
    } finally { this.args = saved; }
  }

  *statement(t,id,node) {
    const {type,fields} = node;
    if (type === "trial_add") {
      const list = this.#list(fields.LIST);
      definition(this,t.sprite,fields.SLOT);
      // Identity of this occurrence is distinct from the receiver and the definition.
      const entry = Object.freeze({receiver:t.sprite,slot:fields.SLOT});
      this.#lists.set(fields.LIST,list.append(entry));
      this.observe?.("add", fields.LIST, entry);
      return;
    }
    if (type === "trial_each") {
      const scope = this.#items.get(t) ?? new Map();
      this.#items.set(t,scope);
      const list = fields.LIST;
      // A fresh snapshot per group, not per world frame. Insertions wait for its next pass.
      const snapshot = this.#list(list);
      try {
        for (const entry of snapshot) {
          scope.set(id,{entry,list});
          yield* this.inside(t,id,"DO");
        }
      } finally { scope.delete(id); }
      return;
    }
    if (type === "trial_ask" || type === "trial_remove") {
      const item = this.#items.get(t)?.get(fields.EACH);
      if (!item) throw Error("item outside foreach");
      const {entry,list} = item;
      if (type === "trial_remove") {
        this.#lists.set(list,new List([...this.#list(list)].filter(e=>e!==entry)));
        this.observe?.("remove", list, entry);
        return;
      }
      const answer = this.#invoke(entry);
      this.observe?.("answer", list, entry, answer);
      // Reuse the VM's argument reporters. One call, any number of reads in its mouth.
      const frame = t.calls.at(-1), outer = frame.args;
      this.args = frame.args = new Map([...outer,[id,answer]]);
      try { yield* this.inside(t,id,"DO"); }
      finally { this.args = frame.args = outer; }
      return;
    }
    yield* super.statement(t,id,node);
  }
}
