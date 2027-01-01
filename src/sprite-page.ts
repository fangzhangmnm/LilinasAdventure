// Adding a sprite, and the pages over the scripts of whoever is open: how it looks, of the director what belongs to the project, and its sounds. Its name is changed over them, with the pencil.
// They only show and ask; app.ts owns what happens. created 2026-12-25 by Claude Code
import { showPicture } from "./crisp-page.ts";
import { ask, el, sheet, toast } from "./dialogs.ts";
import type { Costume, Sound, SpriteKind } from "./project.ts";
import { SCENE_COLOURS } from "./scene-colours.ts";
import { imageOf } from "./pictures.ts";
import { pickPictures, pickSounds } from "./storage.ts";
import { srcOf } from "./svg.ts";
import type { PictureValue } from "./values.ts";
import { T } from "./strings.ts";

export function icon(id: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#${id}`);
  svg.append(use);
  return svg;
}
function button(cls: string, label: string | SVGSVGElement, run: () => void, title = ""): HTMLButtonElement {
  const b = el("button", cls);
  b.type = "button";
  b.append(label);
  if (title) { b.title = title; b.setAttribute("aria-label", title); }
  b.addEventListener("click", run);
  return b;
}
function picture(src: string, pixelated = true, blank = false): HTMLImageElement { const i = el("img", blank ? "blank" : ""); showPicture(i, src, pixelated); i.alt = ""; return i; }

/** The file chooser has to open from the tap itself, so the pictures are picked in here. */
export function addSpriteSheet(builtIn: readonly { name: string; costumes: Costume[] }[], add: { builtIn: (index: number) => void; blank: () => void; pictures: (files: File[]) => void }): void {
  const { box, body, row } = sheet(T.addSprite);
  const gallery = el("div", "gallery");
  const offer = (name: string, look: HTMLElement, run: () => void): void => {
    const pic = el("span", "pic"), b = button("btn", "", () => { box.close(); run(); });
    pic.append(look);
    b.append(pic, el("span", "", name));
    gallery.append(b);
  };
  builtIn.forEach((a, i) => offer(a.name, picture(a.costumes[0]!.image), () => add.builtIn(i)));
  offer(T.blankSprite, el("span", "blank"), add.blank);
  body.append(gallery, el("p", "", ""), el("p", "", T.addSpriteBody));
  row.append(button("btn", T.cancel, () => box.close()),
    button("btn main", T.fromPictures, () => void pickPictures().then((files) => { if (files.length) { box.close(); add.pictures(files); } })));
  box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
  box.showModal();
}

export interface SpritePageHooks {
  /** A scene and the app have no picture; the app also stays. */
  kind: SpriteKind;
  /** Its costumes as they are now; `width` and `height` in stage units at size 100. */
  costumes: () => { costume: Costume; current: boolean; blank: boolean; width: number; height: number; shapes: number }[];
  use: (id: string) => void;
  turnRound: (id: string) => Promise<void>;
  /** Ask how large it is and whether it is pixel art. */
  resize: (id: string) => Promise<void>;
  /** Open the sheet for its collision shapes. */
  collision: (id: string, done: () => void) => void;
  removeCostume: (id: string) => void;
  addCostumes: (files: File[]) => Promise<void>;
  /** The table it wears as its costume just now, as pixels; null: none. */
  painted: () => Promise<PictureValue | null>;
  /** Makes a costume of its own of that. */
  keepPainted: (p: PictureValue) => Promise<void>;
  /** `seconds` is null when this device cannot play it. */
  sounds: () => { sound: Sound; seconds: number | null }[];
  hear: (s: Sound) => void;
  renameSound: (id: string, name: string) => void;
  /** Open the sheet for where it loops. */
  loop: (id: string, done: () => void) => void;
  removeSound: (id: string) => void;
  addSounds: (files: File[]) => Promise<void>;
  addBuiltInSound: (index: number) => Promise<void>;
  builtInSounds: readonly Sound[];
  /** Stop what `hear` started. */
  hush: () => void;
  /** Of a sprite: its own variables, and which of them can be given to a new one of it. */
  births?: () => { id: string; name: string; on: boolean }[];
  /** Returns whether it is so now. */
  setBirth?: (id: string, on: boolean) => boolean;
  /** Of the app: what belongs to the project, and the collision categories of all of it. */
  project?: () => HTMLElement[];
  categories?: { list: () => { id: string; name: string; colour: string }[]; add: () => Promise<void>; rename: (id: string) => Promise<void>; remove: (id: string) => void };
  /** Of a scene. */
  colour?: { now: string; set: (colour: string) => void };
  /** Why it cannot be deleted, where that is so. */
  stays?: string;
  removeSprite: () => void;
}

const short = (n: number): string => String(Number(n.toFixed(2)));

function addSoundSheet(h: SpritePageHooks, done: () => void): void {
  const { box, body, row } = sheet(T.addSound);
  body.append(...h.builtInSounds.map((s, i) => {
    const line = el("div", "costume sound"), tools = el("div", "do");
    tools.append(button("btn", T.putIn, () => { box.close(); void h.addBuiltInSound(i).then(done); }));
    line.append(button("btn", icon("play"), () => h.hear(s), T.hear), el("div", "", s.name), tools);
    return line;
  }), el("p", "", T.addSoundBody));
  row.append(button("btn", T.cancel, () => box.close()),
    button("btn main", T.fromFiles, () => void pickSounds().then(async (files) => { if (files.length) { box.close(); await h.addSounds(files); done(); } })));
  box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("close", h.hush);
  box.showModal();
}

export interface SpritePage {
  box: HTMLElement;
  /** It wears this one now: scripts may change it while the page is there. */
  wears: (costumeId: string) => void;
  /** Look whether it wears a table. */
  look: () => void;
}
/** `page`: one of the two beside the scripts. */
export function spritePage(h: SpritePageHooks, page: "looks" | "sounds"): SpritePage {
  const box = el("div", "page-body"), list = el("div"), worn = el("div"), lines = new Map<string, HTMLElement>();
  function costumes(): void {
    lines.clear();
    list.replaceChildren(...h.costumes().map(({ costume: c, current, blank, width, height, shapes }) => {
      const line = el("div", `costume${current ? " on" : ""}`), about = el("div", "", c.name), tools = el("div", "do");
      const pic = button("", "", () => { h.use(c.id); draw(); }, c.name);
      pic.append(picture(srcOf(c.image), c.pixelated, blank));
      about.append(el("small", "", blank ? T.blankSize : T.stageSize(short(width), short(height))));
      tools.append(
        button(`btn${shapes ? " has" : ""}`, shapes ? `${T.collision} ${shapes}` : T.collision, () => h.collision(c.id, draw), T.collisionTitle(c.name)),
        button("btn", c.pixelated ? T.unitsLabel(short(c.unitsPerPixel)) : T.size, () => void h.resize(c.id).then(draw), T.pictureSize(c.name)),
        button("btn", icon("flip-horizontal"), () => void h.turnRound(c.id).then(draw), T.turnRound),
        button("btn danger", icon("trash-can"), () => { h.removeCostume(c.id); draw(); }, T.remove));
      line.append(pic, about, tools);
      lines.set(c.id, line);
      return line;
    }));
  }
  function sounds(): void {
    list.replaceChildren(...h.sounds().map(({ sound: s, seconds }) => {
      const line = el("div", "costume sound"), about = el("div", "", s.name), tools = el("div", "do"), listen = button("btn", icon("play"), () => h.hear(s), T.hear);
      about.append(el("small", "", seconds === null ? T.unplayable : T.seconds(seconds.toFixed(seconds < 10 ? 1 : 0))));
      const loop = button(`btn${s.loop ? " has" : ""}`, T.loop, () => h.loop(s.id, draw), T.loopTitle(s.name));
      listen.disabled = loop.disabled = seconds === null;
      tools.append(
        loop,
        button("btn", icon("pencil"), () => void ask(T.soundTitle, s.name).then((text) => { const v = text?.trim(); if (v && v !== s.name) { h.renameSound(s.id, v); draw(); } }), T.rename),
        button("btn danger", icon("trash-can"), () => { h.removeSound(s.id); draw(); }, T.remove));
      line.append(listen, about, tools);
      return line;
    }));
  }
  function draw(): void { if (page === "sounds") sounds(); else costumes(); }
  /** The game may go on: what is kept is what is shown here. */
  let shown = "", looking = false;
  function look(): void {
    if (page !== "looks" || h.kind !== "sprite" || looking) return;
    looking = true;
    void h.painted().then((p) => {
      looking = false;
      if ((p?.picture ?? "") === shown) return;
      shown = p?.picture ?? "";
      if (!p) { worn.replaceChildren(); return; }
      const line = el("div", "costume"), tools = el("div", "do"), pic = el("span", "pic");
      pic.append(picture(imageOf(p)));
      tools.append(button("btn main", T.keepAsCostume, () => void h.keepPainted(p).then(() => { worn.replaceChildren(); draw(); })));
      line.append(pic, el("div", "", T.tableWorn(p.dots!.width, p.dots!.height)), tools);
      worn.replaceChildren(line);
    });
  }
  if (page === "sounds") {
    draw();
    box.append(list, button("btn", T.addSound, () => addSoundSheet(h, draw)));
    return { box, wears: () => {}, look };
  }
  if (h.kind === "sprite") {
    draw(); look();
    box.append(worn, list, button("btn", T.addCostume, () => void pickPictures().then(async (files) => { if (files.length) { await h.addCostumes(files); draw(); } })));
  }
  if (h.project) box.append(...h.project());
  if (h.colour) {
    const { now, set } = h.colour, row = el("div", "colours"), all = SCENE_COLOURS.map((c, i) => {
      const b = button("", "", () => { set(c); for (const q of all) q.setAttribute("aria-pressed", String(q === b)); }, T.colours[i]);
      b.style.background = c; b.setAttribute("aria-pressed", String(c === now));
      return b;
    });
    row.append(...all);
    box.append(el("h3", "", T.colour), row);
  }
  if (h.categories) {
    const { list: all, add, rename: call, remove } = h.categories, rows = el("div");
    const show = (): void => rows.replaceChildren(...all().map((q) => {
      const line = el("div", "collision-row"), dot = el("span", "dot");
      dot.style.background = q.colour;
      line.append(dot, el("span", "", q.name), button("btn", icon("pencil"), () => void call(q.id).then(show), T.rename), button("btn danger", icon("trash-can"), () => { remove(q.id); show(); }, T.remove));
      return line;
    }));
    show();
    box.append(el("h3", "", T.collisionCategories), rows, button("btn", T.newCategory, () => void add().then(show)), el("p", "", T.categoriesBody));
  }
  if (h.births) {
    const all = h.births();
    box.append(el("h3", "", T.births), ...all.map(({ id, name, on }) => {
      const line = el("label", "option"), box = el("input");
      box.type = "checkbox"; box.checked = on;
      box.addEventListener("change", () => { if (!h.setBirth!(id, box.checked)) box.checked = !box.checked; });
      line.append(box, name);
      return line;
    }), el("p", "", all.length ? T.birthsBody : T.noBirths));
  }
  if (h.kind !== "app") {
    const remove = button("btn danger", h.kind === "scene" ? T.deleteScene : T.deleteSprite, () => h.removeSprite()), row = el("div", "page-end");
    if (h.stays) { remove.disabled = true; row.append(el("p", "", h.stays)); }
    row.append(remove);
    box.append(row);
  }
  return { box, look, wears: (id) => { for (const [one, line] of lines) line.classList.toggle("on", one === id); } };
}
