import type { View } from "./view.ts";
export type Split = Pick<View, "beside" | "above">;
export declare function placeSplit(main: HTMLElement, { beside, above }: Split): void;
/** `side`: the stage with its cards. `now` is what is set; `changed` is told once, on letting go. */
export declare function letSplitMove(main: HTMLElement, side: HTMLElement, grip: HTMLElement, now: () => Split, changed: (split: Split) => void): void;
