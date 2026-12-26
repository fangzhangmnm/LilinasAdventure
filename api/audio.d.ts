import type { Sound } from "./project.ts";
import type { Tone, Voice } from "./vm.ts";
/** Browsers let a page make sound only after a press, and an iPad silences it when it was in the background. */
export declare function wakeOnPress(): void;
/** Throws when this device cannot read it. */
export declare function decode(s: Pick<Sound, "data">): Promise<AudioBuffer>;
export declare function play(buffer: AudioBuffer, tone: Tone): Voice;
/** The file as it is, ready for the project. Throws when this device cannot read it. */
export declare function fromAudioFile(file: File): Promise<{
    sound: Sound;
    buffer: AudioBuffer;
}>;
