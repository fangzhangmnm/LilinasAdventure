// Export a game with its editor by default. The standalone player and the empty editor remain available. created 2026-12-30 by Claude Code
import { exportOptions } from "./export-options.ts";
import { gameFile } from "./game-file.ts";
import { el, sheet, toast } from "./dialogs.ts";
import { example } from "./draft.ts";
import { OtherVersion, ownFiles } from "./own-files.ts";
import { NET_SOURCES } from "./net.ts";
import { type Files, singleFile } from "./single-file.ts";
import { fileName, fileOf, fileSize, saveFiles } from "./storage.ts";
import { T } from "./strings.ts";
import { APP_VERSION } from "./version.ts";

const HOME = "https://github.com/fangzhangmnm/LilinasAdventure";
const ABOUT_EDITOR = `Lilina’s Adventures ${APP_VERSION}: the editor as one file, no network needed. ${HOME}
There is no project in here. Projects are JSON files of their own.`;
const pageFile = (name: string, html: string): File => fileOf(name, new Blob([html], { type: "text/html" }));
const editorFile = async (files: Files): Promise<File> =>
  pageFile(`${T.exportEditorStem}-${APP_VERSION}.html`, await singleFile({ title: T.appName, about: ABOUT_EDITOR, files, entry: "./index.html", net: NET_SOURCES }));
async function playFile(files: Files, name: string, project: string, edit: boolean, pad: boolean, options?: ReturnType<typeof exportOptions>): Promise<File> {
  const title = name.trim() || T.appName, stem = title.replace(/[\\/:*?"<>|\s\u0000-\u001f]+/g, " ").trim() || T.fileStem;
  return pageFile(fileName(stem, "html"), await gameFile(files, title, project, { editable: edit, pad, ...options?.() }));
}
const whyNot = (e: unknown): string => { console.warn("export", e); return e instanceof OtherVersion ? T.exportOtherVersion : T.exportFailed; };

/** Before the page goes on to a new version: this one, and the project next to it. Without the editor the project is saved all the same, and it says so. */
export async function saveBeforeUpdate(project: string): Promise<void> {
  let editor: File | null = null, reason = "";
  try { editor = await editorFile(await ownFiles()); } catch (e) { reason = whyNot(e); }
  const files = [fileOf(fileName(T.fileStem), project), ...(editor ? [editor] : [])], r = await saveFiles(files);
  if (r === "saved") { const said = T.saved(files.map((f) => f.name).join(", ")); toast(reason ? T.savedBut(said, reason) : said); }
  if (r === "failed") toast(T.saveFileFailed);
}

/** `project`: as it would be written to a file. */
export function openExport(project?: string): void {
  const { box, body, row } = sheet(project === undefined ? T.backupEditor : T.exportTitle), shut = el("button", "btn", T.close);
  const files = ownFiles();
  /** One of the things to take. It is made right away, and again when what it is made of changes: its size is worth knowing first, and iPadOS only shares what is ready when the button is pressed. */
  const choice = (label: string, about: string, make: (files: Files) => Promise<File>): { renew: () => void } => {
    const button = el("button", "btn main", label), size = el("p", "size", T.exportMaking), part = el("section", "take");
    let file: File | null = null, made = 0;
    const renew = async (): Promise<void> => {
      const mine = ++made;
      button.disabled = true; size.textContent = T.exportMaking;
      try {
        const next = await make(await files);
        if (mine !== made) return;
        file = next; button.disabled = false; size.textContent = T.exportSize(fileSize(next));
      } catch (e) { if (mine === made) size.textContent = whyNot(e); }
    };
    button.addEventListener("click", () => void (async () => {
      const r = await saveFiles([file!]);
      if (r === "saved") { toast(T.saved(file!.name)); box.close(); }
      if (r === "failed") toast(T.saveFileFailed);
    })());
    const foot = el("div", "take-foot");
    foot.append(size, button);
    part.append(el("p", "", about), foot);
    body.append(part);
    void renew();
    return { renew: () => void renew() };
  };
  if (project === undefined) {
    choice(T.exportEditor, T.exportEditorBody(APP_VERSION.split("-")[0]!), editorFile);
  } else {
    const name = el("input", "field"), named = el("label", "take-name", T.exportName);
    name.value = example ? document.title : T.appName; name.autocomplete = "off";
    named.append(name);
    const pad = el("input"), keys = el("label", "take-pad");
    pad.type = "checkbox"; pad.checked = example?.dataset.options !== "no-pad";
    keys.append(pad, T.showPad);
    body.append(named, keys);
    const options = exportOptions(body, project, () => game.renew());
    const game = choice(T.exportGame, T.exportGameBody, (all) => playFile(all, name.value, project, true, pad.checked, options));
    const play = choice(T.exportPlay, T.exportPlayBody, (all) => playFile(all, name.value, project, false, pad.checked));
    const renew = (): void => { game.renew(); play.renew(); };
    name.addEventListener("input", renew);
    pad.addEventListener("change", renew);
  }
  row.append(shut);
  shut.autofocus = true; // not the name: a tablet would put its keyboard over the window
  shut.addEventListener("click", () => box.close());
  box.showModal();
}
