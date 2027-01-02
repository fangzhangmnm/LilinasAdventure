// The whole screen, without the bars of the browser and of the system: the button for it, or, on an iPhone, whether to say how to be rid of the
// browser's there. An iPhone lets only a video have the screen; added to the home screen the page at least has no address bar.
// It knows nothing of the stage or of the editor. created 2026-12-31 by Claude Code

/** The page itself and not a part of it: the windows of dialogs.ts and the toast are seen as well. */
const page = document.documentElement;
/** Not in the types of TypeScript: not every browser has it. */
type Turning = ScreenOrientation & { lock?: (way: "landscape") => Promise<void> };

/** On an iPhone, in the browser, at an address that can go on the home screen: not in somebody else's page, nor a file. */
export const homeScreenHelps = (): boolean =>
  /iPhone|iPod/.test(navigator.userAgent) && !document.fullscreenEnabled && window.top === window && location.protocol === "https:" &&
  !matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches && !(navigator as { standalone?: boolean }).standalone;

/** Hides the button where the screen is not to be had. `sideways`: asked when the screen is taken; a telephone or tablet then stays on its side, where the system lets a page ask for that. */
export function createFullScreen(button: HTMLElement, sideways: () => boolean = () => false, signal?: AbortSignal): { leave: () => void } {
  button.hidden = !document.fullscreenEnabled;
  const leave = (): void => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); };
  const enter = async (): Promise<void> => {
    try { await page.requestFullscreen({ navigationUI: "hide" }); }
    catch (e) { console.info("full screen", e); return; } // the page stays as it is, and is seen to
    if (sideways()) await (screen.orientation as Turning | undefined)?.lock?.("landscape").catch(() => {}); // on a computer there is nothing to turn
  };
  button.addEventListener("click", () => {
    button.blur(); // the space bar is the game's
    if (document.fullscreenElement) leave(); else void enter();
  });
  const show = (): void => button.setAttribute("aria-pressed", String(document.fullscreenElement !== null));
  document.addEventListener("fullscreenchange", show, { signal }); // the system has ways out of its own
  show();
  return { leave };
}
