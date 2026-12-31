// Two threads that call each other's functions: what goes over is the name and what goes in. Nothing comes back; an answer is a call the other way.
// What is called in one go is heard in one go, so that nothing on the other side falls in between. created 2026-12-30 by Claude Code

/** A Worker, or that side of it that is inside. */
export interface Port { postMessage: (message: unknown, move: Transferable[]) => void; onmessage: ((e: MessageEvent) => unknown) | null }
type Call = readonly [name: string, ...given: unknown[]];

/** These go over and are gone here; everything else is copied. Looked for among what goes into a function, and in a map that does. */
function moves(given: unknown): Transferable[] {
  if (given instanceof Map) return [...given.values()].flatMap(moves);
  return [globalThis.ImageBitmap, globalThis.OffscreenCanvas, ArrayBuffer].some((kind) => kind && given instanceof kind) ? [given as Transferable] : [];
}
export function caller<T extends object>(port: Port): T {
  let calls: Call[] = [];
  const send = (): void => { const all = calls; calls = []; port.postMessage(all, all.flatMap((c) => c.flatMap(moves))); };
  return new Proxy({} as T, { get: (_, name) => (...given: unknown[]): void => { if (!calls.length) queueMicrotask(send); calls.push([String(name), ...given]); } });
}
/** One that fails does not keep the others from being heard. */
export function answer<T extends object>(port: Port, run: T): void {
  port.onmessage = (e) => {
    const failed: unknown[] = [];
    for (const [name, ...given] of e.data as Call[]) try { (run as Record<string, (...given: unknown[]) => void>)[name]!(...given); } catch (why) { failed.push(why); }
    if (failed.length) throw failed[0];
  };
}
