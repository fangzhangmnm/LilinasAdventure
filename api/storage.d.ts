export declare function readSlot(): string | null;
export declare function writeSlot(text: string): boolean;
/** Another tab wrote the slot. */
export declare function onOtherTab(run: (text: string) => void): void;
export declare function saveFile(name: string, text: string): Promise<"saved" | "cancelled" | "failed">;
export declare function pickFile(): Promise<File | null>;
export declare function fileName(now?: Date): string;
