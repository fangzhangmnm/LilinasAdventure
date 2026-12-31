/** What it is, how it is written and in what unit. In the order of the menu. */
export declare const PHYSICAL: {
    readonly light_speed: readonly [299792458, "c", "m/s"];
    readonly vacuum_permittivity: readonly [8.8541878188e-12, "ε₀", "F/m"];
    readonly vacuum_permeability: readonly [0.00000125663706127, "μ₀", "N/A²"];
    readonly vacuum_impedance: readonly [376.730313412, "Z₀", "Ω"];
    readonly gravitational: readonly [6.6743e-11, "G", "m³/(kg·s²)"];
    readonly standard_gravity: readonly [9.80665, "g", "m/s²"];
    readonly standard_atmosphere: readonly [101325, "atm", "Pa"];
    readonly planck: readonly [6.62607015e-34, "h", "J·s"];
    readonly reduced_planck: readonly [number, "ħ", "J·s"];
    readonly elementary_charge: readonly [1.602176634e-19, "e", "C"];
    readonly fine_structure: readonly [0.0072973525643, "α", ""];
    readonly rydberg: readonly [10973731.568157, "R∞", "1/m"];
    readonly flux_quantum: readonly [number, "Φ₀", "Wb"];
    readonly conductance_quantum: readonly [number, "G₀", "S"];
    readonly avogadro: readonly [6.02214076e+23, "Nᴀ", "1/mol"];
    readonly boltzmann: readonly [1.380649e-23, "k", "J/K"];
    readonly gas: readonly [number, "R", "J/(mol·K)"];
    readonly faraday: readonly [number, "F", "C/mol"];
    readonly molar_volume: readonly [number, "Vm", "m³/mol"];
    readonly celsius_zero: readonly [273.15, "t", "K"];
    readonly stefan_boltzmann: readonly [number, "σ", "W/(m²·K⁴)"];
    readonly first_radiation: readonly [number, "c₁", "W·m²"];
    readonly second_radiation: readonly [number, "c₂", "m·K"];
    readonly electron_mass: readonly [9.1093837139e-31, "mₑ", "kg"];
    readonly proton_mass: readonly [1.67262192595e-27, "mₚ", "kg"];
    readonly neutron_mass: readonly [1.67492750056e-27, "mₙ", "kg"];
    readonly muon_mass: readonly [1.883531627e-28, "mμ", "kg"];
    readonly atomic_mass: readonly [1.66053906892e-27, "u", "kg"];
    readonly bohr_radius: readonly [5.29177210544e-11, "a₀", "m"];
    readonly electron_radius: readonly [2.8179403205e-15, "rₑ", "m"];
    readonly electron_compton: readonly [2.42631023538e-12, "λc", "m"];
    readonly proton_compton: readonly [1.3214098536e-15, "λcₚ", "m"];
    readonly neutron_compton: readonly [1.31959090382e-15, "λcₙ", "m"];
    readonly bohr_magneton: readonly [9.2740100657e-24, "μʙ", "J/T"];
    readonly nuclear_magneton: readonly [5.0507837393e-27, "μɴ", "J/T"];
    readonly electron_moment: readonly [-9.2847646917e-24, "μₑ", "J/T"];
    readonly proton_moment: readonly [1.41060679545e-26, "μₚ", "J/T"];
    readonly neutron_moment: readonly [-9.6623653e-27, "μₙ", "J/T"];
    readonly muon_moment: readonly [-4.4904483e-26, "μμ", "J/T"];
    readonly proton_gyromagnetic: readonly [267522187.08, "γₚ", "1/(s·T)"];
};
export type PhysicalName = keyof typeof PHYSICAL;
/** How many of the second one of the first is. By their definitions, but for mmHg and the calorie at 15 °C, which are agreed upon (NIST SP 811). */
declare const PAIRS: readonly [readonly ["in", "cm", 2.54], readonly ["ft", "m", 0.3048], readonly ["yd", "m", 0.9144], readonly ["mile", "km", 1.609344], readonly ["nmi", "m", 1852], readonly ["pc", "km", 30856775814913.67], readonly ["acre", "m2", 4046.8564224], readonly ["gal_us", "l", 3.785411784], readonly ["gal_uk", "l", 4.54609], readonly ["oz", "g", 28.349523125], readonly ["lb", "kg", 0.45359237], readonly ["atm", "pa", 101325], readonly ["mmhg", "pa", 133.322387415], readonly ["kgf_cm2", "pa", 98066.5], readonly ["psi", "kpa", 6.894757293168361], readonly ["kgf_m", "j", 9.80665], readonly ["cal15", "j", 4.1858], readonly ["hp", "kw", 0.7456998715822702]];
export type UnitName = (typeof PAIRS)[number][0 | 1] | "km_h" | "m_s" | "f" | "c";
export interface Conversion {
    from: UnitName;
    to: UnitName;
    run: (x: number) => number; /** The same, written for definitions.ts. */
    is: string;
}
/** By "from-to". */
export declare const CONVERSIONS: Readonly<Record<string, Conversion>>;
export {};
