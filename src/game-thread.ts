// The thread the game runs in: scripts/build.sh makes one text of this, and runtime.ts starts it. created 2026-12-30 by Claude Code
import type { Port } from "./calls.ts";
import { createHost } from "./game-host.ts";

const here = globalThis as unknown as Port & { requestAnimationFrame?: (run: (now: number) => void) => number };
/** With the screen. Not every browser has that in here, and none does it while the stage is not to be seen: then by the clock, less often. */
const ROUND = 15, SELDOM = 100;
createHost(here, (run) => {
  let over = false;
  const go = (now: number): void => { if (over) return; over = true; clearTimeout(timer); run(now); };
  const timer = setTimeout(() => go(performance.now()), here.requestAnimationFrame ? SELDOM : ROUND);
  here.requestAnimationFrame?.(go);
});
