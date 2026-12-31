// The two buttons of a scope as blocks in a script: "step" with what goes to the right and a socket for each line, "clear" with nothing. They come off the scope (scope-blocks.ts) and from nowhere else.
// Each shows the animal of its scope, and a tap on that goes there. When the scope is gone it says "?", and it stays that way until the same one is back: it is never taken for one of another. What they do is in vm.ts.
// Saved: see plot_step in project.ts. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { toast } from "./dialogs.ts";
import { DummyField, type Piece } from "./dummies.ts";
import { PLOT_STEP } from "./plot.ts";
import { SCOPE } from "./project.ts";
import { CHANNEL, CHANNELS } from "./scope.ts";
import { COLOURS, runner } from "./scope-blocks.ts";
import { originOf } from "./shelves.ts";
import { T } from "./strings.ts";

const { createSvgElement } = Blockly.utils.dom, { Size, Svg } = Blockly.utils;
type Button = Blockly.BlockSvg & Piece & { plot?: string };

/** The scope it is of. */
class ScopeMark extends DummyField {
  static override fromJson(): ScopeMark { return new ScopeMark("", originOf("debug_block")!.colour); }
  protected override showEditor_(): void {
    const b = this.getSourceBlock() as Button, ws = b.workspace;
    if (b.isInFlyout) return;
    const scope = (ws.getBlocksByType(SCOPE, false) as (Blockly.BlockSvg & { shape: { plot?: string } })[]).find((q) => q.shape.plot === b.plot);
    if (!scope) { toast(T.warnNoScope); return; }
    ws.centerOnBlock(scope.id);
    Blockly.getFocusManager().focusNode(scope);
  }
}

/** The one that runs in front of that line, before the socket of it. */
class Runner extends Blockly.Field<string> {
  override EDITABLE = false;
  override SERIALIZABLE = false;
  readonly channel: string;
  constructor(channel: string) { super(Blockly.Field.SKIP_SETUP); this.channel = channel; this.setValue(channel); }
  protected override initView(): void { createSvgElement(Svg.G, {}, this.fieldGroup_).innerHTML = runner(11, 16, COLOURS[this.channel]!, 0, 10); }
  protected override render_(): void { this.size_ = new Size(22, 32); }
  override isClickable(): boolean { return false; }
}

/** Those that have something in them and one more. All of them are always there. */
function lay(b: Button): void {
  const free = CHANNELS.find((c) => !b.getInputTargetBlock(CHANNEL + c));
  let other = false;
  for (const c of CHANNELS) {
    const i = b.getInput(CHANNEL + c)!, seen = c === free || !!b.getInputTargetBlock(CHANNEL + c);
    if (i.isVisible() !== seen) { i.setVisible(seen); other = true; }
  }
  if (other && b.rendered) b.queueRender();
}
export function layButtons(ws: Blockly.WorkspaceSvg): void { for (const b of ws.getBlocksByType(PLOT_STEP, false) as Button[]) if (!b.isInsertionMarker()) lay(b); }
/** Once per workspace. */
export function setUpPlots(ws: Blockly.WorkspaceSvg): void { ws.addChangeListener((e) => { if (!e.isUiEvent && !ws.isDragging()) layButtons(ws); }); }

export function registerPlotBlocks(): void {
  Blockly.fieldRegistry.register("la_scope_mark", ScopeMark as unknown as Blockly.fieldRegistry.RegistrableField);
  const state = {
    saveExtraState(this: Button) { return this.plot === undefined ? null : { plot: this.plot }; },
    loadExtraState(this: Button, s: { plot: string }) { this.plot = s.plot; },
  }, known = function (this: Button): void { this.dummyId = () => this.plot ?? null; };
  Blockly.Extensions.registerMutator("la_plot_button", state, known);
  Blockly.Extensions.registerMutator("la_plot_step", state, function (this: Button) {
    known.call(this);
    for (const c of CHANNELS) { const i = this.appendValueInput(CHANNEL + c); if (c === CHANNELS[0]) i.appendField(T.scope.up); i.appendField(new Runner(c)); }
    lay(this);
  });
}
