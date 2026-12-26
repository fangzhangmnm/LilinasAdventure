// The block editor: one Blockly workspace that shows one sprite's scripts at a time.
// The project owns the scripts; this file only shows them and reports changes.
// created 2026-12-25 by Claude Code
import { registerContinuousToolbox } from "@blockly/continuous-toolbox";
import * as Blockly from "blockly/core";
import * as zh from "blockly/msg/zh-hans";
import { NEW_VARIABLE, TOOLBOX, VARIABLE_CATEGORY, defineBlocks, makeTheme, variableCategory } from "./block-defs.ts";
import { createMathView } from "./math-view.ts";
import type { BlockState, BlocksState } from "./project.ts";
import { sheet } from "./source-field.ts";
import { editSource } from "./source-sheet.ts";
import { nameIndices } from "./sum-blocks.ts";

export interface EditorHooks {
  /** Whether nested mathematics starts out as formulas. */
  formulas: boolean;
  /** Scripts of the open sprite changed. */
  scripts: (scripts: BlocksState) => void;
  /** The "new variable" button. Resolves to a free name, or null. */
  newVariable: () => Promise<string | null>;
  /** Variables were made, renamed or deleted. Return false to refuse; the editor then undoes it. */
  variables: (list: { id: string; name: string }[]) => boolean;
  tapStack: (topId: string) => void;
  tapPalette: (block: BlockState) => void;
  /** A reporter was tapped; `at` is where to show the answer. */
  tapReporter: (block: BlockState, at: DOMRect) => void;
}
export interface Editor {
  open: (spriteId: string, scripts: BlocksState, variables: { id: string; name: string }[]) => void;
  setRunning: (tops: ReadonlySet<string>) => void;
  /** Blocks that had something to complain about. */
  setWarned: (ids: ReadonlySet<string>) => void;
  /** Bring a block of the open sprite into view. */
  reveal: (blockId: string) => void;
  /** Show nested mathematics as formulas, or leave it as blocks. */
  setFormulas: (on: boolean) => void;
  undo: () => void;
  redo: () => void;
  resize: () => void;
  /** What the menus in the palette can offer has changed. */
  refreshPalette: () => void;
  /** True while a block or the workspace is being dragged. */
  busy: () => boolean;
}

export function createEditor(host: HTMLElement, hooks: EditorHooks): Editor {
  Blockly.setLocale(zh as unknown as { [key: string]: string });
  defineBlocks();
  sheet.open = editSource;
  // Keys belong to the game: keep the editing shortcuts, drop Blockly's arrow-key navigation.
  const items = Blockly.ShortcutItems;
  Blockly.ShortcutRegistry.registry.reset();
  for (const register of [items.registerEscape, items.registerDelete, items.registerCopy, items.registerCut, items.registerPaste, items.registerUndo, items.registerRedo]) register();
  registerContinuousToolbox();

  Blockly.Scrollbar.scrollbarThickness = 12;
  const narrow = Math.min(innerWidth, innerHeight) < 600;
  const ws = Blockly.inject(host, {
    toolbox: { ...TOOLBOX, contents: TOOLBOX.contents.filter((c) => !("custom" in c)) } as unknown as Blockly.utils.toolbox.ToolboxDefinition,
    renderer: "zelos",
    theme: makeTheme(),
    media: "./vendor/blockly-media/",
    plugins: { flyoutsVerticalToolbox: "ContinuousFlyout", metricsManager: "ContinuousMetrics", toolbox: "ContinuousToolbox" },
    sounds: false,
    trashcan: false,
    comments: false,
    collapse: false,
    disable: false,
    grid: { spacing: 40, length: 2, colour: "#dcd9cf", snap: false },
    move: { scrollbars: true, drag: true, wheel: true },
    zoom: { controls: true, wheel: false, pinch: true, startScale: narrow ? 0.55 : 0.7, minScale: 0.35, maxScale: 1.6, scaleSpeed: 1.15 },
  });
  ws.registerToolboxCategoryCallback(VARIABLE_CATEGORY, variableCategory);
  ws.registerButtonCallback(NEW_VARIABLE, () => void hooks.newVariable().then((name) => { if (name !== null) ws.getVariableMap().createVariable(name); }));
  // The palette opens during inject, before the callbacks above exist; the variables come in now.
  ws.updateToolbox(TOOLBOX as unknown as Blockly.utils.toolbox.ToolboxDefinition);

  const views = new Map<string, { x: number; y: number }>();
  let current: string | null = null;
  let runningTops: ReadonlySet<string> = new Set();
  let warned: ReadonlySet<string> = new Set();
  let scheduled = false;

  const save = (b: Blockly.Block): BlockState => Blockly.serialization.blocks.save(b, { addCoordinates: false }) as BlockState;

  function report(): void {
    scheduled = false;
    if (ws.isDragging()) { schedule(60); return; }
    const state = Blockly.serialization.workspaces.save(ws) as { blocks?: BlocksState };
    hooks.scripts(state.blocks ?? { languageVersion: 0, blocks: [] });
    paintRunning();
    paintWarned();
  }
  function schedule(ms = 0): void {
    if (scheduled) return;
    scheduled = true;
    setTimeout(report, ms);
  }

  ws.addChangeListener((e) => {
    if (e.type === Blockly.Events.CLICK) {
      const { blockId, targetType } = e as Blockly.Events.Click;
      const block = targetType === "block" && blockId ? ws.getBlockById(blockId) : null;
      if (block) tap(block);
      return;
    }
    if (e.isUiEvent) return;
    nameIndices(ws);
    if (e.type === Blockly.Events.VAR_CREATE || e.type === Blockly.Events.VAR_DELETE || e.type === Blockly.Events.VAR_RENAME) {
      const list = ws.getVariableMap().getAllVariables().map((v) => ({ id: v.getId(), name: v.getName() }));
      if (!hooks.variables(list)) { ws.undo(false); }
      ws.refreshToolboxSelection();
    }
    schedule();
  });

  const math = createMathView(ws, hooks.formulas, paintWarned);
  const undo = ws.undo.bind(ws);
  ws.undo = (redo) => math.asBlocks(() => undo(redo)); // the shortcut keys come through here too

  function tap(block: Blockly.BlockSvg): void {
    if (math.tap(block)) return;
    const root = block.getRootBlock();
    if (root.outputConnection) hooks.tapReporter(save(root), root.getSvgRoot().getBoundingClientRect());
    else hooks.tapStack(root.id);
  }

  const palette = ws.getFlyout()?.getWorkspace();
  palette?.addChangeListener((e) => {
    if (e.type !== Blockly.Events.CLICK) return;
    const { blockId } = e as Blockly.Events.Click;
    const root = blockId ? palette.getBlockById(blockId)?.getRootBlock() : null;
    if (!root) return;
    if (root.outputConnection) hooks.tapReporter(save(root), root.getSvgRoot().getBoundingClientRect());
    else if (root.previousConnection) hooks.tapPalette(save(root));
  });

  function paintRunning(): void {
    for (const b of ws.getTopBlocks(false)) b.getSvgRoot().classList.toggle("la-running", runningTops.has(b.id));
  }

  function paintWarned(): void {
    const marked = new Set(ws.getAllBlocks(false).filter((b) => warned.has(b.id)).map((b) => math.front(b)));
    for (const b of ws.getAllBlocks(false)) b.getSvgRoot().classList.toggle("la-warned", marked.has(b));
  }

  return {
    open(spriteId, scripts, variables) {
      if (current) views.set(current, { x: ws.scrollX, y: ws.scrollY });
      Blockly.hideChaff();
      Blockly.Events.disable();
      try {
        ws.clear();
        math.forget();
        Blockly.serialization.workspaces.load({ blocks: scripts, variables }, ws, { recordUndo: false });
        nameIndices(ws);
      } finally { Blockly.Events.enable(); }
      ws.clearUndo();
      ws.refreshToolboxSelection();
      current = spriteId;
      const view = views.get(spriteId);
      if (view) ws.scroll(view.x, view.y);
      else if (scripts.blocks.length) ws.scrollCenter();
      Blockly.renderManagement.triggerQueuedRenders(); // now, before the blocks can push each other away: they are where the file says
      const x = ws.scrollX, y = ws.scrollY;
      void math.refresh().then(() => { // the formulas are smaller than their blocks: centre again, unless someone has moved on
        if (!view && scripts.blocks.length && current === spriteId && ws.scrollX === x && ws.scrollY === y && !ws.isDragging()) ws.scrollCenter();
      });
      paintRunning();
      paintWarned();
    },
    setRunning(tops) {
      if (tops.size === runningTops.size && [...tops].every((t) => runningTops.has(t))) return;
      runningTops = tops;
      paintRunning();
    },
    setWarned(ids) { warned = ids; paintWarned(); },
    reveal: (id) => { const b = ws.getBlockById(id); if (b) ws.centerOnBlock(math.front(b).id); },
    setFormulas: math.setFormulas,
    undo: () => ws.undo(false),
    redo: () => ws.undo(true),
    resize: () => Blockly.svgResize(ws),
    refreshPalette: () => ws.refreshToolboxSelection(),
    busy: () => ws.isDragging(),
  };
}
