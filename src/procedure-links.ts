// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// Declarations used by more than one sprite. Only the sprite being edited has a Blockly workspace.
import { type BlockState, type SpriteState, type Variable, indexOf, isSpawn, variableOf, walkBlocks } from "./project.ts";
import { SEVERAL, outsOf } from "./outputs.ts";
import { ACTION, ARG, CALL_ACTION, DEFINITION, DO, RETURN, TRUTH, WHICH, WITH, type Actual, type Param, type Procedure, byOrder, calledBy, editorFor, editorKind, fieldsOf, isCall, isParamBlock, paramOf, paramsOf, portProblem, readDo, readProcedure, readsNumber, receiverProblem, shadowFor, titleOf } from "./procedures.ts";
import { classify, readTyped, writtenNumber } from "./values.ts";
import { T } from "./strings.ts";

type Socket = NonNullable<BlockState["inputs"]>[string];
// Like the undo stack of the open sprite. Keep the shadow and move a displaced block beside the script.
// The object keys disappear when the script is replaced. Never look up a removed field by its name.
const removed = new WeakMap<BlockState, Map<string, Socket>>();
const editors = new WeakMap<Socket, Map<string, BlockState>>();
function follow(blocks: BlockState[], b: BlockState, was: Procedure, p: Procedure, top: BlockState): void {
  const old = fieldsOf(was, b.type), now = fieldsOf(p, b.type);
  for (const q of old) {
    const key = ARG + q.param, socket = b.inputs?.[key];
    if (!socket) continue;
    const to = now.find((r) => r.param === q.param);
    if (to) {
      const shadow = socket.shadow;
      const next = editorFor(to);
      if (editorKind(shadow?.type) !== editorKind(next?.type)) {
        if (!editors.has(socket)) editors.set(socket, new Map());
        const cache = editors.get(socket)!;
        if (shadow) cache.set(editorKind(shadow.type)!, shadow);
        if (next) socket.shadow = cache.get(editorKind(next.type)!) ?? next;
        else delete socket.shadow;
      } else if (shadow && q.default !== to.default && to.default !== undefined) {
        const before = shadow.type === TRUTH ? shadow.fields?.IS === "true" : shadow.fields?.TEXT;
        if (before === (q.default ?? "")) Object.assign(shadow, shadowFor(to.default));
      }
      continue;
    }
    if (!removed.has(b)) removed.set(b, new Map());
    removed.get(b)!.set(key, socket);
    delete b.inputs![key];
    if (socket.block) {
      socket.block.x = (top.x ?? 0) + 24;
      socket.block.y = (top.y ?? 0) + 100 + 56 * removed.get(b)!.size;
      blocks.push(socket.block);
    }
  }
  for (const q of now) {
    const key = ARG + q.param, socket = removed.get(b)?.get(key);
    if (!socket || b.inputs?.[key]) continue;
    if (socket.block) {
      const i = blocks.indexOf(socket.block);
      if (i < 0) continue;
      blocks.splice(i, 1);
      delete socket.block.x; delete socket.block.y;
    }
    (b.inputs ??= {})[key] = socket;
    removed.get(b)!.delete(key);
  }
}

/** Update the other implementations on edits, undo and redo. Tell the VM only about affected sprites. */
export function syncDeclarations(current: SpriteState, sprites: readonly SpriteState[], changed: (s: SpriteState) => void): void {
  const declarations = new Map<string, Procedure>();
  for (const b of current.scripts.blocks) if (b.type === DEFINITION) {
    const p = readProcedure(b);
    declarations.set(p.id, p);
  }
  if (!declarations.size) return;
  for (const s of sprites) if (s !== current) {
    const { blocks } = s.scripts;
    let dirty = false;
    for (const d of blocks.filter((b) => b.type === DEFINITION)) {
      const was = readProcedure(d), p = declarations.get(was.id);
      if (!p || JSON.stringify(p) === JSON.stringify(was)) continue;
      d.extraState = p;
      for (const top of [...blocks]) for (const b of [...walkBlocks([top])]) {
        if ((isCall(b.type) || b.type === RETURN) && calledBy(b) === p.id) follow(blocks, b, was, p, top);
      }
      dirty = true;
    }
    if (dirty) changed(s);
  }
}

/** Facts about a reporter that do not depend on executing it. List items and mutable cells stay dynamic. */
export function knownKind(b: BlockState, q: Param, names: ReadonlyMap<string, Actual>): Actual | undefined {
  if (isParamBlock(b.type)) return names.get(paramOf(b));
  switch (b.type) {
    case "op_index": return names.get(indexOf(b) ?? "");
    case "la_number": return classify(writtenNumber(b.fields?.NUM)).kind;
    case "la_text": {
      const text = String(b.fields?.TEXT ?? "");
      if (!text && q.kind !== "text") return undefined;
      return readsNumber(q) ? classify(readTyped(text)).kind : "text";
    }
    case "text_split": case "list_empty": return "list";
    case "actor_me": return "actor";
    case ACTION: return "action";
    case "text_joinlist": case "op_join": case "op_format": case "op_substring": case "op_replace": case "op_recase": case "op_part": return "text";
    case "motion_x": case "motion_y": case "motion_direction": case "actor_x": case "list_length":
    case "op_randomint": case "op_randomreal": case "op_length": case "op_find": case "op_count": return "number";
    case "sensing_touching": case "sensing_touchingcategory": case "sensing_touchingxy": case "sensing_key": case "sensing_mousedown":
    case "sensing_pad": case "microbit_button": case "microbit_tilted":
    case TRUTH: case "op_equals": case "op_ne": case "op_gt": case "op_lt": case "op_ge": case "op_le":
    case "op_gate": case "op_and": case "op_or": case "op_not": case "op_has": case "op_approx": return "boolean";
  }
}

/** The declarations seen by dragged pieces and by existing wires after a signature edit. */
export function knownNames(blocks: BlockState[]): Map<string, Actual> {
  const names = new Map<string, Actual>();
  for (const b of blocks) {
    if (b.type === DEFINITION || b.type === DO) {
      for (const q of paramsOf(b.type === DEFINITION ? readProcedure(b) : { parts: readDo(b) })) if (q.kind !== "value") names.set(q.param, q.kind);
    }
    for (const [name, id] of Object.entries(outsOf(b))) {
      const kind = isSpawn(b.type) ? "actor" : SEVERAL.get(b.type)?.outs.find((o) => o.name === name)?.holds;
      if (kind) names.set(id, kind);
    }
  }
  return names;
}

export function checkWires(blocks: BlockState[], variables: ReadonlyMap<string, Variable>, warn: (b: BlockState, key: string, why: string) => void): void {
  const declarations = new Map<string, Procedure>(), names = knownNames([...walkBlocks(blocks)]);
  for (const b of blocks) if (b.type === DEFINITION) { const p = readProcedure(b); declarations.set(p.id, p); }
  const parameters = new Set([...declarations.values()].flatMap((p) => paramsOf(p).map((q) => q.param)));
  for (const top of blocks) for (const b of walkBlocks([top])) {
    if (b.type === "data_setcell") {
      const cell = b.inputs?.CELL?.block, source = b.inputs?.VALUE?.block;
      const v = cell && variables.get(variableOf(cell) ?? "");
      if (v?.holds && source && isParamBlock(source.type) && parameters.has(paramOf(source))) {
        const kind = names.get(paramOf(source));
        const problem = kind && receiverProblem(v, kind);
        if (problem) warn(b, "VALUE", problem);
      }
      continue;
    }
    const action = b.type === CALL_ACTION ? b.inputs?.[WHICH]?.block : undefined;
    if (!isCall(b.type) && b.type !== RETURN && action?.type !== ACTION) continue;
    const p = declarations.get(calledBy(action ?? b));
    if (!p) continue;
    if (b.type === RETURN && (top.type !== DEFINITION || readProcedure(top).id !== p.id)) warn(b, "return", T.wrongReturn(titleOf(p, T.actionGap)));
    const row = fieldsOf(p, b.type);
    for (const [i, q] of (action ? byOrder(row) : row).entries()) {
      if (q.kind === "value") continue;
      const key = action ? WITH + (i + 1) : ARG + q.param, socket = b.inputs?.[key], child = socket?.block ?? socket?.shadow;
      const actual = child && knownKind(child, q, names);
      const why = actual && portProblem(p, q, actual);
      if (why) warn(b, key, why);
    }
  }
}
