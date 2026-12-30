// What can be taken away besides the project itself. For now: this very editor as one HTML file, without a project in it, for the day
// the site is gone or has moved on. created 2026-12-30 by Claude Code
import { el, sheet, toast } from "./dialogs.ts";
import { OtherVersion, ownFiles } from "./own-files.ts";
import { singleFile } from "./single-file.ts";
import { fileName, fileOf, fileSize, saveFiles } from "./storage.ts";
import { T } from "./strings.ts";
import { APP_VERSION } from "./version.ts";

const ABOUT = `Lilina's Adventure ${APP_VERSION}: the editor as one file, no network needed. https://github.com/fangzhangmnm/LilinasAdventure
There is no project in here. Projects are JSON files of their own.`;

async function editorFile(): Promise<File> {
  const page = await singleFile({ title: T.appName, about: ABOUT, files: await ownFiles(), entry: "./index.html" });
  return fileOf(`${T.exportEditorStem}-${APP_VERSION}.html`, new Blob([page], { type: "text/html" }));
}
const whyNot = (e: unknown): string => { console.warn("export", e); return e instanceof OtherVersion ? T.exportOtherVersion : T.exportFailed; };

/** Before the page goes on to a new version: this one, and the project next to it. Without the editor the project is saved all the same, and it says so. */
export async function saveBeforeUpdate(project: string): Promise<void> {
  let editor: File | null = null, reason = "";
  try { editor = await editorFile(); } catch (e) { reason = whyNot(e); }
  const files = [fileOf(fileName(T.fileStem), project), ...(editor ? [editor] : [])], r = await saveFiles(files);
  if (r === "saved") { const said = T.saved(files.map((f) => f.name).join(", ")); toast(reason ? T.savedBut(said, reason) : said); }
  if (r === "failed") toast(T.saveFileFailed);
}

export function openExport(): void {
  const { box, body, row } = sheet(T.exportTitle), about = el("p", "", T.exportMaking);
  const shut = el("button", "btn", T.close), editor = el("button", "btn main", T.exportEditor);
  body.append(el("p", "", T.exportEditorBody(APP_VERSION.split("-")[0]!)), about);
  row.append(shut, editor);
  shut.addEventListener("click", () => box.close());
  editor.disabled = true;
  box.showModal();
  void (async () => { // made right away: its size is worth knowing first, and iPadOS only shares what is ready when the button is pressed
    try {
      const file = await editorFile();
      about.textContent = T.exportSize(fileSize(file));
      editor.disabled = false;
      editor.addEventListener("click", () => void (async () => {
        const r = await saveFiles([file]);
        if (r === "saved") { toast(T.saved(file.name)); box.close(); }
        if (r === "failed") toast(T.saveFileFailed);
      })());
    } catch (e) { about.textContent = whyNot(e); }
  })();
}
