// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东
// The same command, recipient and arguments in three forms. Only a miss can enter the optional mouth.
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { Control } from "./controls.ts";
import { type CommandCondition, type CommandOptions, WHO } from "./procedures.ts";
import { ELSE, type SpriteState, nameOf } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

const MODE = "COMMAND_MODE", ROLE = "COMMAND_ROLE", SIGN = "COMMAND_SIGN";
export const COMMAND_MISS = "COMMAND_MISS";
type Command = Blockly.BlockSvg & CommandOptions;

/** The choice changes the block's shape. It is recorded as a mutation, not a second field edit. */
class Mode extends Blockly.FieldDropdown {
  override isSerializable(): boolean { return false; }
  constructor(b: Command) {
    super([[T.commandDirect, "direct"], [T.commandIfRole, "is"], [T.commandTry, "try"]]);
    this.setValue(b.condition ?? "direct");
  }
  protected override getText_(): string {
    return this.getValue() === "is" ? T.commandIf : this.getValue() === "try" ? T.commandTry : T.blocks.procedures_tell;
  }
  protected override onItemSelected_(_menu: Blockly.Menu, item: Blockly.MenuItem): void {
    const b = this.getSourceBlock() as Command, value = item.getValue();
    change(b, value === "direct" ? undefined : value as CommandCondition, !!b.otherwise);
  }
}

function change(b: Command, condition: CommandCondition | undefined, open: boolean): void {
  if (b.isInFlyout || b.isDeadOrDying()) return;
  const otherwise = condition && open ? true : undefined;
  if (condition === b.condition && otherwise === b.otherwise) return;
  step(() => {
    if (b.otherwise && !otherwise) setAside(b, new Set(b.inputList.filter((i) => i.name !== ELSE).map((i) => i.name)));
    // TARGET belongs to the field. A mutation that removes the field needs its old value for undo.
    const state = () => ({ ...b.saveExtraState!(true), ...(b.condition === "is" ? { target: b.getFieldValue("TARGET") } : {}) });
    const before = state();
    b.loadExtraState!({ ...before, condition, otherwise });
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(
      b, "mutation", null, JSON.stringify(before), JSON.stringify(state())));
  });
}

function roles(cast: readonly SpriteState[]): [string, string][] {
  const sprites = cast.filter((s) => s.kind === "sprite");
  return sprites.map((s) => {
    const name = nameOf(s), same = sprites.filter((q) => nameOf(q) === name);
    return [same.length === 1 ? name : name + " · " + (same.indexOf(s) + 1), s.id];
  });
}

/** Called after laying out WHO and all the ARG_ sockets. The statement connection survives redraws. */
export function drawCondition(b: Command, cast: readonly SpriteState[], target?: string): void {
  const who = b.getInput(WHO)!;
  if (b.getField(MODE)) who.removeField(MODE);
  who.insertFieldAt(0, new Mode(b), MODE);
  if (b.condition === "is") {
    if (!b.getInput(ROLE)) b.appendDummyInput(ROLE).appendField(T.commandIs)
      .appendField(new Blockly.FieldDropdown(() => roles(cast)), "TARGET").appendField(T.commandThen);
    if (target) b.setFieldValue(target, "TARGET");
    const after = b.inputList[b.inputList.indexOf(who) + 1]?.name;
    if (after !== ROLE) b.moveInputBefore(ROLE, after ?? null);
  } else b.removeInput(ROLE, true);
  b.removeInput(SIGN, true);
  b.removeInput(COMMAND_MISS, true);
  if (!b.otherwise) {
    b.removeInput(ELSE, true);
    if (b.condition) b.appendDummyInput(SIGN).appendField(new Control("sign", "＋", () => change(b, b.condition, true)));
    return;
  }
  b.appendEndRowInput(SIGN);
  b.appendDummyInput(COMMAND_MISS).appendField(b.condition === "try" ? T.commandMiss : T.otherwise)
    .appendField(new Control("sign", "−", () => change(b, b.condition, false)));
  if (!b.getInput(ELSE)) b.appendStatementInput(ELSE);
  b.moveInputBefore(ELSE, null);
}

export const commandInput = (name: string): boolean => name !== ROLE && name !== SIGN && name !== COMMAND_MISS && name !== ELSE;
