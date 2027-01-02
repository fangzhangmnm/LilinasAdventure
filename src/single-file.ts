// A page that needs nothing next to it: its own files, packed, and a few lines that put them up when it is opened. Both ends of that
// are here and nowhere else: singleFile() writes such a page, unpacked() is how the program inside one gets at its files.
// What the files are, it does not know. created 2026-12-30 by Claude Code

/** Path -> what is in it, with its type. */
export type Files = ReadonlyMap<string, Blob>;

interface InlineData { id: string; json: string; options?: string; name?: string }

export interface Page {
  title: string;
  /** Who wrote this and what it is, for someone who opens the file in a text editor. */
  about: string;
  files: Files;
  /** The path of the HTML the browser is to show. */
  entry: string;
  /** Where it may go, as the rules of a page have it; nowhere without this. */
  net?: string;
  /** Goes in as it is, not packed: a person without the program can take it out. */
  data?: InlineData;
  more?: readonly InlineData[];
  /** Only unpack these files at first. The next page needs all of them. */
  later?: { entry: string; first: readonly string[] };
}

export interface Unpacked {
  files: Files;
  next?: () => Promise<void>;
  /** An address the browser takes; undefined when there is no such file. */
  url: (path: string) => string | undefined;
}

const NAME = "singleFile"; // on globalThis, from boot() to unpacked()

const HOW = `How to take this apart without a browser: every file of the program is in a <script data-file="path"> further down, as base64 of gzip.
Copy what is between the tags, then: base64 -d < copied | gunzip`;

/** Nothing in the page may go to the network, but where `net` says. */
const rules = (net?: string): string => `default-src 'none';${net ? ` connect-src ${net};` : ""} script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; manifest-src data:; worker-src blob:; base-uri 'none'; form-action 'none'`;

const escaped = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const inComment = (s: string): string => s.replace(/-(?=-)/g, "- "); // two of them could end the comment

function base64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
// The game title can change with each keystroke. Reuse the compressed bytes of the immutable files.
const compressed = new WeakMap<Blob, Promise<string>>();
function packed(file: Blob): Promise<string> {
  const known = compressed.get(file);
  if (known) return known;
  const result = new Response(file.stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer().then((bytes) => base64(new Uint8Array(bytes)));
  compressed.set(file, result);
  return result;
}

export async function singleFile({ title, about, files, entry, data, more = [], net, later }: Page): Promise<string> {
  if (!files.has(entry)) throw new Error(`no ${entry} among the files`);
  if (later && (!files.has(later.entry) || !later.first.includes(entry))) throw new Error("Missing page");
  const tags = await Promise.all([...files].map(async ([path, file]) => `<script type="text/plain" data-file="${escaped(path)}" data-type="${escaped(file.type)}">${await packed(file)}</script>`));
  return `<!doctype html>
<!--
${inComment(about)}

${inComment(HOW)}${data ? `\n${inComment(`The data is in the script tag with the id ${data.id}, as plain JSON.`)}` : ""}
-->
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${rules(net)}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<title>${escaped(title)}</title>
</head>
<body>
${(data ? [data, ...more] : []).map(d => `<script type="application/json" id="${escaped(d.id)}"${d.options ? ` data-options="${escaped(d.options)}"` : ""}${d.name ? ` data-game="${escaped(d.name).replace(/>/g, "&gt;")}"` : ""}>${d.json.replace(/</g, "\\u003c")}</script>\n`).join("")}${tags.join("\n")}
<script>(${boot})(${[entry, NAME, later ?? null].map((s) => JSON.stringify(s).replace(/</g, "\\u003c")).join(", ")});</script>
</body>
</html>
`;
}

/** The files of the page this runs in; null when it is not such a page. */
export const unpacked = (): Unpacked | null => (globalThis as unknown as Record<string, Unpacked | undefined>)[NAME] ?? null;

/** Written into the page as text: it cannot use anything outside itself. */
async function boot(entry: string, name: string, later: Page["later"] | null): Promise<void> {
  const tags = [...document.querySelectorAll<HTMLElement>("script[data-file]")];
  const files = new Map<string, Blob>();
  const found = new Map<string, { type: string; bytes: Uint8Array<ArrayBuffer>; text: string }>();
  const contents: Unpacked = { files, url: () => undefined };
  Object.defineProperty(globalThis, name, { value: contents });
  async function show(entry: string, first?: readonly string[]): Promise<void> {
    const key = (path: string, from = "/"): string => new URL(path, `http://file${from}`).pathname;
    for (const tag of tags) {
      if (files.has(tag.dataset.file!) || (first && !first.includes(tag.dataset.file!))) continue;
      const zipped = Uint8Array.from(atob(tag.textContent!), (c) => c.charCodeAt(0)), type = tag.dataset.type!, path = tag.dataset.file!;
      const bytes = new Uint8Array(await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
      files.set(path, new Blob([bytes], { type }));
      found.set(key(path), { type, bytes, text: new TextDecoder().decode(bytes) });
    }
    const url = (path: string, from?: string): string | undefined => {
      const file = /^(?:[a-z]+:|#|$)/i.test(path) ? undefined : found.get(key(path, from));
      if (!file) return undefined;
      let s = "";
      for (const b of file.bytes) s += String.fromCharCode(b);
      return `data:${file.type.replace(/\s/g, "")};base64,${btoa(s)}`;
    };
    contents.url = url;
    if (!first) tags.length = 0;

    const page = new DOMParser().parseFromString(found.get(key(entry))!.text, "text/html");
    page.title = document.title; // the name it was given
    for (const rules of page.querySelectorAll('meta[http-equiv="Content-Security-Policy"]')) rules.remove(); // those are for files next to the page; this page has its own
    for (const link of page.querySelectorAll('link[rel="stylesheet"]')) {
      const from = key(link.getAttribute("href")!, key(entry)), style = document.createElement("style");
      style.textContent = found.get(from)!.text.replace(/url\((["']?)([^"'()]+)\1\)/g, (all, _quote, path: string) => { const to = url(path, from); return to ? `url("${to}")` : all; });
      link.replaceWith(style);
    }
    const scripts = [...page.querySelectorAll("script")].map((old) => { // one that a parser of text has seen never runs: a new one is made of it
      const script = document.createElement("script"), src = old.getAttribute("src");
      if (old.type) script.type = old.type;
      script.textContent = src === null ? old.textContent : found.get(key(src, key(entry)))!.text;
      return { old, script };
    });
    for (const attribute of ["src", "href"]) for (const e of page.querySelectorAll(`:not(script)[${attribute}]`)) {
      const to = url(e.getAttribute(attribute)!, key(entry));
      if (to) e.setAttribute(attribute, to);
    }
    page.body.prepend(...document.querySelectorAll('script[type="application/json"]')); // the data, for whoever reads it by its id
    document.replaceChild(document.adoptNode(page.documentElement), document.documentElement);
    for (const { old, script } of scripts) old.replaceWith(script);
  }
  try {
    if (later) contents.next = async () => {
      delete contents.next;
      await show(later.entry);
    };
    await show(entry, later?.first);
  } catch (e) {
    document.body.textContent = `打不开 / This does not open: ${(e as Error).message}`;
  }
}
