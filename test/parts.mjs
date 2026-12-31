// Runs the parts of test/smoke.mjs: the ones named on the command line, or all, a few at a time. created 2026-12-26 by Claude Code
import { AsyncLocalStorage } from "node:async_hooks";
import { cpus } from "node:os";

const current = new AsyncLocalStorage();

/** The browser of the part that is running, started when it is first asked for. */
export const launcher = (start) => () => (current.getStore().browser ??= start());

/** Returns the exit code. A name picks the part of that name and both halves of a both(). */
export async function run(parts, args) {
  const jobs = Number(args.find((a) => a.startsWith("--jobs="))?.slice(7) ?? Math.min(10, Math.max(1, cpus().length - 2)));
  if (!Number.isInteger(jobs) || jobs < 1) { console.error("--jobs= takes a whole number from 1"); return 2; }
  const odd = args.filter((a) => a.startsWith("-") && a !== "--list" && !a.startsWith("--jobs="));
  const names = args.filter((a) => !a.startsWith("-"));
  const is = (part, name) => part.name === name || part.name === `${name}-touch` || part.name === `${name}-mouse`;
  const unknown = [...odd, ...names.filter((n) => !parts.some((p) => is(p, n)))];
  if (unknown.length || args.includes("--list")) {
    if (unknown.length) console.error(`no such part: ${unknown.join(", ")}`); // nothing checked is not a pass
    console.log(parts.map((p) => p.name).join("\n"));
    return unknown.length ? 2 : 0;
  }
  const chosen = names.length ? parts.filter((p) => names.some((n) => is(p, n))) : parts;

  const once = async (part) => {
    const store = {}, from = performance.now(); // the wall clock of this machine jumps back now and then
    let error;
    try { await current.run(store, part.body); } catch (e) { error = e; }
    if (error) { // what was on the screen then
      const pages = (await store.browser)?.contexts().flatMap((c) => c.pages()) ?? [];
      for (const p of pages.slice(-1)) await p.screenshot({ path: `tmp/red-${part.name}.png`, timeout: 5000 }).catch(() => {});
    }
    try { await (await store.browser)?.close(); } catch (e) { error ??= e; }
    console.log(`${error ? "RED " : "ok  "} ${part.name}  ${((performance.now() - from) / 1000).toFixed(1)} s`);
    return error;
  };
  const from = performance.now(), queue = [...chosen], red = [];
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    for (let part; (part = queue.shift());) { const error = await once(part); if (error) red.push({ part, error }); }
  }));
  // Red next to others: once more by itself. Red again is red; green is said, not hidden.
  const still = [], shaky = [];
  for (const { part, error } of red) {
    if (jobs === 1 || chosen.length === 1) { still.push(part.name); console.error(`\n${part.name}:`, error); continue; }
    const again = await once(part);
    if (again) { still.push(part.name); console.error(`\n${part.name}:`, again); } else { shaky.push(part.name); console.error(`\n${part.name}, red next to others, green alone:`, error); }
  }
  console.log(`${chosen.length - still.length} of ${chosen.length} parts ok, ${((performance.now() - from) / 1000).toFixed(0)} s${chosen.length < parts.length ? ` (${parts.length - chosen.length} parts not run)` : ""}`);
  if (shaky.length) console.log(`red next to others, green alone: ${shaky.join(", ")}`);
  if (still.length) console.log(`red: ${still.join(", ")}`);
  return still.length ? 1 : 0;
}
