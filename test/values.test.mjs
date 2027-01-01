// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 (ET)
import assert from "node:assert/strict";
import { test } from "node:test";
import { received } from "../src/game-talk.ts";
import { Holders } from "../src/holders.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { T } from "../src/strings.ts";
import { complex, isComplex, nested } from "../src/tensor/index.ts";
import { CallValues, ValueHolds } from "../src/value-holds.ts";
import { classify, compare, eachIn, hasAxes, isEqual, isMany, order, readNumber, visitIn } from "../src/values.ts";

test("visiting and transforming agree on singles, empty lists, duplicates and whole tensors", () => {
  const who = { actor: "a", of: "a" }, table = nested([[1, 2], [3, 4]]);
  for (const v of [false, who, table, { items: [] }, { items: [who] }, { items: [who, table, who] }]) {
    const seen = [], copied = [], items = v.items ?? [v];
    visitIn(v, (item) => seen.push(item));
    const result = eachIn(v, (item) => { copied.push(item); return item; });
    assert.deepEqual(seen, items);
    assert.deepEqual(copied, items);
    if (v.items) {
      assert.notEqual(result.items, v.items);
      items.forEach((x, i) => assert.equal(result.items[i], x));
    } else assert.equal(result, v);
  }
});

test("a waiting call keeps a mixed list once per owner and a live actor once per occurrence", () => {
  const ended = [], actors = new Holders((id) => ended.push(id)), holds = new ValueHolds(actors);
  const who = { actor: "a", of: "a" }, gone = { actor: "b", of: "a" };
  actors.add("a", "a");
  const outside = { items: [who, nested([7]), gone, { action: "a", receiver: who }, who] };
  const list = holds.known(outside);
  assert.notEqual(list.items, outside.items);
  assert.deepEqual(list.items[2], { ...gone, lost: true });
  assert.equal(gone.lost, undefined);
  const outer = new CallValues(holds, new Map([["x", list]]));
  const waiting = outer.mouth(), leave = waiting.scope(), release = waiting.temporary([list, list]);
  actors.letGo("a");
  assert.equal(holds.known(list), list);
  assert.notEqual(holds.splice(list, 0, 1, []), list);
  waiting.close(); // interrupted before the generator's finally
  release(); leave(); waiting.close();
  assert.equal(outer.get("x"), list);
  assert.equal(holds.splice(list, 0, 1, []), list);
  assert.deepEqual(ended, []);
  assert.equal(holds.splice(list, 3, 1, []), list);
  assert.deepEqual(ended, [], "the action still owns the actor");
  assert.equal(holds.splice(list, 2, 1, []), list);
  assert.deepEqual(ended, ["a"]);
  assert.deepEqual(holds.known(outside).items[3], { action: "a", receiver: { ...who, lost: true } });
  outer.close();
  assert.deepEqual(ended, ["a"]);
});

test("the same kinds in a mixed list, across a thread and through a file", () => {
  const p = newProject(), id = p.sprites[0].id;
  const picture = { picture: "p", dots: null, pixelated: true, unitsPerPixel: 1, image: p.costumes[0].image };
  const list = { items: [1, "1", true, complex(1, 0), nested([1]), nested([complex(1, 0)]), { actor: id, of: id }, { action: "a", receiver: { actor: id, of: id } }, picture] };
  const check = (v) => {
    assert.equal(classify(v).kind, "list");
    assert.equal(isMany(v), false);
    assert.deepEqual(v.items.map((x) => classify(x).kind), ["number", "text", "boolean", "complex", "tensor", "tensor", "actor", "action", "picture"]);
    assert.deepEqual(v.items.filter(isMany), v.items.slice(3, 6));
    assert.deepEqual(v.items.filter(hasAxes), v.items.slice(4, 6));
    assert.ok(isComplex(v.items[5]));
  };
  check(list);
  const copy = received(structuredClone(list));
  check(copy);
  p.variables = [{ id: "v", name: "mixed", value: copy, spriteId: null, shown: false }];
  const file = writeProject(p), reopened = parseProject(file, null);
  check(reopened.variables[0].value);
  assert.deepEqual(JSON.parse(writeProject(reopened)), JSON.parse(file));
});

test("file errors in a list identify the item, and neither direction admits a second list", () => {
  const p = newProject(), id = p.sprites[0].id;
  p.variables = [{ id: "v", name: "mixed", value: { items: [] }, spriteId: null, shown: false }];
  const raw = JSON.parse(writeProject(p));
  assert.deepEqual(raw.variables[0].value, { list: [] });
  const read = (x) => {
    raw.variables[0].value = { list: ["ok", x] };
    return () => parseProject(JSON.stringify(raw), null);
  };
  assert.throws(read({ shape: [2], re: [1] }), /variable 1 item 1 has not as many numbers/);
  assert.throws(read({ image: "invalid", unitsPerPixel: 1, pixelated: true }), /variable 1 item 1 has a picture/);
  assert.throws(read({ lost: id, of: id }), /variable mixed.*lost and is in the file/);
  for (const receiver of [undefined, 1, { actor: 7 }, { lost: "clone" }, { list: [] }]) {
    assert.throws(read({ action: "heal", receiver }), /variable 1 item 1 receiver/);
  }
  assert.throws(read({ action: "heal", receiver: { actor: "missing" } }), /not in the file/);
  assert.throws(read({ action: "heal", receiver: { lost: id, of: id } }), /lost and is in the file/);
  assert.throws(read({ list: [] }), /list in a list/);
  p.variables[0].value = { items: [{ items: [] }] };
  assert.throws(() => writeProject(p), /list in a list/);
});

test("unrelated records and data still in transit are never math objects", () => {
  for (const v of [{ target: 1 }, {}, { shape: [1] }, { re: 1, im: 0 }, structuredClone(nested([1])), null]) {
    assert.equal(classify(v).kind, "unknown");
    assert.equal(isMany(v), false);
    assert.equal(hasAxes(v), false);
    assert.equal(readNumber(v), null);
    assert.equal(isEqual(v, 0), false);
  }
});

test("comparison keeps its own number rules and the same warning priority on both sides", () => {
  const less = (c) => c < 0;
  const list = { items: [1] }, actor = { actor: "a", of: "a" }, action = { action: "a", receiver: actor }, picture = { picture: "p", pixelated: true, unitsPerPixel: 1, dots: null };
  for (const [x, y, warning] of [[list, actor, T.warnListOrder], [actor, action, T.warnActorOrder], [action, picture, T.warnActionOrder], [picture, complex(1, 0), T.warnPictureOrder]]) {
    for (const test of [less, "approx"]) {
      assert.equal(compare(x, y, test), warning);
      assert.equal(compare(y, x, test), warning);
    }
  }
  assert.equal(readNumber("1"), 1);
  assert.equal(isEqual("1", 1), false);
  assert.equal(compare("1", complex(1, 0), less), T.warnManyOrder);
  assert.equal(compare("1", complex(1, 0), "approx"), T.warnNoApprox);
  assert.equal(isEqual(true, complex(1, 0)), true);
  assert.equal(compare(true, complex(1, 0), "approx"), true);
  assert.equal(compare(NaN, 1, less), false);
  assert.ok(Number.isNaN(order(NaN, 1)));
  assert.equal(order(list, 1), null);
});
