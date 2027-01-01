import { type Microbit } from "./microbit.ts";
/** As much of Web Bluetooth as is used here; TypeScript does not know it. */
interface Characteristic extends EventTarget {
    value?: DataView;
    startNotifications(): Promise<unknown>;
    writeValueWithResponse(bytes: Uint8Array): Promise<void>;
}
interface Gatt {
    connected: boolean;
    connect(): Promise<Gatt>;
    disconnect(): void;
    getPrimaryService(id: number): Promise<{
        getCharacteristic(id: string): Promise<Characteristic>;
    }>;
}
interface Device extends EventTarget {
    name?: string;
    gatt: Gatt;
}
interface Bluetooth {
    requestDevice(which: {
        filters: ({
            services: number[];
        } | {
            namePrefix: string;
        })[];
        optionalServices: number[];
    }): Promise<Device>;
}
/** stranger: it is a micro:bit, with a program that knows nothing of this. barred: this page may not, as in a frame on somebody else's site. failed: for any other reason, `says`. quiet: it stopped saying anything. gone: it went away by itself. */
export type Trouble = {
    why: "barred" | "stranger" | "quiet" | "gone";
} | {
    why: "failed";
    says: string;
};
export interface MicrobitLink {
    /** This browser can. */
    readonly can: boolean;
    readonly state: "off" | "joining" | "on";
    /** What the browser calls it. */
    readonly name: string;
    /** Why it is off; null: nobody connected it, or somebody took it off. */
    readonly trouble: Trouble | null;
    /** Only while a press is going on. When the person picks none, nothing happens. */
    join: () => Promise<void>;
    leave: () => void;
    /** Of what it is told about its lights the last arrives, and so it is with its sounds. What it had no time for before that does not. */
    send: (bytes: Uint8Array) => void;
}
/** `heard`: how it is now; null: it is not there. `changed`: anything of the link. */
export declare function createMicrobitLink(heard: (now: Microbit | null) => void, changed: () => void, bluetooth?: Bluetooth | undefined): MicrobitLink;
export {};
