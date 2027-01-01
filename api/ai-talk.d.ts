import { type BlockState, type Project } from "./project.ts";
import type { Dots } from "./table-picture.ts";
import type { PictureValue } from "./values.ts";
/** What it is wanted for. Each sprite says for each of them which one it asks. */
export type AiUse = "answer" | "draw";
/** `address`: what goes before /chat/completions, as it was written. There is no key in here: the game knows none. */
export interface AiCall {
    use: AiUse;
    address: string;
    model: string;
    text: string;
    picture: PictureValue | null;
}
/** shut: the network is not open. address: that is none, or none this app goes to. unreachable: nobody there, or a page may not ask. key: it wants another one, or one at all. refused: for any other reason, `says`. odd: what came is no answer. */
export type AiWrong = "shut" | "address" | "unreachable" | "key" | "refused" | "odd";
export type AiAnswer = {
    text: string;
} | {
    dots: Dots;
} | {
    wrong: AiWrong;
    says: string;
};
/** One that is waited for. `stop`: nobody does any more. */
export interface Asking {
    readonly answer: AiAnswer | undefined;
    stop: () => void;
}
export declare const AI_USE = "ai_use";
export declare const usesNet: (p: Pick<Project, "sprites">) => boolean;
/** What is typed for the address of this block; null: a block says it. */
export declare function typedAddress(b: BlockState): string | null;
export declare const typedAddresses: (p: Pick<Project, "sprites">) => string[];
export declare const pathFor: ({ use, address }: Pick<AiCall, "use" | "address">) => string;
/** `image`: the picture as an address with everything in it. */
export declare function bodyFor({ use, model, text }: AiCall, image: string | null): object;
/** What it said; null: this is no answer. */
export declare function saidIn(reply: string): string | null;
/** What it drew: in the answer, or where it is to be fetched. */
export declare function drawnIn(reply: string): {
    inside: string;
} | {
    from: string;
} | null;
/** Why it did not, in its own words, or else as much of what came as can be read at a glance. */
export declare function complaintIn(reply: string, status: number): string;
