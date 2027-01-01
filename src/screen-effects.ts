// What the camera does to the whole picture, after everything in it is drawn: full-screen post-processing. The same colours and shapes as of one sprite (looks.ts), worked out
// by the graphics card, since it is all the pixels of the screen in every frame. Without one it is looks.ts itself that does it, slower. created 2026-12-31 by Claude Code
import { type Pen, type Sheet, newSheet } from "./canvas.ts";
import { type Look, coloursOf, recolour, reshape } from "./looks.ts";

const CORNERS = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;
/** Places are in pixels, y down. The order is that of looks.ts, read backwards: where a pixel comes from. */
const PICTURE = `#version 300 es
precision highp float;
uniform sampler2D pic;
uniform vec2 size;
uniform float turned, power, side, times, bright, strong, white;
uniform mat3 hue;
out vec4 result;
vec4 tap(vec2 p, float lod) {
  if (turned != 0. || power != 1.) {
    vec2 u = p / size * 2. - 1.;
    float far = length(u), m = max(0., 1. - far), a = turned * m * m, c = cos(a), s = sin(a);
    p = (vec2(u.x * c + u.y * s, u.y * c - u.x * s) * (far > 0. && far < 1. ? pow(far, power - 1.) : 1.) + 1.) * .5 * size;
    if (any(lessThan(p, vec2(0.))) || any(greaterThanEqual(p, size))) return vec4(0.);
  }
  return textureLod(pic, p / size, lod);
}
const int N = 4;
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec4 c = vec4(0.);
  if (side <= 1. && times <= 1.) c = tap(p, 0.);
  else {
    vec2 start = p - .5, span = vec2(1.);
    if (times > 1.) { start = mod(floor(p) * times, size); span = min(vec2(times), size - start); }
    for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) {
      vec2 t = (vec2(i, j) + .5) / float(N), q = start + t * span, wide = span;
      if (side > 1.) {
        vec2 from = size / 2. + (floor((q - size / 2.) / side + .5) - .5) * side, to = min(size, from + side);
        from = max(vec2(0.), from); wide = to - from; q = from + t * wide;
      }
      c += tap(q, max(0., log2(max(wide.x, wide.y) / float(N)))) / float(N * N);
    }
  }
  if (c.a > 0.) {
    vec3 x = c.rgb / c.a * bright;
    x = clamp(hue * mix(vec3(dot(x, vec3(.2126, .7152, .0722))), x, strong), 0., 1.);
    c.rgb = mix(x, vec3(1.), white) * c.a;
  }
  result = c;
}`;

/** `ready`: the card takes a while to take the program in, and nobody waits for that in the middle of a game; null: it did not take it. */
interface Card { sheet: Sheet; ready: () => boolean | null; draw: (pic: Sheet, look: Look, unit: number) => void; lost: () => boolean }
/** Null: there is none, or only one that the processor plays, which is slower than looks.ts. */
function newCard(): Card | null {
  const { sheet } = bare(), gl = (sheet as OffscreenCanvas).getContext("webgl2", { antialias: false, depth: false, failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null;
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, PICTURE]] as const) {
    const part = gl.createShader(kind)!;
    gl.shaderSource(part, text); gl.compileShader(part); gl.attachShader(program, part);
  }
  gl.linkProgram(program);
  const aside = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  let places: Record<string, WebGLUniformLocation | null> | null = null;
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const way of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, way, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return {
    sheet,
    ready() {
      if (places) return true;
      if (aside && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { if (gl.isContextLost()) return false; console.error("screen effects:", gl.getProgramInfoLog(program)); return null; }
      gl.useProgram(program);
      places = Object.fromEntries(["size", "turned", "power", "side", "times", "bright", "strong", "white", "hue"].map((n) => [n, gl.getUniformLocation(program, n)]));
      return true;
    },
    lost: () => gl.isContextLost(),
    draw(pic, look, unit) {
      const { width, height } = pic, { side, times } = gridOf(look, unit), { b, k, white, m } = coloursOf(look), blocks = side > 1 || times > 1;
      if (sheet.width !== width) sheet.width = width;
      if (sheet.height !== height) sheet.height = height;
      gl.viewport(0, 0, width, height);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, blocks ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
      if (blocks) gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform2f(places!.size!, width, height);
      const numbers = { turned: (look.whirl * Math.PI) / 180, power: 1 + look.fisheye / 100, side, times: Math.min(times, Math.max(width, height)), bright: b, strong: k, white };
      for (const [name, v] of Object.entries(numbers)) gl.uniform1f(places![name]!, v);
      gl.uniformMatrix3fv(places!.hue!, true, m); // it is written by rows
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
/** A canvas has one kind of context for good, so not one that has a pen already. */
const bare = (): { sheet: Sheet } => ({ sheet: typeof document === "undefined" ? new OffscreenCanvas(1, 1) : document.createElement("canvas") });
/** How wide the squares are, in pixels, and how many copies there are each way. */
const gridOf = (look: Look, unit: number): { side: number; times: number } => ({ side: (look.pixelate / 10) * unit, times: Math.round((look.mosaic + 10) / 10) });

/** Whether there is anything to do to the picture. */
export const isPlain = (look: Look): boolean => Object.values(look).every((v) => !v);

export interface ScreenEffects {
  /** A canvas as large as that, empty, to draw the picture on. There is one of each size that was used last. */
  layer: (width: number, height: number) => { sheet: Sheet; pen: Pen };
  /** What is on it with this look, all but how see-through and how stretched it is. Good until the next one. `unit`: pixels for one unit of the stage. */
  apply: (layer: { sheet: Sheet; pen: Pen }, look: Look, unit: number) => Sheet;
}
/** The card is only asked for when it is needed. `card`: false does without it. */
export function createScreenEffects(card = true): ScreenEffects {
  let it: Card | null | undefined = card ? undefined : null;
  const layers: { sheet: Sheet; pen: Pen }[] = [];
  return {
    layer(width, height) {
      let i = layers.findIndex(({ sheet }) => sheet.width === width && sheet.height === height);
      if (i < 0) { i = 0; layers.unshift(newSheet(width, height)); layers.length = Math.min(layers.length, 3); } // the stage, and the two of a film
      const { pen } = layers[i]!;
      pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, width, height);
      return layers[i]!;
    },
    apply(layer, look, unit) {
      const { brightness, saturation, hue, pixelate, mosaic, whirl, fisheye } = look, { sheet, pen } = layer;
      if (!(brightness || saturation || hue || pixelate || mosaic || whirl || fisheye)) return sheet;
      if (it?.lost()) it = undefined;
      if (it === undefined) it = newCard();
      const ready = it?.ready();
      if (ready === null) it = null;
      if (it && ready) { it.draw(sheet, look, unit); return it.sheet; }
      const d = pen.getImageData(0, 0, sheet.width, sheet.height);
      recolour(d.data, look);
      d.data.set(reshape(d.data, sheet.width, sheet.height, look, unit));
      pen.putImageData(d, 0, 0);
      return sheet;
    },
  };
}
