// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
// Read the same shelf definitions as the site. strings.ts chooses once per process.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
if (process.argv[2]) {
  globalThis.name = process.argv[2];
  const { SUPPLIERS } = await import("../src/shelves.ts");
  process.stdout.write(JSON.stringify(SUPPLIERS.filter(s => !s.ours)));
} else {
  const { packScript } = await import("../src/block-packs.ts");
  const read = lang => JSON.parse(execFileSync(process.execPath, [process.argv[1], lang], { encoding: "utf8" }));
  writeFileSync("dist/block-packs.js", packScript({ zh: read("zh"), en: read("en") }));
}
