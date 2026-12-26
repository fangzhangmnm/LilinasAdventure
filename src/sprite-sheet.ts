// The sheets behind the sprite cards: add a sprite, and change one (name, costumes, delete).
// They only show and ask; app.ts owns what happens. created 2026-12-25 by Claude Code
import { ask, el, sheet, toast } from "./dialogs.ts";
import type { Costume } from "./project.ts";
import { pickPictures } from "./storage.ts";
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
function picture(png: string, blank = false): HTMLImageElement { const i = el("img", blank ? "blank" : ""); i.src = png; i.alt = ""; return i; }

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
  builtIn.forEach((a, i) => offer(a.name, picture(a.costumes[0]!.png), () => add.builtIn(i)));
  offer(T.blankSprite, el("span", "blank"), add.blank);
  body.append(gallery, el("p", "", ""), el("p", "", T.addSpriteBody));
  row.append(button("btn", T.cancel, () => box.close()),
    button("btn main", T.fromPictures, () => void pickPictures().then((files) => { if (files.length) { box.close(); add.pictures(files); } })));
  box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
  box.showModal();
}

export interface SpriteSheetHooks {
  name: string;
  rename: (name: string) => void;
  /** Its costumes as they are now; `width` and `height` in stage units at size 100. */
  costumes: () => { costume: Costume; current: boolean; blank: boolean; width: number; height: number }[];
  use: (id: string) => void;
  turnRound: (id: string) => Promise<void>;
  setUnits: (id: string, units: number) => Promise<void>;
  removeCostume: (id: string) => void;
  addCostumes: (files: File[]) => Promise<void>;
  /** Resolves to true when it is gone. */
  removeSprite: () => Promise<boolean>;
}

const short = (n: number): string => String(Number(n.toFixed(2)));

export function spriteSheet(h: SpriteSheetHooks): void {
  const { box, body, row } = sheet(T.editSprite);
  box.classList.add("wide");
  const name = el("input", "field"), list = el("div");
  name.type = "text"; name.value = h.name; name.autocomplete = "off"; name.setAttribute("aria-label", T.spriteName);
  const rename = (): void => { const v = name.value.trim(); if (v && v !== h.name) { h.name = v; h.rename(v); } else name.value = h.name; };
  name.addEventListener("change", rename);

  function draw(): void {
    list.replaceChildren(...h.costumes().map(({ costume: c, current, blank, width, height }) => {
      const line = el("div", `costume${current ? " on" : ""}`), about = el("div", "", c.name), tools = el("div", "do");
      const pic = button("", "", () => { h.use(c.id); draw(); }, c.name);
      pic.append(picture(c.png, blank));
      about.append(el("small", "", blank ? T.blankSize : T.stageSize(short(width), short(height))));
      tools.append(
        button("btn", T.unitsLabel(short(c.unitsPerPixel)), () => void (async () => {
          const text = await ask(T.unitsPerPixel, String(c.unitsPerPixel));
          if (text === null) return;
          const n = Number(text);
          if (!(n > 0) || !Number.isFinite(n)) { toast(T.notANumber); return; }
          await h.setUnits(c.id, n); draw();
        })(), T.unitsPerPixel),
        button("btn", icon("flip-horizontal"), () => void h.turnRound(c.id).then(draw), T.turnRound),
        button("btn danger", icon("trash-can"), () => { h.removeCostume(c.id); draw(); }, T.remove));
      line.append(pic, about, tools);
      return line;
    }));
  }
  draw();
  body.append(name, el("h3", "", T.costumes), list,
    button("btn", T.addCostume, () => void pickPictures().then(async (files) => { if (files.length) { await h.addCostumes(files); draw(); } })));
  row.append(button("btn danger", T.deleteSprite, () => void h.removeSprite().then((gone) => { if (gone) box.close(); })), button("btn main", T.ok, () => box.close()));
  box.addEventListener("pointerdown", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("close", rename);
  box.showModal();
  name.blur();
}
