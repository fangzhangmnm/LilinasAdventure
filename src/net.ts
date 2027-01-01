// The one way out of the page to the network, for whatever a project asks of it: big models now, other players later. Nothing goes through unless the person at the page has opened it, and no block can.
// Shutting it cuts off what is on its way. What the app itself fetches, its own files, is not asked here. What the owner chose: ai-docs/workorders/ai-blocks.md. created 2026-12-31 by Claude Code

/** The same for the pages that have rules about it in index.html and single-file.ts: any https, and whatever runs on this very device. */
export const NET_SOURCES = "https: http://localhost:* http://127.0.0.1:*";

/** Null: that is no address, or one it does not go to. */
export function placeOf(address: string): URL | null {
  let to: URL;
  try { to = new URL(address.trim()); } catch { return null; }
  if (to.username || to.password) return null;
  return to.protocol === "https:" || (to.protocol === "http:" && ["localhost", "127.0.0.1"].includes(to.hostname)) ? to : null;
}

/** It was not open, or was shut before the answer had come. */
export class NetShut extends Error {}
export interface Reply { status: number; ok: boolean; body: Blob }
export interface Net {
  readonly open: boolean;
  /** Where something was sent since it was opened, and how often, by origin. */
  readonly been: ReadonlyMap<string, number>;
  set: (open: boolean) => void;
  /** `headers` go to that place and nowhere else: where it sends one on to another one, this fails. Throws NetShut, or whatever fetch() does when nobody answers. */
  send: (to: URL, how: { method: "GET" | "POST"; headers?: Record<string, string>; body?: string; signal: AbortSignal }) => Promise<Reply>;
}

/** `changed`: it was opened, shut, or something was sent. */
export function createNet(changed: () => void = () => {}): Net {
  let open = false;
  const been = new Map<string, number>(), away = new Set<AbortController>();
  return {
    get open() { return open; },
    been,
    set(to) {
      if (to === open) return;
      open = to;
      if (to) been.clear(); else for (const q of away) q.abort(new NetShut("shut"));
      changed();
    },
    async send(to, { signal, ...how }) {
      if (!open) throw new NetShut("not open");
      if (!placeOf(to.href)) throw new TypeError(`not a place to go to: ${to.origin}`);
      const mine = new AbortController(), stop = (): void => mine.abort(signal.reason);
      if (signal.aborted) stop(); else signal.addEventListener("abort", stop);
      away.add(mine);
      been.set(to.origin, (been.get(to.origin) ?? 0) + 1);
      changed();
      try {
        const r = await fetch(to, { ...how, signal: mine.signal, credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer" });
        return { status: r.status, ok: r.ok, body: await r.blob() };
      } catch (why) { throw mine.signal.aborted ? mine.signal.reason : why; }
      finally { away.delete(mine); signal.removeEventListener("abort", stop); }
    },
  };
}
