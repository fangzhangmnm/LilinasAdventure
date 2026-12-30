import { type View } from "./view.ts";
export declare function readSlot(): string | null;
export declare function writeSlot(text: string): boolean;
export declare function readView(): View;
export declare function writeView(view: View): void;
/** Another tab wrote the slot. */
export declare function onOtherTab(run: (text: string) => void): void;
export declare function saveFile(name: string, data: string | Blob): Promise<"saved" | "cancelled" | "failed">;
export declare const pickFile: () => Promise<File | null>;
export declare const pickPictures: () => Promise<File[]>;
export declare const pickSounds: () => Promise<File[]>;
export declare const fileSize: (b: Blob) => string;
export declare function fileName(stem: string, ending?: string, now?: Date): string;
