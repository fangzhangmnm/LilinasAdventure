// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
import { KNOWN_BLOCKS } from "./block-defs.ts";
import { type Pack, optionalPacks, requiredPacks } from "./block-packs.ts";
import { el } from "./dialogs.ts";
import { games, example } from "./draft.ts";
import type { GameEntry } from "./game-file.ts";
import { parseProject, type Project } from "./project.ts";
import { pickProjects } from "./storage.ts";
import { T } from "./strings.ts";

/** The extra games are copies of original JSON, never other games' local drafts. */
export function exportOptions(body: HTMLElement, json: string, changed: () => void) {
  const collection = el("details", "take-options"), count = el("summary");
  const list = el("div"), add = el("button", "btn add-game", T.addGame), error = el("p", "add-error");
  const packs = el("details", "take-options"), summary = el("summary"), choices = el("div", "pack-choices");
  error.setAttribute("role", "alert");
  collection.append(count, el("p", "", T.collectionBody), list, add, error);
  packs.append(summary, el("p", "", T.packBody), choices);
  body.append(collection, packs);

  const first = requiredPacks(JSON.parse(json) as Project);
  const more: (GameEntry & { needs: Set<Pack> })[] = [], unchecked = new Set<Pack>();
  function omitted(): Set<Pack> {
    const omit = new Set(unchecked);
    for (const game of more) for (const pack of game.needs) omit.delete(pack);
    return omit;
  }
  const showCount = () => { summary.textContent = T.packCount(optionalPacks.length - omitted().size, optionalPacks.length); };
  function refresh(): void {
    count.textContent = T.gameCount(1 + more.length);
    list.replaceChildren();
    for (const [i, item] of more.entries()) {
      const row = el("div", "extra-game"), title = el("input", "field"), remove = el("button", "btn", T.removeGame);
      title.value = item.title;
      title.setAttribute("aria-label", T.exportName + " " + (i + 2));
      title.oninput = () => { item.title = title.value.trim() || T.appName; changed(); };
      remove.onclick = () => { more.splice(i, 1); refresh(); changed(); };
      row.append(title, remove);
      list.append(row);
    }
    choices.replaceChildren();
    for (const key of optionalPacks) {
      const label = el("label"), box = el("input");
      box.type = "checkbox";
      box.value = key;
      box.disabled = first.has(key) || more.some(item => item.needs.has(key));
      box.checked = box.disabled || !unchecked.has(key);
      box.onchange = () => {
        if (box.checked) unchecked.delete(key); else unchecked.add(key);
        showCount(); changed();
      };
      label.append(box, T.suppliers[key]);
      if (box.disabled) label.append(el("small", "", T.packUsed));
      choices.append(label);
    }
    showCount();
  }
  function include(title: string, json: string): void {
    try {
      const needs = requiredPacks(parseProject(json, KNOWN_BLOCKS));
      more.push({ title, json, needs });
    } catch (e) {
      error.append(el("span", "", title + " · " + T.openFailed + " · " + (e as Error).message));
    }
  }
  add.onclick = async () => {
    const files = await pickProjects();
    if (!files.length) return;
    error.replaceChildren();
    for (const file of files) {
      try { include(file.name.replace(/\.json$/i, "") || T.appName, await file.text()); }
      catch { error.append(el("span", "", file.name + " · " + T.openFailed)); }
    }
    refresh(); changed();
  };
  if (games.length > 1) {
    const rest = el("button", "btn", T.addOriginals);
    rest.onclick = () => {
      for (const game of games) if (game !== example) include(game.dataset.game!, game.textContent!);
      rest.remove(); refresh(); changed();
    };
    add.after(rest);
  }
  refresh();
  return () => ({ more, omit: omitted() });
}
