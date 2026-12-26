import type { SourceKind } from "./source-field.ts";
export declare function editSource(kind: SourceKind, source: string): Promise<string | null>;
