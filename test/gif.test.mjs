// The GIF maker and the pictures it is fed from. created 2026-12-27 by Claude Code
import assert from "node:assert/strict";
import { test } from "node:test";
import { toGif } from "../src/gif.ts";
import { createReel } from "../src/reel.ts";

const W = 40, H = 30;
const picture = (x) => { const p = new Uint8Array(W * H * 4).fill(255); for (let y = 0; y < H; y++) for (const c of [0, 1]) p[(y * W + x) * 4 + c] = 0; return p; }; // a blue bar on white
/** Reads the frames' delays (hundredths) and the size back out of the file. */
function look(b) {
  let i = 13 + (b[10] & 0x80 ? 3 << ((b[10] & 7) + 1) : 0), delay = 0;
  const delays = [], skip = () => { while (b[i]) i += b[i] + 1; i++; };
  while (b[i] !== 0x3b) {
    if (b[i] === 0x21) { if (b[i + 1] === 0xf9) delay = b[i + 4] | (b[i + 5] << 8); i += 2; skip(); } else { assert.equal(b[i], 0x2c); delays.push(delay); i += 11; skip(); }
  }
  return { w: b[6] | (b[7] << 8), h: b[8] | (b[9] << 8), delays };
}
const from = (list) => async function* () { for (const [at, x] of list) yield { at, rgba: picture(x) }; };

test("a GIF is as long as it was asked to be, at a rate that does not go evenly into hundredths", async () => {
  const got = look(await toGif(from(Array.from({ length: 30 }, (_, i) => [i * 1000 / 30 + 1, i])), { width: W, height: H, fps: 15, length: 1000 }));
  assert.deepEqual([got.w, got.h], [W, H]);
  assert.equal(got.delays.length, 15);
  assert.equal(got.delays.reduce((a, b) => a + b), 100);
});
test("what stands still is one picture that stays", async () => {
  const got = look(await toGif(from(Array.from({ length: 60 }, (_, i) => [i * 1000 / 30 + 1, i < 30 ? 3 : 9])), { width: W, height: H, fps: 10, length: 2000 }));
  assert.deepEqual(got.delays, [100, 100]);
});
test("pictures past the length are left out", async () => {
  const got = look(await toGif(from([[0, 1], [500, 2], [1500, 3]]), { width: W, height: H, fps: 10, length: 1000 }));
  assert.deepEqual(got.delays, [50, 50]);
});
test("a reel gives every picture back as it was, more than once", async () => {
  const reel = createReel(W, H, 1e9), put = [];
  for (let i = 0; i < 20; i++) { const p = picture(i); p[i] = i * 7; put.push(p.slice()); reel.add(p, i * 33); await new Promise((r) => setTimeout(r)); }
  await reel.end();
  for (let round = 0; round < 2; round++) {
    let n = 0;
    for await (const { at, rgba } of reel.read()) { assert.equal(at, n * 33); assert.deepEqual(rgba, put[n]); rgba.fill(0); n++; }
    assert.equal(n, 20);
  }
  assert.ok(reel.bytes < 20 * W * H * 4 / 10);
});
test("a full reel stops and says where", async () => {
  const reel = createReel(200, 200, 100_000);
  for (let i = 0; i < 20; i++) { reel.add(Uint8Array.from({ length: 160000 }, () => Math.random() * 256), i); await new Promise((r) => setTimeout(r, 5)); }
  await reel.end();
  assert.ok(reel.stoppedAt !== null && reel.stoppedAt < 19);
  let n = 0; for await (const _ of reel.read()) n++;
  assert.ok(n > 0 && n <= reel.stoppedAt);
});
