// What of an SVG is taken, how large it is, and what the browser gets. created 2026-12-31 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { fineness, isSvg, mirroredSvg, readSvg, srcOf } from "../src/svg.ts";

const NS = 'xmlns="http://www.w3.org/2000/svg"', of = (more, inner = "<circle r='4'/>") => `<svg ${NS} ${more}>${inner}</svg>`;
const shown = (image) => decodeURIComponent(srcOf(image).slice("data:image/svg+xml,".length));

test("its size: width and height in pixels, otherwise the viewBox", () => {
  assert.deepEqual(readSvg(of('width="40" height="30px" viewBox="0 0 4 3"')), { width: 40, height: 30 });
  assert.deepEqual(readSvg(of("viewBox='-10,-10 20.4 0.2'")), { width: 20, height: 1 });
  assert.deepEqual(readSvg(of('width="100%" height="10mm" viewBox="0 0 24 25"')), { width: 24, height: 25 });
  assert.deepEqual(readSvg(`<svg ${NS} width="3" height="2"/>`), { width: 3, height: 2 });
});
test("what is not taken, and why", () => {
  for (const [text, why] of [[of(""), /neither/], [of('width="0" height="5"'), /neither/], [of('viewBox="0 0 5000 10"'), /4096/], ['<svg viewBox="0 0 1 1"></svg>', /xmlns/],
    [of('viewBox="0 0 1 1"', "<foreignObject/>"), /foreignObject/], [of('viewBox="0 0 1 1"').slice(0, -6), /whole/], [`<svg ${NS} width=3>`, /whole/]]) assert.match(readSvg(text), why);
  assert.ok(!isSvg("data:image/svg+xml;base64,AAAA")); assert.ok(!isSvg("<svgs>"));
});
test("the browser is told the size, and nothing else is changed", () => {
  assert.equal(shown(of('width="100%" stroke-width="2" viewBox="0 0 24 25"')), `<svg width="24" height="25" ${NS} stroke-width="2" viewBox="0 0 24 25"><circle r='4'/></svg>`);
  assert.equal(srcOf("data:image/png;base64,AAAA"), "data:image/png;base64,AAAA");
});
test("looking the other way", () => {
  assert.equal(mirroredSvg(of('viewBox="-10 0 30 5" preserveAspectRatio="xMinYMid"', "a")), `<svg ${NS} viewBox="-10 0 30 5" preserveAspectRatio="xMaxYMid"><g transform="translate(10 0) scale(-1 1)">a</g></svg>`);
  assert.match(mirroredSvg(of('width="8" height="9"')), /translate\(8 0\)/);
  assert.deepEqual(readSvg(mirroredSvg(mirroredSvg(of('width="8" height="9"')))), { width: 8, height: 9 });
});
test("how fine it is drawn", () => {
  assert.equal(fineness({ width: 100, height: 100 }, 1, false), 4); assert.equal(fineness({ width: 100, height: 100 }, 0.1, false), 1);
  assert.equal(fineness({ width: 100, height: 100 }, 3, true), 1); assert.equal(fineness({ width: 4000, height: 4000 }, 1, false), 0.5);
});
