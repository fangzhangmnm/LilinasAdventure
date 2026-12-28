// The colours of the scenes: each has one of its own, saved with it. Its card, its box and the strip over its scripts are in it.
// created 2026-12-27 by Claude Code
export const SCENE_COLOURS = ["#2fa58f", "#e8657f", "#8f6fe0", "#58a84a", "#e07f26", "#3f97c9", "#c65fb5", "#7b8694"] as const;
/** Of a scene that has none written down: it was saved before there were any. */
export const PLAIN = SCENE_COLOURS[0];
/** For one more scene: the first that is worn least. */
export function nextColour(worn: readonly string[]): string {
  const times = (c: string): number => worn.filter((w) => w === c).length;
  return [...SCENE_COLOURS].sort((a, b) => times(a) - times(b))[0]!;
}
