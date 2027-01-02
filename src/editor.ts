// The block editor: one Blockly workspace that shows one sprite's scripts at a time.
// The project owns the scripts; this file only shows them and reports changes.
// created 2026-12-25 by Claude Code
import { registerContinuousToolbox } from "@blockly/continuous-toolbox";
import * as Blockly from "blockly/core";
import * as en from "blockly/msg/en";
import * as zh from "blockly/msg/zh-hans";
import { DIRECTOR_TOOLBOX, NAMED, OWN_CATEGORY, TOOLBOX, defineBlocks, makeTheme } from "./block-defs.ts";
import { ScriptsChecker, boards, importHere, importsOn, missingImports, paintBoards, setUpBoards } from "./board-blocks.ts";
import { createFinder } from "./block-finder.ts";
import { blockView } from "./block-view.ts";
import { letLineUp, letSideBySide, taken } from "./block-lines.ts";
import { createParamDrag } from "./param-drag.ts";
import { letBlocksExplain } from "./explain.ts";
import { letBlocksOpen } from "./explode.ts";
import { letHatsHaveAliases } from "./hat-alias.ts";
import { letBreakBefore } from "./param-lines.ts";
import { letBothBe } from "./both-blocks.ts";
import { RENDERER, keepLook, setLook, type Look } from "./block-look.ts";
import { LANGUAGE, T } from "./strings.ts";
import type { PalettePlace, View } from "./view.ts";
import { createCarrier } from "./carry.ts";
import { readyCalls, setUpProcedures, syncProcedures, ownBlocks } from "./procedure-blocks.ts";
import { type BlockState, type BlocksState, CELL, SUBS, SCOPE, elementName, isBoard, isBranching, variableOf, walkBlocks } from "./project.ts";
import { layButtons, setUpPlots } from "./plot-blocks.ts";
import { feedScopes, paintScopes, playScopes, scopeReads, setUpScopes } from "./scope-blocks.ts";
import type { Read, Showing } from "./game-talk.ts";
import { createSelection } from "./selection.ts";
import { isTable, unfoldAround } from "./table-blocks.ts";
import { openDrawers } from "./drawer.ts";
import { optionsChanged, showOptions } from "./options.ts";
import { letTablesCopy } from "./table-copy.ts";
import { foldNames, sheet } from "./source-field.ts";
import { handOf } from "./source-drop.ts";
import { editSource } from "./source-sheet.ts";
import { ownFile } from "./own-files.ts";
import { freshCopy } from "./sum-blocks.ts";
import { letTidy } from "./tidy.ts";
import { middleButtonPans } from "./pan.ts";
import { setUpShelfTop } from "./shelf-top.ts";
import { PALETTE, SHELF_LIST, letPaletteWiden, refreshPalette, registerPalette, resizeWithPalette } from "./palette.ts";
import { type PlaceList, createPlaces } from "./sprite-places.ts";
import { readySpawns, syncSpawns } from "./spawn-blocks.ts";
import { SOON, withoutSample } from "./shelves.ts";
import { nameDummies } from "./dummies.ts";
import { setUpOutputs } from "./output-blocks.ts";

/** A variable as Blockly has it. type: CONSTANT (board-blocks.ts), or nothing. */
export interface Listed { id: string; name: string; type: string }
export interface EditorHooks {
  /** How scripts are drawn to begin with. */
  view: View;
  /** The palette was made this wide (CSS pixels) by hand; null: as usual again. */
  palette: (width: number | null) => void;
  /** The palette was scrolled to here. Told all the while it moves. */
  shelf: (at: PalettePlace) => void;
  /** The suppliers whose stands are unfolded now. */
  unfolded: (keys: readonly string[]) => void;
  /** Scripts of the open sprite changed. */
  scripts: (scripts: BlocksState) => void;
  /** Variables were made, renamed or deleted. Return false to refuse; the editor then undoes it. */
  variables: (list: Listed[]) => boolean;
  /** Blocks were dropped on the card of another sprite. */
  give: (spriteId: string, block: BlockState) => void;
  /** A stack was double-tapped. One tap only selects. */
  runStack: (topId: string) => void;
  /** A block in the palette was double-tapped. */
  runPalette: (block: BlockState) => void;
  /** A reporter was double-tapped; `at` is where to show the answer. */
  runReporter: (block: BlockState, at: DOMRect) => void;
}
export interface Editor {
  /** `director`: the palette goes without what needs a scene. */
  open: (spriteId: string, scripts: BlocksState, variables: Listed[], director: boolean) => void;
  setRunning: (tops: ReadonlySet<string>) => void;
  /** Blocks that had something to complain about. */
  setWarned: (ids: ReadonlySet<string>) => void;
  /** Bring a block of the open sprite into view. */
  reveal: (blockId: string) => void;
  /** What stands in the open scripts for this block now; null: it is not there. */
  written: (blockId: string) => BlockState | null;
  /** Shows and picks what was written for this place of a table: that is what a block is or what a variable is given. "whole": it was worked out, and what is shown is all of that. Of several places that give the variable something, the next one each time. */
  showWritten: (of: { block: string } | { variable: string }, at: readonly number[] | null) => "found" | "whole" | "gone";
  /** Puts down a block where it is seen, and picks it. */
  put: (block: BlockState) => void;
  /** The block as it is drawn, in the open scripts or in the palette; null: it is in neither. */
  drawn: (blockId: string) => Element | null;
  /** Draw the scripts another way. Also when the editor has moved on the page. */
  setView: (view: View) => void;
  /** Where else blocks can be dropped: the other sprites, and the tabs. */
  setPlaces: (list: PlaceList) => void;
  /** Find a block by typing. */
  find: () => void;
  /** Keep a placement on the same undo stack as the open scripts. */
  placed: (apply: (forward: boolean) => void, undone?: boolean) => void;
  undo: () => void;
  redo: () => void;
  resize: () => void;
  /** What the menus in the palette can offer has changed. */
  messagesChanged: () => void;
  refreshPalette: () => void;
  /** True while a block or the workspace is being dragged. */
  busy: () => boolean;
  /** Include a just-blurred field in a synchronous file snapshot. */
  commitFields: () => void;
  /** The shared variables that the open scripts import, as they stand right now. */
  imports: () => ReadonlySet<string>;
  /** The boards show whose variables they are and what each is right now. */
  paintBoards: () => void;
  paintScopes: () => void;
  /** The game began, or was stopped. `clone`: one was looked at, and is gone with that. */
  playScopes: (on: boolean, clone?: boolean) => void;
  /** scope-blocks.ts. */
  scopeReads: () => Omit<Showing["reads"], "list">;
  feedScopes: (who: string, rate: number, of: Showing["reads"]["of"], rows: readonly Read[]) => void;
}

/** Two taps within this long (ms) and this near (px) are a double tap. Not "on the same block": the edges of nested blocks
    lie so close together that a finger hits one and then the other. */
const DOUBLE_TAP = 500, NEAR = 24;

const lookOf = (v: View): Look => ({ bars: v.blocks === "scratch", indent: v.indent, vendors: v.vendors === "shown", print: v.science === "textbook" });

export function createEditor(host: HTMLElement, hooks: EditorHooks): Editor {
  Blockly.setLocale({ zh, en }[LANGUAGE] as unknown as { [key: string]: string });
  defineBlocks();
  letHatsHaveAliases();
  letBlocksOpen();
  letBlocksExplain();
  letBothBe();
  letBreakBefore(NAMED);
  letSideBySide(Object.keys(Blockly.Blocks), handOf);
  letLineUp(Object.keys(Blockly.Blocks).filter(isBranching));
  sheet.open = editSource;
  // Keys belong to the game: keep the editing shortcuts, drop Blockly's arrow-key navigation.
  const items = Blockly.ShortcutItems;
  Blockly.ShortcutRegistry.registry.reset();
  for (const register of [items.registerEscape, items.registerDelete, items.registerCopy, items.registerCut, items.registerPaste, items.registerUndo, items.registerRedo]) register();
  registerContinuousToolbox();
  taken.as = withoutSample;
  registerPalette(hooks.view.palette, hooks.view.shelf, hooks.view.unfolded, hooks);

  Blockly.Scrollbar.scrollbarThickness = 12;
  setLook(lookOf(hooks.view));
  const ws = Blockly.inject(host, {
    toolbox: { ...TOOLBOX, contents: TOOLBOX.contents.filter((c) => !("custom" in c)) } as unknown as Blockly.utils.toolbox.ToolboxDefinition,
    renderer: RENDERER,
    theme: makeTheme(),
    media: "data:,", // no folder: the two files of it that are ever seen are named where they show, here below and in styles.css
    plugins: { flyoutsVerticalToolbox: PALETTE, metricsManager: "ContinuousMetrics", toolbox: SHELF_LIST, connectionPreviewer: RENDERER, connectionChecker: ScriptsChecker },
    sounds: false,
    trashcan: false,
    comments: false,
    collapse: false,
    disable: false,
    grid: { spacing: 40, length: 2, colour: "#dcd9cf", snap: false },
    move: { scrollbars: true, drag: true, wheel: true },
    zoom: { controls: true, wheel: false, pinch: true, startScale: 0.7, minScale: 0.35, maxScale: 1.6, scaleSpeed: 1.15 },
  });
  for (const sign of host.querySelectorAll(".blocklyZoom image")) sign.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", ownFile("./vendor/blockly-media/sprites.svg"));
  ws.registerToolboxCategoryCallback(OWN_CATEGORY, ownBlocks);
  ws.registerButtonCallback(SOON, () => {});
  setUpProcedures(ws);
  setUpBoards(host, ws);
  setUpScopes(host, ws);
  setUpPlots(ws);
  setUpOutputs(ws);
  // The palette opens during inject, before the callbacks above exist; the variables come in now.
  let palette: unknown = null;
  const setPalette = (next: unknown): void => { if (next !== palette) { palette = next; ws.updateToolbox(next as Blockly.utils.toolbox.ToolboxDefinition); } };
  setPalette(TOOLBOX);
  letPaletteWiden(host, ws, T.paletteEdge, hooks.palette);

  const refreshView = blockView(host, ws);
  const carrier = createCarrier(host, ws);
  keepLook(ws);
  const finder = createFinder(host, ws, carrier);
  setUpShelfTop(host, ws, finder, carrier);
  letTidy();
  middleButtonPans(host, ws, carrier);
  /** The blocks that were in the scripts when the hand was last empty: a block that is not among them is just being made. */
  let settled: ReadonlySet<string> = new Set();
  const settle = (s: BlocksState | undefined): void => { settled = new Set([...walkBlocks(s?.blocks ?? [])].map((b) => b.id ?? "")); };
  const setPlaces = createPlaces(ws, (b) => !settled.has(b.id), (sprite, block) => hooks.give(sprite, block));
  const views = new Map<string, { x: number; y: number }>();
  let current: string | null = null;
  let runningTops: ReadonlySet<string> = new Set();
  let warned: ReadonlySet<string> = new Set();
  let scheduled = false;

  const save = (b: Blockly.Block): BlockState => Blockly.serialization.blocks.save(b, { addCoordinates: false }) as BlockState;

  /** The step of the undo list in which blocks last came; and whether it is being asked right now if what these use is to be imported. Until that is said the project keeps the scripts it had. */
  let came = "", asking = false;
  async function settleImports(need: string[]): Promise<void> {
    asking = true;
    const names = need.map((id) => ws.getVariableMap().getVariableById(id)?.getName() ?? "");
    try { if (await boards.mayImport(names)) importHere(ws, need, came); else ws.undo(false); }
    finally { asking = false; schedule(); }
  }

  function report(): void {
    scheduled = false;
    if (asking) return;
    if (ws.isDragging()) { schedule(60); return; }
    const need = missingImports(ws);
    if (need.length) { void settleImports(need); return; }
    const state = Blockly.serialization.workspaces.save(ws) as { blocks?: BlocksState };
    settle(state.blocks);
    hooks.scripts(state.blocks ?? { languageVersion: 0, blocks: [] });
    paintRunning();
    paintWarned();
  }
  function schedule(ms = 0): void {
    if (scheduled) return;
    scheduled = true;
    setTimeout(report, ms);
  }

  class Placement extends Blockly.Events.Abstract {
    override type = "stage_placement";
    override isBlank = false;
    constructor(private apply: (forward: boolean) => void) { super(); this.workspaceId = ws.id; }
    override run(forward: boolean): void { this.apply(forward); }
  }
  ws.addChangeListener((e) => {
    if (e instanceof Placement) return;
    if (e.type === Blockly.Events.CLICK) {
      const { blockId, targetType } = e as Blockly.Events.Click;
      const block = targetType === "block" && blockId ? ws.getBlockById(blockId) : null;
      if (block) tap(block);
      return;
    }
    if (e.isUiEvent) return;
    if (e.type === Blockly.Events.BLOCK_CREATE) came = e.group;
    nameDummies(ws);
    if (syncProcedures(ws)) refreshPalette(ws);
    foldNames(ws);
    if (e.type === Blockly.Events.VAR_CREATE || e.type === Blockly.Events.VAR_DELETE || e.type === Blockly.Events.VAR_RENAME) {
      const list = ws.getVariableMap().getAllVariables().map((v) => ({ id: v.getId(), name: v.getName(), type: v.getType() }));
      if (!hooks.variables(list)) {
        const gone = e as Blockly.Events.VarDelete;
        if (e.type === Blockly.Events.VAR_DELETE && !e.recordUndo) { // it went because making it was undone, and others need it by now: it stays, and the steps before that one too
          Blockly.Events.disable();
          try { ws.getVariableMap().createVariable(gone.varName!, gone.varType ?? "", gone.varId); } finally { Blockly.Events.enable(); }
        } else ws.undo(false);
      }
      refreshPalette(ws);
    }
    syncSpawns(ws); // after the variables are known
    if (ws.getBlocksByType("event_received",false).length) nameDummies(ws);
    paintBoards(ws);
    paintScopes(ws);
    schedule();
  });

  letTablesCopy(ws, carrier);
  openDrawers(ws, () => carrier.busy(), optionsChanged);
  showOptions(ws, () => carrier.ground(), () => carrier.busy());
  const selection = createSelection(ws, carrier, (at) => finder.open(at));
  createParamDrag(ws, selection.holds);

  let down = { x: 0, y: 0, at: 0 };
  host.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, at: e.timeStamp }; }, true);
  let last: (typeof down & { root: Blockly.Block }) | null = null;
  /** The second tap on this stack, soon after the first and in the same place. A third one starts over. */
  function second(root: Blockly.Block): boolean {
    const yes = last !== null && last.root === root && down.at - last.at <= DOUBLE_TAP && Math.hypot(down.x - last.x, down.y - last.y) <= NEAR;
    last = yes ? null : { ...down, root };
    return yes;
  }

  function tap(block: Blockly.BlockSvg): void {
    const root = block.getRootBlock();
    if (isBoard(root.type) || root.type === SCOPE || !second(root)) return; // neither is a script
    if (root.outputConnection) hooks.runReporter(save(root), root.getSvgRoot().getBoundingClientRect());
    else hooks.runStack(root.id);
  }

  const inPalette = ws.getFlyout()?.getWorkspace();
  inPalette?.addChangeListener((e) => {
    if (e.type !== Blockly.Events.CLICK) return;
    const { blockId } = e as Blockly.Events.Click;
    const root = blockId ? inPalette.getBlockById(blockId)?.getRootBlock() : null;
    if (!root || !second(root)) return;
    if (root.outputConnection) hooks.runReporter(save(root), root.getSvgRoot().getBoundingClientRect());
    else if (root.previousConnection) hooks.runPalette(save(root));
  });

  function paintRunning(): void {
    for (const b of ws.getTopBlocks(false)) b.getSvgRoot().classList.toggle("la-running", runningTops.has(b.id));
  }

  function paintWarned(): void {
    for (const b of ws.getAllBlocks(false)) b.getSvgRoot().classList.toggle("la-warned", warned.has(b.id));
  }

  let given = 0, puts = 0;
  /** Chosen, and moved into sight when it is not. */
  function pick(b: Blockly.BlockSvg): void {
    Blockly.renderManagement.triggerQueuedRenders();
    const r = b.getSvgRoot().getBoundingClientRect(), g = carrier.ground();
    if (r.left < g.left || r.right > g.right || r.top < g.top || r.bottom > g.bottom) ws.centerOnBlock(b.id);
    Blockly.getFocusManager().focusNode(b);
  }
  return {
    open(spriteId, scripts, variables, director) {
      if (current) views.set(current, { x: ws.scrollX, y: ws.scrollY });
      finder.close();
      carrier.giveUp();
      selection.clear();
      Blockly.hideChaff();
      Blockly.Events.disable();
      try {
        ws.clear();
        Blockly.serialization.workspaces.load({ blocks: { ...scripts, blocks: readySpawns(readyCalls(scripts.blocks)) }, variables }, ws, { recordUndo: false });
        nameDummies(ws);
        syncProcedures(ws);
        syncSpawns(ws);
        nameDummies(ws);
        paintBoards(ws);
        layButtons(ws);
        foldNames(ws);
      } finally { Blockly.Events.enable(); }
      ws.clearUndo();
      settle(scripts);
      setPalette(director ? DIRECTOR_TOOLBOX : TOOLBOX);
      refreshPalette(ws);
      current = spriteId;
      const view = views.get(spriteId);
      if (view) ws.scroll(view.x, view.y);
      else if (scripts.blocks.length) ws.scrollCenter();
      Blockly.renderManagement.triggerQueuedRenders(); // now, before the blocks can push each other away: they are where the file says
      paintRunning();
      paintWarned();
      refreshView();
    },
    setRunning(tops) {
      if (tops.size === runningTops.size && [...tops].every((t) => runningTops.has(t))) return;
      runningTops = tops;
      paintRunning();
    },
    setWarned(ids) { warned = ids; paintWarned(); },
    drawn: (id) => (ws.getBlockById(id) ?? ws.getFlyout()?.getWorkspace().getBlockById(id) ?? null)?.getSvgRoot() ?? null,
    reveal: (id) => { const b = ws.getBlockById(id); if (b) { unfoldAround(b); ws.centerOnBlock(b.id); } },
    written: (id) => { const b = ws.getBlockById(id); return b && save(b); },
    showWritten(of, at) {
      const roots = "block" in of ? [ws.getBlockById(of.block)].filter((b) => b !== null)
        : (ws.getBlocksByType("data_setcell", true) as Blockly.BlockSvg[]).filter((b) => { const named = b.getInputTargetBlock(CELL); return named && variableOf(save(named)) === of.variable; });
      if (!roots.length) return "gone";
      const root = roots[given++ % roots.length]!;
      let b: Blockly.Block | null = "block" in of ? root : root.getInputTargetBlock("VALUE");
      while (b?.type === SUBS) b = b.getInputTargetBlock("BODY");
      const named = "block" in of && b && variableOf(save(b as Blockly.BlockSvg));
      if (named && this.showWritten({ variable: named }, at) === "found") return "found";
      const table = isTable(b) ? b : null, show = (((at && table?.getInputTargetBlock(elementName(at))) ?? table ?? root) as Blockly.BlockSvg);
      unfoldAround(show);
      pick(show);
      return table || !at ? "found" : "whole";
    },
    put(state) {
      const view = ws.getMetricsManager().getViewMetrics(true);
      const [copy] = freshCopy([state], new Set());
      Blockly.Events.setGroup(true);
      try { pick(Blockly.serialization.blocks.append({ ...copy!, x: view.left + 40 + 24 * (puts % 5), y: view.top + 40 + 24 * (puts++ % 5) } as Blockly.serialization.blocks.State, ws, { recordUndo: true }) as Blockly.BlockSvg); } finally { Blockly.Events.setGroup(false); }
    },
    setView: (view) => { resizeWithPalette(ws); setLook(lookOf(view), ws); },
    setPlaces,
    find: () => finder.open(),
    placed: (apply, undone) => { const e = new Placement(apply); if (undone) ws.getRedoStack().push(e); else Blockly.Events.fire(e); },
    undo: () => ws.undo(false),
    redo: () => ws.undo(true),
    resize: () => resizeWithPalette(ws),
    messagesChanged: () => { syncSpawns(ws); nameDummies(ws); refreshPalette(ws); schedule(); },
    refreshPalette: () => refreshPalette(ws),
    busy: () => ws.isDragging(),
    commitFields: report,
    imports: () => importsOn(ws),
    paintBoards: () => paintBoards(ws),
    paintScopes: () => paintScopes(ws),
    playScopes: (on, clone) => playScopes(ws, on, clone),
    scopeReads: () => scopeReads(ws),
    feedScopes: (who, rate, of, rows) => feedScopes(ws, who, rate, of, rows),
  };
}
