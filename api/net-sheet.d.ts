import { type Keys } from "./ai-keys.ts";
import { type Net } from "./net.ts";
/** What is typed in it is not to be seen: somebody may be looking, and the stage is filmed. */
export declare function keyInput(there: boolean): HTMLInputElement;
/** `origin`: null: that is typed as well. */
export declare function askKey(keys: Keys, origin: string | null, changed: () => void): void;
/** Where it went since it was opened. */
export declare function beenTo(net: Net): HTMLElement[];
