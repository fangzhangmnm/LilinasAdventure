import { type Costume, type Project, type SpriteState } from "./project.ts";
/** A sprite nobody has written blocks for. */
export declare function freshSprite(name: string, costumeIds: string[], more?: Partial<SpriteState>): SpriteState;
export declare function newProject(): Project;
/** The built-in pictures as they are now, by costume id. */
export declare const STARTER_COSTUMES: ReadonlyMap<string, Costume>;
