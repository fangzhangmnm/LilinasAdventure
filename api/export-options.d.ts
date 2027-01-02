import { type Pack } from "./block-packs.ts";
import type { GameEntry } from "./game-file.ts";
/** The extra games are copies of original JSON, never other games' local drafts. */
export declare function exportOptions(body: HTMLElement, json: string, changed: () => void): () => {
    more: (GameEntry & {
        needs: Set<Pack>;
    })[];
    omit: Set<"science" | "stage" | "graphics" | "learning" | "basic" | "information" | "embedded" | "ai">;
};
