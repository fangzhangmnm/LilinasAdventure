// What can be taken away besides the project itself. For now: this very editor as one HTML file, without a project in it, for the day
// the site is gone or has moved on. created 2026-12-30 by Claude Code
import { el, sheet, toast } from "./dialogs.ts";
import { OtherVersion, ownFiles } from "./own-files.ts";
import { singleFile } from "./single-file.ts";
import { fileSize, saveFile } from "./storage.ts";
import { T } from "./strings.ts";
import { APP_VERSION } from "./version.ts";

const ABOUT = `Lilina's Adventure ${APP_VERSION}: the editor as one file, no network needed. https://github.com/fangzhangmnm/LilinasAdventure
There is no project in here. Projects are JSON files of their own.`;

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
      const page = new Blob([await singleFile({ title: T.appName, about: ABOUT, files: await ownFiles(), entry: "./index.html" })], { type: "text/html" });
      about.textContent = T.exportSize(fileSize(page));
      editor.disabled = false;
      editor.addEventListener("click", () => void (async () => {
        const name = `${T.exportEditorStem}-${APP_VERSION}.html`, r = await saveFile(name, page);
        if (r === "saved") { toast(T.saved(name)); box.close(); }
        if (r === "failed") toast(T.saveFileFailed);
      })());
    } catch (e) {
      console.warn("export", e);
      about.textContent = e instanceof OtherVersion ? T.exportOtherVersion : T.exportFailed;
    }
  })();
}
