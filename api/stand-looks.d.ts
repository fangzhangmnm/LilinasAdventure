import { type Origin } from "./origins.ts";
import type { Stand, Supplier } from "./shelves.ts";
/** Of one stand, as the text of an <svg>. */
export declare const pictureOf: (stand: Stand, colour: string) => string;
/** Of a supplier whose stands are folded up. */
export declare const SUPPLIER_LOOKS: Partial<Record<Supplier["key"], {
    origin: Origin;
    picture: string;
}>>;
