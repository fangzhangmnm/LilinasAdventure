// A new project: Lilina and the hammer on the stage, no blocks yet. Also makes sprites from the built-in pictures.
// created 2026-12-25 by Claude Code
import { FORMAT, FORMAT_VERSION, firstCategories, firstMessages, type Costume, type Project, type Sound, type SpriteState } from "./project.ts";
import { STARTER_ART } from "./starter-art.ts";
import { STARTER_SOUNDS } from "./starter-sounds.ts";

/** One of the built-in sounds, for one sprite. A new sprite starts with the first, as in Scratch. */
export const freshSound = (index = 0): Sound => ({ id: crypto.randomUUID(), ...STARTER_SOUNDS[index]! });

/** A sprite nobody has written blocks for. */
export function freshSprite(name: string, costumeIds: string[], soundIds: string[], more: Partial<SpriteState> = {}): SpriteState {
  return {
    id: crypto.randomUUID(), name, kind: "sprite", parentId: null, onStage: true, costumeIds, costumeId: costumeIds[0]!, soundIds, volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "left-right",
    size: 100, visible: true, scripts: { languageVersion: 0, blocks: [] }, ...more,
  };
}

/** A scene, or the app: a sprite without a picture. `costume` is its own see-through one. */
export const freshHolder = (kind: "scene" | "app", name: string, costume: Costume): SpriteState => freshSprite(name, [costume.id], [], { kind, ...(kind === "scene" ? { camera: { x: 0, y: 0 } } : {}) });

/** The costume of a sprite without a picture, as in Scratch: one see-through pixel. Nothing can touch it or press it. */
export const blankCostume = (name: string): Costume => ({
  id: crypto.randomUUID(), name, unitsPerPixel: 1, shapes: [],
  png: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNgYGBgAAAABQABeqhXUAAAAABJRU5ErkJggg==",
});

export function newProject(): Project {
  const [lilina, hammer] = STARTER_ART as [typeof STARTER_ART[0], typeof STARTER_ART[0]];
  const sounds = [freshSound(), freshSound()] as const;
  const ids = (a: { costumes: Costume[] }) => a.costumes.map((c) => c.id);
  return {
    format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, camera: { x: 0, y: 0 }, openingSceneId: null,
    costumes: [...lilina.costumes, ...hammer.costumes].map((c) => ({ ...c, shapes: [] })),
    sounds: [...sounds],
    sprites: [freshSprite(lilina.name, ids(lilina), [sounds[0].id], { x: -80 }), freshSprite(hammer.name, ids(hammer), [sounds[1].id], { x: 110, rotationStyle: "all" })],
    variables: [], messages: firstMessages(), messagesShown: true, collisionCategories: firstCategories(),
  };
}

/** The built-in pictures as they are now, by costume id. */
export const STARTER_COSTUMES: ReadonlyMap<string, Costume> = new Map(STARTER_ART.flatMap((a) => a.costumes).map((c) => [c.id, c]));
