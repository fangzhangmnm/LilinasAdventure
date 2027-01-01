// The three blocks that make a new one of a sprite have, after what is written on them, a socket for each variable that sprite
// says can be given at birth. Which those are is said once, at the variable (the page of the sprite); the sockets follow from
// that and from who is picked in the menu, now and whenever either changes. Nothing typed: as the original has it.
// A socket with something in it whose variable is not one of these stays, so that it can be seen and taken out.
// Saved: the output id and what is in a socket. created 2026-12-28 by Claude Code
import * as Blockly from "blockly/core";
import { type Source, drawOutputs, giveOutputs } from "./output-blocks.ts";
import { type Outs, SPAWNS } from "./outputs.ts";
import { type Slot, lay, quietly } from "./procedure-blocks.ts";
import { BIRTH_VALUE, type BlockState, GIVE, givenBy, isSpawn, walkBlocks } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

/** Filled in by the app. */
export const births = {
  /** The variables that can be given to a new one of whom the menu says, in order. */
  of: (_target: string): { id: string; name: string }[] => [],
  nameOf: (_variable: string): string | undefined => undefined,
};

type Spawn = Source & {
  reshape?: () => void;
  typed?: Map<string, Blockly.serialization.blocks.State>;
  /** Variables whose sockets have to be there whatever the menu says: something was in them when the block was loaded. */
  more?: string[];
  /** What the sockets were last made for. */
  laid?: string;
};
const BIRTH_END = "BIRTH_END";
const spawns = (ws: Blockly.Workspace): Spawn[] => SPAWNS.flatMap((t) => ws.getBlocksByType(t, false) as Spawn[]);

function reshape(this: Spawn): void {
  const own = births.of(String(this.getFieldValue("TARGET"))), lost = (this.more ?? []).filter((id) => !own.some((v) => v.id === id));
  const all = [...own, ...lost.map((id) => ({ id, name: births.nameOf(id) ?? "?" }))], now = JSON.stringify(all);
  if (now === this.laid) return;
  this.laid = now;
  quietly(() => lay(this, all.map((v): Slot => ({ name: GIVE + v.id, label: v.name, blank: { type: BIRTH_VALUE, fields: { TEXT: "" } } })), (name) => name.startsWith(GIVE), BIRTH_END));
}

/** After blocks or variables came, went or changed. */
export function syncSpawns(ws: Blockly.Workspace): void {
  for (const b of spawns(ws)) {
    if (b.more) {
      const own = new Set(births.of(String(b.getFieldValue("TARGET"))).map((v) => v.id)), lost = b.more.filter((id) => !own.has(id));
      if (lost.length) b.more = lost; else delete b.more;
    }
    b.reshape?.();
    b.getSvgRoot().classList.toggle("la-lost", !!b.more);
  }
}

/** Someone else is about to be picked in the menu: blocks in sockets that one does not have are put down next to it. */
export function changeTarget(b: Blockly.Block | null, to: string, change: () => void): void {
  if (!b || !isSpawn(b.type) || b.isInFlyout) { change(); return; }
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    setAside(b as Spawn, new Set(["X", "Y", ...[...births.of(to).map((v) => v.id), ...((b as Spawn).more ?? [])].map((id) => GIVE + id)]));
    change();
  } finally { if (!group) Blockly.Events.setGroup(false); }
}

/** Blocks about to be put on a workspace. Each says which sockets it has something in, for Blockly refuses one that is not there; empty ones come by themselves. */
export function readySpawns<B extends BlockState>(blocks: B[]): B[] {
  const copy = structuredClone(blocks);
  for (const b of walkBlocks(copy)) if (isSpawn(b.type)) {
    const more = givenBy(b), { more: _, ...kept } = (b.extraState ?? {}) as { more?: string[] };
    for (const name of Object.keys(b.inputs ?? {})) if (name.startsWith(GIVE) && !more.includes(name.slice(GIVE.length))) delete b.inputs![name];
    b.extraState = { ...kept, ...(more.length ? { more } : {}) };
    if (!Object.keys(b.extraState as object).length) delete b.extraState;
  }
  return copy;
}

/** Text that says "as the original" while nothing is typed. */
class BirthField extends Blockly.FieldTextInput {
  static override fromJson(options: object): BirthField { return new BirthField((options as { text: string }).text); }
  protected override getDisplayText_(): string { return this.getValue() ? super.getDisplayText_() : T.asOriginal; }
  protected override render_(): void {
    super.render_();
    this.fieldGroup_?.classList.toggle("la-unset", !this.getValue());
  }
}

export function registerSpawnBlocks(): void {
  Blockly.fieldRegistry.register("la_birth", BirthField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.registerMutator("la_spawn", {
    // Only undo and copying need a list of sockets: readySpawns derives it from the file.
    saveExtraState(this: Spawn, full?: boolean) {
      const saved = this.outs ? { outs: { ...this.outs } } : null;
      if (!full) return saved;
      const filled = this.inputList.filter((i) => {
        const child = i.name.startsWith(GIVE) ? i.connection?.targetBlock() : null;
        return child && !(child.isShadow() && child.type === BIRTH_VALUE && !child.getFieldValue("TEXT"));
      }).map((i) => i.name.slice(GIVE.length));
      const more = [...new Set([...filled, ...(this.more ?? [])])];
      return more.length ? { ...saved, more } : saved;
    },
    loadExtraState(this: Spawn, s: { more?: string[]; outs?: Outs }) {
      if (s.outs) this.outs = { ...s.outs };
      if (s.more) this.more = [...s.more]; else delete this.more;
      this.reshape?.();
    },
  }, function (this: Spawn) {
    this.appendEndRowInput(BIRTH_END);
    drawOutputs(this);
    giveOutputs(this);
    this.reshape = reshape;
    this.reshape();
  });
}
