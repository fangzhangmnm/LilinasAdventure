/** `start`: what it begins with; "ask": a condition; "may": a condition that may be left empty. A number is held between `least` and `most`, and that is said. */
export interface Parameter {
    name: string;
    start: number | "ask" | "may";
    least: number;
    most: number;
}
/** What it remembers. Null at first. */
type Memory = readonly number[];
/** `x`: the inputs in order, a condition as 0 or 1. `dt`: since the step before, above 0; at the first it is 0. */
type Go = (was: Memory | null, x: readonly number[], dt: number, chance: () => number) => {
    now: Memory;
    out: number | boolean;
};
/** Those of one field stand in one menu. */
export declare const FIELDS: readonly ["control", "filter", "memory", "source", "system"];
/** Normally distributed, around 0 with a spread of 1. */
export declare const normal: (chance: () => number) => number;
/** The names, and those of the inputs, are written in files. */
export declare const TIMED: {
    /** The integral is of ki times the error, so that turning ki does not make it jump. */
    pid: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    slew: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    spring_follow: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** With "on" below "off" it is the other way round: a heater. */
    hysteresis: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    debounce: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    low_pass: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    high_pass: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** Pairs of a value and how long it was. */
    moving_average: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** One dimension, of something that wanders. Both noises are variances; that of the measuring is of one frame. */
    kalman: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    accumulate: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    rate: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** Pairs of a value and how long it has been since the one before. Between two of them it goes straight. */
    delay: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    sample_hold: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    peak_hold: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    sine: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    square: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    triangle: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    sawtooth: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** [level, 0 let go / 1 going up / 2 coming down to the sustained level, the level it was let go at] */
    adsr: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** Noises that forget themselves, each half as fast as the one before: together about 1/f, from a tenth of a Hz to 10. */
    pink_noise: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** Ornstein-Uhlenbeck. */
    wandering: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    lif_voltage: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    lif_spikes: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    van_der_pol: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    prey: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    predator: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** Shares of everybody: those who have it. */
    sir_infected: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** In series; what stands across the capacitor, which begins empty. */
    rlc: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    pll_wave: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    pll_frequency: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
    /** How large the part of this frequency is in it. */
    lock_in: {
        field: "filter" | "source" | "control" | "memory" | "system";
        go: Go;
        inputs: Parameter[];
    };
};
export type TimedName = keyof typeof TIMED;
export declare const TIMED_BLOCK = "op_timed";
export declare const isTimed: (name: unknown) => name is TimedName;
export declare const timedOf: (field: string) => TimedName[];
/** Blocks whose sockets are those of what is picked in their menu FN. */
export declare const goesByMenu: (type: string) => boolean;
/** The sockets there are for this one, in order. Undefined: there is no such thing in the menu of that block. */
export declare function parametersOf(type: string, fn: unknown): readonly Pick<Parameter, "name" | "start">[] | undefined;
export {};
