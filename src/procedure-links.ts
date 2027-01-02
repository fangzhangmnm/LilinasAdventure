// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// Declarations used by more than one sprite. Only the sprite being edited has a Blockly workspace.
import { type BlockState, type SpriteState, type Variable, bindingKind, indexOf, isSpawn, variableOf, walkBlocks } from "./project.ts";
import { SEVERAL, outsOf } from "./outputs.ts";
import { ACTION, ARG, CALL_ACTION, CAN, DEFINITION, DO, RECEIVE, RETURN, TELL, TRUTH, WHICH, WHO, WITH, type Actual, type Param, type Procedure, byOrder, callOutputId, callSiteOf, calledBy, editorFor, editorKind, fieldsOf, hasCallRow, isCall, isCallOutput, isDeclaration, isDirected, isParamBlock, paramOf, paramsOf, portProblem, readDo, readProcedure, readsNumber, receiverProblem, recipient, shadowFor, titleOf } from "./procedures.ts";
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

// In a closed sprite there is no Blockly history. Keep a cut piece with its socket until its field returns.
const cut = new WeakMap<Socket, BlockState>();
function followAnswers(blocks: BlockState[], edits: ReadonlyMap<string, { was: Procedure; p: Procedure }>): void {
  const lost = new Set<string>(), back = new Set<string>();
  for (const b of walkBlocks(blocks)) if (hasCallRow(b.type)) {
    const edit = edits.get(calledBy(b)), site = callSiteOf(b);
    if (!edit || !site) continue;
    const before = edit.was.outputs ?? [], after = edit.p.outputs ?? [];
    for (const q of before) if (!after.some((f) => f.param === q.param)) lost.add(callOutputId(site, q.param));
    for (const q of after) if (!before.some((f) => f.param === q.param)) back.add(callOutputId(site, q.param));
  }
  if (!lost.size && !back.size) return;
  for (const b of walkBlocks(blocks)) for (const socket of Object.values(b.inputs ?? {})) {
    const piece = socket.block ?? cut.get(socket);
    if (piece?.type !== "op_index") continue;
    const id = indexOf(piece)!;
    if (socket.block && lost.has(id)) { cut.set(socket, piece); delete socket.block; }
    else if (!socket.block && back.has(id)) { socket.block = piece; cut.delete(socket); }
  }
}

/** Update the other implementations on edits, undo and redo. Tell the VM only about affected sprites. */
export function syncDeclarations(current: SpriteState, sprites: readonly SpriteState[], changed: (s: SpriteState) => void, previous: BlockState[] = []): void {
  const declarations = new Map<string, Procedure>(), commands = new Map<string, Procedure>();
  for (const b of current.scripts.blocks) if (isDeclaration(b.type)) {
    const p = readProcedure(b);
    (b.type === RECEIVE ? commands : declarations).set(p.id, p);
  }
  // A sender need not have a hat. Use the old declaration from the edited sprite for its sockets.
  const edits = new Map<string, { was: Procedure; p: Procedure }>();
  for (const b of previous) if (b.type === RECEIVE) {
    const was = readProcedure(b), p = commands.get(was.id);
    if (p && JSON.stringify(was) !== JSON.stringify(p)) edits.set(p.id, { was, p });
  }
  if (!declarations.size && !edits.size) return;
  for (const s of sprites) if (s !== current) {
    const { blocks } = s.scripts;
    let dirty = false;
    const local = new Map<string, { was: Procedure; p: Procedure }>();
    for (const d of blocks) if (isDeclaration(d.type)) {
      const was = readProcedure(d), p = d.type === RECEIVE ? edits.get(was.id)?.p : declarations.get(was.id);
      if (!p || JSON.stringify(p) === JSON.stringify(was)) continue;
      d.extraState = p;
      if (d.type === DEFINITION) local.set(p.id, { was, p });
      dirty = true;
    }
    if (local.size || edits.size) for (const top of [...blocks]) for (const b of [...walkBlocks([top])]) {
      if (b.type !== TELL && b.type !== RETURN && !isCall(b.type)) continue;
      const id = calledBy(b);
      const edit = b.type === TELL ? edits.get(id) : local.get(id) ?? (b.type === RETURN ? edits.get(id) : undefined);
      if (!edit) continue;
      follow(blocks, b, edit.was, edit.p, top);
      dirty = true;
    }
    if (edits.size) followAnswers(blocks, edits);
    if (local.size) followAnswers(blocks, local);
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
    case "dict_empty": return "dict";
    case "text_split": case "list_empty": return "list";
    case "actor_me": return "actor";
    case ACTION: return "action";
    case "datetime_now": case "datetime_part": return "number";
    case "datetime_zone": case "datetime_format": case "la_zone": return "text";
    case "looks_costumename": case "actor_costumename":
    case "text_joinlist": case "op_join": case "op_format": case "op_substring": case "op_replace": case "op_recase": case "op_part": return "text";
    case "motion_x": case "motion_y": case "motion_direction": case "looks_size": case "looks_costumenumber":
    case "actor_x": case "actor_y": case "actor_direction": case "actor_size": case "actor_costumenumber":
    case "list_position": case "list_length": case "dict_length":
    case "op_randomint": case "op_randomreal": case "op_length": case "op_find": case "op_count": return "number";
    case "sensing_touching": case "sensing_touchingcategory": case "sensing_touchingxy": case "sensing_key": case "sensing_mousedown":
    case "list_contains": case "actor_isclone": case "sensing_pad": case "microbit_button": case "microbit_tilted":
    case CAN: case TRUTH: case "op_equals": case "op_ne": case "op_gt": case "op_lt": case "op_ge": case "op_le":
    case "op_gate": case "op_and": case "op_or": case "op_not": case "op_has": case "op_approx": return "boolean";
  }
}

/** The declarations seen by dragged pieces and by existing wires after a signature edit. */
export function knownNames(blocks: BlockState[], commands: ReadonlyMap<string, Procedure> = new Map()): Map<string, Actual> {
  const names = new Map<string, Actual>(), procedures = new Map<string, Procedure>(), hats = new Map(commands);
  for (const b of blocks) {
    if (isDeclaration(b.type) || b.type === DO) {
      const p = isDeclaration(b.type) ? readProcedure(b) : undefined;
      if (p) (b.type === RECEIVE ? hats : procedures).set(p.id, p);
      for (const q of paramsOf(p ?? { parts: readDo(b) })) if (q.kind !== "value") names.set(q.param, q.kind);
    }
    const kind = bindingKind(b.type);
    if (kind !== "value" && indexOf(b)) names.set(indexOf(b)!, kind);
    for (const [name, id] of Object.entries(outsOf(b))) {
      const kind = isSpawn(b.type) || name === "actor" ? "actor" : SEVERAL.get(b.type)?.outs.find((o) => o.name === name)?.holds;
      if (kind) names.set(id, kind);
    }
  }
  for (const b of blocks) if (hasCallRow(b.type)) {
    const site = callSiteOf(b), p = (b.type === TELL ? hats : procedures).get(calledBy(b));
    if (site) for (const q of p?.outputs ?? []) names.set(callOutputId(site, q.param), q.kind);
  }
  return names;
}

export function checkWires(blocks: BlockState[], variables: ReadonlyMap<string, Variable>, warn: (b: BlockState, key: string, why: string) => void, sprites: readonly SpriteState[] = []): void {
  const declarations = new Map<string, Procedure>();
  const commands = new Map<string, Procedure>(), hats = new Map<string, BlockState>();
  for (const s of sprites) for (const b of s.scripts.blocks) if (b.type === RECEIVE) {
    const p = readProcedure(b);
    commands.set(p.id, p);
  }
  for (const b of blocks) if (isDeclaration(b.type)) {
    const p = readProcedure(b);
    declarations.set(p.id, p);
    if (b.type === RECEIVE) {
      commands.set(p.id, p);
      const other = hats.get(p.id);
      if (other) {
        warn(other, "receiver", T.warnCommandAmbiguous);
        warn(b, "receiver", T.warnCommandAmbiguous);
      }
      hats.set(p.id, b);
    }
  }
  const names = knownNames([...walkBlocks(blocks)], commands);
  const parameters = new Set([...declarations.values()].flatMap((p) => paramsOf(p).map((q) => q.param)));
  for (const top of blocks) for (const b of walkBlocks([top])) {
    if (b.type === "data_setcell") {
      const cell = b.inputs?.CELL?.block, source = b.inputs?.VALUE?.block;
      const v = cell && variables.get(variableOf(cell) ?? "");
      if (v?.holds && source) {
        const param = isParamBlock(source.type) ? paramOf(source) : undefined, index = source.type === "op_index" ? indexOf(source) : undefined;
        const kind = param && parameters.has(param) ? names.get(param) : index && isCallOutput(index) ? names.get(index) : undefined;
        const problem = kind && receiverProblem(v, kind);
        if (problem) warn(b, "VALUE", problem);
      }
      continue;
    }
    const action = b.type === CALL_ACTION ? b.inputs?.[WHICH]?.block : undefined;
    const directed = isDirected(b.type);
    if (!directed && !isCall(b.type) && b.type !== RETURN && action?.type !== ACTION) continue;
    const p = (directed ? commands : declarations).get(calledBy(action ?? b));
    if (directed) {
      if (!p) { warn(b, "receiver", T.warnCommandUnwired); continue; }
      const socket = b.inputs?.[WHO], child = socket?.block ?? socket?.shadow, q = recipient();
      const actual = child && knownKind(child, q, names);
      const why = actual && portProblem(p, q, actual);
      if (why) warn(b, WHO, why);
      if (b.type === CAN) continue;
    }
    if (!p) continue;
    if (b.type === RETURN && (!isDeclaration(top.type) || readProcedure(top).id !== p.id)) warn(b, "return", T.wrongReturn(titleOf(p, T.actionGap)));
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
