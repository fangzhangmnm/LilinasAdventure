/** Before the page goes on to a new version: this one, and the project next to it. Without the editor the project is saved all the same, and it says so. */
export declare function saveBeforeUpdate(project: string): Promise<void>;
/** `project`: as it would be written to a file. */
export declare function openExport(project?: string): void;
