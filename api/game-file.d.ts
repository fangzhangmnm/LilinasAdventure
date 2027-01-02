import { type Pack } from "./block-packs.ts";
import { type Files } from "./single-file.ts";
export interface GameEntry {
    title: string;
    json: string;
}
interface Options {
    editable?: boolean;
    pad?: boolean;
    id?: string;
    more?: readonly GameEntry[];
    omit?: ReadonlySet<Pack>;
}
export declare function gameFile(files: Files, title: string, json: string, { editable, pad, id, more, omit }?: Options): Promise<string>;
export {};
