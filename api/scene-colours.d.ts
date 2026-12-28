export declare const SCENE_COLOURS: readonly ["#2fa58f", "#e8657f", "#8f6fe0", "#58a84a", "#e07f26", "#3f97c9", "#c65fb5", "#7b8694"];
/** Of a scene that has none written down: it was saved before there were any. */
export declare const PLAIN: "#2fa58f";
/** For one more scene: the first that is worn least. */
export declare function nextColour(worn: readonly string[]): string;
