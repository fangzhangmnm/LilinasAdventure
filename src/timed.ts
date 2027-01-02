// Values that remember: what one of these says depends on what went into it before, and on how much time has gone by. A step at a time, numbers in and one out, each rule
// once. The blocks (vm.ts) take them from here; which sockets there are, and which are in one menu, as for the curves in calc.ts.
// Time is in seconds of the game. How long a step is, is said in one place, Vm.remembered; that is provisional until loops have a dt of their own (ai-docs/workorders/scope.md).
// What is linear goes by its exact solution, with what goes in held still over the step, so that it comes out the same at 30 frames a second as at 60;
// what is not goes by Runge-Kutta 4 in small steps. Only what is random or counts samples (kalman) differs, and says so. created 2026-12-30 by Claude Code
import { CURVES, CURVE_BLOCK, clamp, isCurve } from "./calc.ts";
import * as M from "./exact-math/exact.ts";

/** `start`: what it begins with; "ask": a condition; "may": a condition that may be left empty. A number is held between `least` and `most`, and that is said. */
export interface Parameter { name: string; start: number | "ask" | "may"; least: number; most: number }
/** What it remembers. Null at first. */
type Memory = readonly number[];
/** `x`: the inputs in order, a condition as 0 or 1. `dt`: since the step before, above 0; at the first it is 0. */
export type Out = number | boolean | readonly number[];
export type Go<O extends Out = number | boolean> = (was: Memory | null, x: readonly number[], dt: number, chance: () => number) => { now: Memory; out: O };
type Given = [name: string, start: number | "ask" | "may", least?: number, most?: number];
const parameters = (inputs: readonly Given[]): Parameter[] => inputs.map(([name, start, least = -Infinity, most = Infinity]) => ({ name, start, least, most }));
const timed = (field: Field, go: Go, ...inputs: Given[]) => ({ field, go, inputs: parameters(inputs) });
const system = (go: Go<readonly number[]>, ...inputs: Given[]) => ({ go, inputs: parameters(inputs) });
/** Those of one field stand in one menu. */
export const FIELDS = ["control", "filter", "memory", "source"] as const;
type Field = (typeof FIELDS)[number];

/** Game seconds, with the rounding remainder carried into the next step so one second is reached on frame 30 or 60. */
export const STOPWATCH = timed("memory", (was, [reset], dt) => {
  if (!was || reset) return { now: [0, 0], out: 0 };
  const step = dt - was[1]!, seconds = was[0]! + step;
  return { now: [seconds, (seconds - was[0]!) - step], out: seconds };
}, ["RESET", "may"]);

const TURN = 2 * Math.PI;
/** How much is left after `t` of what fades with this time constant. */
const left = (t: number, constant: number): number => (constant > 0 ? M.exp(-t / constant) : t > 0 ? 0 : 1);
/** The same for a cutoff in Hz. */
const past = (t: number, cutoff: number): number => M.exp(-TURN * cutoff * t);
/** Normally distributed, around 0 with a spread of 1. */
export const normal = (chance: () => number): number => Math.sqrt(-2 * M.log(1 - chance())) * M.cos(TURN * chance());
/** One more step of a noise that forgets itself. It stays as wide as it is. */
const drift = (z: number, t: number, constant: number, chance: () => number): number => { const k = left(t, constant); return z * k + Math.sqrt(1 - k * k) * normal(chance); };

/** d″ + 2a·d′ + w²·d = 0 after `t`: [d, d′]. */
function swing(d: number, v: number, a: number, w: number, t: number): [number, number] {
  const q = w * w - a * a, r = Math.sqrt(Math.abs(q)), near = r * t < 1e-6;
  // c and s: cos and sin/r, or their hyperbolic ones, with the fading already in them so that nothing overflows
  const fade = M.exp(-a * t), up = M.exp((r - a) * t), down = M.exp((-r - a) * t);
  const c = near ? fade : q > 0 ? fade * M.cos(r * t) : (up + down) / 2, s = near ? fade * t : q > 0 ? (fade * M.sin(r * t)) / r : (up - down) / 2 / r;
  return [d * c + (v + a * d) * s, v * c - (w * w * d + a * v) * s];
}
/** The longest small step, and how many there are at most in one. */
const SMALL = 1 / 120, MOST_STEPS = 2000;
/** `fast`: how many times a second it can change altogether, for one that needs smaller steps. */
function rk4(y: Memory, t: number, slope: (y: Memory) => number[], fast = 0): number[] {
  const n = Math.min(MOST_STEPS, Math.ceil(t * Math.max(1 / SMALL, fast))), h = t / n;
  let now = [...y];
  for (let i = 0; i < n; i++) {
    const on = (k: number[], by: number): number[] => now.map((v, j) => v + k[j]! * by);
    const a = slope(now), b = slope(on(a, h / 2)), c = slope(on(b, h / 2)), d = slope(on(c, h));
    now = now.map((v, j) => v + ((a[j]! + 2 * b[j]! + 2 * c[j]! + d[j]!) * h) / 6);
  }
  return now;
}

const wave = (shape: (turn: number) => number): Go => (was, [f], dt) => {
  const turn = was ? was[0]! + ((was[1]! + f!) / 2) * dt : 0, at = turn - Math.floor(turn); // only the part of a turn is kept: it never gets coarse
  return { now: [at, f!], out: shape(at) };
};
/** The names, and those of the inputs, are written in files. */
export const TIMED = {
  /** The integral is of ki times the error, so that turning ki does not make it jump. */
  pid: timed("control", (was, [e, p, i, d], dt) => {
    const all = was ? was[0]! + ((was[2]! + i! * e!) / 2) * dt : 0;
    return { now: [all, e!, i! * e!], out: p! * e! + all + (was ? (d! * (e! - was[1]!)) / dt : 0) };
  }, ["error", 0], ["proportional", 1], ["integral", 0], ["derivative", 0]),
  slew: timed("control", (was, [x, most], dt) => { const y = was ? was[0]! + clamp(x! - was[0]!, -most! * dt, most! * dt) : x!; return { now: [y], out: y }; }, ["target", 0], ["perSecond", 100, 0]),
  /** With "on" below "off" it is the other way round: a heater. */
  hysteresis: timed("control", (was, [x, on, off]) => {
    const up = on! >= off!, starts = up ? x! >= on! : x! <= on!, ends = up ? x! <= off! : x! >= off!, y = starts || (!ends && !!was?.[0]);
    return { now: [Number(y)], out: y };
  }, ["x", 0], ["on", 1], ["off", 0]),
  debounce: timed("control", (was, [x, least], dt) => {
    if (!was) return { now: [x!, 0], out: !!x };
    const since = x === was[0] ? 0 : was[1]! + dt, y = since > 0 && since >= least! - 1e-9 ? x! : was[0]!;
    return { now: [y, y === x ? 0 : since], out: !!y };
  }, ["condition", "ask"], ["seconds", 0.1, 0]),

  low_pass: timed("filter", (was, [x, cutoff], dt) => { const y = was ? x! + (was[0]! - x!) * past(dt, cutoff!) : x!; return { now: [y], out: y }; }, ["x", 0], ["cutoff", 1, 0]),
  high_pass: timed("filter", (was, [x, cutoff], dt) => { const y = was ? x! + (was[0]! - x!) * past(dt, cutoff!) : x!; return { now: [y], out: x! - y }; }, ["x", 0], ["cutoff", 1, 0]),
  /** Pairs of a value and how long it was. */
  moving_average: timed("filter", (was, [x, seconds], dt) => {
    const now = [...(was ?? []), x!, dt];
    let whole = 0, first = now.length;
    while (first > 0 && whole < seconds!) { first -= 2; whole += now[first + 1]!; }
    if (whole <= 0) return { now: [x!, dt], out: x! };
    const kept = now.slice(first), over = Math.max(0, whole - seconds!);
    let sum = -kept[0]! * over;
    for (let i = 0; i < kept.length; i += 2) sum += kept[i]! * kept[i + 1]!;
    return { now: kept, out: sum / (whole - over) };
  }, ["x", 0], ["seconds", 0.5, 0, 60]),
  /** One dimension, of something that wanders. Both noises are variances; that of the measuring is of one frame. */
  kalman: timed("filter", (was, [z, wander, noise], dt) => {
    if (!was) return { now: [z!, noise!], out: z! };
    const p = was[1]! + wander! * dt, k = p + noise! > 0 ? p / (p + noise!) : 1, y = was[0]! + k * (z! - was[0]!);
    return { now: [y, (1 - k) * p], out: y };
  }, ["measured", 0], ["processNoise", 1, 0], ["measurementNoise", 1, 0]),

  accumulate: timed("memory", (was, [x, reset], dt) => { const y = was && !reset ? was[0]! + ((was[1]! + x!) / 2) * dt : 0; return { now: [y, x!], out: y }; }, ["x", 0], ["reset", "may"]),
  rate: timed("memory", (was, [x], dt) => ({ now: [x!], out: was ? (x! - was[0]!) / dt : 0 }), ["x", 0]),
  /** Pairs of a value and how long it has been since the one before. Between two of them it goes straight. */
  delay: timed("memory", (was, [x, seconds], dt) => {
    const now = [...(was ?? []), x!, was ? dt : 0];
    let i = now.length - 2, ago = 0;
    while (i > 0 && ago + now[i + 1]! < seconds!) { ago += now[i + 1]!; i -= 2; }
    const step = now[i + 1]!, share = i > 0 && step > 0 ? (seconds! - ago) / step : 0;
    return { now: now.slice(Math.max(0, i - 2)), out: i > 0 ? now[i]! + (now[i - 2]! - now[i]!) * share : now[0]! };
  }, ["x", 0], ["seconds", 0.5, 0, 60]),
  sample_hold: timed("memory", (was, [x, when]) => { const y = was && !when ? was[0]! : x!; return { now: [y], out: y }; }, ["x", 0], ["when", "ask"]),
  peak_hold: timed("memory", (was, [x, fall], dt) => { const y = was ? Math.max(x!, was[0]! - fall! * dt) : x!; return { now: [y], out: y }; }, ["x", 0], ["fallPerSecond", 0, 0]),

  sine: timed("source", wave((t) => M.sin(TURN * t)), ["frequency", 1]),
  square: timed("source", wave((t) => (t < 0.5 ? 1 : -1)), ["frequency", 1]),
  triangle: timed("source", wave((t) => 1 - 4 * Math.abs(((t + 0.25) % 1) - 0.5)), ["frequency", 1]),
  sawtooth: timed("source", wave((t) => 2 * ((t + 0.5) % 1) - 1), ["frequency", 1]),
  /** [level, 0 let go / 1 going up / 2 coming down to the sustained level, the level it was let go at] */
  adsr: timed("source", (was, [gate, attack, decay, sustain, release], dt) => {
    let [level, stage, from] = was ?? [0, 0, 0], t = dt;
    if (gate && !stage) stage = 1;
    if (!gate && stage) { stage = 0; from = level; }
    if (stage === 1) {
      const need = (1 - level!) * attack!;
      if (need > t) { level = level! + t / attack!; t = 0; } else { level = 1; stage = 2; t -= need; }
    }
    if (stage === 2) level = decay! > 0 ? Math.max(sustain!, level! - ((1 - sustain!) * t) / decay!) : sustain!;
    if (stage === 0) level = release! > 0 ? Math.max(0, level! - (from! * t) / release!) : 0;
    return { now: [level!, stage!, from!], out: level! };
  }, ["gate", "ask"], ["attack", 0.1, 0], ["decay", 0.2, 0], ["sustain", 0.6, 0, 1], ["release", 0.5, 0]),
  /** Noises that forget themselves, each half as fast as the one before: together about 1/f, from a tenth of a Hz to 10. */
  pink_noise: timed("source", (was, [size], dt, chance) => {
    const now = Array.from({ length: 8 }, (_, i) => (was ? drift(was[i]!, dt, 2 ** i / 60, chance) : normal(chance)));
    return { now, out: (size! * now.reduce((a, b) => a + b)) / Math.sqrt(now.length) };
  }, ["spread", 1, 0]),
  /** Ornstein-Uhlenbeck. */
  wandering: timed("source", (was, [mean, spread, constant], dt, chance) => { const z = was ? drift(was[0]!, dt, constant!, chance) : normal(chance); return { now: [z], out: mean! + spread! * z }; }, ["mean", 0], ["spread", 1, 0], ["timeConstant", 1, 0]),
};
/** Systems that go on by themselves and are known by more than one number. Two of the same kind are two systems, so each is a statement with outputs (outputs.ts), in the order they are in here,
    and what asks for them all asks the same one. By the type of the block, which is written in files, as are the names of the inputs. */
export const SYSTEMS = {
  /** What follows, and how fast it moves. */
  system_spring: system((was, [x, f, z], dt) => {
    const [d, v] = was ? swing(was[0]! - x!, was[1]!, z! * TURN * f!, TURN * f!, dt) : [0, 0];
    return { now: [x! + d, v], out: [x! + d, v] };
  }, ["target", 0], ["frequency", 1, 0], ["dampingRatio", 0.5, 0]),
  /** The voltage and how many times it fired in this step; it remembers the voltage and what is left of the rest. Times in ms on the block; the current in units of the threshold current. */
  system_neuron: system((was, [current, tau, rest], dt) => {
    let [v, wait] = was ?? [0, 0], fired = 0, t = dt;
    while (t > 0 && fired < 1000) {
      if (wait! > 0) { const w = Math.min(wait!, t); wait! -= w; t -= w; continue; }
      const reach = current! > 1 ? (tau! / 1000) * M.log((current! - v!) / (current! - 1)) : Infinity;
      if (reach > t) { v = current! + (v! - current!) * left(t, tau! / 1000); break; }
      t -= reach; v = 0; wait = rest! / 1000; fired++;
    }
    return { now: [v!, wait!], out: [v!, fired] };
  }, ["current", 2], ["timeConstant", 20, 0.1], ["refractory", 2, 0]),
  /** Where it is and how fast it moves. */
  system_vanderpol: system((was, [mu, drive], dt) => {
    const now = was ? rk4(was, dt, ([x, v]) => [v!, mu! * (1 - x! * x!) * v! - x! + drive!], 8 * mu!) : [0.5, 0];
    return { now, out: now };
  }, ["nonlinearity", 1, 0, 1000], ["drive", 0]),
  /** Those that are eaten and those that eat. */
  system_predation: system((was, [a, b, c, d, prey, hunters], dt) => {
    const now = was ? rk4(was, dt, ([x, y]) => [x! * (a! - b! * y!), y! * (d! * x! - c!)]) : [prey!, hunters!];
    return { now, out: now };
  }, ["growthRate", 1, 0], ["searchRate", 0.5, 0], ["deathRate", 0.75, 0], ["conversion", 0.25, 0], ["preyStart", 4, 0], ["predatorStart", 2, 0]),
  /** Shares of everybody: who can still get it, who has it, who had it. */
  system_epidemic: system((was, [spread, heal, start], dt) => {
    const now = was ? rk4(was, dt, ([s, i]) => [-spread! * s! * i!, spread! * s! * i! - heal! * i!]) : [1 - start!, start!];
    return { now, out: [now[0]!, now[1]!, 1 - (now[0]! + now[1]!)] };
  }, ["infectionRate", 1, 0], ["recoveryRate", 0.25, 0], ["infectedStart", 0.01, 0, 1]),
  /** In series: what stands across the capacitor, which begins empty, and the current through all of them. */
  system_rlc: system((was, [x, r, l, c], dt) => {
    const [d, v] = was ? swing(was[0]! - x!, was[1]!, r! / (2 * l!), 1 / Math.sqrt(l! * c!), dt) : [-x!, 0];
    return { now: [x! + d, v], out: [x! + d, c! * v] };
  }, ["voltage", 1], ["resistance", 1, 0], ["inductance", 0.5, 1e-9], ["capacitance", 0.02, 1e-12]),
  /** Its own wave and how fast that goes. It remembers the phase in turns, the frequency and the mean square of what goes in. The input is multiplied by its own wave a quarter turn on: that is 0 when both go together. */
  system_pll: system((was, [x, centre, width], dt) => {
    const wave = (p: number, f: number): number[] => [M.sin(TURN * p), f];
    if (!was) return { now: [0, centre!, 0], out: wave(0, centre!) };
    const [p, f, power] = was as [number, number, number], w = TURN * width!, square = power + (x! * x! - power) * (1 - past(dt, width! / 2));
    const off = square > 0 ? (Math.SQRT2 * x! * M.cos(TURN * p)) / Math.sqrt(square) : 0; // as strong for a weak input as for a strong one
    const turn = p + (f + (1.4 * w * off) / TURN) * dt, now = [turn - Math.floor(turn), f + ((w * w * off) / TURN) * dt, square];
    return { now, out: wave(now[0]!, now[1]!) };
  }, ["x", 0], ["centreFrequency", 1, 0], ["bandwidth", 0.2, 0]),
  /** How large the part of this frequency is in it, and how far ahead of a sine that began with the block, in radians. */
  system_lockin: system((was, [x, f, constant], dt) => {
    const [p, a, b] = was ?? [0, 0, 0], turn = p! + f! * dt, at = turn - Math.floor(turn), k = left(dt, constant!);
    const c = 2 * x! * M.cos(TURN * at), s = 2 * x! * M.sin(TURN * at), now = [at, c + (a! - c) * k, s + (b! - s) * k];
    return { now, out: [M.hypot(now[1]!, now[2]!), M.atan2(now[1]!, now[2]!)] };
  }, ["x", 0], ["frequency", 1, 0], ["timeConstant", 2, 0]),
};
export type SystemName = keyof typeof SYSTEMS;
export const SYSTEM_NAMES = Object.keys(SYSTEMS) as SystemName[];
export const isSystem = (type: string): type is SystemName => Object.hasOwn(SYSTEMS, type);
export type TimedName = keyof typeof TIMED;
export const TIMED_BLOCK = "op_timed";
export const isTimed = (name: unknown): name is TimedName => Object.hasOwn(TIMED, String(name));
export const timedOf = (field: string): TimedName[] => (Object.keys(TIMED) as TimedName[]).filter((k) => TIMED[k].field === field);

/** Blocks whose sockets are those of what is picked in their menu FN. */
export const goesByMenu = (type: string): boolean => type === CURVE_BLOCK || type === TIMED_BLOCK;
/** The sockets there are for this one, in order. Undefined: there is no such thing in the menu of that block. */
export function parametersOf(type: string, fn: unknown): readonly Pick<Parameter, "name" | "start">[] | undefined {
  if (type === CURVE_BLOCK && isCurve(fn)) return CURVES[fn].inputs.map(([name, start]) => ({ name, start }));
  return type === TIMED_BLOCK && isTimed(fn) ? TIMED[fn].inputs : undefined;
}
