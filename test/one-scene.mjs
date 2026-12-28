// Sprites of a test in one scene, "S", with the app, "Q", around it: what every project has. created 2026-12-27 by Claude Code
const holder = (id, kind, like) => ({ ...like, id, name: id, kind, parentId: null, onStage: true, soundIds: [], x: 0, y: 0, visible: false, scripts: { languageVersion: 0, blocks: [] } });
/** `sprites` and `openingSceneId` of a project. The scene and the app wear what the first sprite wears, and are not visible. */
export const oneScene = (...sprites) => ({
  openingSceneId: "S",
  sprites: [...sprites.map((s) => ({ kind: "sprite", parentId: "S", onStage: true, ...s })), { ...holder("S", "scene", sprites[0]), camera: { x: 0, y: 0 } }, holder("Q", "app", sprites[0])],
});
