// For tests that write blocks by hand: what is a keyword of the block (src/keywords.ts) is written there among its fields, by the word that is picked, and is a menu in its socket as the editor saves it. created 2027-01-01 by Claude Code
import { PICK, keyType, keywordOf } from "../src/keywords.ts";

export function keyed(b) {
  for (const [name, v] of Object.entries(b.fields ?? {})) {
    const k = keywordOf(b.type, name);
    if (!k) continue;
    delete b.fields[name];
    b.inputs[name] = { shadow: "picks" in k ? { type: keyType(name), id: `${b.id}.${name}`, fields: { [PICK]: v } } : { type: "la_number", id: `${b.id}.${name}`, fields: { NUM: v } } };
  }
  return b;
}
