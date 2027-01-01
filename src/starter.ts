// A new project: one scene, Lilina and the hammer on stage in it, and the app. No blocks yet. Also makes sprites from the built-in pictures.
// created 2026-12-25 by Claude Code
import { USUAL_TEMPO } from "./beat.ts";
import { STILL, USUAL_STAGE } from "./geometry.ts";
import { FORMAT, FORMAT_VERSION, firstCategories, firstMessages, type Costume, type Project, type Sound, type SpriteState } from "./project.ts";
import { SCENE_COLOURS } from "./scene-colours.ts";
import { STARTER_ART } from "./starter-art.ts";
import { STARTER_SOUNDS } from "./starter-sounds.ts";
import { T } from "./strings.ts";

/** One of the built-in sounds, for one sprite. A new sprite starts with the first, as in Scratch. */
export const freshSound = (index = 0): Sound => ({ id: crypto.randomUUID(), ...STARTER_SOUNDS[index]! });

/** A sprite nobody has written blocks for, in this scene. */
export const freshSprite = (name: string, parentId: string, costumeIds: string[], soundIds: string[], more: Partial<SpriteState> = {}): SpriteState => fresh(name, costumeIds, soundIds, { parentId, ...more });
function fresh(name: string, costumeIds: string[], soundIds: string[], more: Partial<SpriteState>): SpriteState {
  return {
    id: crypto.randomUUID(), name, kind: "sprite", parentId: null, onStage: true, costumeIds, costumeId: costumeIds[0]!, soundIds, volume: 100, x: 0, y: 0, direction: 90, rotationStyle: "left-right",
    size: 100, visible: true, scripts: { languageVersion: 0, blocks: [] }, ...more,
  };
}

/** A scene, or the app: a sprite without a picture. `costume` is its own see-through one. */
export const freshHolder = (kind: "scene" | "app", name: string, costume: Costume, colour = ""): SpriteState => fresh(name, [costume.id], [], { kind, ...(kind === "scene" ? { camera: { ...STILL }, colour } : {}) });

/** The costume of a sprite without a picture, as in Scratch: one see-through pixel. Nothing can touch it or press it. */
export const blankCostume = (name: string): Costume => ({
  id: crypto.randomUUID(), name, pixelated: true, unitsPerPixel: 1, shapes: [],
  image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNgYGBgAAAABQABeqhXUAAAAABJRU5ErkJggg==",
});

export function newProject(): Project {
  const [lilina, hammer] = STARTER_ART as [typeof STARTER_ART[0], typeof STARTER_ART[0]];
  const sounds = [freshSound(), freshSound()] as const, blanks = [blankCostume(T.blankCostume), blankCostume(T.blankCostume)] as const;
  const scene = freshHolder("scene", T.firstScene, blanks[0], SCENE_COLOURS[0]), app = freshHolder("app", T.app, blanks[1]);
  const ids = (a: { costumes: Costume[] }) => a.costumes.map((c) => c.id);
  return {
    format: FORMAT, formatVersion: FORMAT_VERSION, framesPerSecond: 30, beatsPerMinute: USUAL_TEMPO, stage: { ...USUAL_STAGE },
    costumes: [...[...lilina.costumes, ...hammer.costumes].map((c) => ({ ...c, shapes: [] })), ...blanks],
    sounds: [...sounds],
    sprites: [freshSprite(lilina.name, scene.id, ids(lilina), [sounds[0].id], { x: -80 }), freshSprite(hammer.name, scene.id, ids(hammer), [sounds[1].id], { x: 110, rotationStyle: "all" }), scene, app],
    variables: [], messages: firstMessages(), messagesShown: true, collisionCategories: firstCategories(),
  };
}
