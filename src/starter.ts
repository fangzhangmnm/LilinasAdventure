// A new project: Lilina and the hammer on the stage, no blocks yet.
// created 2026-12-25 by Claude Code
import { FORMAT, FORMAT_VERSION, type Project, type SpriteState } from "./project.ts";
import { STARTER_COSTUMES } from "./starter-art.ts";

export function newProject(): Project {
  const ids = STARTER_COSTUMES.map((c) => c.id);
  const sprite = (name: string, costumeIds: string[], x: number, more: Partial<SpriteState> = {}): SpriteState => ({
    id: crypto.randomUUID(), name, costumeIds, costumeId: costumeIds[0]!, x, y: 0, direction: 90, rotationStyle: "left-right",
    size: 100, visible: true, scripts: { languageVersion: 0, blocks: [] }, ...more,
  });
  return {
    format: FORMAT, formatVersion: FORMAT_VERSION,
    costumes: STARTER_COSTUMES.map((c) => ({ ...c })),
    sprites: [sprite("莉莉娜", ids.slice(0, 4), -80), sprite("锤子", ids.slice(4), 110, { rotationStyle: "all" })],
    variables: [],
  };
}
