// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
// The same export for the menu and for building games from source.
import { usesNet } from "./ai-talk.ts";
import { type Pack, requiredPacks, withoutPacks } from "./block-packs.ts";
import { EXAMPLE_PREFIX, newId, PROJECT_TAG } from "./ids.ts";
import { NET_SOURCES } from "./net.ts";
import type { Project } from "./project.ts";
import { type Files, singleFile } from "./single-file.ts";
import { APP_VERSION } from "./version.ts";

const PLAYER = ["./player.html", "./dist/player.mjs", "./assets/flag.svg", "./LICENSE"];
export interface GameEntry { title: string; json: string }
interface Options { editable?: boolean; pad?: boolean; id?: string; more?: readonly GameEntry[]; omit?: ReadonlySet<Pack> }
export async function gameFile(files: Files, title: string, json: string, { editable = true, pad = true, id = newId(), more = [], omit }: Options = {}): Promise<string> {
  if (!editable && more.length) throw new Error("A collection needs the editor");
  if (editable && omit?.size) {
    const unused = new Set(omit);
    for (const item of [{ json }, ...more]) for (const pack of requiredPacks(JSON.parse(item.json) as Project)) unused.delete(pack);
    files = await withoutPacks(files, unused);
  }
  const options = pad ? undefined : "no-pad";
  const how = editable ? "Play or open the blocks to edit this game offline." : "Play offline. No editor included.";
  return singleFile({
    title, about: `Made with Lilina’s Adventures ${APP_VERSION}. ${how} https://github.com/fangzhangmnm/LilinasAdventure`,
    entry: "./player.html",
    files: editable ? files : new Map(PLAYER.map((path) => [path, files.get(path)!])),
    later: editable ? { entry: "./index.html", first: PLAYER } : undefined,
    net: editable || usesNet(JSON.parse(json) as Project) ? NET_SOURCES : undefined,
    data: { id: editable ? EXAMPLE_PREFIX + id : PROJECT_TAG, json, options, name: more.length ? title : undefined },
    more: more.map((game, i) => ({ id: EXAMPLE_PREFIX + id + "-" + (i + 2), json: game.json, name: game.title, options })),
  });
}
