// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// Reverse mode on a scalar expression. Each edge is visited once in each direction.
// Only a weight socket opts a variable in. Ordinary reads are snapshots, even of the same variable.
import { calcOf, fnOf, inputsOf, runOf, sigmoid } from "./calc.ts";
import * as M from "./exact-math/exact.ts";
import { NORMAL } from "./numeric.ts";

interface Expression { type: string; inputs: Record<string, string>; fields: Record<string, unknown> }
interface Term { value: number; back?: (scale: number) => void }
const arithmetic = new Map<string, (a: number, b: number) => number>([
  ["op_add", (a, b) => a + b], ["op_subtract", (a, b) => a - b],
  ["op_multiply", (a, b) => a * b], ["op_divide", (a, b) => a / b],
]);

function slopes(op: string, x: number, b: number, y: number): number[] | undefined {
  switch (op) {
    case "op_add": return [1, 1];
    case "op_subtract": return [1, -1];
    case "op_multiply": return [b, x];
    case "op_divide": return [1 / b, -y / b];
    case "op_negate": return [-1];
    case "op_abs": return [Math.sign(x)];
    case "op_sqrt": return [0.5 / y];
    case "op_power": case "op_powereach": return [b === 0 ? 0 : b * M.pow(x, b - 1), x === 0 && b > 0 ? 0 : y * M.log(x)];
    case "op_squareloss": return [2 * (x - b), 2 * (b - x)];
    case "op_binaryloss": return [x > 0 ? (1 - b) - sigmoid(-x) : sigmoid(x) - b, -x];
    case "exp": return [y];
    case "ln": return [1 / x];
    case "sin": return [M.cos(x)];
    case "cos": return [-M.sin(x)];
    case "tanh": return [1 - y * y];
    case "relu": return [x > 0 ? 1 : b, Math.min(x, 0)];
    case "sigmoid": { const d = y * sigmoid(-b * x); return [b * d, x * d]; }
    case "softplus": { const d = sigmoid(b * x); return [d, (x * d - y) / b]; }
    case "silu": { const d = sigmoid(b * x), g = y * sigmoid(-b * x); return [d + b * g, x * g]; }
    case "gelu": return [NORMAL.P(x) + x * M.exp(-x * x / 2) / Math.sqrt(2 * Math.PI)];
    case "gelu_tanh": {
      const k = Math.sqrt(2 / Math.PI), t = M.tanh(k * (x + 0.044715 * x * x * x));
      return [(1 + t + x * (1 - t * t) * k * (1 + 3 * 0.044715 * x * x)) / 2];
    }
  }
}

/** The caller binds a weight to its actual location. Node ids describe the expression only. */
export function gradients<Key>(nodes: Pick<ReadonlyMap<string, Expression>, "get">, root: string | undefined, read: (id: string) => number,
  weight: (id: string) => { key: Key; value: number } | undefined): { loss: number; by: Map<Key, number> } | undefined {
  const result = new Map<Key, number>();
  function visit(id?: string): Term | undefined {
    if (!id) return;
    const n = nodes.get(id);
    if (!n) return;
    if (n.type === "op_weight") {
      const bound = n.inputs.CELL && weight(n.inputs.CELL);
      if (!bound) return;
      const { key, value } = bound;
      return { value, back: scale => result.set(key, (result.get(key) ?? 0) + scale) };
    }
    if (["la_number", "data_get", "data_constant", "argument_reporter_string_number", "op_index", "op_constant"].includes(n.type))
      return { value: read(id) };
    const calc = calcOf(n.type), fn = fnOf(n.type, n.fields);
    const run = calc ? runOf(calc, fn) : arithmetic.get(n.type);
    if (!run) return;
    const args: Term[] = [];
    for (const name of calc ? inputsOf(calc, fn) : ["A", "B"]) {
      const term = visit(n.inputs[name]);
      if (!term || !Number.isFinite(term.value)) return;
      args.push(term);
    }
    const values = args.map(a => a.value), y = (run as (...x: number[]) => number | string)(...values);
    if (typeof y !== "number") return;
    if (!args.some(a => a.back)) return { value: y };
    const d = slopes(n.type === "op_curve" || n.type === "op_fn1" ? String(fn) : n.type, values[0]!, values[1]!, y);
    if (!d) return;
    return { value: y, back: scale => args.forEach((a, i) => a.back?.(scale * d[i]!)) };
  }
  const loss = visit(root);
  if (!loss?.back || !Number.isFinite(loss.value)) return;
  loss.back(1);
  if ([...result.values()].every(Number.isFinite)) return { loss: loss.value, by: result };
}
