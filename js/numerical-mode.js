// js/numerical-mode.js
// Standalone numerical calculator for quantum tunneling through a rectangular barrier.

const CONSTANTS = {
  HBAR: 1.054571817e-34, // J·s
  H: 6.62607015e-34, // J·s
  QE: 1.602176634e-19, // C (eV → J)
  C: 299792458, // m/s
  MASS: {
    electron: 9.1093837e-31,
    proton: 1.67262192369e-27,
    neutron: 1.67492749804e-27,
    alpha: 6.644657e-27, // ~ mass of He-4 nucleus (2p + 2n)
  },
};

const PRESETS = {
  "alpha-decay": {
    label: "Alpha decay (nuclear)",
    description:
      "Toy model: a 3.5 MeV alpha particle and a rectangular 18 MeV, 2.5 fm barrier. Real alpha decay tunnels through a much thicker Coulomb barrier, so its T is far smaller (typically 10⁻¹⁵ to 10⁻⁴⁰).",
    particleType: "alpha",
    energy: 3.5,
    energyUnit: "MeV",
    barrierHeight: 18,
    barrierHeightUnit: "MeV",
    barrierWidth: 2.5,
    barrierWidthUnit: "fm",
  },
  stm: {
    label: "STM-like tunneling",
    description:
      "Electron tunneling across a nanometre-scale vacuum gap, representative of an STM tip.",
    particleType: "electron",
    energy: 1.0,
    energyUnit: "eV",
    barrierHeight: 4.0,
    barrierHeightUnit: "eV",
    barrierWidth: 0.8,
    barrierWidthUnit: "nm",
  },
};

function loadComponents() {
  const headerEl = document.getElementById("header-container");
  const footerEl = document.getElementById("footer-container");
  if (!headerEl || !footerEl) return;

  fetch("components/header.html")
    .then((res) => (res.ok ? res.text() : ""))
    .then((html) => {
      if (html) headerEl.innerHTML = html;
    })
    .catch((err) => console.error("Failed to load header", err));

  fetch("components/footer.html")
    .then((res) => (res.ok ? res.text() : ""))
    .then((html) => {
      if (html) footerEl.innerHTML = html;
    })
    .catch((err) => console.error("Failed to load footer", err));
}

function energyToJoules(value, unit) {
  const x = Number(value);
  if (!Number.isFinite(x)) return NaN;
  switch (unit) {
    case "eV":
      return x * CONSTANTS.QE;
    case "keV":
      return x * 1e3 * CONSTANTS.QE;
    case "MeV":
      return x * 1e6 * CONSTANTS.QE;
    case "J":
      return x;
    default:
      return NaN;
  }
}

function lengthToMeters(value, unit) {
  const x = Number(value);
  if (!Number.isFinite(x)) return NaN;
  switch (unit) {
    case "fm":
      return x * 1e-15;
    case "pm":
      return x * 1e-12;
    case "nm":
      return x * 1e-9;
    case "Angstrom":
      return x * 1e-10;
    case "m":
      return x;
    default:
      return NaN;
  }
}

const SUPERSCRIPT = {
  "-": "⁻",
  0: "⁰",
  1: "¹",
  2: "²",
  3: "³",
  4: "⁴",
  5: "⁵",
  6: "⁶",
  7: "⁷",
  8: "⁸",
  9: "⁹",
};
const sup = (n) => String(n).replace(/./g, (ch) => SUPERSCRIPT[ch]);

function formatSci(value, { precision = 3 } = {}) {
  if (!Number.isFinite(value)) return "–";
  if (value === 0) return "0";
  // toExponential rounds before choosing the exponent, so 0.99999 → 1.000 × 10⁰, never 10 × 10⁻¹.
  const [mant, exp] = value.toExponential(precision).split("e");
  return `${mant} × 10${sup(Number(exp))}`;
}

// T can fall below the smallest double for wide barriers; format it from log₁₀T instead of showing 0.
function formatProbability(value, log10) {
  if (value > 1e-300 || !Number.isFinite(log10)) return formatSci(value);
  // Past |log₁₀T| ≈ 10⁶ the mantissa means nothing physically (and past ~10¹¹ a
  // double cannot even hold it), so show the order of magnitude only.
  if (log10 < -1e6) return `≈ 10${sup(Math.round(log10))}`;
  let exp = Math.floor(log10);
  let mant = (10 ** (log10 - exp)).toFixed(3);
  if (mant === "10.000") {
    mant = "1.000";
    exp += 1;
  }
  return `${mant} × 10${sup(exp)}`;
}

// Plain digits for everyday magnitudes, scientific notation otherwise.
function formatNumber(value) {
  const a = Math.abs(value);
  return a >= 1e-3 && a < 1e4
    ? String(Number(value.toPrecision(4)))
    : formatSci(value);
}

// E/U₀ within 5 × 10⁻⁵ of 1 would round to "1", which reads as E = U₀.
function formatRatio(r) {
  if (r === 1 || r.toPrecision(4) !== "1.000") return formatNumber(r);
  return r < 1 ? `1 − ${formatSci(1 - r)}` : `1 + ${formatSci(r - 1)}`;
}

// Strict parse: Number() accepts "0x10", "Infinity" and blank (as 0).
const PLAIN_NUMBER = /^\+?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
function readPositive(value, name) {
  const s = String(value ?? "").trim();
  if (!s) return { error: `Enter the ${name}.` };
  if (s.includes(","))
    return {
      error: `Write the ${name} without commas; use a point for decimals (e.g. 5.5).`,
    };
  if (s.startsWith("-")) return { error: `The ${name} must be positive.` };
  if (!PLAIN_NUMBER.test(s))
    return {
      error: `The ${name} must be a plain number, such as 5.5 or 1e-3.`,
    };
  const x = Number(s);
  if (x === Infinity) return { error: `The ${name} is too large to compute.` };
  if (x === 0)
    return {
      error: /[1-9]/.test(s.split(/e/i)[0])
        ? `The ${name} is too small to compute in double precision.`
        : `The ${name} must be greater than 0.`,
    };
  return { x };
}

const lengthLabel = (unit) => (unit === "Angstrom" ? "Å" : unit);

const RESULT_IDS = [
  "result-T",
  "result-R",
  "result-EU0",
  "result-beta",
  "result-gamma",
  "result-delta",
  "result-lambda",
];

function getFormSnapshot() {
  return {
    particleType: document.getElementById("particle-type")?.value || "",
    energyValue: document.getElementById("energy-value")?.value || "",
    energyUnit: document.getElementById("energy-unit")?.value || "",
    barrierHeightValue:
      document.getElementById("barrier-height-value")?.value || "",
    barrierHeightUnit:
      document.getElementById("barrier-height-unit")?.value || "",
    barrierWidthValue:
      document.getElementById("barrier-width-value")?.value || "",
    barrierWidthUnit:
      document.getElementById("barrier-width-unit")?.value || "",
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Step-by-step working with the user's numbers substituted (SI units). Pure, no network.
function buildWorking(result) {
  const { inputs, T, R, log10T, ratio, beta, betaL, gamma, delta, lambda } =
    result;
  const { mass, E_J, U0_J, L_m } = inputs;
  const s = formatSci;
  const Tstr = formatProbability(T, log10T);
  const eqT = Tstr.startsWith("≈") ? Tstr : `= ${Tstr}`;
  const rows = [
    [
      "1. Inputs in SI units",
      `m = ${s(mass)} kg, E = ${s(E_J)} J, U₀ = ${s(U0_J)} J, L = ${s(L_m)} m`,
    ],
    ["2. Energy ratio", `r = E / U₀ = ${formatRatio(ratio)}`],
  ];

  if (E_J < U0_J) {
    rows.push(
      [
        "3. Decay constant",
        `β = √(2m(U₀ − E)) / ℏ = ${s(beta)} m⁻¹, so βL = ${formatNumber(betaL)}`,
      ],
      [
        "4. Gamma parameter",
        `|γ| = |κ/k − k/κ| = |1 − 2r| / √(r(1 − r)) = ${formatNumber(gamma)}`,
      ],
      ["5. Transmission", `T = 1 / [1 + sinh²(βL) / (4r(1 − r))] ${eqT}`],
      ["6. Reflection", `R = 1 − T = ${s(R)}`],
      ["7. Penetration depth", `δ = 1 / β = ${s(delta)} m`],
    );
  } else if (E_J > U0_J) {
    rows.push(
      [
        "3. Wave number over the barrier",
        `k₂L = √(2m(E − U₀)) · L / ℏ = ${formatNumber(result.k2L)}`,
      ],
      ["4. Transmission", `T = 1 / [1 + U₀² sin²(k₂L) / (4E(E − U₀))] ${eqT}`],
      ["5. Reflection", `R = 1 − T = ${s(R)}`],
    );
  } else {
    rows.push(
      ["3. Transmission (E = U₀)", `T = 1 / (1 + mU₀L² / 2ℏ²) ${eqT}`],
      ["4. Reflection", `R = 1 − T = ${s(R)}`],
    );
  }

  rows.push([
    `${rows.length + 1}. de Broglie wavelength`,
    `λ = hc / √(E² + 2E·mc²) = ${s(lambda)} m`,
  ]);

  const inv = 1 / T;
  let oneIn = `10${sup(Math.round(-log10T))}`; // 1/T overflows for tiny T
  if (inv < 1e4) oneIn = String(Math.round(inv));
  else if (Number.isFinite(inv)) oneIn = s(inv);
  const odds =
    T >= 0.01
      ? `about ${formatNumber(100 * T)}% of incident particles get through`
      : `about 1 in ${oneIn} incident particles gets through`;
  rows.push(["Interpretation", `${result.regime}: ${odds}.`]);
  return rows;
}

function renderWorking(rows) {
  const panel = document.getElementById("working-steps");
  if (!panel) return;
  panel.innerHTML = rows
    ? rows
        .map(
          ([label, text]) =>
            `<div class="working-row"><div class="working-label">${escapeHtml(label)}</div><div class="working-copy">${escapeHtml(text)}</div></div>`,
        )
        .join("")
    : `<div class="working-status">Calculate to see each step with your numbers.</div>`;
}

function computeResults({
  particleType,
  energyValue,
  energyUnit,
  barrierHeightValue,
  barrierHeightUnit,
  barrierWidthValue,
  barrierWidthUnit,
}) {
  const messages = [];

  if (!particleType || !(particleType in CONSTANTS.MASS)) {
    messages.push("Please choose a valid particle type.");
    return { ok: false, messages };
  }

  const E = readPositive(energyValue, "particle energy E");
  const U0 = readPositive(barrierHeightValue, "barrier height U₀");
  const L = readPositive(barrierWidthValue, "barrier width L");
  for (const v of [E, U0, L]) if (v.error) messages.push(v.error);

  if (
    !Number.isFinite(energyToJoules(1, energyUnit)) ||
    !Number.isFinite(energyToJoules(1, barrierHeightUnit))
  ) {
    messages.push("Energy units not recognised.");
  }
  if (!Number.isFinite(lengthToMeters(1, barrierWidthUnit))) {
    messages.push("Length units not recognised.");
  }

  if (messages.length) {
    return { ok: false, messages };
  }

  const E_J = energyToJoules(E.x, energyUnit);
  const U0_J = energyToJoules(U0.x, barrierHeightUnit);
  const L_m = lengthToMeters(L.x, barrierWidthUnit);

  // Below the smallest normal double, precision drops (λ was 0.1 % off at E ≈ 10⁻²⁹⁰ eV).
  for (const [name, J] of [
    ["particle energy E", E_J],
    ["barrier height U₀", U0_J],
  ]) {
    if (J < 2.2250738585072014e-308) {
      messages.push(
        `The ${name} is below 2.2 × 10⁻³⁰⁸ J, too small to compute in double precision.`,
      );
    }
  }
  if (messages.length) {
    return { ok: false, messages };
  }

  const { HBAR, H, C, QE } = CONSTANTS;
  const mass = CONSTANTS.MASS[particleType];
  const mc2 = mass * C * C;
  const ratio = E_J / U0_J;

  // Below this, 1/(4·E/U₀) overflows; only reachable through extreme inputs.
  if (!(ratio >= 1e-300)) {
    messages.push(
      "E/U₀ is too small to compute in double precision. Use a larger E or a smaller U₀.",
    );
    return { ok: false, messages };
  }

  if (E_J !== U0_J && Math.abs(U0_J - E_J) < 1e-12 * U0_J) {
    messages.push(
      "E and U₀ differ by less than 1 part in 10¹², so values that depend on U₀ − E (E/U₀, β, γ, δ, k₂L) are limited by double precision in their last digits. T is unaffected.",
    );
  }

  // The model is non-relativistic Schrödinger; say so when that stops holding.
  const restMeV = formatNumber(mc2 / (1e6 * QE));
  const Emax = Math.max(E_J, U0_J);
  if (U0_J > 2 * mc2) {
    messages.push(
      `U₀ exceeds 2mc² = ${formatNumber((2 * mc2) / (1e6 * QE))} MeV (Klein-paradox regime): pair creation makes the Schrödinger result for T unphysical. Treat T as illustrative only.`,
    );
  } else if (Emax > 0.01 * mc2) {
    messages.push(
      `Relativistic regime: ${Emax === E_J ? "E" : "U₀"} is ${formatNumber((100 * Emax) / mc2)}% of the rest energy mc² = ${restMeV} MeV. T comes from the non-relativistic Schrödinger equation and is only approximate here (λ is computed relativistically).`,
    );
  }

  // de Broglie wavelength from the relativistic momentum, pc = √(E² + 2E·mc²).
  const lambda = (H * C) / Math.sqrt(E_J * (E_J + 2 * mc2));

  if (E_J >= U0_J) {
    // Over the barrier: T = 1 / [1 + U₀² sin²(k₂L) / (4E(E − U₀))],
    // with the E → U₀ limit T = 1 / (1 + mU₀L²/2ℏ²).
    const k2L = (Math.sqrt(2 * mass * (E_J - U0_J)) / HBAR) * L_m;
    const extra =
      E_J === U0_J
        ? (mass * U0_J * L_m * L_m) / (2 * HBAR * HBAR)
        : (Math.sin(k2L) ** 2 * (U0_J / E_J) * (U0_J / (E_J - U0_J))) / 4;
    messages.push(
      E_J === U0_J
        ? "E = U₀: no tunneling; T = 1 / (1 + mU₀L²/2ℏ²)."
        : `E > U₀: over-barrier transmission, no tunneling (k₂L ≈ ${formatNumber(k2L)}). T oscillates with L and reaches 1 when k₂L = nπ.`,
    );
    if (k2L > 1e9) {
      // ⟨1 / (1 + a sin²x)⟩ over x is 1 / √(1 + a).
      const Tavg =
        1 / Math.sqrt(1 + ((U0_J / E_J) * (U0_J / (E_J - U0_J))) / 4);
      messages.push(
        `Very wide barrier: T repeats every ${formatSci((Math.PI * L_m) / k2L)} m of width, far finer than any real barrier is defined, and beyond k₂L ≈ 10¹¹ the exact T is not numerically reliable. Use the width-averaged T̄ = 1/√(1 + U₀²/(4E(E − U₀))) = ${formatNumber(Tavg)}.`,
      );
    }
    const T = 1 / (1 + extra);
    return {
      ok: true,
      messages,
      T,
      R: extra / (1 + extra),
      log10T: Math.log10(T),
      ratio,
      beta: NaN,
      betaL: NaN,
      gamma: NaN,
      delta: NaN,
      lambda,
      k2L,
      inputs: { mass, E_J, U0_J, L_m },
      regime: "Over-barrier transmission (E ≥ U₀)",
    };
  }

  const s = (U0_J - E_J) / U0_J; // 1 − E/U₀ without cancellation
  const beta = Math.sqrt(2 * mass * (U0_J - E_J)) / HBAR;
  const betaL = beta * L_m;
  // γ = κ/k − k/κ, the closed form of (γ/2)² = ¼[(1−r)/r + r/(1−r) − 2].
  const gamma = Math.abs(s - ratio) / Math.sqrt(ratio * s);

  // Exact T = 1 / [cosh²βL + (γ/2)² sinh²βL] = 1 / [1 + sinh²βL / (4r(1−r))].
  // With q = e^(−2βL), sinh²βL = (1 − q)²/4q, so nothing overflows for wide
  // barriers; expm1 keeps 1 − q accurate for thin ones.
  const q = Math.exp(-2 * betaL);
  const a = (-Math.expm1(-2 * betaL)) ** 2 / (4 * ratio * s);
  const T = (4 * q) / (4 * q + a);
  const R = a / (4 * q + a);
  const log10T = Math.log10(4 / (4 * q + a)) - (2 * betaL) / Math.LN10;

  if (betaL >= 3) {
    const log10Approx = Math.log10(16 * ratio * s) - (2 * betaL) / Math.LN10;
    const diff = 100 * (10 ** (log10Approx - log10T) - 1);
    messages.push(
      `High/wide barrier (βL ≈ ${formatNumber(betaL)}): exact T shown. The approximation 16(E/U₀)(1 − E/U₀)e^(−2βL) gives ${formatProbability(10 ** log10Approx, log10Approx)} (${diff >= 0 ? "+" : ""}${diff.toFixed(2)}% vs exact).`,
    );
  } else {
    messages.push(
      `Thin barrier (βL ≈ ${formatNumber(betaL)} < 3): exact T shown; the high/wide-barrier approximation is not valid here.`,
    );
  }

  return {
    ok: true,
    messages,
    T,
    R,
    log10T,
    ratio,
    beta,
    betaL,
    gamma,
    delta: 1 / beta,
    lambda,
    inputs: { mass, E_J, U0_J, L_m },
    regime:
      betaL >= 3
        ? "High/wide barrier tunneling (βL ≥ 3), exact formula"
        : "Thin barrier tunneling (βL < 3), exact formula",
  };
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

// β, δ and λ are shown in the length unit chosen for L.
function setUnitNotes(lengthUnit) {
  const label = lengthLabel(lengthUnit);
  setText("result-beta-unit", `units: ${label}⁻¹`);
  setText("result-delta-unit", `units: ${label}`);
  setText("result-lambda-unit", `units: ${label}`);
}

function renderResults(result, lengthUnit) {
  const msgEl = document.getElementById("message-area");
  if (msgEl) {
    msgEl.classList.toggle("error", !result.ok);
    msgEl.classList.toggle("info", result.ok);
    msgEl.innerHTML = result.messages
      .map((m) => `<div>${escapeHtml(m)}</div>`)
      .join("");
  }
  setUnitNotes(lengthUnit);

  if (!result.ok) {
    RESULT_IDS.forEach((id) => setText(id, "–"));
    return;
  }

  const unitM = lengthToMeters(1, lengthUnit);
  const { T, R, log10T, ratio, beta, gamma, delta, lambda } = result;

  setText("result-T", formatProbability(T, log10T));
  setText("result-R", formatSci(R));
  setText("result-EU0", formatRatio(ratio));
  setText("result-beta", formatNumber(beta * unitM));
  setText("result-gamma", formatNumber(gamma));
  setText("result-delta", formatNumber(delta / unitM));
  setText("result-lambda", formatNumber(lambda / unitM));
}

// Results must never sit next to inputs that did not produce them.
function clearResults(note = "") {
  const msgEl = document.getElementById("message-area");
  if (msgEl) {
    msgEl.classList.remove("error");
    msgEl.classList.toggle("info", Boolean(note));
    msgEl.textContent = note;
  }
  RESULT_IDS.forEach((id) => setText(id, "–"));
  setUnitNotes(getFormSnapshot().barrierWidthUnit);
  renderWorking(null);
}

function calculate() {
  const snapshot = getFormSnapshot();
  const result = computeResults(snapshot);
  renderResults(result, snapshot.barrierWidthUnit);
  renderWorking(result.ok ? buildWorking(result) : null);
}

function applyPreset(key) {
  const preset = PRESETS[key];
  if (!preset) return;

  setValue("particle-type", preset.particleType);
  setValue("energy-value", String(preset.energy));
  setValue("energy-unit", preset.energyUnit);
  setValue("barrier-height-value", String(preset.barrierHeight));
  setValue("barrier-height-unit", preset.barrierHeightUnit);
  setValue("barrier-width-value", String(preset.barrierWidth));
  setValue("barrier-width-unit", preset.barrierWidthUnit);
  setText("preset-description", preset.description);
}

function setValue(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value;
}

function initEvents() {
  const form = document.getElementById("num-form");
  if (form) {
    // A <form> makes Enter in any field calculate.
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      calculate();
    });
    form.addEventListener("input", () =>
      clearResults("Inputs changed. Press Calculate or Enter to update."),
    );
  }

  document.getElementById("btn-reset")?.addEventListener("click", () => {
    applyPreset("alpha-decay");
    clearResults();
  });

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyPreset(btn.getAttribute("data-preset"));
      calculate();
    });
  });
}

// Guarded so the module can be imported by tests in Node.
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    loadComponents();
    applyPreset("alpha-decay");
    clearResults();
    initEvents();
  });
}

export {
  buildWorking,
  computeResults,
  formatProbability,
  formatRatio,
  formatSci,
};
