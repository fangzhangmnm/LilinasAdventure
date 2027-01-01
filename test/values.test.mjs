// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 (ET)
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseProject, writeProject } from "../src/project.ts";
import { newProject } from "../src/starter.ts";
import { T } from "../src/strings.ts";
import { complex, isComplex, nested, revived } from "../src/tensor/index.ts";
import { classify, compare, eachIn, hasAxes, isEqual, isMany, order, readNumber } from "../src/values.ts";

test("the same kinds in a mixed list, across a thread and through a file", () => {
  const p = newProject(), id = p.sprites[0].id;
  const picture = { picture: "p", dots: null, pixelated: true, unitsPerPixel: 1, image: p.costumes[0].image };
  const list = { items: [1, "1", true, complex(1, 0), nested([1]), nested([complex(1, 0)]), { actor: id, of: id }, { action: "a" }, picture] };
  const check = (v) => {
    assert.equal(classify(v).kind, "list");
    assert.equal(isMany(v), false);
    assert.deepEqual(v.items.map((x) => classify(x).kind), ["number", "text", "boolean", "complex", "tensor", "tensor", "actor", "action", "picture"]);
    assert.deepEqual(v.items.filter(isMany), v.items.slice(3, 6));
    assert.deepEqual(v.items.filter(hasAxes), v.items.slice(4, 6));
    assert.ok(isComplex(v.items[5]));
  };
  check(list);
  const received = eachIn(structuredClone(list), revived);
  check(received);
  p.variables = [{ id: "v", name: "mixed", value: received, spriteId: null, shown: false }];
  const file = writeProject(p), reopened = parseProject(file, null);
  check(reopened.variables[0].value);
  assert.deepEqual(JSON.parse(writeProject(reopened)), JSON.parse(file));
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
  const list = { items: [1] }, actor = { actor: "a", of: "a" }, action = { action: "a" }, picture = { picture: "p", pixelated: true, unitsPerPixel: 1, dots: null };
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
