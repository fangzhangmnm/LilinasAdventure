// Constants of physics and chemistry, and how to get from one unit to another: the 40 of each that a Casio fx-991ES PLUS has (ai-docs/talk/20261229-991.md).
// The keys are written in files. The names are in words/.
// The values: CODATA 2022, https://physics.nist.gov/cuu/Constants/ (2026-12-29). What follows from the exact ones is worked out here, not copied with its digits cut off.
// created 2026-12-29 by Claude Code

const c = 299792458, h = 6.62607015e-34, e = 1.602176634e-19, k = 1.380649e-23, NA = 6.02214076e23;
const hbar = h / (2 * Math.PI), R = NA * k;
/** What it is, how it is written and in what unit. In the order of the menu. */
export const PHYSICAL = {
  light_speed: [c, "c", "m/s"], vacuum_permittivity: [8.8541878188e-12, "ε₀", "F/m"], vacuum_permeability: [1.25663706127e-6, "μ₀", "N/A²"], vacuum_impedance: [376.730313412, "Z₀", "Ω"],
  gravitational: [6.6743e-11, "G", "m³/(kg·s²)"], standard_gravity: [9.80665, "g", "m/s²"], standard_atmosphere: [101325, "atm", "Pa"],
  planck: [h, "h", "J·s"], reduced_planck: [hbar, "ħ", "J·s"], elementary_charge: [e, "e", "C"], fine_structure: [7.2973525643e-3, "α", ""], rydberg: [10973731.568157, "R∞", "1/m"], flux_quantum: [h / (2 * e), "Φ₀", "Wb"], conductance_quantum: [(2 * e * e) / h, "G₀", "S"],
  avogadro: [NA, "Nᴀ", "1/mol"], boltzmann: [k, "k", "J/K"], gas: [R, "R", "J/(mol·K)"], faraday: [NA * e, "F", "C/mol"], molar_volume: [(R * 273.15) / 100000, "Vm", "m³/mol"], celsius_zero: [273.15, "t", "K"],
  stefan_boltzmann: [(Math.PI ** 2 / 60) * (k / hbar) ** 3 * (k / c / c), "σ", "W/(m²·K⁴)"], first_radiation: [2 * Math.PI * h * c * c, "c₁", "W·m²"], second_radiation: [(h * c) / k, "c₂", "m·K"],
  electron_mass: [9.1093837139e-31, "mₑ", "kg"], proton_mass: [1.67262192595e-27, "mₚ", "kg"], neutron_mass: [1.67492750056e-27, "mₙ", "kg"], muon_mass: [1.883531627e-28, "mμ", "kg"], atomic_mass: [1.66053906892e-27, "u", "kg"],
  bohr_radius: [5.29177210544e-11, "a₀", "m"], electron_radius: [2.8179403205e-15, "rₑ", "m"], electron_compton: [2.42631023538e-12, "λc", "m"], proton_compton: [1.3214098536e-15, "λcₚ", "m"], neutron_compton: [1.31959090382e-15, "λcₙ", "m"],
  bohr_magneton: [9.2740100657e-24, "μʙ", "J/T"], nuclear_magneton: [5.0507837393e-27, "μɴ", "J/T"], electron_moment: [-9.2847646917e-24, "μₑ", "J/T"], proton_moment: [1.41060679545e-26, "μₚ", "J/T"], neutron_moment: [-9.6623653e-27, "μₙ", "J/T"], muon_moment: [-4.4904483e-26, "μμ", "J/T"],
  proton_gyromagnetic: [2.6752218708e8, "γₚ", "1/(s·T)"],
} as const satisfies Record<string, readonly [number, string, string]>;
export type PhysicalName = keyof typeof PHYSICAL;
const LOW: Readonly<Record<string, string>> = { "₀": "0", "₁": "1", "₂": "2", "ₑ": "e", "ₚ": "p", "ₙ": "n", "ᴀ": "A", "ʙ": "B", "ɴ": "N" };
/** What it is called in a formula: its letter, and what stands lower after that. */
export function symbolOf(name: PhysicalName): { letter: string; low: string } {
  const [, symbol] = PHYSICAL[name], [letter, ...low] = symbol === "atm" ? [symbol] : [...symbol];
  return { letter: letter!, low: low.map((q) => LOW[q] ?? q).join("") };
}

/** How many of the second one of the first is. By their definitions, but for mmHg and the calorie at 15 °C, which are agreed upon (NIST SP 811). */
const PAIRS = [
  ["in", "cm", 2.54], ["ft", "m", 0.3048], ["yd", "m", 0.9144], ["mile", "km", 1.609344], ["nmi", "m", 1852], ["pc", "km", 3.0856775814913673e13], ["acre", "m2", 4046.8564224],
  ["gal_us", "l", 3.785411784], ["gal_uk", "l", 4.54609], ["oz", "g", 28.349523125], ["lb", "kg", 0.45359237],
  ["atm", "pa", 101325], ["mmhg", "pa", 133.322387415], ["kgf_cm2", "pa", 98066.5], ["psi", "kpa", 6.894757293168361], ["kgf_m", "j", 9.80665], ["cal15", "j", 4.1858], ["hp", "kw", 0.7456998715822702],
] as const;
export type UnitName = (typeof PAIRS)[number][0 | 1] | "km_h" | "m_s" | "f" | "c";
export interface Conversion { from: UnitName; to: UnitName; run: (x: number) => number; /** The same, written for definitions.ts. */ is: string }
const there = (from: UnitName, to: UnitName, run: (x: number) => number, is: string): [string, Conversion] => [`${from}-${to}`, { from, to, run, is }];
/** Its digits, never with an e: 3.0856775814913673e13. */
const plain = (n: number): string => n.toLocaleString("en", { useGrouping: false, maximumFractionDigits: 20 });
/** By "from-to". */
export const CONVERSIONS: Readonly<Record<string, Conversion>> = Object.fromEntries([
  ...PAIRS.flatMap(([a, b, n]) => [there(a, b, (x) => x * n, `x * ${plain(n)}`), there(b, a, (x) => x / n, `x / ${plain(n)}`)]),
  there("km_h", "m_s", (x) => x / 3.6, "x / 3.6"), there("m_s", "km_h", (x) => x * 3.6, "x * 3.6"),
  there("f", "c", (x) => ((x - 32) * 5) / 9, "(x - 32) * 5 / 9"), there("c", "f", (x) => (x * 9) / 5 + 32, "x * 9 / 5 + 32"),
]);
