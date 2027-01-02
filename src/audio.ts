// Sound that can be heard: from an audio file inside the project to Web Audio. What is played when is decided in vm.ts.
// Nothing here goes over the network, and there is no microphone. created 2026-12-25 by Claude Code
import type { LoopRegion, Sound } from "./project.ts";
import { T } from "./strings.ts";
import type { Tone, Voice } from "./vm.ts";

/** Seconds: a sound that is cut off fades this long, and changes of volume take about as long, so that neither clicks. */
const FADE = 0.025;
/** Most devices play at this rate; decoding straight to it saves converting while playing. */
const RATE = 48000;

let ctx: AudioContext | null = null;
const context = (): AudioContext => (ctx ??= new AudioContext());
let out: GainNode | null = null;
/** Everything passes here on its way to the speaker, so that a film can listen in. */
function output(): GainNode {
  if (!out) { out = context().createGain(); out.connect(context().destination); }
  return out;
}
/** What is played from now on, also as a stream. Null when this device gives no sound right now. Call it from a press. */
export async function listenIn(): Promise<{ stream: MediaStream; close: () => void } | null> {
  try {
    const c = context();
    if (c.state !== "running") await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 1000))]); // a refusal may never answer
    if (c.state !== "running") return null;
    const ear = c.createMediaStreamDestination(), from = output();
    from.connect(ear);
    // Chromium ends the stream's sound when the first sound is over and lets go of its wires; this silence keeps it going
    const hush = c.createConstantSource();
    hush.offset.value = 0;
    hush.connect(ear);
    hush.start();
    return { stream: ear.stream, close: () => { hush.stop(); from.disconnect(ear); } };
  } catch { return null; }
}

function wake(): void {
  const c = context();
  // refused outside a press: the next press asks again
  if (c.state !== "running") c.resume().catch(() => undefined);
}
/** Browsers let a page make sound only after a press, and an iPad silences it when it was in the background. */
export function wakeOnPress(signal?: AbortSignal): void {
  // which of these counts as a press differs between browsers; where the browser can say, it is asked
  const press = (): void => { if (navigator.userActivation?.isActive ?? true) wake(); };
  for (const e of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) window.addEventListener(e, press, { capture: true, passive: true, signal });
  document.addEventListener("visibilitychange", () => { if (ctx && document.visibilityState === "visible") wake(); else void ctx?.suspend(); }, { signal });
  signal?.addEventListener("abort", () => { void ctx?.close(); }); // the game stands still in a page that is not seen, and so does its music
}

/** Throws when this device cannot read it. */
export async function decode(s: Pick<Sound, "data">): Promise<AudioBuffer> {
  const text = atob(s.data.slice(s.data.indexOf(",") + 1)), bytes = new Uint8Array(text.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = text.charCodeAt(i);
  const buffer = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes.buffer);
  if (!buffer.length) throw new Error("the sound is empty");
  return buffer;
}

/** `loop`: true is all of it, over and over. `ended`: it was played to its end. Not said when it was stopped. `at`: where to begin, in seconds of the sound. */
export function play(buffer: AudioBuffer, tone: Tone, loop: boolean | LoopRegion = false, ended = (): void => {}, at = 0): Voice {
  const c = context(), source = c.createBufferSource(), gain = c.createGain(), side = c.createStereoPanner();
  let done = false, aside: boolean | null = null;
  side.channelCount = 1; // as in Scratch, a sound moved to a side becomes mono first; in the middle it stays as it was made
  side.connect(output());
  source.buffer = buffer;
  source.loop = !!loop;
  if (typeof loop === "object") { source.loopStart = loop.from; source.loopEnd = loop.to; }
  source.connect(gain);
  source.addEventListener("ended", () => { gain.disconnect(); side.disconnect(); if (done) return; done = true; ended(); });
  const set = (t: Tone): void => {
    source.playbackRate.value = 2 ** (t.pitch / 120);
    gain.gain.setTargetAtTime(t.volume / 100, c.currentTime, FADE / 4);
    side.pan.setTargetAtTime(t.pan / 100, c.currentTime, FADE / 4);
    if (aside === (t.pan !== 0)) return;
    aside = t.pan !== 0;
    gain.disconnect();
    gain.connect(aside ? side : output());
  };
  gain.gain.value = tone.volume / 100;
  side.pan.value = tone.pan / 100;
  set(tone);
  source.start(0, at);
  return {
    get done() { return done; },
    set: (t) => { if (!done) set(t); },
    stop: () => {
      if (done) return;
      done = true;
      gain.gain.setTargetAtTime(0, c.currentTime, FADE / 5);
      source.stop(c.currentTime + FADE);
    },
  };
}

const TYPES: Record<string, string> = { mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", opus: "audio/ogg", flac: "audio/flac" };

/** The file as it is, ready for the project. Throws when this device cannot read it. */
export async function fromAudioFile(file: File): Promise<{ sound: Sound; buffer: AudioBuffer }> {
  const [, stem = file.name, ending = ""] = /^(.*)\.([^.]*)$/.exec(file.name) ?? [];
  const type = /^audio\/[\w.+-]+/.exec(file.type)?.[0] ?? TYPES[ending.toLowerCase()] ?? "application/octet-stream";
  const url = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error ?? new Error("the file cannot be read"));
    r.readAsDataURL(file);
  });
  const sound = { id: crypto.randomUUID(), name: stem || T.starter.sound, data: `data:${type};base64,${url.slice(url.indexOf(",") + 1)}` };
  return { sound, buffer: await decode(sound) };
}
