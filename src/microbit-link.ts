// The way to a micro:bit by Web Bluetooth: the browser asks the person which one, and from then on it says how it is by itself. One at a time. Nothing of it is kept: with the page it is gone.
// Chrome and Edge on a computer or on Android can do this; Safari, and with it everything on an iPad, and Firefox cannot. created 2026-12-31 by Claude Code
import { type Microbit, heardFrom } from "./microbit.ts";

/** As much of Web Bluetooth as is used here; TypeScript does not know it. */
interface Characteristic extends EventTarget { value?: DataView; startNotifications(): Promise<unknown>; writeValueWithResponse(bytes: Uint8Array): Promise<void> }
interface Gatt { connected: boolean; connect(): Promise<Gatt>; disconnect(): void; getPrimaryService(id: number): Promise<{ getCharacteristic(id: string): Promise<Characteristic> }> }
interface Device extends EventTarget { name?: string; gatt: Gatt }
interface Bluetooth { requestDevice(which: { filters: { services: number[] }[] }): Promise<Device> }

const SERVICE = 0xf005, SAYS = "5261da01-fa7e-42ab-850b-7c80220097cc", TOLD = "5261da02-fa7e-42ab-850b-7c80220097cc";
/** It says something all the time. When nothing came for so long (ms) it is not there any more. */
const SILENT = 4500;
/** When it never says that it got something, it is told the next thing after so long (ms). */
const PATIENCE = 5000;

/** barred: this page may not, as in a frame on somebody else's site. failed: for any other reason, `says`. quiet: it stopped saying anything. gone: it went away by itself. */
export type Trouble = { why: "barred" | "quiet" | "gone" } | { why: "failed"; says: string };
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
  /** The last of what it is told arrives. What it had no time for before that does not. */
  send: (bytes: Uint8Array) => void;
}

/** `heard`: how it is now; null: it is not there. `changed`: anything of the link. */
export function createMicrobitLink(heard: (now: Microbit | null) => void, changed: () => void, bluetooth = (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth): MicrobitLink {
  let state: MicrobitLink["state"] = "off", name = "", trouble: Trouble | null = null, device: Device | null = null, told: Characteristic | null = null;
  let quiet = 0, next: Uint8Array | null = null, busy = false, turn = 0;
  function off(why: Trouble | null): void {
    clearTimeout(quiet); turn++;
    const was = device;
    device = told = next = null; busy = false; state = "off"; trouble = why;
    if (was?.gatt.connected) was.gatt.disconnect();
    heard(null); changed();
  }
  const listen = (): void => { clearTimeout(quiet); quiet = window.setTimeout(() => off({ why: "quiet" }), SILENT); };
  async function push(): Promise<void> {
    if (busy || !told || !next) return;
    const bytes = next, mine = turn;
    busy = true; next = null;
    await Promise.race([told.writeValueWithResponse(bytes).catch(() => undefined), new Promise((r) => setTimeout(r, PATIENCE))]); // one that is gone says so by itself
    if (mine !== turn) return;
    busy = false;
    void push();
  }
  return {
    can: !!bluetooth,
    get state() { return state; }, get name() { return name; }, get trouble() { return trouble; },
    async join() {
      if (!bluetooth || state !== "off") return;
      state = "joining"; trouble = null; changed();
      const mine = ++turn;
      try {
        const d = await bluetooth.requestDevice({ filters: [{ services: [SERVICE] }] });
        if (mine !== turn) return;
        device = d; name = d.name ?? "micro:bit";
        d.addEventListener("gattserverdisconnected", () => { if (device === d) off({ why: "gone" }); });
        listen(); // from here on, for it can also hang halfway
        const service = await (await d.gatt.connect()).getPrimaryService(SERVICE), says = await service.getCharacteristic(SAYS), to = await service.getCharacteristic(TOLD);
        says.addEventListener("characteristicvaluechanged", () => {
          if (device !== d) return;
          listen();
          const now = says.value && heardFrom(says.value);
          if (now) heard(now);
        });
        await says.startNotifications();
        if (mine !== turn) return;
        told = to; state = "on"; changed();
      } catch (e) {
        if (mine !== turn) return;
        const { name: kind, message } = e as DOMException;
        off(kind === "NotFoundError" && !device ? null : kind === "SecurityError" ? { why: "barred" } : { why: "failed", says: message }); // the first: none was picked
      }
    },
    leave() { if (state !== "off") off(null); },
    send(bytes) { if (state === "on") { next = bytes; void push(); } },
  };
}
