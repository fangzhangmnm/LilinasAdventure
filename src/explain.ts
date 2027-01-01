// What a block is and what it does, for whoever asks: in the menu of the right button, or of a long press, on any block, in the palette too. Its name in words, whatever is drawn on it; what it does, where the name
// does not say it (words/explains.ts); and what else it is called, the English names among that.
// A window of its own, until something else is pressed. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { el } from "./dialogs.ts";
import { LANGUAGE, T, otherNames } from "./strings.ts";
import { captionOf } from "./palette.ts";
import { openBar } from "./view-bar.ts";
import { EXPLAINS } from "./words/explains.ts";

/** One thing in the menu of it counts for more than the block: "op_fn1:sin". */
const keyOf = (b: Blockly.Block): string => { const fn = b.getFieldValue("FN"); return fn ? `${b.type}:${fn}` : b.type; };
const SLOT = "▢";
/** In words, with its sockets. Of its menus what is picked. */
function nameOf(b: Blockly.Block): string {
  const words = (T.blocks as Readonly<Record<string, string | undefined>>)[b.type];
  if (words && !/^[%\d\s]*$/.test(words) && !b.getField("FN")) { // the sentence it was made of: a field may say less where there is little room
    const parts = b.inputList.flatMap((i) => [...i.fieldRow.filter((f) => f.EDITABLE && f.name && f.name !== "SWAP").map((f) => f.getText()), ...(i.connection ? [SLOT] : [])]);
    const plain = words.replace(/%%/g, "%");
    if ((plain.match(/%\d+/g) ?? []).length === parts.length) return plain.replace(/%(\d+)/g, (_, n: string) => parts[Number(n) - 1]!);
    return plain.replace(/%\d+/g, SLOT);
  }
  return b.inputList.flatMap((i) => [...i.fieldRow.filter((f) => f.isVisible()).map((f) => f.getText().trim()), ...(i.type === Blockly.inputs.inputTypes.VALUE ? [SLOT] : [])]).filter(Boolean).join(" ");
}
function explain(b: Blockly.BlockSvg): void {
  const key = keyOf(b), about = EXPLAINS[LANGUAGE][key] ?? EXPLAINS[LANGUAGE][b.type], box = el("div", "explained"), shown = otherNames(key).shown, names = shown.length ? shown : otherNames(b.type).shown;
  box.append(el("strong", "", captionOf(b) ?? nameOf(b)));
  if (about) box.append(el("p", "", about));
  if (names.length) box.append(el("small", "", T.calledToo + names.join(", ")));
  openBar({ box }, b.pathObject.svgPath.getBoundingClientRect());
  box.parentElement!.setAttribute("aria-label", T.explain);
}
export function letBlocksExplain(): void {
  const menu = Blockly.ContextMenuRegistry.registry;
  if (menu.getItem("la_explain")) return;
  menu.register({
    id: "la_explain", weight: -1, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.explain,
    preconditionFn: (s) => (s.block ? "enabled" : "hidden"),
    callback: (s) => { const b = s.block; if (b) setTimeout(() => { if (!b.isDeadOrDying()) explain(b); }); }, // the menu closes first
  });
}
