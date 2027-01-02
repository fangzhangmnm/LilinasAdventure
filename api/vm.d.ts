import { type AiCall, type AiUse, type Asking } from "./ai-talk.ts";
import type { Diagnostic } from "./diagnostics.ts";
import { type Bounds, type Camera, type CostumeMask, type Point, type Pose, type Size } from "./geometry.ts";
import { type Anchor, type BlockState, type Message, type Instance, type Project, type Sound, type SpriteKind, type SpriteState, type Variable } from "./project.ts";
import { type Emphasis, type Look } from "./looks.ts";
import { type Outs } from "./outputs.ts";
import type { PadState } from "./pad.ts";
import { type Microbit } from "./microbit.ts";
import { Plot } from "./plot.ts";
import { type CommandCondition, type Param, type Procedure } from "./procedures.ts";
import { type Out } from "./timed.ts";
import { type CellReader } from "./variable-cells.ts";
import { type Actor, type PictureValue, type Value } from "./values.ts";
/** Of a camera, in percent. */
export declare const MIN_ZOOM = 1, MAX_ZOOM = 10000;
export declare const MIN_SIZE = 5;
/** Far enough to fill the stage with a table of 2 × 2, whose places are one unit at size 100. */
export declare const MAX_SIZE = 100000;
/** Fixed words in menus. Everything else in a menu is an id. */
export declare const MENU: {
    readonly edge: "_edge_";
    readonly mouse: "_mouse_";
    readonly random: "_random_";
    readonly any: "any";
    readonly anyone: "any";
    readonly self: "_self_";
    readonly scene: "_scene_";
    readonly none: "_none_";
    readonly newMessage: "_new_";
    readonly newCategory: "_newcategory_";
    readonly otherZone: "_otherzone_";
};
/** How a sound is played: volume 0 to 100, pitch in tenths of a semitone, pan from -100 (left) to 100 (right). */
export interface Tone {
    volume: number;
    pitch: number;
    pan: number;
}
/** One sound being played. */
export interface Voice {
    /** Played to its end, or stopped. */
    readonly done: boolean;
    set: (tone: Tone) => void;
    stop: () => void;
}
export interface Speaker {
    /** From the beginning; null when this device cannot play that sound. */
    play: (soundId: string, tone: Tone, loop?: boolean) => Voice | null;
    /** Whatever gamepads can, shake that much, 0 to 1, for so many seconds; 0 stops it. */
    rumble?: (strength: number, seconds: number) => void;
}
/** Sockets that grow out of what is written on a block are called this and then their name. */
export declare const SLOT = "SLOT_";
export declare const slotName: (slot: string) => string;
/** The note at which a sound is heard as it was made: middle C, as MIDI counts them. The built-in instruments are tuned to it. */
export declare const MIDDLE_C = 60;
/** Where things are said. */
export type Way = "bubble" | "box" | "page";
/** How one says things: where, with which costume as a portrait, in which colours. */
export interface Speech {
    way: Way;
    portrait: string | null;
    ink: string;
    paper: string;
}
/** Which big model one asks. null: that was not said. */
type Whom = Readonly<Record<AiUse, {
    address: string;
    model: string;
} | null>>;
/** A line on a page. `who`: the id of the sprite; `speech`: as it was when that was said. */
/** `reply`: it is what the player answered, and `who` is nobody. */
export interface Line {
    who: string;
    text: string;
    thought: boolean;
    speech: Speech;
    reply?: true;
}
/** What the player is asked. `n`: no other has that one. `items`: one of these is picked; null: the answer is typed, and `draft` is what there is of it. */
export interface Question {
    n: number;
    who: VmSprite;
    text: string;
    speech: Speech;
    items: readonly string[] | null;
    draft: string;
    answer?: string | number;
}
/** A ray that was cast: from where, to where it met something or ended, and where it would have ended. */
export interface Cast {
    by: VmSprite;
    from: Point;
    to: Point;
    end: Point;
    reach: number;
    hit: boolean;
    actor?: Actor;
}
interface Place {
    input: string;
    at: readonly number[];
}
interface Node {
    type: string;
    fields: Record<string, unknown>;
    inputs: Record<string, string>;
    next: string | null;
    /** Of a sum or product and the letters that belong to it. */
    index: string | undefined;
    /** A call inside another branch cannot supply this piece, even if that branch ran. */
    outsideCall?: true;
    /** Of a call or an action: the custom block. Of a piece of a parameter: the parameter. Of a button of a scope: the scope. */
    ref: string;
    condition?: CommandCondition;
    /** Previous block in the stack, or the enclosing block at the start of a mouth. */
    previous?: string;
    /** Of a "do": what it knows by name. */
    locals: readonly Param[];
    /** Of an if or a switch: the ids of its cases, in order. Of a formula: of its lines. */
    cases: readonly string[];
    /** Parameters actually read below this hat. */
    birth?: Set<string>;
    /** Of a table of numbers: how long its axes are. */
    shape: readonly number[];
    /** Of a table: the places that something was put into, in the order of the places. */
    places: readonly Place[];
    /** Of a table that is worked out: the ids of its axes. */
    axes: readonly string[];
    /** Of a block that is about one place: how many indices it has. Of a call of an action: how many values it hands over. */
    indices: number;
    /** Of a block that gives several things: the ids of those, by name. */
    outs: Outs;
}
/** A custom block and the hat it is defined under. */
interface Defined extends Procedure {
    topId: string;
}
/** `scopes`: the block of each, by the id its buttons know it by. */
export interface Program {
    birth: Set<string>;
    nodes: Map<string, Node>;
    tops: string[];
    procedures: Map<string, Defined>;
    receivers: Map<string, Defined | null>;
    scopes: Map<string, string>;
}
/** Blockly's nested tree -> a map by block id. A real block in a socket hides the shadow behind it. */
export declare function flatten(blocks: BlockState[]): Program;
export declare function toNumber(v: Value): number;
export declare function toBool(v: Value): boolean;
export interface VmSprite extends Pose, Tone {
    /** The sprite it is, or was cloned from. */
    id: string;
    /** Its own id, which no other has, no clone and no original: Actor.actor. */
    actor: string;
    kind: SpriteKind;
    clone: boolean;
    persistent?: boolean;
    /** The scene a sprite is in; null: this is a scene, or the app. */
    parent: VmSprite | null;
    /** Of a scene: how it is seen. */
    camera?: Camera;
    /** What x and y are a place in. */
    goesWith: Anchor;
    /** Its own state; whether it takes part is inPlay(). */
    onStage: boolean;
    /** Values of the variables that belong to this sprite alone. */
    own: Map<string, Value>;
    /** What its blocks that remember know, by the id of the block: what they are, the frame of the last step, what it gave, and what they go on from. */
    memory: Map<string, {
        fn: string;
        frame: number;
        out: Out;
        now: readonly number[];
    }>;
    /** How many times each message has reached it, by id: for its scripts that wait for the next one. */
    heard: Map<string, number>;
    costumeIds: string[];
    costumeId: string;
    /** The picture it wears instead of that costume. Not in the file: another costume, or the end of everything, takes it off. */
    painted: PictureValue | null;
    soundIds: string[];
    visible: boolean;
    /** What it says right now. On a page only what is waited for; the lines are in pageOf(). */
    bubble: string | null;
    /** That is not said but thought. */
    thinks: boolean;
    /** Which of all things said that was: the latest is in front. */
    spoke: number;
    speech: Speech;
    look: Look;
    ai: Whom;
    emphasis: {
        how: Emphasis;
        from: number;
        frames: number;
    } | null;
    /** What its bubble says when a press on that is waited for. */
    bursts?: string | null;
    /** 0: was here before this tick. 1: made in this tick. 2: made in this tick by one that was, and waits for the next. */
    young: 0 | 1 | 2;
    /** Of a clone: the how-manieth it is of all that were made since everything last stopped, from 1. Only for telling them apart by eye. */
    born?: number;
}
export declare class Vm {
    /** Sprites and their clones, bottom layer first; then the scenes, then the app. */
    readonly sprites: VmSprite[];
    /** These, and those that left and are still in a variable or a parameter. */
    private readonly holders;
    private readonly ownership;
    /** Nobody holds this one any more. */
    onEnd: (s: VmSprite) => void;
    /** `value` here is for shared variables and for constants; a sprite's own variables are in its `own`. */
    private readonly cells;
    readonly variables: ReadonlyMap<string, Variable>;
    framesPerSecond: number;
    /** What the player sees of a scene, in units. */
    stage: Size;
    /** Where the pointer is on the stage, whatever the cameras look at. */
    readonly mouse: {
        x: number;
        y: number;
        down: boolean;
    };
    /** Which sprite a camera goes with, by scene. */
    private readonly follows;
    private readonly tapped;
    private clicked;
    private pads;
    /** Pressed since the last tick, held or not. */
    private readonly padTapped;
    /** The micro:bit as it is now; null: there is none. */
    microbit: Microbit | null;
    /** What came to be so since the last tick, however short. */
    private readonly microbitNews;
    /** The number of its sound that was asked for last; whether there may be one. It has one at a time. */
    private microbitPlays;
    private microbitLoud;
    /** What it is told. */
    tellMicrobit: (bytes: Uint8Array) => void;
    private readonly programs;
    private readonly held;
    /** In the order they take their turns. During a tick finished ones stay in it, so that a restarted script keeps its place. */
    private threads;
    /** The last playing of each sound, by sprite and sound. */
    private readonly playing;
    private frame;
    /** Of everything that runs: what goes by it keeps the same time. */
    private beat;
    private usual;
    /** When (ms) this frame was taken up, and this script; and how long (ms) that may go on. */
    private since;
    private turnSince;
    patience: number;
    private looks;
    private late;
    /** Of a frame that was let go of halfway: whose turn it is. */
    private halfway;
    private ticking;
    private readonly messages;
    messagesShown: boolean;
    /** By id, in the order they were first sent since the flag: how many times, to anyone, and in which frame last. */
    private readonly sent;
    private readonly sounds;
    private readonly costumes;
    private readonly masks;
    private readonly draws;
    private readonly privateKeys;
    private readonly speaker;
    /** Something went wrong in a block; it went on with 0 or "not a number", as Scratch does, or did nothing. `who`: the sprite, `where`: the block.
        Told every time it happens: what was told before is not kept here. */
    onDiagnostic: (d: Diagnostic) => void;
    /** A switch can start the new scene's scripts before the page sees another frame. */
    onSceneSwitch: () => void;
    /** At the end of every frame, before what was pressed in it is forgotten. */
    onTick: () => void;
    /** A costume as a picture by itself; null: there is no such costume. The costumes are not here. */
    pictureOf: (costumeId: string) => PictureValue | null;
    /** To a big model. Without anybody to take it there the network counts as shut. */
    ask: (call: AiCall) => Asking;
    /** What scripts are waiting for from there. */
    private readonly asking;
    /** The names visible to the running block. An editor read is outside all calls. */
    private args?;
    /** Seconds since 1970-01-01 00:00 UTC, independent of frames and the slow frame guard. */
    unixSeconds: () => number;
    /** Milliseconds; only for how long a frame is worked on. */
    clock: () => number;
    /** The sums and products being worked out right now, innermost last, and how far each has counted. */
    private readonly counting;
    /** Clones made since everything last stopped. */
    private made;
    /** How many things were said. */
    private said;
    /** By who cast them and in which block: those of the last frame it cast any in. Only to be seen. */
    private readonly rays;
    /** By whose they are and which scope: what was drawn on it by hand. */
    private plots;
    /** What scripts ask the player, in the order in which they came to it. `open`: it was said; only the first one is. */
    private readonly questions;
    /** By scene: what stands on its page, the latest last. */
    private readonly pages;
    /** `p.messages`, `p.sounds`, `p.costumes` and `masks` are read as they are at the time; the app adds to them. */
    constructor(p: Pick<Project, "sprites" | "variables" | "messages" | "messagesShown" | "framesPerSecond"> & Partial<Pick<Project, "instances" | "stage" | "beatsPerMinute">> & {
        sounds: readonly Pick<Sound, "id" | "name">[];
        costumes?: readonly {
            id: string;
            name: string;
        }[];
    }, masks: ReadonlyMap<string, CostumeMask>, random?: () => number, speaker?: Speaker);
    /** Beats in a minute as the project has it: so it is until a script says otherwise, and again when everything stops. */
    get beatsPerMinute(): number;
    set beatsPerMinute(to: number);
    /** A running receiver may survive a rename or reorder, never a change of identity or kind. */
    checkMessages(next: readonly Message[]): void;
    setScripts(spriteId: string, blocks: BlockState[]): void;
    private interruptedCommand;
    addSprite(s: SpriteState): void;
    private placeInstance;
    private restoreMembers;
    /** Placing and undo do not fire a birth hat. Editing an existing copy preserves its running scripts. */
    editInstance(actor: string, state: Instance | null): void;
    instances(map?: (v: Value) => Value): Instance[];
    removeSprite(id: string): void;
    setVariable(v: Variable): void;
    dropVariable(id: string): void;
    /** For saving: poses and values as they are now. */
    state(): Pick<Project, "messagesShown" | "variables" | "instances">;
    /** The messages sent since the flag, for their readouts. `lit`: sent a moment ago. */
    sentMessages(): {
        name: string;
        times: number;
        lit: boolean;
    }[];
    /** What a readout shows: a sprite's own variable is read from the sprite itself, not from its clones. */
    valueOf(v: Variable): Value;
    /** What this one has for it: a clone has its own of what belongs to its sprite. Scripts read the same way. */
    valueIn(s: VmSprite, v: Variable): Value;
    /** For handing a live read to another expression. No access to the variable table or to assignment. */
    captureCell(s: VmSprite, id: string): CellReader | undefined;
    /** By hand, for this one alone: the sprite it was cloned from and the other clones keep what they have. A constant is one for all of them. */
    setValueIn(s: VmSprite | undefined, v: Variable, value: Value): void;
    /** Whom it is about, on the stage or not. */
    whoIs(v: Actor): VmSprite | undefined;
    /** The script does not go on, wherever it is. It may be the one that runs right now: its JavaScript is left as it stands. */
    private end;
    /** The owner takes its script with it. A departing guest ends only its call and everything inside. */
    private stopFor;
    /** The stage has nothing to do with these any more. */
    private dismiss;
    /** Still there. A temporary clone goes on exit, never on stop. */
    has(s: VmSprite): boolean;
    /** The sprite itself, never a clone. */
    sprite(id: string): VmSprite;
    private original;
    wear(s: VmSprite, costumeId: string): void;
    mask(s: VmSprite): CostumeMask;
    boundsOf(s: VmSprite): Bounds;
    /** On stage, and in nothing that is not. */
    inPlay(s: VmSprite): boolean;
    private present;
    /** The scene this is in, or is; null: it is the app. */
    private sceneOf;
    /** The camera that shows this one: its scene's. The app has none, and is nowhere to be seen. */
    cameraOf(s: VmSprite): Camera;
    /** The one it is seen through itself: nothing moves what goes with the screen. */
    cameraFor(s: VmSprite): Camera;
    /** How it is seen on the screen, and how it would stand in its scene to be seen like that. */
    onScreen(s: VmSprite): Pose;
    inScene(s: VmSprite): Pose;
    /** Where `o` is, as `s`, of the same scene, counts places: where it is seen. */
    private placeFor;
    private goWith;
    /** From back to front: those that go with the screen are in front of all the others. */
    inOrder(): VmSprite[];
    private together;
    /** No camera goes with this one any more. */
    private unfollow;
    /** Topmost visible sprite that is seen at this place of the scene, by the same rule as touching the pointer. Later sprites are drawn on top.
        A place is only one within one scene: `among` picks out those that are in it. */
    spriteAt(x: number, y: number, among?: (s: VmSprite) => boolean): VmSprite | null;
    /** The one the pointer is on in the game, each seen through its own camera. */
    spriteUnderPointer(): VmSprite | null;
    private topmost;
    /** Not a place (1 / 0 and the like): stay. */
    place(s: Point, x: number, y: number): void;
    /** Where the pointer is for this one. */
    pointerOf(s: VmSprite): Point;
    private lookAt;
    private face;
    get running(): boolean;
    runningTops(spriteId: string): Set<string>;
    /** Restoring a declaration never depends on delivery of a broadcast. */
    private resetTemporary;
    /** The game from the start: the app begins, and the opening scene is played. A sprite that is not on stage stays off, and no value changes by itself.
        With the id of a scene: that one is played instead of whichever is, and the app goes on as it was. */
    greenFlag(sceneId?: string | null): void;
    /** The order of the project after its cards changed places. Clones stay behind the one they were made of. */
    sort(ids: readonly string[]): void;
    /** By hand: a card in the editor. */
    comeOn(id: string): void;
    goOff(id: string): void;
    /** Into another scene. What it was doing stops; whether it is on stage, where it is and its values stay.
        Its clones stay in the scene they were born in. */
    moveTo(id: string, sceneId: string): void;
    /** This scene, and no other. It comes on before the others go off, so that there is no frame without any. */
    private playOnly;
    private bringOn;
    /** One sprite only leaves; a scene is over, with all that began in it. */
    private takeOff;
    /** Without what scripts gave it that is not in the file. */
    private plain;
    /** Everything stops, sounds too; identities and positions stay; effects are cleared; the cameras stay where they are. */
    stopAll(): void;
    /** Only an explicit author stop closes input. A quiet scheduler is not an editor state. */
    private playingInput;
    redStop(): void;
    playInput(): void;
    keyDown(key: string): void;
    keyUp(key: string): void;
    releaseKeys(): void;
    mouseDown(): void;
    mouseUp(cancel?: boolean): void;
    waitsForPress(s: VmSprite): boolean;
    /** A press on what it says. Whether that was waited for; when it was not, the press is for what is behind it. */
    clickBubble(s: VmSprite): boolean;
    /** What the player has to answer right now. */
    get question(): Question | undefined;
    private get first();
    /** What is typed so far. */
    draft(n: number, text: string): void;
    /** What was typed, or the how-manieth was picked. Too late is nothing. */
    reply(n: number, answer: string | number): void;
    clickSprite(s: VmSprite, button?: string): void;
    /** What the gamepads say now. */
    padIs(now: PadState): void;
    /** How the micro:bit is now. */
    microbitIs(now: Microbit | null): void;
    /** Before anything that is about it. */
    private microbitFor;
    /** Before anything about its microphone or its speaker. */
    private microbitSound;
    /** A number for the next of its sounds, other than that of the one before and of the one it says it has played. */
    private nextMicrobitSound;
    private hushMicrobit;
    /** A copy with its own pose and values, one layer below, at a place in the scene of the one that makes it. Only the on-stage scripts get the arguments. */
    private copyActor;
    private clone;
    private remove;
    /** Double-tapping a stack in the editor: start it, or stop it if it is running. */
    toggleStack(spriteId: string, topId: string): void;
    /** Double-tapping a block in the palette: run that one block. */
    runLoose(spriteId: string, block: BlockState): void;
    /** Probes have no surrounding statement to skip. Send no result back to the editor. */
    private probe;
    /** What a reporter block says right now, in the sprite itself or in the one of its clones that is asked. */
    report(spriteId: string, block: BlockState, asked?: VmSprite): Value | null;
    /** Trying a value in the editor must not start or reset the script's clocks, even inside another expression. */
    preview(s: VmSprite, block: BlockState): Value | null;
    /** What is in a socket of a block in the scripts of this one right now; null when it is empty. */
    readSocket(s: VmSprite, blockId: string, name: string): Value | null;
    /** What this one has on that scope; undefined: nothing was ever drawn, or not since the flag. */
    plotIn(s: VmSprite, plot: string): Plot | undefined;
    /** By hand, on the scope itself. */
    pressPlot(s: VmSprite, plot: string, what: "step" | "clear"): void;
    /** Another one, also when there was nothing on it: whoever looks hears of it. */
    private wipe;
    /** One row. Each socket is asked once, null: there is nothing in it. Without anything that goes to the right it is the how-manieth it is, from 0. */
    private plot;
    private fireKey;
    /** Starts every script under a hat like these, and returns them. One that is still going starts over in its old place. */
    private startHats;
    private thread;
    /** One frame of one script. The calls are a list and not generators inside generators, so that depth costs no JavaScript stack. */
    private step;
    private leaveThrough;
    /** Takes the innermost level off, wherever it was. */
    private leave;
    /** Wherever one could go round and round within a frame. */
    private look;
    /** The last frame has not come to its end: it took too long. The next tick() goes on with it, right where it was. */
    get isHalfway(): boolean;
    /**
     * One frame, or the rest of one. Returns whether any script ran; a short one starts and ends within a single tick.
     * A script has one place in the list, so it runs once at most, and of the clones made in a tick only
     * those made by sprites that were already here run in it.
     */
    tick(): boolean;
    /** What comes out of the blocks in here is known until the end of it and no longer: the next round, and whoever comes after the branch, has nothing of it. */
    private stack;
    /** What came out of a block, in the order of its outputs. It belongs to this level of this script alone: another clone, another script or the same custom block further up has its own. */
    private give;
    /** Asks a big model, and waits. When nothing comes of it that is said, and there is no result. */
    private askAi;
    /** Asks the player, and waits; first for those who asked before. Undefined: it was given up. */
    private askPlayer;
    /** Keep the choices from the moment they join the queue. Hand the selected value to the output
        before letting go of all the choices, and before entering a branch that can itself wait. */
    private choose;
    /** The blocks inside a C-shaped block, looked up fresh every time round. */
    private inside;
    /** A loop, whichever: `more` says whether there is another round after so many; null: not found out yet, ask again. What a round takes at least is in its menu, looked up fresh every time. */
    private loop;
    private rounds;
    /** Every number along every axis of a loop that counts, the last axis fastest; `at` is told where each of them stands. An axis is worked out when it begins, with those above it where they are. One that has
        nothing in it is passed over one at a time, for there may be no end of those. */
    private through;
    /** Until one of the lines so many beats apart comes that is later than that one; not at all when it just did. What waits for beats after that counts them from the line. */
    private toLine;
    /** Nothing is 0; anything more is a frame at least. */
    private pause;
    /** Beats right after others are counted from where those were over, not from the frame that came with it: they do not add up what each is off by. */
    private beats;
    /** What stands on the page of this scene. */
    pageOf(scene: VmSprite): readonly Line[];
    /** The emphasis it is in the middle of, and how much of that is over, 0 to 1. */
    emphasisOf(s: VmSprite): {
        how: Emphasis;
        t: number;
    } | null;
    /** Something goes on to be seen without any script. */
    get moving(): boolean;
    /** On the page of its scene. */
    private print;
    /** Says it, or thinks it; "" is nothing. `waits`: the script stays until that is over. Returns what it says now. */
    private speak;
    private statement;
    /** null is a condition that did not match. A diagnostic is never a miss.
        A retained instance can still be recognised by its definition after it has left. */
    private receiver;
    private hasCommand;
    /** Resolve a definition on one instance. Even for a bound action all arguments are evaluated
        here, on the caller, before the new level becomes current. */
    private callee;
    /** The three ways to fill a declaration: by input id, by position, or by output id.
        Always read in the current frame, even for an action bound to a different sprite. */
    private readRow;
    /** What is written on that custom block, whoever's it is. */
    titleOf(action: string): string | undefined;
    /** What stands in the sockets for these parameters. */
    private handed;
    /** Evaluate once in the caller. The hat, never the sprite, owns the argument. */
    private given;
    /** Report the first promised field that cannot be supplied. A bare exit is fine without outputs. */
    private missing;
    /** A tail jump or an edit while suspended may change the declaration. Names and positions never match fields. */
    private supplies;
    /** Take the caller's holds before leaving any scope of the callee, even an interruptible mouth. */
    private deliver;
    /** A custom block about to run. What it is called with is held from here on, before whoever called it lets go. */
    private begun;
    /** The custom block goes on top; this one goes on when that is over. */
    private call;
    /**
     * The custom block takes the place of the one this stands in, or of the script, which is over with that: the calls get no deeper, however often.
     * The mouths it stands in that can be interrupted are over too, like with any exit: a state has its own, and does not leave them behind for the next one.
     */
    private tailCall;
    /** `to`: every sprite and clone, the sender too, or the sender alone. A name put together by blocks works as well. */
    private broadcast;
    /** The sound in the menu; or, when a block sits in its place, one of this sprite's own by name, else by number, round and round. */
    private soundFor;
    /** One of these by its name, or else by its number, round and round. */
    private named;
    /** What a block is to do something with that takes pictures. Null, and that is said: it is none. */
    private picture;
    /** The same picture to look at. How it was written before means nothing any more. */
    private writtenAs;
    /** A table as a picture. Of one that is none it is said, and there is no result. */
    private colouredIn;
    /** What is chosen for each keyword of a block that is a choice; of a menu on the block, what is picked there. Null, and a warning, when something in a socket is none of the words it takes. */
    private picked;
    /** `pitch`: for this time only; not given, it is as the others are. */
    private startSound;
    /** Volume or effects of this one changed: heard at once in what it is playing. */
    private retune;
    private toneOf;
    private hush;
    private write;
    /** What a block puts into a variable, as it is. When that is not what the variable was said to hold, it is said. */
    private into;
    private changeList;
    private dictionary;
    private key;
    private changeDict;
    /** A retained actor keeps its definition even after leaving. Acting is checked at the command itself. */
    private matchRole;
    /** Like =, read each side once, even when the list is empty. A missing value is distinct from position zero. */
    private firstPosition;
    /** A valid miss returns null only for a branch. Invalid inputs have no result in either form. */
    private lookup;
    /** Only insertion can name the position just after the last item. */
    private placeIn;
    /** The list that a block is to do something with. Null, and that is said: it is none. */
    private listIn;
    /** Bind the name in a socket once, before evaluating the rest of the command. */
    private cell;
    private varId;
    private resize;
    private target;
    private input;
    private gradients;
    private dateReading;
    private value;
    /** One step of a block that remembers. How long it was since the last one is said here and nowhere else: provisional, see timed.ts. */
    private remembered;
    private calculated;
    /** Words count as 0, and that is said. NaN goes through whatever is done with it; the block where it came up says so, and no other. */
    private reckon;
    /** The same where something is complex or has axes. What cannot be done with it is said, and there is no result; it does not count as 0. */
    private reckoned;
    /** What is given, as numbers, and what is done with them; null, and that is said, when it cannot be. */
    private tried;
    /** ∫, a slope and a root. What is worked out on the way may be complex or a table as well, each number in it by itself; an integral goes along one number, and a slope and a root are at anything. */
    private along;
    /** ∑ and ∏. What is worked out each time may be a table as well: added place by place, multiplied as matrices. */
    private series;
    /** A list as a vector, where a row of numbers is asked for. What is in it that is no number counts as 0, and that is said. Null, and that is said: there is nothing in it. */
    private asRow;
    /** Everything the letter goes through, and what comes of it each time: both side by side, and each by itself. Null, and that is said: there is no such table. */
    private listed;
    /** Each out of the one before it, all of them along a new first axis. */
    private inTurn;
    /** How long the axes of a table are that is worked out. Null: one of them cannot be, or there would be too many places; that is said. */
    private sizes;
    /** The number in one place, or the same table with another number there. An index that is not there is said, and there is no result. */
    private inPlace;
    /** What stands in one place of a table: one number, and nothing else. `at`: null when it is one for many places. */
    private element;
    /** For a block that does something with a number and hands none on: words and NaN count as 0, and both are said. */
    private numberIn;
    /** The number a block goes by when it can do nothing with quite this one. Said, unless that is only the last digits. */
    private takenAs;
    /** Whether a condition holds. Words are neither yes nor no: that is said, and they go by the rule of toBool. */
    private truth;
    /** A sprite reports the same state to itself and to anyone holding its number. */
    private attribute;
    /** The sprite that a block is to read something of. When there is none it is said, and there is no answer. */
    private whom;
    /** What a menu is set to is not there, or there was nothing to pick. */
    private nobody;
    private warn;
    /** Nothing stands in a slot that was read: the program is not finished there. It goes on as if with no. */
    private sorry;
    private notNumber;
    private touching;
    /** Where `o`, of the same scene, stands for touching, as `s` counts places. */
    private poseFor;
    /** The ray that a block says. Its sockets are asked once each. */
    /** Who is in its menu TARGET: the sprite itself, not a clone of it, as "go to" and "point towards" have it. */
    private whereIs;
    /** From its middle to there. Where it is already, the direction is the one it has: pointing there changes nothing. */
    private apart;
    private ray;
    /** The nearest there is on a straight line from its middle. It is not in its own way. */
    private cast;
    /** The rays to be seen now. One that is cast again takes the place of the one before. */
    casts(): Cast[];
    /** The sprite or any of its clones, in the same scene. */
    private touchingCategory;
    private contact;
}
export {};
