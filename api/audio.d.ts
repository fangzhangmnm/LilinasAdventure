import type { LoopRegion, Sound } from "./project.ts";
import type { Tone, Voice } from "./vm.ts";
/** What is played from now on, also as a stream. Null when this device gives no sound right now. Call it from a press. */
export declare function listenIn(): Promise<{
    stream: MediaStream;
    close: () => void;
} | null>;
/** Browsers let a page make sound only after a press, and an iPad silences it when it was in the background. */
export declare function wakeOnPress(signal?: AbortSignal): void;
/** Throws when this device cannot read it. */
export declare function decode(s: Pick<Sound, "data">): Promise<AudioBuffer>;
/** `loop`: true is all of it, over and over. `ended`: it was played to its end. Not said when it was stopped. `at`: where to begin, in seconds of the sound. */
export declare function play(buffer: AudioBuffer, tone: Tone, loop?: boolean | LoopRegion, ended?: () => void, at?: number): Voice;
/** The file as it is, ready for the project. Throws when this device cannot read it. */
export declare function fromAudioFile(file: File): Promise<{
    sound: Sound;
    buffer: AudioBuffer;
}>;
