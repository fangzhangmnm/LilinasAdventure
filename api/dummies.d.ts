import * as Blockly from "blockly/core";
import { type IconName } from "./control-looks.ts";
import { type Mark } from "./dummy-looks.ts";
import type { Holds } from "./holds.ts";
/** What shows a mark: a tile, or what is written on a piece. */
export interface Marked {
    showMark: (mark: Mark | null, icon?: IconName) => void;
}
/** `number`: the animal it has while it has no name. `within`: the input it counts in, null for all that hangs below the block. `holds`: the only thing it can be. `style`: of its pieces, where they are not what they always are. */
export interface Dummy {
    id: string;
    name: string;
    number?: number;
    holds?: Holds;
    tile: Marked;
    within: string | null;
    style?: string;
}
export type Giver = Blockly.Block & {
    dummies?: () => Dummy[];
};
/** `dummyId` is null on a piece that does not know yet. */
export type Piece = Blockly.Block & {
    dummyId?: () => string | null;
};
/** Every tile and every piece shows its source as that is now. After anything on the workspace has changed. */
export declare function nameDummies(ws: Blockly.Workspace): void;
/** The name of a dummy variable with its mark. As it is in the definition of a block it is what is written on a piece; made with a colour, a tile. */
export declare class DummyField extends Blockly.Field<string> implements Marked {
    static fromJson(): DummyField;
    EDITABLE: boolean;
    SERIALIZABLE: boolean;
    private mark;
    private icon;
    private readonly colour;
    constructor(text: string, colour?: string);
    showMark(mark: Mark | null, icon?: IconName): void;
    protected getDisplayText_(): string;
    protected initView(): void;
    protected updateSize_(): void;
}
/** A tile whose name is written on the block itself. Left empty, it has no name. */
export declare abstract class DummyInput extends Blockly.FieldTextInput implements Marked {
    private mark;
    /** Its name was taken away. */
    protected abstract unnamed(): void;
    /** The colour of where it comes from. */
    protected abstract colour(): string;
    showMark(mark: Mark | null): void;
    protected doClassValidation_(text?: unknown): string;
    protected doValueUpdate_(text: string): void;
    initView(): void;
    protected updateSize_(): void;
}
export declare function registerDummies(): void;
