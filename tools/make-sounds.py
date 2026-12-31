#!/usr/bin/env python3
"""Writes src/starter-sounds.ts: a few short sounds, computed here and nowhere recorded, so they need no licence of their own.
Run again after changing one. The first one goes to every new sprite. created 2026-12-25 by Claude Code"""
import base64, io, json, math, random, re, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RATE = 22050
PEAK = 0.6  # every sound is scaled to this


def tone(seconds, pitch, shape, loud):
    """`pitch` (Hz) and `loud` are functions of the time in seconds; `shape` turns a phase in turns into -1..1."""
    out, phase = [], 0.0
    for i in range(int(seconds * RATE)):
        t = i / RATE
        phase += pitch(t) / RATE
        out.append(shape(phase % 1) * loud(t))
    return out


def noise(seconds, cutoff, loud, seed):
    """Low-passed noise; `cutoff` (Hz) is a function of the time."""
    dice, out, low = random.Random(seed), [], 0.0
    for i in range(int(seconds * RATE)):
        t = i / RATE
        low += (dice.uniform(-1, 1) - low) * (1 - math.exp(-2 * math.pi * cutoff(t) / RATE))
        out.append(low * loud(t))
    return out


sine = lambda p: math.sin(2 * math.pi * p)
soft_square = lambda p: math.tanh(2.5 * math.sin(2 * math.pi * p))
fade = lambda speed: lambda t: math.exp(-t * speed)
glide = lambda start, end, seconds: lambda t: start * (end / start) ** min(1, t / seconds)


def add(*parts):
    """(start in seconds, samples) pairs, mixed."""
    out = [0.0] * max(int(at * RATE) + len(s) for at, s in parts)
    for at, s in parts:
        for i, v in enumerate(s):
            out[int(at * RATE) + i] += v
    return out


def notes(step, last, pitches, shape):
    return add(*[(i * step, tone(last if i == len(pitches) - 1 else step, lambda _, f=f: f, shape, fade(5))) for i, f in enumerate(pitches)])


# ---- instruments: as they are they sound middle C, note 60 of the block that plays notes (vm.ts, MIDDLE_C) ----
C4 = 440 * 2 ** (-9 / 12)


def partials(seconds, parts, stiff=0.0):
    """(how many times the frequency, how loud, how fast it dies down) each; `stiff` pulls the higher ones up, as on a string that is hard to bend."""
    return add(*[(0, [loud * v for v in tone(seconds, lambda _, f=C4 * k * math.sqrt((1 + stiff * k * k) / (1 + stiff)): f, sine, fade(speed))]) for k, loud, speed in parts])


def let_go(samples, share=0.25):
    """The last part of it fades to nothing."""
    n = len(samples)
    return [v * min(1, (n - i) / (n * share)) for i, v in enumerate(samples)]


def bright(samples):
    """Only how it changes: the low part goes."""
    return [b - a for a, b in zip([0.0] + samples, samples)]


def flute():
    vibrato = lambda t: C4 * (1 + 0.003 * min(1, t / 0.3) * math.sin(2 * math.pi * 5 * t))
    swell = lambda t: min(1, t / 0.05)
    return let_go(add(*[(0, tone(0.8, lambda t, k=k: k * vibrato(t), sine, lambda t, a=a: a * swell(t))) for k, a in ((1, 1), (2, 0.28), (3, 0.1))],
        (0, noise(0.8, lambda t: 3000, lambda t: 0.05 + 0.3 * math.exp(-t * 40), 4))), 0.2)


INSTRUMENTS = {
    "piano": let_go(add((0, partials(1.2, [(k, 1 / k ** 1.3, 1.6 + 0.9 * k) for k in range(1, 13)], 0.0004)), (0, noise(0.03, lambda t: 1800, lambda t: 0.6 * math.exp(-t * 150), 5)))),
    "xylophone": let_go(partials(0.45, [(1, 1, 9), (3, 0.35, 22), (6, 0.12, 40)])),
    "flute": flute(),
}
DRUMS = {
    "kick": let_go(add((0, tone(0.25, glide(150, 48, 0.09), sine, fade(11))), (0, noise(0.01, lambda t: 4000, fade(250), 6)))),
    "snare": let_go(add((0, tone(0.18, glide(230, 180, 0.05), sine, lambda t: 0.6 * math.exp(-t * 22))), (0, noise(0.18, lambda t: 8000, fade(20), 7)))),
    "hihat": let_go(bright(noise(0.07, lambda t: 10000, fade(55), 8))),
}

# The names are keys of `starter` in src/words/
SOUNDS = {
    "pop": tone(0.09, glide(320, 950, 0.07), sine, fade(28)),
    "jump": tone(0.17, glide(260, 760, 0.17), soft_square, fade(7)),
    "ding": add((0, tone(0.08, lambda t: 988, sine, fade(6))), (0.08, tone(0.3, lambda t: 1319, sine, fade(11)))),
    "thud": add((0, tone(0.22, glide(300, 90, 0.16), sine, fade(13))), (0, noise(0.02, lambda t: 2500, fade(150), 1))),
    "whoosh": noise(0.26, lambda t: 500 + 5000 * math.sin(math.pi * t / 0.26), lambda t: math.sin(math.pi * t / 0.26) ** 2, 2),
    "bang": noise(0.5, glide(5000, 220, 0.4), fade(8), 3),
    "won": notes(0.1, 0.32, [523.25, 659.25, 783.99, 1046.5], soft_square),
    "lost": notes(0.14, 0.34, [392.0, 369.99, 349.23, 329.63], soft_square),
}


def wav(samples):
    edge = int(0.003 * RATE)  # in and out of silence without a click
    top = max(abs(v) for v in samples)
    n = len(samples)
    pcm = b"".join(round(32767 * PEAK * v / top * min(1, i / edge, (n - 1 - i) / edge)).to_bytes(2, "little", signed=True) for i, v in enumerate(samples))
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(pcm)
    return buffer.getvalue()


made = {name: wav(samples) for name, samples in (SOUNDS | INSTRUMENTS | DRUMS).items()}
data = [{"name": name, "data": "data:audio/wav;base64," + base64.b64encode(b).decode()} for name, b in made.items()]
(ROOT / "src/starter-sounds.ts").write_text(
    "// Generated by tools/make-sounds.py. Do not edit.\nimport { T } from \"./strings.ts\";\n\n/** The first one goes to every new sprite. */\n"
    "export const STARTER_SOUNDS: { name: string; data: string }[] = " + re.sub(r'"name": "(\w+)"', r'"name": T.starter.\1', json.dumps(data, indent=2)) + ";\n", encoding="utf-8")
print({name: f"{(len(b) - 44) / 2 / RATE:.2f} s, {len(b)} bytes" for name, b in made.items()}, sum(map(len, made.values())))
