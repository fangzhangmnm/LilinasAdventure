// A film of the stage: the browser's own recorder, a canvas of a fixed size and what audio.ts plays. No microphone,
// nothing leaves the device; the film is a file the person saves, never a part of the project.
// created 2026-12-27 by Claude Code
import type { Size } from "./geometry.ts";

/** The film's size does not follow the size of the stage on screen: a recorder does not survive a canvas that changes size. 720 lines on the shorter side, and
    no more than 1280 on the longer one. Even numbers, H.264 takes no others. */
export function filmSize({ width, height }: Size): Size {
  const k = Math.min(720 / Math.min(width, height), 1280 / Math.max(width, height)), even = (n: number): number => Math.max(2, 2 * Math.round((n * k) / 2));
  return { width: even(width), height: even(height) };
}
/** Of a GIF: 480 on the longer side. */
export function gifSize({ width, height }: Size): Size {
  const k = 480 / Math.max(width, height);
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}
/** Bits a second. The stage is flat colour, so little is enough; both are upper marks, a quiet stage takes less. */
const VIDEO_BITS = 1_500_000, AUDIO_BITS = 96_000;
/** Milliseconds between pieces, so that a recorder the system cuts off still leaves what it had. */
const PIECE = 1000;

/** The first one the browser knows is taken. H.264 comes first because phones and chat apps play it. The plain "video/mp4" is last: older Safari says only that. */
const KINDS = [
  "video/mp4;codecs=avc1.640020,mp4a.40.2", "video/mp4;codecs=avc1.42E020,mp4a.40.2",
  "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4",
];

export interface Film { blob: Blob; ending: "mp4" | "webm"; seconds: number }
export interface Recording {
  canvas: HTMLCanvasElement;
  /** Of the project when it began. */
  stage: Size;
  stop: () => void;
  /** performance.now() at the start. */
  from: number;
  /** Also when the browser stops by itself. Rejects when nothing was recorded. */
  done: Promise<Film>;
}

export function filmKind(): string | null {
  if (typeof MediaRecorder === "undefined" || !("captureStream" in HTMLCanvasElement.prototype)) return null;
  return KINDS.find((k) => MediaRecorder.isTypeSupported(k)) ?? null;
}

/** Every drawing on `canvas` is a frame of the film; `draw` makes the first. `sound` is null when this device gives none. */
export function record(kind: string, sound: MediaStream | null, stage: Size, draw: (canvas: HTMLCanvasElement) => void): Recording {
  const canvas = Object.assign(document.createElement("canvas"), filmSize(stage));
  // Opaque: from a canvas with alpha, Edge on Windows writes full-range colours into an MP4 marked limited-range, and light colours come out white.
  // Made here because the first call decides, and Firefox gives no stream before there is one.
  canvas.getContext("2d", { alpha: false });
  draw(canvas);
  const stream = canvas.captureStream();
  for (const t of sound?.getAudioTracks() ?? []) stream.addTrack(t);
  const recorder = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: VIDEO_BITS, audioBitsPerSecond: AUDIO_BITS });
  const pieces: Blob[] = [], from = performance.now();
  const done = new Promise<Film>((resolve, reject) => {
    recorder.addEventListener("dataavailable", (e) => { if (e.data.size) pieces.push(e.data); });
    // an error is followed by a stop
    recorder.addEventListener("stop", () => {
      for (const t of stream.getTracks()) t.stop();
      const type = kind.split(";")[0]!, blob = new Blob(pieces, { type });
      if (blob.size) resolve({ blob, ending: type === "video/mp4" ? "mp4" : "webm", seconds: (performance.now() - from) / 1000 });
      else reject(new Error("the recorder gave nothing"));
    });
  });
  recorder.start(PIECE);
  return { canvas, stage: { ...stage }, from, done, stop: () => { if (recorder.state !== "inactive") recorder.stop(); } };
}
