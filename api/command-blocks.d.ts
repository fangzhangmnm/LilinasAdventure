import * as Blockly from "blockly/core";
import { type CommandOptions } from "./procedures.ts";
import { type SpriteState } from "./project.ts";
export declare const COMMAND_MISS = "COMMAND_MISS";
type Command = Blockly.BlockSvg & CommandOptions;
/** Called after laying out WHO and all the ARG_ sockets. The statement connection survives redraws. */
export declare function drawCondition(b: Command, cast: readonly SpriteState[], target?: string): void;
export declare const commandInput: (name: string) => boolean;
export {};
