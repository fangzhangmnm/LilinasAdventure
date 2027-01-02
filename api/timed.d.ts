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
export type Out = number | boolean | readonly number[];
export type Go<O extends Out = number | boolean> = (was: Memory | null, x: readonly number[], dt: number, chance: () => number) => {
    now: Memory;
    out: O;
};
/** Those of one field stand in one menu. */
export declare const FIELDS: readonly ["control", "filter", "memory", "source"];
/** Game seconds, with the rounding remainder carried into the next step so one second is reached on frame 30 or 60. */
export declare const STOPWATCH: {
    field: "filter" | "control" | "memory" | "source";
    go: Go<number | boolean>;
    inputs: Parameter[];
};
/** Normally distributed, around 0 with a spread of 1. */
export declare const normal: (chance: () => number) => number;
/** The names, and those of the inputs, are written in files. */
export declare const TIMED: {
    /** The integral is of ki times the error, so that turning ki does not make it jump. */
    pid: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    slew: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    /** With "on" below "off" it is the other way round: a heater. */
    hysteresis: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    debounce: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    low_pass: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    high_pass: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    /** Pairs of a value and how long it was. */
    moving_average: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    /** One dimension, of something that wanders. Both noises are variances; that of the measuring is of one frame. */
    kalman: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    accumulate: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    rate: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    /** Pairs of a value and how long it has been since the one before. Between two of them it goes straight. */
    delay: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    sample_hold: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    peak_hold: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    sine: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    square: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    triangle: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    sawtooth: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    /** [level, 0 let go / 1 going up / 2 coming down to the sustained level, the level it was let go at] */
    adsr: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    /** Noises that forget themselves, each half as fast as the one before: together about 1/f, from a tenth of a Hz to 10. */
    pink_noise: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
    /** Ornstein-Uhlenbeck. */
    wandering: {
        field: "filter" | "control" | "memory" | "source";
        go: Go<number | boolean>;
        inputs: Parameter[];
    };
};
/** Systems that go on by themselves and are known by more than one number. Two of the same kind are two systems, so each is a statement with outputs (outputs.ts), in the order they are in here,
    and what asks for them all asks the same one. By the type of the block, which is written in files, as are the names of the inputs. */
export declare const SYSTEMS: {
    /** What follows, and how fast it moves. */
    system_spring: {
        go: Go<readonly number[]>;
        inputs: Parameter[];
    };
    /** The voltage and how many times it fired in this step; it remembers the voltage and what is left of the rest. Times in ms on the block; the current in units of the threshold current. */
    system_neuron: {
        go: Go<readonly number[]>;
        inputs: Parameter[];
    };
    /** Where it is and how fast it moves. */
    system_vanderpol: {
        go: Go<readonly number[]>;
        inputs: Parameter[];
    };
    /** Those that are eaten and those that eat. */
    system_predation: {
        go: Go<readonly number[]>;
        inputs: Parameter[];
    };
    /** Shares of everybody: who can still get it, who has it, who had it. */
    system_epidemic: {
        go: Go<readonly number[]>;
        inputs: Parameter[];
    };
    /** In series: what stands across the capacitor, which begins empty, and the current through all of them. */
    system_rlc: {
        go: Go<readonly number[]>;
        inputs: Parameter[];
    };
    /** Its own wave and how fast that goes. It remembers the phase in turns, the frequency and the mean square of what goes in. The input is multiplied by its own wave a quarter turn on: that is 0 when both go together. */
    system_pll: {
        go: Go<readonly number[]>;
        inputs: Parameter[];
    };
    /** How large the part of this frequency is in it, and how far ahead of a sine that began with the block, in radians. */
    system_lockin: {
        go: Go<readonly number[]>;
        inputs: Parameter[];
    };
};
export type SystemName = keyof typeof SYSTEMS;
export declare const SYSTEM_NAMES: SystemName[];
export declare const isSystem: (type: string) => type is SystemName;
export type TimedName = keyof typeof TIMED;
export declare const TIMED_BLOCK = "op_timed";
export declare const isTimed: (name: unknown) => name is TimedName;
export declare const timedOf: (field: string) => TimedName[];
/** Blocks whose sockets are those of what is picked in their menu FN. */
export declare const goesByMenu: (type: string) => boolean;
/** The sockets there are for this one, in order. Undefined: there is no such thing in the menu of that block. */
export declare function parametersOf(type: string, fn: unknown): readonly Pick<Parameter, "name" | "start">[] | undefined;
export {};
