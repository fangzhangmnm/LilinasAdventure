// What is said to a big model and what comes back, as an OpenAI-compatible service has it: POST {address}/chat/completions, and POST {address}/images/generations. Many have the first, in the cloud
// and on one's own machine; fewer have the second. Pure: who sends it is ai-wire.ts, who asks is vm.ts. What the owner chose: ai-docs/workorders/ai-blocks.md. created 2026-12-31 by Claude Code
import { type BlockState, type Project, walkBlocks } from "./project.ts";
import type { Dots } from "./table-picture.ts";
import type { PictureValue } from "./values.ts";

/** What it is wanted for. Each sprite says for each of them which one it asks. */
export type AiUse = "answer" | "draw";
/** `address`: what goes before /chat/completions, as it was written. There is no key in here: the game knows none. */
export interface AiCall { use: AiUse; address: string; model: string; text: string; picture: PictureValue | null }
/** shut: the network is not open. address: that is none, or none this app goes to. unreachable: nobody there, or a page may not ask. key: it wants another one, or one at all. refused: for any other reason, `says`. odd: what came is no answer. */
export type AiWrong = "shut" | "address" | "unreachable" | "key" | "refused" | "odd";
export type AiAnswer = { text: string } | { dots: Dots } | { wrong: AiWrong; says: string };
/** One that is waited for. `stop`: nobody does any more. */
export interface Asking { readonly answer: AiAnswer | undefined; stop: () => void }

/** The blocks that go to the network. */
const ON_NET: ReadonlySet<string> = new Set(["ai_ask", "ai_draw"]);
export const AI_USE = "ai_use";
type Scripts = { sprites: readonly { scripts: { blocks: BlockState[] } }[] };
const blocksOf = (p: Scripts): BlockState[] => p.sprites.flatMap((s) => [...walkBlocks(s.scripts.blocks)]);
export const usesNet = (p: Pick<Project, "sprites">): boolean => blocksOf(p).some((b) => ON_NET.has(b.type));
/** What is typed for the address of this block; null: a block says it. */
export function typedAddress(b: BlockState): string | null {
  const q = b.inputs?.ADDRESS as { block?: BlockState; shadow?: BlockState } | undefined, at = q?.block ?? q?.shadow;
  return at?.type === "la_text" ? String(at.fields?.TEXT ?? "") : null;
}
export const typedAddresses = (p: Pick<Project, "sprites">): string[] => blocksOf(p).flatMap((b) => (b.type === AI_USE ? typedAddress(b) ?? [] : []));

const PATH: Readonly<Record<AiUse, string>> = { answer: "/chat/completions", draw: "/images/generations" };
export const pathFor = ({ use, address }: Pick<AiCall, "use" | "address">): string => address.trim().replace(/\/+$/, "") + PATH[use];
/** `image`: the picture as an address with everything in it. */
export function bodyFor({ use, model, text }: AiCall, image: string | null): object {
  if (use === "draw") return { model, prompt: text };
  return { model, messages: [{ role: "user", content: image === null ? text : [{ type: "text", text }, { type: "image_url", image_url: { url: image } }] }] };
}

const at = (v: unknown, ...path: (string | number)[]): unknown => path.reduce<unknown>((q, k) => (typeof q === "object" && q !== null ? (q as Record<string | number, unknown>)[k] : undefined), v);
function parsed(text: string): unknown { try { return JSON.parse(text) as unknown; } catch { return undefined; } }
/** What it said; null: this is no answer. */
export function saidIn(reply: string): string | null {
  const message = at(parsed(reply), "choices", 0, "message"), content = at(message, "content"), no = at(message, "refusal");
  if (typeof content === "string") return content;
  if (Array.isArray(content)) { const parts = content.map((q) => at(q, "text")).filter((q) => typeof q === "string"); if (parts.length) return parts.join(""); }
  return typeof no === "string" ? no : null;
}
/** What it drew: in the answer, or where it is to be fetched. */
export function drawnIn(reply: string): { inside: string } | { from: string } | null {
  const first = at(parsed(reply), "data", 0), inside = at(first, "b64_json"), from = at(first, "url");
  if (typeof inside === "string" && inside) return { inside: `data:image/png;base64,${inside}` }; // whichever kind it is: the browser looks
  if (typeof from === "string" && from) return from.startsWith("data:image/") ? { inside: from } : { from };
  return null;
}
/** Why it did not, in its own words, or else as much of what came as can be read at a glance. */
export function complaintIn(reply: string, status: number): string {
  const json = parsed(reply), words = [at(json, "error", "message"), at(json, "error"), at(json, "message"), at(json, "detail")].find((q) => typeof q === "string" && q) as string | undefined;
  const text = words ?? (/^\s*</.test(reply) ? "" : reply.trim());
  return `${status} ${text.length > 200 ? `${text.slice(0, 200)}…` : text}`.trim();
}
