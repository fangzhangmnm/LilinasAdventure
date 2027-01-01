// How this device likes to see things: one record, not part of a project. The windows that set it = view-window.ts, one for the scripts and one for the
// stage, and settings-sheet.ts for the whole app; what draws by it = editor.ts for the scripts, app.ts and styles.css for the stage.
// Something new to choose about the looks goes in here and gets a row in one of those, not a button of its own.
// created 2026-12-26 by Claude Code
export type Language = "zh" | "en";
/** Where the palette is scrolled to: the key of a stand (shelves.ts), which may be gone by now, and how far under its beginning, in the palette's own units. */
export interface PalettePlace { stand: string; down: number }
export interface View {
  /** Of everything the app says, the blocks as well. Nothing in a project changes with it. Holds from the next loading of the page on. */
  language: Language;
  /** Loops and ifs closed with a bar, as in Scratch, or only their inside moved in, as in Python. */
  blocks: "scratch" | "python";
  /** How far that inside is moved in without the bar, in characters. */
  indent: number;
  /** The picture of its vendor in front of a block: `engine` in origins.ts. */
  vendors: "hidden" | "shown";
  /** The blocks of the sciences and what is in them, among the scripts and in the palette: as a textbook has them, or in words. */
  science: "textbook" | "words";
  /** On which side the stage is while the screen is wider than high; otherwise it is on top. */
  stage: "left" | "right";
  /** The readouts of variables on the stage: none at all, or those the project shows. The project itself is not changed. */
  variables: "hidden" | "shown";
  /** The same for the messages that were sent. */
  messages: "hidden" | "shown";
  /** How playing and putting things in place go together: StageMode in editor-state.ts. */
  mode: "apart" | "together";
  /** How wide the palette is, in CSS pixels; null: as usual. Set at its edge and not in the window. */
  palette: number | null;
  /** The same place whosever scripts are open. null: at the top. Set by scrolling it and not in the window. */
  shelf: PalettePlace | null;
  /** The suppliers whose stands are unfolded in the list beside the palette, by their keys. Set there and not in the window. */
  unfolded: readonly string[];
  /** How much of the page the stage and the cards have beside the scripts, 0 to 1: of its width, and of its height on an upright screen. null: as usual. Set at
      the edge between them (split.ts) and not in the window. */
  beside: number | null;
  above: number | null;
}
export const INDENTS: readonly number[] = [1, 1.5, 2];
export const USUAL_VIEW: Readonly<Omit<View, "language">> = { blocks: "python", indent: 1, vendors: "shown", science: "textbook", stage: "left", variables: "hidden", messages: "hidden", mode: "apart", palette: null, shelf: null, unfolded: [], beside: null, above: null };

/** Until somebody chooses: that of the browser. Without a page (the tests) it is Chinese. */
export const usualLanguage = (): Language => (typeof document === "undefined" || navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en");

function placeIn(said: unknown): PalettePlace | null {
  const p = said as Partial<Record<keyof PalettePlace, unknown>> | null | undefined;
  return typeof p?.stand === "string" && typeof p.down === "number" && p.down >= 0 ? { stand: p.stand, down: p.down } : null;
}
/** What is not there, or is none of the choices, is as usual. */
export function parseView(text: string | null): View {
  type Said = Partial<Record<keyof View, unknown>> | null;
  const v = ((): Said => { try { return JSON.parse(text ?? "null") as Said; } catch { return null; } })();
  const share = (n: unknown): number | null => (typeof n === "number" && n > 0 && n < 1 ? n : null);
  return {
    language: v?.language === "zh" || v?.language === "en" ? v.language : usualLanguage(),
    blocks: v?.blocks === "scratch" || v?.blocks === "python" ? v.blocks : USUAL_VIEW.blocks,
    indent: INDENTS.find((n) => n === v?.indent) ?? USUAL_VIEW.indent,
    vendors: v?.vendors === "hidden" || v?.vendors === "shown" ? v.vendors : USUAL_VIEW.vendors,
    science: v?.science === "textbook" || v?.science === "words" ? v.science : USUAL_VIEW.science,
    stage: v?.stage === "left" || v?.stage === "right" ? v.stage : USUAL_VIEW.stage,
    variables: v?.variables === "hidden" || v?.variables === "shown" ? v.variables : USUAL_VIEW.variables,
    messages: v?.messages === "hidden" || v?.messages === "shown" ? v.messages : USUAL_VIEW.messages,
    mode: v?.mode === "apart" || v?.mode === "together" ? v.mode : USUAL_VIEW.mode,
    palette: typeof v?.palette === "number" && v.palette > 0 ? v.palette : USUAL_VIEW.palette,
    shelf: placeIn(v?.shelf),
    unfolded: Array.isArray(v?.unfolded) ? v.unfolded.filter((k): k is string => typeof k === "string") : USUAL_VIEW.unfolded,
    beside: share(v?.beside),
    above: share(v?.above),
  };
}
