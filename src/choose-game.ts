// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
import { choose, el } from "./dialogs.ts";
import { example, games } from "./draft.ts";
import { T } from "./strings.ts";

/** Same list in the player and in the editor. A number distinguishes games with the same title. */
export function chooseGame(): Promise<number | null> {
  const rows = games.map((game, index) => ({ label: `${index + 1} · ${game.dataset.game}`, value: index }));
  const current = games.indexOf(example!);
  return choose(T.switchGame, [el("p", "", rows[current]!.label)], [
    ...rows.filter(row => row.value !== current), { label: T.close, value: null },
  ]);
}

export function switchGame(index: number): void {
  // Start with a fresh runtime and the selected game's storage keys, even if a tab kept another game open.
  location.replace("#game-" + (index + 1));
  location.reload();
}
