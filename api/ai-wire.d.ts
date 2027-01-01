import type { Keys } from "./ai-keys.ts";
import { type AiAnswer, type AiCall } from "./ai-talk.ts";
import { type Net } from "./net.ts";
/** `shut`: it was wanted there, and the network is not open. */
export declare function createWire(net: Net, keys: Keys, shut: (to: URL) => void): (call: AiCall, signal: AbortSignal) => Promise<AiAnswer>;
