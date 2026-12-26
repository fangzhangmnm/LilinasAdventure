import { type Costume, type Project, type SpriteState } from "./project.ts";
/** A sprite nobody has written blocks for. */
export declare function freshSprite(name: string, costumeIds: string[], more?: Partial<SpriteState>): SpriteState;
/** The costume of a sprite without a picture, as in Scratch: one see-through pixel. Nothing can touch it or press it. */
export declare const blankCostume: (name: string) => Costume;
export declare function newProject(): Project;
/** The built-in pictures as they are now, by costume id. */
export declare const STARTER_COSTUMES: ReadonlyMap<string, Costume>;
