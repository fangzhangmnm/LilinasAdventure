// A new project: Lilina and the hammer on the stage, no blocks yet. Also makes sprites from the built-in pictures.
// created 2026-12-25 by Claude Code
import { FORMAT, FORMAT_VERSION, firstMessages, type Costume, type Project, type SpriteState } from "./project.ts";
import { STARTER_ART } from "./starter-art.ts";

/** A sprite nobody has written blocks for. */
export function freshSprite(name: string, costumeIds: string[], more: Partial<SpriteState> = {}): SpriteState {
  return {
    id: crypto.randomUUID(), name, costumeIds, costumeId: costumeIds[0]!, x: 0, y: 0, direction: 90, rotationStyle: "left-right",
    size: 100, visible: true, scripts: { languageVersion: 0, blocks: [] }, ...more,
  };
}

/** The costume of a sprite without a picture, as in Scratch: one see-through pixel. Nothing can touch it or press it. */
export const blankCostume = (name: string): Costume => ({
  id: crypto.randomUUID(), name, unitsPerPixel: 1,
  png: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNgYGBgAAAABQABeqhXUAAAAABJRU5ErkJggg==",
});

export function newProject(): Project {
  const [lilina, hammer] = STARTER_ART as [typeof STARTER_ART[0], typeof STARTER_ART[0]];
  const ids = (a: { costumes: Costume[] }) => a.costumes.map((c) => c.id);
  return {
    format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, camera: { x: 0, y: 0 },
    costumes: [...lilina.costumes, ...hammer.costumes].map((c) => ({ ...c })),
    sprites: [freshSprite(lilina.name, ids(lilina), { x: -80 }), freshSprite(hammer.name, ids(hammer), { x: 110, rotationStyle: "all" })],
    variables: [], messages: firstMessages(),
  };
}

/** The built-in pictures as they are now, by costume id. */
export const STARTER_COSTUMES: ReadonlyMap<string, Costume> = new Map(STARTER_ART.flatMap((a) => a.costumes).map((c) => [c.id, c]));
