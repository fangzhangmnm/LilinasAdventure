import { type Costume, type Project, type Sound, type SpriteState } from "./project.ts";
/** One of the built-in sounds, for one sprite. A new sprite starts with the first, as in Scratch. */
export declare const freshSound: (index?: number) => Sound;
/** A sprite nobody has written blocks for. */
export declare function freshSprite(name: string, costumeIds: string[], soundIds: string[], more?: Partial<SpriteState>): SpriteState;
/** A scene, or the app: a sprite without a picture. `costume` is its own see-through one. */
export declare const freshHolder: (kind: "scene" | "app", name: string, costume: Costume) => SpriteState;
/** The costume of a sprite without a picture, as in Scratch: one see-through pixel. Nothing can touch it or press it. */
export declare const blankCostume: (name: string) => Costume;
export declare function newProject(): Project;
/** The built-in pictures as they are now, by costume id. */
export declare const STARTER_COSTUMES: ReadonlyMap<string, Costume>;
