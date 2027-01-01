// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// bindings-4 · 只在这份实验里试强删。沿用 VM 的调度、调用栈、持有者和变量格。
import { newId } from "../../src/ids.ts";
import { CASE, CASE_DO, ELSE, SWITCH } from "../../src/project.ts";
import { actorIn, eachIn, isAction, isActor, isEqual, isList, textOf } from "../../src/values.ts";
import { Vm } from "../../src/vm.ts";

// 区分「没有主人」、没接输入的 null、失去声明的 undefined 和文字 "nil"。
class Nil { toString() { return "nil"; } }
export const nil = Object.freeze(new Nil());

export class Trial extends Vm {
  #deleted = new Set();

  constructor(...args) {
    super(...args);
    // 初次登记保留作品里的身份。重用声明时，在 Holders 接手前另发实例号，
    // 让「我」、绑定动作、旧值放手都用同一套键。只改这台实验机。
    const originals = new Set(this.sprites.map(s => s.id));
    const add = this.holders.add.bind(this.holders);
    this.holders.add = (id, who) => {
      if (!who.clone) {
        if (originals.has(id)) who.actor = newId();
        originals.add(id);
      }
      add(who.actor, who);
    };
  }

  // 私有格的读数按声明找当前本尊，不能拿声明 ID 当 Holders 的键。
  valueOf(v) {
    if (v.spriteId === null || v.constant) return super.valueOf(v);
    const owner = this.original(v.spriteId);
    return owner && this.valueIn(owner, v);
  }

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
    const type = program.nodes.get(id)?.type;
    if (type === "op_equals" || type === "op_ne") {
      // report 也可以在调用栈外执行。借用 input 保留手填数字和空槽的原有行为。
      const source = { sprite: s, program: () => program };
      const same = this.equal(this.input(source, id, "A", true), this.input(source, id, "B", true));
      return type === "op_equals" ? same : !same;
    }
    return this.read(super.value(s, program, id));
  }

  *statement(t, id, n) {
    if (n.type !== SWITCH) return yield* super.statement(t, id, n);
    const value = this.input(t, id, "VALUE", true);
    const match = n.cases.find(q => this.equal(value, this.input(t, id, CASE + q, true)));
    return yield* this.inside(t, id, match === undefined ? ELSE : CASE_DO + match);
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
    // textOf 原用 actor !== of 认克隆。只在排字时还原本尊的称呼。
    return textOf(eachIn(x, item => isActor(item) && this.whoIs(item)?.clone === false
      ? { ...item, actor: item.of } : item));
  }

  speak(s, v, thinks, waits) {
    return super.speak(s, this.show(v), thinks, waits);
  }

  // 只存样例的观测值。实验 JSON 用 null，和现行作品文件分开。
  save(values, options) {
    const observed = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, this.read(v, options)]));
    return JSON.stringify(observed, (_, v) => v === nil ? null : v);
  }
}
export const reopen = file => JSON.parse(file, (_, v) => v === null ? nil : v);
