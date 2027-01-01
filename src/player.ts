// The player: the project that is in this page, and nothing to change it with. It plays with runtime.ts, as the editor does. It keeps nothing on the
// device: it may stand in a frame on somebody else's site, where that may not be allowed. It asks nothing of the network, unless the project does and whoever plays has opened it (player-net.ts).
// created 2026-12-30 by Claude Code
import { createFullScreen, homeScreenHelps } from "./full-screen.ts";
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
  const text = document.getElementById(PROJECT_TAG)?.textContent;
  if (!text) throw new Error(T.playerEmpty);
  const project = parseProject(text, null), net = createPlayerNet($<HTMLButtonElement>("net"), project); // the editor that wrote it knew its blocks
  const microbit = createMicrobitWindow($<HTMLButtonElement>("microbit"), (now) => runtime.microbit(now));
  microbit.wanted(usesMicrobit(project), usesMicrophone(project));
  const game = await load(project);
  const runtime = createRuntime($<HTMLCanvasElement>("stage"), { buttons: document.querySelectorAll<HTMLElement>("#pad button"), away: () => !playing || document.querySelector("dialog[open]") !== null, ask: net.ask, microbit: microbit.send, wrong: (d) => { net.wrong(d); if (d.why === "microbit" && !microbit.connected) $("microbit").classList.add("wrong"); } }); // a browser from before threads could draw says so here
  runtime.use(game);
  runtime.start();
  new ResizeObserver(() => runtime.resize()).observe($("stage"));
  const begin = (): void => { playing = true; $("cover").hidden = true; net.again(); runtime.order.forgetWrong(); runtime.order.greenFlag(null); };
  $("cover").querySelector("b")!.textContent = document.title;
  $("home").hidden = !homeScreenHelps();
  $("cover").hidden = false;
  createFullScreen($("full"), () => project.stage.width > project.stage.height);
  $("cover").addEventListener("click", begin);
  $("again").addEventListener("click", begin);
}
start().catch((e: Error) => {
  $("game").hidden = true;
  $("broken").textContent = T.playerBroken(e.message);
  $("broken").hidden = false;
});
