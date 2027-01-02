import type { Shelf } from "./ai-keys.ts";
export { original, readSlot } from "./draft.ts";
import { type View } from "./view.ts";
export declare function readStopped(): boolean;
export declare function writeStopped(stopped: boolean): void;
export declare function writeSlot(text: string): boolean;
export declare function readView(): View;
export declare function writeView(view: View): void;
/** The keys for big models: ai-keys.ts. */
export declare const keyShelf: Shelf;
/** Whether the project in the slot may use the network. */
export declare function readNet(): boolean;
export declare function writeNet(open: boolean): void;
/** Another tab wrote the slot. */
export declare function onOtherTab(run: (text: string) => void): void;
export declare const fileOf: (name: string, data: string | Blob) => File;
/** Several go through one share sheet, or down one after the other. */
export declare function saveFiles(files: File[]): Promise<"saved" | "cancelled" | "failed">;
export declare const saveFile: (name: string, data: string | Blob) => Promise<"saved" | "cancelled" | "failed">;
export declare const pickFile: () => Promise<File | null>;
export declare const pickProjects: () => Promise<File[]>;
export declare const pickPictures: () => Promise<File[]>;
export declare const pickSounds: () => Promise<File[]>;
export declare const fileSize: (b: {
    size: number;
}) => string;
export declare function fileName(stem: string, ending?: string, now?: Date): string;
