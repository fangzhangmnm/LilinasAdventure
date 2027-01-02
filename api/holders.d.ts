export declare class Holders<T> {
    private readonly held;
    private readonly over;
    private telling;
    private readonly ended;
    /** `ended` hears of each that nobody holds any more, once, and after it is gone from here. It may let go of others: they come after it, however long the chain. */
    constructor(ended: (who: T) => void);
    /** It is there from now on, held by the one who says so. */
    add(id: string, who: T): void;
    get(id: string): T | undefined;
    /** All that are still there, wherever they are. */
    all(): Generator<T>;
    /** One more holds it. False: it is not there. */
    hold(id: string): boolean;
    letGo(id: string): void;
    /** An explicit deletion invalidates the identity even in a cycle. */
    end(id: string): void;
}
