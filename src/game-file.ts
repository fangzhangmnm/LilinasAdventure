// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
// The same export for the menu and for building games from source.
import { usesNet } from "./ai-talk.ts";
import { EXAMPLE_PREFIX, newId, PROJECT_TAG } from "./ids.ts";
import { NET_SOURCES } from "./net.ts";
import type { Project } from "./project.ts";
import { type Files, singleFile } from "./single-file.ts";
import { APP_VERSION } from "./version.ts";

const PLAYER = ["./player.html", "./dist/player.mjs", "./assets/flag.svg", "./LICENSE"];
export function gameFile(files: Files, title: string, json: string, { editable = true, pad = true, id = newId() } = {}): Promise<string> {
  const how = editable ? "Play or open the blocks to edit this game offline." : "Play offline. No editor included.";
  return singleFile({
    title, about: `Made with Lilina’s Adventures ${APP_VERSION}. ${how} https://github.com/fangzhangmnm/LilinasAdventure`,
    entry: "./player.html",
    files: editable ? files : new Map(PLAYER.map((path) => [path, files.get(path)!])),
    later: editable ? { entry: "./index.html", first: PLAYER } : undefined,
    net: editable || usesNet(JSON.parse(json) as Project) ? NET_SOURCES : undefined,
    data: { id: editable ? EXAMPLE_PREFIX + id : PROJECT_TAG, json, options: pad ? undefined : "no-pad" },
  });
}
