// The sheet that asks how large a picture is on the stage and how it is drawn there: when pictures are added, and later for one costume.
// Pixel art says how many units a pixel is; any other picture how wide or how high it is, and the other side follows. It only asks. created 2026-12-31 by Claude Code
import { el, sheet, toast } from "./dialogs.ts";
import { type Chosen, MOST_BYTES, isVector, squeezed, untouched } from "./pictures.ts";
import { fileSize } from "./storage.ts";
import { T } from "./strings.ts";

/** `width`, `height`: in pixels. */
interface Shown { name: string; src: string; width: number; height: number }
/** `wide`: how wide each is, in units. */
interface Sizes { pixelated: boolean; wide: number[] }

const short = (n: number): string => String(Number(n.toFixed(2)));
const above0 = (text: string): number | null => { const n = Number(text); return text.trim() && Number.isFinite(n) && n > 0 ? n : null; };
function numberField(title: string): HTMLInputElement {
  const i = el("input", "field");
  i.type = "text"; i.inputMode = "decimal"; i.autocomplete = "off"; i.title = title; i.setAttribute("aria-label", title);
  i.addEventListener("focus", () => i.select());
  return i;
}
function tick(text: string): { line: HTMLLabelElement; box: HTMLInputElement } {
  const line = el("label", "option"), box = el("input");
  box.type = "checkbox";
  line.append(box, text);
  return { line, box };
}

/** Everything has its place from the beginning; what does not count just now is gray. */
function sizeSheet(title: string, pics: readonly Shown[], start: { pixelated: boolean; dot: number; wide: number[] }, go: string, more: { nodes: HTMLElement[]; about: (i: number) => HTMLElement | null; drawn: (pixelated: boolean) => void; refused: (pixelated: boolean) => Promise<string | null> } | null): Promise<Sizes | null> {
  return new Promise((resolve) => {
    const { box, body, row } = sheet(title), pixel = tick(T.pixelated), dotLine = el("label", "option dot-size"), dot = numberField(T.unitsPerPixel);
    let answer: Sizes | null = null;
    box.classList.add("wide", "picture-sizes");
    pixel.box.checked = start.pixelated;
    dot.value = short(start.dot);
    dotLine.append(T.dotIs, dot, T.dotUnits);
    /** What was typed, exactly; the fields show it rounded. */
    let dots: number | null = start.dot;
    const wides: (number | null)[] = [...start.wide];
    const rows = pics.map((p, i) => {
      const line = el("div", "costume"), pic = el("span", "pic"), img = el("img"), about = el("div", "", p.name), size = el("div", "do"), w = numberField(T.pictureWidth), h = numberField(T.pictureHeight);
      img.src = p.src; img.alt = "";
      pic.append(img);
      const extra = more?.about(i);
      if (extra) about.append(extra);
      size.append(w, el("span", "", "×"), h);
      line.append(pic, about, size);
      w.addEventListener("input", () => { const n = above0(w.value); wides[i] = n; h.value = n === null ? "" : short((n * p.height) / p.width); });
      h.addEventListener("input", () => { const n = above0(h.value); wides[i] = n === null ? null : (n * p.width) / p.height; w.value = n === null ? "" : short(wides[i]!); });
      return { line, show(): void {
        const on = pixel.box.checked, wide = on ? dots === null ? null : dots * p.width : wides[i]!;
        img.style.imageRendering = on ? "pixelated" : "auto";
        w.disabled = h.disabled = on;
        w.value = wide === null ? "" : short(wide); h.value = wide === null ? "" : short((wide * p.height) / p.width);
      } };
    });
    const show = (): void => { dot.disabled = !pixel.box.checked; for (const r of rows) r.show(); more?.drawn(pixel.box.checked); };
    dot.addEventListener("input", () => { dots = above0(dot.value); show(); });
    pixel.box.addEventListener("change", show);
    body.append(pixel.line, dotLine, ...(more?.nodes ?? []), ...rows.map((r) => r.line), el("p", "", T.pictureSizesBody));
    const cancel = el("button", "btn", T.cancel), ok = el("button", "btn main", go);
    cancel.addEventListener("click", () => box.close());
    ok.addEventListener("click", () => void (async () => {
      const pixelated = pixel.box.checked, wide = pics.map((p, i) => (pixelated ? dots && dots * p.width : wides[i]!));
      if (wide.some((n) => !n)) { toast(T.notANumber); return; }
      ok.disabled = true;
      const why = await more?.refused(pixelated);
      ok.disabled = false;
      if (why) { toast(why); return; }
      answer = { pixelated, wide: wide as number[] };
      box.close();
    })());
    row.append(cancel, ok);
    box.addEventListener("close", () => resolve(answer));
    show();
    box.showModal();
  });
}

/** For pictures from files; at first a pixel is one unit. Also whether to squeeze them. Null: none of them after all. `picture` is what to keep. */
export async function askPictures(all: readonly Chosen[]): Promise<{ picture: Blob; wide: number; pixelated: boolean }[] | null> {
  const small = tick(T.squeeze(fileSize({ size: MOST_BYTES }))), notes = all.map(() => el("small")), made = new Map<Chosen, Promise<Blob>>();
  const smaller = (p: Chosen): Promise<Blob> => { let b = made.get(p); if (!b) made.set(p, b = squeezed(p)); return b; };
  const squeezing = (pixelated: boolean): boolean => small.box.checked && !pixelated;
  let turn = 0;
  const drawn = (pixelated: boolean): void => {
    small.box.disabled = pixelated;
    const mine = ++turn, sizes = all.map((p) => [T.pictureIs(p.width, p.height, fileSize(p.file)), ...p.notes].join(T.noteStop));
    notes.forEach((n, i) => { n.textContent = sizes[i]!; });
    if (squeezing(pixelated)) void (async () => {
      for (const [i, p] of all.entries()) {
        notes[i]!.textContent = `${sizes[i]} → …`;
        const b = await smaller(p);
        if (mine !== turn) return;
        notes[i]!.textContent = b === p.file ? sizes[i]! : `${sizes[i]} → ${fileSize(b)}`;
      }
    })();
  };
  const kept = (p: Chosen, pixelated: boolean): Promise<Blob> => (squeezing(pixelated) ? smaller(p) : untouched(p, pixelated));
  /** Which of them is too large to be taken. */
  const refused = async (pixelated: boolean): Promise<string | null> => {
    for (const p of all) { const { size } = await kept(p, pixelated); if (size > MOST_BYTES) return (isVector(p) ? T.svgTooLarge : pixelated ? T.pixelsTooLarge : T.pictureTooLarge)(p.name, fileSize({ size }), fileSize({ size: MOST_BYTES })); }
    return null;
  };
  let now = false;
  small.box.addEventListener("change", () => drawn(now));
  const sizes = await sizeSheet(T.addPictures, all.map((p) => ({ name: p.name, src: p.img.src, width: p.width, height: p.height })),
    { pixelated: false, dot: 1, wide: all.map((p) => p.width) }, T.putIn, { nodes: [small.line], about: (i) => notes[i]!, drawn: (pixelated) => drawn(now = pixelated), refused });
  turn++;
  if (!sizes) return null;
  const out = [];
  for (const [i, p] of all.entries()) out.push({ picture: await kept(p, sizes.pixelated), wide: sizes.wide[i]!, pixelated: sizes.pixelated });
  return out;
}

/** For a costume that is there already. */
export async function askSize(p: Shown, now: { pixelated: boolean; unitsPerPixel: number }): Promise<{ pixelated: boolean; unitsPerPixel: number } | null> {
  const sizes = await sizeSheet(T.pictureSize(p.name), [p], { pixelated: now.pixelated, dot: now.unitsPerPixel, wide: [now.unitsPerPixel * p.width] }, T.ok, null);
  return sizes && { pixelated: sizes.pixelated, unitsPerPixel: sizes.wide[0]! / p.width };
}
