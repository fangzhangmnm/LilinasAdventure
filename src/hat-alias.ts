// A hat can have an alias, a line above its own words that says what the script is for. Only people read it: what runs is
// as ever, and nothing refers to a script by it. A definition of a custom block has a name already and gets none.
// Saved in extraState: { alias: text } on the hat.
// created 2026-12-27 by Claude Code
import * as Blockly from "blockly/core";
import { ask } from "./dialogs.ts";
import { MICROBIT_HATS } from "./microbit.ts";
import { T } from "./strings.ts";

type Hat = Blockly.BlockSvg & { alias?: string };
const ROW = "ALIAS";
const HATS: readonly string[] = ["event_onstage", "event_key", "event_click", "event_clickbutton", "event_pad", "event_received", ...MICROBIT_HATS];

/** Undo, redo and files come through here as well. */
function put(b: Hat, alias: string): void {
  if ((b.alias ?? "") === alias) return;
  b.alias = alias;
  if (b.getInput(ROW)) b.removeInput(ROW);
  if (!alias) return;
  b.appendEndRowInput(ROW).appendField(new Blockly.FieldLabel(alias, "la-alias"));
  b.moveNumberedInputBefore(b.inputList.length - 1, 0);
}
function setAlias(b: Hat, alias: string): void {
  const state = (): string => JSON.stringify(b.saveExtraState?.(true) ?? null).replace(/^null$/, ""), was = state();
  put(b, alias);
  if (state() !== was) Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE))(b, "mutation", null, was, state()));
}

/** Once the blocks are defined. */
export function letHatsHaveAliases(): void {
  for (const type of HATS) {
    const def = Blockly.Blocks[type] as { init(this: Hat): void }, init = def.init;
    def.init = function () {
      init.call(this);
      const { saveExtraState: save, loadExtraState: load } = this;
      this.saveExtraState = (full) => {
        const own = save?.call(this, full) as object | null | undefined;
        return this.alias ? { ...own, alias: this.alias } : own ?? null;
      };
      this.loadExtraState = (s: { alias?: string }) => {
        load?.call(this, s);
        put(this, s.alias ?? "");
      };
    };
  }
  const menu = Blockly.ContextMenuRegistry.registry;
  if (menu.getItem("la_alias")) return;
  menu.register({
    id: "la_alias", weight: 0, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    displayText: (s) => ((s.block as Hat | undefined)?.alias ? T.changeAlias : T.giveAlias),
    preconditionFn: (s) => (s.block && !s.block.isInFlyout && HATS.includes(s.block.type) ? "enabled" : "hidden"),
    callback: (s) => {
      const b = s.block as Hat;
      void ask(T.aliasTitle, b.alias ?? "").then((text) => { if (text !== null && !b.isDeadOrDying()) setAlias(b, text.trim()); });
    },
  });
}
