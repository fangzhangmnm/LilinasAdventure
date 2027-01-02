// The files this app is made of, besides the editor itself (index.html names that one). The only list: service-worker.js keeps these for
// when there is no network, and src/own-files.ts puts them into the editor that is saved as one file.
// A plain script, not a module: a service worker takes nothing else everywhere. created 2026-12-30 by Claude Code
globalThis.LILINA_FILES = [
  "./index.html",
  "./player.html",
  "./dist/player.mjs",
  "./dist/block-packs.js",
  "./manifest.webmanifest",
  "./manifest.en.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./styles.css",
  "./boot-guard.js",
  "./assets/flag.svg",
  "./assets/director.png",
  "./assets/stop.svg",
  "./vendor/blockly-media/sprites.svg",
  "./vendor/blockly-media/handdelete.cur",
  "./LICENSE",
  "./vendor/blockly-media/LICENSE",
  "./vendor/gifenc/LICENSE.md",
  "./vendor/pinyin-data/LICENSE",
];
