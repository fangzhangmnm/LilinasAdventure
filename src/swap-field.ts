// A block that has others that can take its place (swap-groups.ts) has a word that opens their list. The one that is picked stands where it stood: what is in it and means the
// same there is kept, so are the script around it and the value it is part of. What has no place in it is put down next to it, and one undo brings it all back.
// In the palette the group is one block, and picking another one there shows that.
// Nothing of this is saved: a block is what its type says. created 2026-12-29 by Claude Code
import * as Blockly from "blockly/core";
import { type BlockState, counted, EVERY, FOR, HABITS, MET, OF_BOTH, PACE, READ, TO, isBranching, isLoop } from "./project.ts";
import { keywordsOf } from "./keywords.ts";
import { rewriteBranches } from "./branch-swap.ts";
import { placeBeside } from "./procedure-swap.ts";
import { SHELVES, withoutSample } from "./shelves.ts";
import { setAside } from "./source-field.ts";
import { T, calledElse } from "./strings.ts";
import { copier } from "./sum-blocks.ts";
import { WAY, carryOver, groupOf, grouped, keyOf, typeOf, wayOf } from "./swap-groups.ts";

type Json = Record<string, unknown>;
type State = Blockly.serialization.blocks.State;
interface Arg { type: string; name?: string; check?: string; menu?: string }
interface Def { type: string; message0: string; args0: Json[]; mutator?: string }

export const SWAP = "SWAP", OTHER = "=";
const defs = new Map<string, Def>();
let labelOfWay = (_type: string, way: string): string => way;
const argsOf = (type: string): Arg[] => defs.get(type)!.args0 as unknown as Arg[];
const inputsOf = (type: string): string[] => argsOf(type).flatMap((a) => (a.type === "input_value" || a.type === "input_statement" ? [a.name!] : [])).concat(keywordsOf(type).map(([name]) => name));
const isValue = (type: string, input: string): boolean => argsOf(type).some((a) => a.name === input && a.type === "input_value" && a.check !== "Boolean");

export const keyOfBlock = (b: Blockly.Block): string => keyOf(b.type, (f) => b.getFieldValue(f));

/** The words of a block, one by one, and the numbers of its arguments. */
const pieces = (message: string): string[] => message.match(/%\d+|(?:%%|[^%])+/g) ?? [];
const isArg = (q: string): boolean => /^%\d/.test(q);
/** What it is called in the list: its words, and dots for what is put in between them. */
function nameOf(key: string): string {
  const way = wayOf(key);
  if (way !== undefined) return T.swapNames[key] ?? labelOfWay(typeOf(key), way);
  if (T.swapNames[key]) return T.swapNames[key];
  const args = argsOf(key), said = pieces(defs.get(key)!.message0).map((q) => {
    if (!isArg(q)) return { text: q.replace(/%%/g, "%").trim(), slot: false };
    const a = args[Number(q.slice(1)) - 1]!;
    return a.menu === "sprites" ? { text: T.swapWho, slot: false } : { text: a.name !== PACE && (a.name === READ || a.name === MET || !(a.name! in (HABITS[key] ?? {}))) && ["input_value", "la_menu", "field_dropdown"].includes(a.type) ? "…" : "", slot: a.type === "input_value" };
  }).filter((q) => q.text);
  while (said[0]?.slot) said.shift();
  while (said.at(-1)?.slot) said.pop();
  return said.map((q) => q.text).join(" ");
}
/** What to call this block to somebody who does not see it. */
export function nameOfBlock(b: { type: string; fields?: Record<string, unknown> }): string {
  const said = nameOf(keyOf(b.type, (f) => b.fields?.[f]));
  return /[^…\s]/.test(said) ? said : calledElse(`${b.type}:${String(b.fields?.FN)}`) || calledElse(b.type);
}
/** The others in the list of a menu that says what its block is, in the order of the group. `own`: what it has itself. */
export function withOthers(type: string, held: string, own: [string, string][]): [string, string][] {
  const group = groupOf(`${type}:${held}`);
  return group ? group.map((k) => (typeOf(k) === type ? [nameOf(k), wayOf(k)!] : [nameOf(k), OTHER + k])) : own;
}

export class SwapField extends Blockly.FieldDropdown {
  override isSerializable(): boolean { return false; }
  private readonly word: string;
  static override fromJson(options: object): SwapField { const o = options as { key: string; word: string }; return new SwapField(o.key, o.word); }
  constructor(key: string, word: string) {
    super(() => { const group = groupOf(key)!; return [...(group.includes(key) ? [] : [key]), ...group].map((k): [string, string] => [nameOf(k), k]); });
    this.word = word;
    this.setValue(key);
  }
  override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-swap"); }
  protected override getText_(): string | null { return this.word ?? null; }
  /** In a formula its word is hidden and only an arrow is there (formula-look.ts): the list opens at that. */
  override getScaledBBox(): Blockly.utils.Rect {
    const r = this.fieldGroup_?.querySelector(":scope > .la-more")?.getBoundingClientRect();
    return r ? new Blockly.utils.Rect(r.top, r.bottom, r.left, r.right) : super.getScaledBBox();
  }
  protected override onItemSelected_(_menu: Blockly.Menu, item: Blockly.MenuItem): void { swapTo(this.getSourceBlock() as Blockly.BlockSvg | null, String(item.getValue())); }
}

/** As it comes out of the palette. */
function fresh(key: string): { inputs: Json; fields: Json } {
  const type = typeOf(key), way = wayOf(key), all = SHELVES.flatMap((s) => s.contents.filter((q) => q.type === type)), group = groupOf(key) ?? [];
  const by = (q: typeof all[number]): string => keyOf(type, (f) => q.fields?.[f]);
  const like = all.find((q) => by(q) === key) ?? all.find((q) => group.includes(by(q))) ?? all[0];
  return { inputs: structuredClone((like && withoutSample(like as { type: string }) === like ? like.inputs : undefined) ?? {}) as Json, fields: { ...like?.fields, ...(way === undefined ? {} : { [WAY[type]!]: way }) } };
}

/** Filled in by the palette: shows another one of a group there. */
export const inPalette = { show: (_b: Blockly.BlockSvg, _key: string): void => {} };

export function swapTo(b: Blockly.BlockSvg | null, key: string): void {
  if (!b || b.isDeadOrDying()) return;
  const was = keyOfBlock(b), type = typeOf(key);
  if (key === was) return;
  if (b.isInFlyout) { inPalette.show(b, key); return; }
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    const ws = b.workspace, map = carryOver(was, inputsOf(b.type), key, inputsOf(type), isValue), alike = defs.get(type)!.mutator !== undefined && defs.get(type)!.mutator === defs.get(b.type)!.mutator, loops = isLoop(b.type) && isLoop(type), stays = alike || loops, many = counted(WAY[type] === PACE ? wayOf(key) : b.getFieldValue(PACE));
    const more = b.inputList.map((i) => i.name).filter((q) => q && !inputsOf(b.type).includes(q) && (q === EVERY ? many : alike || !loops)); // sockets its mutator gave it
    const axis = type === FOR ? crypto.randomUUID() : ""; // "10 times" becomes "from 1 to 10"
    if (axis && b.type === "control_repeat") map.set("TIMES", TO + axis);
    const branches = isBranching(b.type) && isBranching(type) ? rewriteBranches(Blockly.serialization.blocks.save(b, { addNextBlocks: false, saveIds: true }) as BlockState, type, copier(ws)) : null;
    setAside(b, branches ? new Set(b.inputList.map((i) => i.name).filter((q) => !branches.aside.includes(q))) : new Set([...map.keys(), ...(stays ? more : [])]));
    const old = Blockly.serialization.blocks.save(b, { addNextBlocks: false, saveIds: true })!, start = fresh(key), at = b.getRelativeToSurfaceXY();
    const inputs = start.inputs;
    for (const [from, input] of Object.entries((old.inputs ?? {}) as Json)) { const to = map.get(from) ?? (stays && more.includes(from) ? from : undefined); if (to !== undefined) inputs[to] = input; }
    if (loops && !(many && b.getInput(EVERY))) delete inputs[EVERY]; // what its rounds take stays as it is
    const names = argsOf(type).map((a) => a.name), kept = Object.fromEntries(Object.entries((old.fields ?? {}) as Json).filter(([f]) => names.includes(f) && f !== WAY[type]));
    const { sameLine, alias, breaks, science, ...rest } = (old.extraState ?? {}) as { sameLine?: true; alias?: string; breaks?: string[]; science?: true } & Json;
    const lines = breaks?.flatMap((q) => map.get(q) ?? []) ?? [];
    const extraState = { ...(alike ? rest : axis ? { axes: [axis] } : {}), ...(sameLine ? { sameLine } : {}), ...(science && OF_BOTH.has(key) ? { science } : {}), ...(alias ? { alias } : {}), ...(lines.length ? { breaks: lines } : {}) };
    const extra = branches?.extraState ?? extraState;
    const state = { type, id: b.id, x: at.x, y: at.y, fields: { ...start.fields, ...kept }, inputs: branches?.inputs ?? inputs, ...(Object.keys(extra).length ? { extraState: extra } : {}) } as State;

    const outside = b.outputConnection?.targetConnection ?? b.previousConnection?.targetConnection ?? null, next = b.getNextBlock();
    if (next) b.nextConnection!.disconnect();
    b.unplug(false);
    b.dispose(false);
    const made = Blockly.serialization.blocks.append(state, ws, { recordUndo: true }) as Blockly.BlockSvg;
    if (outside) outside.connect((made.outputConnection ?? made.previousConnection)!);
    if (next) { if (made.nextConnection) made.nextConnection.connect(next.previousConnection!); else placeBeside(next, made.getRootBlock()); }
    setTimeout(() => { if (!made.isDeadOrDying()) Blockly.getFocusManager().focusNode(made); }); // after the list has given the focus back
  } finally { if (!group) Blockly.Events.setGroup(false); }
}

/** The definitions of all blocks, those that are in a group with the word that opens the list in them. */
export function withSwaps<D extends Json>(all: readonly D[], ways: (type: string, way: string) => string): D[] {
  labelOfWay = ways;
  for (const d of all) defs.set(d.type as string, d as unknown as Def);
  Blockly.fieldRegistry.register("la_swap", SwapField);
  return all.map((d) => {
    const { type, message0, args0 } = d as unknown as Def;
    if (WAY[type]) return { ...d, args0: args0.map((a) => (a.name === WAY[type] ? { ...a, of: type } : a)) };
    if (!grouped(type)) return d;
    const said = pieces(message0), places = said.flatMap((q, i) => (!isArg(q) && q.trim() ? [i] : [])), place = places[T.swapWord[type] ?? 0]!;
    return { ...d, message0: said.map((q, i) => (isArg(q) ? `%${Number(q.slice(1)) + 1}` : i === place ? " %1 " : q)).join(""), args0: [{ type: "la_swap", name: SWAP, key: type, word: said[place]!.replace(/%%/g, "%").trim() }, ...args0] };
  });
}
