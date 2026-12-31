// A gamepad: what is held on any that is plugged in, and where the sticks are. The browser says so only when asked, so it is asked before every frame.
// The names are written in files, and are the Xbox ones by place: "a" is the lowest of the four, whatever is printed there.
// created 2026-12-29 by Claude Code
export const PAD_BUTTONS = ["a", "b", "x", "y", "lb", "rb", "lt", "rt", "back", "start", "ls", "rs", "up", "down", "left", "right"] as const;
export const PAD_AXES = ["leftx", "lefty", "rightx", "righty"] as const;

/** `sticks`: from -1 to 1, right and up being more, as on the stage; as the device says it, which at rest may be a little off 0. */
export interface PadState { held: Set<string>; sticks: Record<string, number> }
export function readPads(): PadState {
  const held = new Set<string>(), sticks: Record<string, number> = {};
  for (const pad of navigator.getGamepads?.() ?? []) {
    if (!pad?.connected) continue;
    PAD_BUTTONS.forEach((name, i) => { if (pad.buttons[i]?.pressed) held.add(name); });
    PAD_AXES.forEach((name, i) => { const v = i % 2 ? 0 - (pad.axes[i] ?? 0) : pad.axes[i] ?? 0; if (Math.abs(v) >= Math.abs(sticks[name] ?? 0)) sticks[name] = v; }); // of several, whichever is pushed further
  }
  return { held, sticks };
}
/** All that can. Not every browser has this, nor every gamepad. */
export function rumblePads(strength: number, seconds: number): void {
  for (const pad of navigator.getGamepads?.() ?? []) {
    if (!pad?.connected) continue;
    pad.vibrationActuator?.playEffect?.("dual-rumble", { duration: seconds * 1000, strongMagnitude: strength, weakMagnitude: strength }).catch(() => undefined);
  }
}
