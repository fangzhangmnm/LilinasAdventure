export declare function readSlot(): string | null;
export declare function writeSlot(text: string): boolean;
/** Whether mathematics is shown as formulas; it is until someone says otherwise. */
export declare function readFormulas(): boolean;
export declare function writeFormulas(on: boolean): void;
/** Whether loops and ifs are closed with a bar; they are not until someone says so. */
export declare function readBars(): boolean;
export declare function writeBars(on: boolean): void;
/** Another tab wrote the slot. */
export declare function onOtherTab(run: (text: string) => void): void;
export declare function saveFile(name: string, text: string): Promise<"saved" | "cancelled" | "failed">;
export declare const pickFile: () => Promise<File | null>;
export declare const pickPictures: () => Promise<File[]>;
export declare const pickSounds: () => Promise<File[]>;
export declare function fileName(now?: Date): string;
