// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// bindings-4 · 只在这份实验里试强删。沿用 VM 的调度、调用栈、持有者和变量格。
import { actorIn, eachIn, isAction, isEqual, isList, textOf } from "../../src/values.ts";
import { Vm } from "../../src/vm.ts";

// 区分「没有主人」、没接输入的 null、失去声明的 undefined 和文字 "nil"。
class Nil { toString() { return "nil"; } }
export const nil = Object.freeze(new Nil());

export class Trial extends Vm {
  #deleted = new Set();

  force(who) {
    if (this.holders.get(who.actor) !== who) return;
    this.#deleted.add(who.actor);
    this.remove(who); // 复用 stopFor，先结束接收者的调用，放下场景的那一份。
    // 仅作实验。用原 letGo 走完剩下的计数，保留原有的析构与连带释放顺序。
    // 此后那些变量、名单和调用照常放手。旧身份已不在 Holders 中。
    while (this.holders.get(who.actor) === who) this.holders.letGo(who.actor);
  }

  // 已经递出的值可以是不同的 JS 对象，也可能藏在同一份名单里。
  read(v, { compact = false, keepAction = false } = {}) {
    if (!this.#deleted.size) return v;
    const gone = x => this.#deleted.has(actorIn(x)?.actor);
    const item = x => {
      if (!gone(x)) return x;
      return keepAction && isAction(x) ? { action: x.action, receiver: nil } : nil;
    };
    if (!isList(v)) return item(v);
    if (!v.items.some(gone)) return v;
    const list = compact ? { items: v.items.filter(x => !gone(x)) } : v;
    return eachIn(list, item);
  }

  // 参数跨帧后由原来的 CallValues 取出。就在积木读值时转成 nil，早于下一次赋值。
  value(s, program, id) {
    // 本例的等号两边都接读块。只在试验强删后给这条比较补 nil 的语义。
    const n = program.nodes.get(id);
    if (this.#deleted.size && n?.type === "op_equals" && n.inputs.A && n.inputs.B)
      return this.equal(this.value(s, program, n.inputs.A), this.value(s, program, n.inputs.B));
    return this.read(super.value(s, program, id));
  }

  equal(a, b) {
    const x = this.read(a), y = this.read(b);
    if (x === nil || y === nil) return x === y;
    if (isList(x) && isList(y))
      return x.items.length === y.items.length && x.items.every((v, i) => this.equal(v, y.items[i]));
    return isEqual(x, y);
  }

  show(v) {
    const x = this.read(v);
    if (isAction(x) && x.receiver === nil) return textOf(x) + "（接收者 nil）";
    return textOf(x);
  }

  // 只存样例的观测值。实验 JSON 用 null，和现行作品文件分开。
  save(values, options) {
    const observed = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, this.read(v, options)]));
    return JSON.stringify(observed, (_, v) => v === nil ? null : v);
  }
}
export const reopen = file => JSON.parse(file, (_, v) => v === null ? nil : v);
