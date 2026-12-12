import { describe, expect, it } from "vitest";
import {
  buildWorking,
  computeResults,
  formatProbability,
  formatRatio,
  formatSci,
} from "./numerical-mode.js";

// Reference values: CODATA constants with 60-digit arithmetic, using the
// textbook form T = 1 / (1 + U₀² sinh²(βL) / 4E(U₀ − E)). See docs/AUDIT_REPORT.md.
const calc = (p, E, Eu, U, Uu, L, Lu) =>
  computeResults({
    particleType: p,
    energyValue: String(E),
    energyUnit: Eu,
    barrierHeightValue: String(U),
    barrierHeightUnit: Uu,
    barrierWidthValue: String(L),
    barrierWidthUnit: Lu,
  });
const relErr = (a, b) => Math.abs(a - b) / Math.abs(b);

describe("transmission matches the high-precision reference", () => {
  it.each([
    ["STM preset", ["electron", 1, "eV", 4, "eV", 0.8, "nm"], 2.047019e-6],
    ["alpha preset", ["alpha", 3.5, "MeV", 18, "MeV", 2.5, "fm"], 6.038893e-4],
    ["README check", ["electron", 0.72, "eV", 1, "eV", 0.8, "nm"], 4.148512e-2],
    ["Serway 1 nm", ["electron", 30, "eV", 40, "eV", 1, "nm"], 2.542249e-14],
    ["Serway 0.1 nm", ["electron", 30, "eV", 40, "eV", 0.1, "nm"], 1.12878e-1],
    ["proton", ["proton", 1, "MeV", 2, "MeV", 10, "fm"], 4.836734e-2],
    ["neutron", ["neutron", 1, "eV", 10, "eV", 1, "pm"], 4.181299e-1],
    ["βL = 3", ["electron", 1, "eV", 2, "eV", 0.58557528, "nm"], 9.866035e-3],
    ["over barrier", ["electron", 2, "eV", 1, "eV", 1, "nm"], 0.9049219766],
    ["E = U₀", ["electron", 1, "eV", 1, "eV", 1, "nm"], 0.1322452092],
  ])("%s", (_, args, T) => {
    const r = calc(...args);
    expect(relErr(r.T, T)).toBeLessThan(1e-5);
    expect(r.T + r.R).toBeCloseTo(1, 12);
  });

  it("gives the same T in every unit combination", () => {
    const E = { eV: 3.5e6, keV: 3.5e3, MeV: 3.5, J: 3.5e6 * 1.602176634e-19 };
    const U = { eV: 18e6, keV: 18e3, MeV: 18, J: 18e6 * 1.602176634e-19 };
    const L = { fm: 2.5, pm: 2.5e-3, nm: 2.5e-6, Angstrom: 2.5e-5, m: 2.5e-15 };
    for (const [eu, e] of Object.entries(E))
      for (const [uu, u] of Object.entries(U))
        for (const [lu, l] of Object.entries(L))
          expect(
            relErr(calc("alpha", e, eu, u, uu, l, lu).T, 6.038893e-4),
          ).toBeLessThan(1e-5);
  });

  it("keeps T decreasing with width across βL = 3", () => {
    const T = (L) => calc("electron", 1, "eV", 2, "eV", L, "nm").T;
    expect(T(0.585556)).toBeGreaterThan(T(0.585595));
  });

  it("reports T below double range through log10 T", () => {
    const r = calc("electron", 1, "eV", 10, "eV", 30, "nm");
    expect(r.log10T).toBeCloseTo(-400.3350234, 6);
    expect(formatProbability(r.T, r.log10T)).toBe("4.624 × 10⁻⁴⁰¹");
  });
});

describe("display and payload", () => {
  it("never prints a mantissa of 10", () => {
    expect(formatSci(1 - 2.047e-6)).toBe("1.000 × 10⁰");
    expect(formatSci(9.99971e-7)).toBe("1.000 × 10⁻⁶");
  });

  it("keeps E/U₀ distinguishable from 0 and 1", () => {
    expect(formatRatio(0.999999)).toBe("1 − 1.000 × 10⁻⁶");
    expect(formatRatio(1e-6)).toBe("1.000 × 10⁻⁶");
    expect(formatRatio(0.25)).toBe("0.25");
  });
});

describe("step-by-step working", () => {
  const text = (rows) => rows.map(([label, copy]) => `${label}: ${copy}`);

  it("shows the tunneling steps with the displayed T", () => {
    const r = calc("electron", 30, "eV", 40, "eV", 1, "nm");
    const rows = text(buildWorking(r));
    expect(rows.find((x) => x.startsWith("5. Transmission"))).toContain(
      formatProbability(r.T, r.log10T),
    );
    expect(rows.some((x) => x.includes("β = √(2m(U₀ − E))"))).toBe(true);
    expect(rows.some((x) => x.includes("δ = 1 / β"))).toBe(true);
    expect(rows.at(-1)).toMatch(/1 in 3\.93\d × 10¹³/);
  });

  it("uses the over-barrier formula when E > U₀", () => {
    const rows = text(
      buildWorking(calc("electron", 5, "eV", 4, "eV", 0.5, "nm")),
    );
    expect(rows.some((x) => x.includes("k₂L"))).toBe(true);
    expect(rows.some((x) => x.includes("β ="))).toBe(false);
  });

  it("falls back to an order of magnitude when 1/T overflows", () => {
    const r = calc("electron", 1, "eV", 10, "eV", 50, "nm");
    expect(r.T).toBe(0);
    expect(buildWorking(r).at(-1)[1]).toMatch(/1 in 10[⁰¹²³⁴⁵⁶⁷⁸⁹]+ incident/);
  });
});

describe("regime warnings", () => {
  it("uses the relativistic de Broglie wavelength and warns", () => {
    const r = calc("electron", 0.5, "MeV", 1, "MeV", 100, "fm");
    expect(relErr(r.lambda, 1.42126254e-12)).toBeLessThan(1e-6);
    expect(r.messages.join(" ")).toMatch(/Relativistic regime/);
  });

  it("flags the Klein-paradox regime", () => {
    const r = calc("electron", 1, "eV", 4, "MeV", 1, "pm");
    expect(r.messages.join(" ")).toMatch(/Klein-paradox/);
  });

  it("explains an E/U₀ underflow correctly", () => {
    const r = calc("electron", "1e-300", "J", "1e10", "J", 1, "nm");
    expect(r.ok).toBe(false);
    expect(r.messages[0]).toMatch(/E\/U₀ is too small/);
  });

  it("warns that over-barrier T is meaningless for very wide barriers", () => {
    const wide = calc("proton", 5, "MeV", 4, "MeV", 1, "m").messages.join(" ");
    expect(wide).toMatch(/Very wide barrier/);
    expect(wide).toContain("T̄ = 1/√(1 + U₀²/(4E(E − U₀))) = 0.7454");
    const thin = calc("electron", 5, "eV", 4, "eV", 1, "nm").messages.join(" ");
    expect(thin).not.toMatch(/Very wide barrier/);
  });

  it("warns when E is within 1e-12 of U₀", () => {
    const near = (E) => calc("electron", E, "eV", 4, "eV", 0.5, "nm").messages;
    expect(near("3.9999999999999").join(" ")).toMatch(/1 part in 10¹²/);
    expect(near("3.99").join(" ")).not.toMatch(/1 part in 10¹²/);
  });
});

describe("input parsing (page audit NP-02, NP-13)", () => {
  const msg = (E) => calc("electron", E, "eV", 4, "eV", 1, "nm").messages;

  it.each([
    ["", /^Enter the particle energy E\.$/],
    ["5,5", /without commas/],
    ["1,000", /without commas/],
    ["0x10", /plain number/],
    ["Infinity", /plain number/],
    ["abc", /plain number/],
    ["-5", /must be positive/],
    ["0", /greater than 0/],
    ["1e400", /too large/],
    ["1e-400", /too small/],
  ])("rejects %j with one clear message", (E, re) => {
    expect(msg(E)).toHaveLength(1);
    expect(msg(E)[0]).toMatch(re);
  });

  it.each([" 2 ", "+3", ".5", "5.", "1E-3", "2e+1"])("accepts %j", (E) => {
    expect(calc("electron", E, "eV", 40, "eV", 1, "nm").ok).toBe(true);
  });

  it("rejects energies below the smallest normal double", () => {
    expect(msg("1e-290")[0]).toMatch(/below 2\.2 × 10⁻³⁰⁸ J/);
  });
});

describe("display fixes (page audit)", () => {
  it("does not show E/U₀ as 1 just above the barrier", () => {
    expect(formatRatio(1.000025)).toBe("1 + 2.500 × 10⁻⁵");
    expect(formatRatio(1)).toBe("1");
  });

  it("shows only the order of magnitude for astronomically small T", () => {
    expect(formatProbability(0, -809547907.2)).toBe("≈ 10⁻⁸⁰⁹⁵⁴⁷⁹⁰⁷");
    const r = calc("neutron", 4, "eV", 18, "MeV", 1, "m");
    const tRow = buildWorking(r).find(([l]) => l.includes("Transmission"))[1];
    expect(tRow).toMatch(/\] ≈ 10⁻/);
  });

  it("states |γ| and plain-digit odds in the working", () => {
    const rows = buildWorking(calc("electron", 1, "eV", 4, "eV", 0.338, "nm"));
    expect(rows.find(([l]) => l.includes("Gamma"))[1]).toMatch(
      /^\|γ\| = \|κ\/k − k\/κ\|/,
    );
    expect(rows.at(-1)[1]).toMatch(/about 1 in 135 incident/);
  });
});
