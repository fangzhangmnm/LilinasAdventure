// Takes what a script asks of a big model to it, and brings back what it said, drew or complained of (ai-talk.ts), through net.ts. The key is put on here, and nobody further in has it. On the page only. created 2026-12-31 by Claude Code
import type { Keys } from "./ai-keys.ts";
import { type AiAnswer, type AiCall, bodyFor, complaintIn, drawnIn, pathFor, saidIn } from "./ai-talk.ts";
import { type Net, NetShut, placeOf } from "./net.ts";
import { dotsFrom, sentAs } from "./pictures.ts";

/** `shut`: it was wanted there, and the network is not open. */
export function createWire(net: Net, keys: Keys, shut: (to: URL) => void): (call: AiCall, signal: AbortSignal) => Promise<AiAnswer> {
  async function go(call: AiCall, signal: AbortSignal): Promise<AiAnswer> {
    const to = placeOf(pathFor(call));
    if (!to) return { wrong: "address", says: "" };
    if (!net.open) { shut(to); return { wrong: "shut", says: "" }; }
    const key = keys.get(to.origin), body = JSON.stringify(bodyFor(call, call.picture && sentAs(call.picture)));
    const r = await net.send(to, { method: "POST", headers: { "Content-Type": "application/json", ...(key === undefined ? {} : { Authorization: `Bearer ${key}` }) }, body, signal }), text = await r.body.text();
    if (!r.ok) return { wrong: r.status === 401 || r.status === 403 ? "key" : "refused", says: complaintIn(text, r.status) };
    if (call.use === "answer") { const said = saidIn(text); return said === null ? { wrong: "odd", says: "" } : { text: said }; }
    const drawn = drawnIn(text);
    if (!drawn) return { wrong: "odd", says: "" };
    if ("inside" in drawn) return { dots: await dotsFrom(drawn.inside) };
    const from = placeOf(drawn.from);
    if (!from) return { wrong: "odd", says: "" };
    const picture = await net.send(from, { method: "GET", signal }); // without the key: it can be anybody's place
    if (!picture.ok) return { wrong: "odd", says: "" };
    const url = URL.createObjectURL(picture.body);
    try { return { dots: await dotsFrom(url) }; } finally { URL.revokeObjectURL(url); }
  }
  return async (call, signal) => {
    try { return await go(call, signal); }
    catch (why) {
      if (why instanceof NetShut) return { wrong: "shut", says: "" };
      if (why instanceof TypeError) return { wrong: "unreachable", says: "" }; // all that fetch() says: it was not reached, or a page may not read what came
      if (!signal.aborted) console.warn("ai", why);
      return { wrong: "odd", says: "" };
    }
  };
}
