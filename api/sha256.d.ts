export declare function sha256(message: string, observe?: {
    group: number;
    round: number;
}): {
    digest: string;
    words?: string;
};
