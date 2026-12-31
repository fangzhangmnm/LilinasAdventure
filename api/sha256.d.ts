export declare function sha256(message: string, group?: number): {
    digest: string;
    rounds?: string[];
};
/** What a…h are after each round of a group, 0 to 64. They are usually asked for one after the other, of the same words: those that were asked for last are kept. */
export declare function roundsOf(message: string, group: number): readonly string[] | undefined;
