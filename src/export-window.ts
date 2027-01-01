// What can be taken away besides the project as a file of its own. Two pages that need nothing next to them: the project only to be played, and this
// very editor, without a project in it, for the day the site is gone or has moved on. created 2026-12-30 by Claude Code
import { usesNet } from "./ai-talk.ts";
import { el, sheet, toast } from "./dialogs.ts";
import { PROJECT_TAG } from "./ids.ts";
import { OtherVersion, ownFiles } from "./own-files.ts";
import { NET_SOURCES } from "./net.ts";
import type { Project } from "./project.ts";
import { type Files, singleFile } from "./single-file.ts";
import { fileName, fileOf, fileSize, saveFiles } from "./storage.ts";
import { T } from "./strings.ts";
import { APP_VERSION } from "./version.ts";

const HOME = "https://github.com/fangzhangmnm/LilinasAdventure";
const ABOUT_EDITOR = `Lilina's Adventure ${APP_VERSION}: the editor as one file, no network needed. ${HOME}
There is no project in here. Projects are JSON files of their own.`;
const ABOUT_PLAYER = `Made with Lilina's Adventure ${APP_VERSION}: a project, only to be played, as one file, no network needed. ${HOME}`;
/** What the player needs: its page, what that names, and the licence. */
const PLAYER: readonly string[] = ["./player.html", "./dist/player.mjs", "./assets/flag.svg", "./LICENSE"];

const pageFile = (name: string, html: string): File => fileOf(name, new Blob([html], { type: "text/html" }));
const editorFile = async (files: Files): Promise<File> =>
  pageFile(`${T.exportEditorStem}-${APP_VERSION}.html`, await singleFile({ title: T.appName, about: ABOUT_EDITOR, files, entry: "./index.html", net: NET_SOURCES }));
async function playFile(files: Files, name: string, project: string): Promise<File> {
  const title = name.trim() || T.appName, stem = title.replace(/[\\/:*?"<>|\s\u0000-\u001f]+/g, " ").trim() || T.fileStem;
  return pageFile(fileName(stem, "html"), await singleFile({ title, about: ABOUT_PLAYER, files: new Map(PLAYER.map((path) => [path, files.get(path)!])), entry: "./player.html", ...(usesNet(JSON.parse(project) as Project) ? { net: NET_SOURCES } : {}), data: { id: PROJECT_TAG, json: project } }));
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
export function openExport(project: string): void {
  const { box, body, row } = sheet(T.exportTitle), shut = el("button", "btn", T.close);
  const files = ownFiles();
  /** One of the things to take. It is made right away, and again when what it is made of changes: its size is worth knowing first, and iPadOS only shares what is ready when the button is pressed. */
  const choice = (label: string, about: string, more: HTMLElement[], make: (files: Files) => Promise<File>): { renew: () => void } => {
    const button = el("button", "btn main", label), size = el("p", "size", T.exportMaking), part = el("section", "take");
    let file: File | null = null, made = 0;
    const renew = async (): Promise<void> => {
      const mine = ++made;
      button.disabled = true;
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
    part.append(el("p", "", about), ...more, foot);
    body.append(part);
    void renew();
    return { renew: () => void renew() };
  };
  const name = el("input", "field"), named = el("label", "take-name", T.exportName);
  name.value = T.appName; name.autocomplete = "off";
  named.append(name);
  const play = choice(T.exportPlay, T.exportPlayBody, [named], (all) => playFile(all, name.value, project));
  name.addEventListener("input", play.renew);
  choice(T.exportEditor, T.exportEditorBody(APP_VERSION.split("-")[0]!), [], editorFile);
  row.append(shut);
  shut.autofocus = true; // not the name: a tablet would put its keyboard over the window
  shut.addEventListener("click", () => box.close());
  box.showModal();
}
