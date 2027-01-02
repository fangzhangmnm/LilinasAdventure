// Both game exports start here. Only a game with an editor reads a draft. The standalone player never needs storage. It asks nothing of the network, unless the project does and whoever plays has opened it (player-net.ts).
// created 2026-12-30 by Claude Code
import { createFullScreen, homeScreenHelps } from "./full-screen.ts";
import { openBundledEditor } from "./own-files.ts";
import { chooseGame, switchGame } from "./choose-game.ts";
import { example, games, readSlot } from "./draft.ts";
import { PROJECT_TAG } from "./ids.ts";
import { writePage } from "./page-text.ts";
import { usesMicrobit, usesMicrophone } from "./microbit.ts";
import { createMicrobitWindow } from "./microbit-sheet.ts";
import { createPlayerNet } from "./player-net.ts";
import { parseProject } from "./project.ts";
import { createRuntime, load } from "./runtime.ts";
import { T } from "./strings.ts";

const $ = <E extends HTMLElement = HTMLElement>(id: string): E => document.getElementById(id) as E;
writePage();
/** Until the first press nothing is the game's: a browser gives a page no sound before that, nor the keys to a frame. */
let playing = false;

async function start(): Promise<void> {
  if (games.length > 1) {
    const button = $("switch-game");
    button.hidden = false;
    button.onclick = async () => {
      const next = await chooseGame();
      if (next !== null) switchGame(next);
    };
  }
  const data = example ?? document.getElementById(PROJECT_TAG);
  $("pad").hidden = data?.dataset.options === "no-pad";
  const text = data?.textContent;
  if (!text) throw new Error(T.playerEmpty);
  let project;
  const draft = openBundledEditor && readSlot();
  try { project = parseProject(draft ?? text, null); }
  catch (e) {
    if (draft == null || draft === text) throw e;
    project = parseProject(text, null); // the editor will offer to rescue the unreadable draft
  }
  const life = new AbortController();
  const net = createPlayerNet($<HTMLButtonElement>("net"), project); // the editor that wrote it knew its blocks
  const microbit = createMicrobitWindow($<HTMLButtonElement>("microbit"), (now) => runtime.microbit(now));
  microbit.wanted(usesMicrobit(project), usesMicrophone(project));
  const game = await load(project);
  const runtime = createRuntime($<HTMLCanvasElement>("stage"), { signal: life.signal, buttons: document.querySelectorAll<HTMLElement>("#pad button"), away: () => !playing || document.querySelector("dialog[open]") !== null, ask: net.ask, microbit: microbit.send, wrong: (d) => { net.wrong(d); if (d.why === "microbit" && !microbit.connected) $("microbit").classList.add("wrong"); } }); // a browser from before threads could draw says so here
  runtime.use(game);
  runtime.start();
  const observer = new ResizeObserver(() => runtime.resize());
  observer.observe($("stage"));
  const begin = (): void => { playing = true; $("cover").hidden = true; net.again(); runtime.order.forgetWrong(); runtime.order.greenFlag(null); };
  $("cover").querySelector("b")!.textContent = document.title;
  $("home").hidden = !homeScreenHelps();
  $("cover").hidden = false;
  const screen = createFullScreen($("full"), () => project.stage.width > project.stage.height, life.signal);
  const open = openBundledEditor;
  if (open) {
    const edit = $<HTMLButtonElement>("edit");
    edit.hidden = false;
    edit.onclick = async () => {
      edit.disabled = true;
      edit.textContent = T.exportMaking;
      screen.leave();
      observer.disconnect();
      life.abort();
      microbit.leave();
      try { await open(); }
      catch (e) { document.body.textContent = T.playerBroken((e as Error).message); }
    };
  }
  $("cover").addEventListener("click", begin);
  $("again").addEventListener("click", begin);
}
start().catch((e: Error) => {
  $("game").hidden = true;
  $("broken").textContent = T.playerBroken(e.message);
  $("broken").hidden = false;
});
