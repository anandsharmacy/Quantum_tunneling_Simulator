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

const EXPLAIN_ENDPOINT = "/api/explain";

let lastExplainPayload = null;
let explainRequestToken = 0;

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

// E/U₀ just below 1 would round to "1", which reads as E = U₀.
function formatRatio(r) {
  return r < 1 && r.toPrecision(4) === "1.000"
    ? `1 − ${formatSci(1 - r)}`
    : formatNumber(r);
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

function setExplainButtonState({ disabled = true, loading = false } = {}) {
  const button = document.getElementById("btn-explain");
  if (!button) return;

  button.disabled = disabled;
  button.textContent = loading ? "Thinking…" : "Explain with AI";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderExplanationState(state) {
  const panel = document.getElementById("ai-explanation");
  if (!panel) return;

  panel.classList.remove("is-empty", "is-loading", "is-error");

  if (state.type === "loading") {
    panel.classList.add("is-loading");
    panel.innerHTML = `<div class="ai-explanation-status">${escapeHtml(state.message)}</div>`;
    return;
  }

  if (state.type === "error") {
    panel.classList.add("is-error");
    panel.innerHTML = `<div class="ai-explanation-status">${escapeHtml(state.message)}</div>`;
    return;
  }

  if (state.type === "ready") {
    panel.classList.add("is-empty");
    panel.innerHTML = `<div class="ai-explanation-status">${escapeHtml(state.message)}</div>`;
    return;
  }

  const sections = [
    ["Summary", state.summary],
    ["Regime", state.regime],
    ["Interpretation", state.interpretation],
    ["Practical note", state.practicalNote],
  ].filter(([, value]) => value);

  panel.innerHTML = sections
    .map(
      ([label, copy]) =>
        `<div class="ai-explanation-section"><div class="ai-explanation-label">${escapeHtml(label)}</div><div class="ai-explanation-copy">${escapeHtml(copy)}</div></div>`,
    )
    .join("");
}

function buildExplainPayload(snapshot, result) {
  const energyLabel = `${snapshot.energyValue} ${snapshot.energyUnit}`.trim();
  const barrierHeightLabel =
    `${snapshot.barrierHeightValue} ${snapshot.barrierHeightUnit}`.trim();
  const barrierWidthLabel =
    `${snapshot.barrierWidthValue} ${snapshot.barrierWidthUnit}`.trim();

  return {
    particleType: snapshot.particleType,
    energyLabel,
    barrierHeightLabel,
    barrierWidthLabel,
    // Raw values: rounding to fixed decimals sent T = 0 for small transmissions.
    // NaN (β, γ, δ over the barrier) serialises to null.
    T: result.T,
    log10T: result.log10T,
    R: result.R,
    ratio: result.ratio,
    gamma: result.gamma,
    delta: result.delta,
    lambda: result.lambda,
    betaL: result.betaL,
    regime: result.regime,
    messages: result.messages,
  };
}

async function requestExplanation() {
  if (!lastExplainPayload) {
    renderExplanationState({
      type: "error",
      message:
        "Calculate a valid tunneling case before requesting AI analysis.",
    });
    setExplainButtonState({ disabled: true, loading: false });
    return;
  }

  explainRequestToken += 1;
  const requestToken = explainRequestToken;

  renderExplanationState({
    type: "loading",
    message: "Gemini is interpreting the tunneling result…",
  });
  setExplainButtonState({ disabled: true, loading: true });

  try {
    const response = await fetch(EXPLAIN_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(lastExplainPayload),
    });

    const data = await response.json().catch(() => ({}));
    if (requestToken !== explainRequestToken) return;

    if (!response.ok) {
      throw new Error(data.error || "Unable to fetch AI analysis.");
    }

    const explanation = data.explanation || {};
    renderExplanationState({
      type: "success",
      summary: explanation.summary || "",
      regime: explanation.regime || "",
      interpretation: explanation.interpretation || "",
      practicalNote: explanation.practicalNote || "",
    });
  } catch (error) {
    if (requestToken !== explainRequestToken) return;
    renderExplanationState({
      type: "error",
      message:
        error instanceof Error ? error.message : "Unable to fetch AI analysis.",
    });
  } finally {
    if (requestToken === explainRequestToken) {
      setExplainButtonState({ disabled: !lastExplainPayload, loading: false });
    }
  }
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

  const E_input = Number(energyValue);
  const U0_input = Number(barrierHeightValue);
  const L_input = Number(barrierWidthValue);

  if (!Number.isFinite(E_input) || E_input <= 0) {
    messages.push("Enter a positive particle energy E.");
  }
  if (!Number.isFinite(U0_input) || U0_input <= 0) {
    messages.push("Enter a positive barrier height U₀.");
  }
  if (!Number.isFinite(L_input) || L_input <= 0) {
    messages.push("Enter a positive barrier width L.");
  }

  const E_J = energyToJoules(E_input, energyUnit);
  const U0_J = energyToJoules(U0_input, barrierHeightUnit);
  const L_m = lengthToMeters(L_input, barrierWidthUnit);

  if (!Number.isFinite(E_J) || !Number.isFinite(U0_J)) {
    messages.push("Energy units not recognised.");
  }
  if (!Number.isFinite(L_m)) {
    messages.push("Length units not recognised.");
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
    regime:
      betaL >= 3
        ? "High/wide barrier tunneling (βL ≥ 3), exact formula"
        : "Thin barrier tunneling (βL < 3), exact formula",
  };
}

function renderResults(result, lengthUnit) {
  const msgEl = document.getElementById("message-area");
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  if (msgEl) {
    msgEl.classList.toggle("error", !result.ok);
    msgEl.classList.toggle("info", result.ok);
    msgEl.innerHTML = result.messages
      .map((m) => `<div>${escapeHtml(m)}</div>`)
      .join("");
  }

  if (!result.ok) {
    RESULT_IDS.forEach((id) => setText(id, "–"));
    return;
  }

  // β, δ and λ are shown in the length unit chosen for L.
  const unitM = lengthToMeters(1, lengthUnit);
  const label = lengthLabel(lengthUnit);
  const { T, R, log10T, ratio, beta, gamma, delta, lambda } = result;

  setText("result-T", formatProbability(T, log10T));
  setText("result-R", formatSci(R));
  setText("result-EU0", formatRatio(ratio));
  setText("result-beta", formatNumber(beta * unitM));
  setText("result-gamma", formatNumber(gamma));
  setText("result-delta", formatNumber(delta / unitM));
  setText("result-lambda", formatNumber(lambda / unitM));
  setText("result-beta-unit", `units: ${label}⁻¹`);
  setText("result-delta-unit", `units: ${label}`);
  setText("result-lambda-unit", `units: ${label}`);
}

function applyPreset(key) {
  const preset = PRESETS[key];
  if (!preset) return;

  const particleSelect = document.getElementById("particle-type");
  const energyInput = document.getElementById("energy-value");
  const energyUnitSelect = document.getElementById("energy-unit");
  const bhInput = document.getElementById("barrier-height-value");
  const bhUnitSelect = document.getElementById("barrier-height-unit");
  const bwInput = document.getElementById("barrier-width-value");
  const bwUnitSelect = document.getElementById("barrier-width-unit");
  const descEl = document.getElementById("preset-description");

  if (particleSelect) particleSelect.value = preset.particleType;
  if (energyInput) energyInput.value = String(preset.energy);
  if (energyUnitSelect) energyUnitSelect.value = preset.energyUnit;
  if (bhInput) bhInput.value = String(preset.barrierHeight);
  if (bhUnitSelect) bhUnitSelect.value = preset.barrierHeightUnit;
  if (bwInput) bwInput.value = String(preset.barrierWidth);
  if (bwUnitSelect) bwUnitSelect.value = preset.barrierWidthUnit;
  if (descEl) descEl.textContent = preset.description;
}

function resetForm() {
  const formElements = [
    "energy-value",
    "barrier-height-value",
    "barrier-width-value",
  ];
  formElements.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  const msgEl = document.getElementById("message-area");
  if (msgEl) {
    msgEl.classList.remove("error", "info");
    msgEl.textContent = "";
  }

  lastExplainPayload = null;
  explainRequestToken += 1;
  setExplainButtonState({ disabled: true, loading: false });
  renderExplanationState({
    type: "ready",
    message: "Calculate first, then use Explain with AI.",
  });

  RESULT_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = "–";
  });

  const descEl = document.getElementById("preset-description");
  if (descEl) descEl.textContent = "";
}

function initDefaults() {
  const particleSelect = document.getElementById("particle-type");
  if (particleSelect) particleSelect.value = "alpha";

  applyPreset("alpha-decay");
}

function initEvents() {
  const calcBtn = document.getElementById("btn-calc");
  const explainBtn = document.getElementById("btn-explain");
  const resetBtn = document.getElementById("btn-reset");

  if (calcBtn) {
    calcBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const snapshot = getFormSnapshot();
      const result = computeResults(snapshot);

      renderResults(result, snapshot.barrierWidthUnit);

      if (result.ok && Number.isFinite(result.T)) {
        lastExplainPayload = buildExplainPayload(snapshot, result);
        setExplainButtonState({ disabled: false, loading: false });
        renderExplanationState({
          type: "ready",
          message:
            "Deterministic results are ready. Use Explain with AI for a Gemini interpretation.",
        });
      } else {
        lastExplainPayload = null;
        setExplainButtonState({ disabled: true, loading: false });
        renderExplanationState({
          type: "ready",
          message: "AI analysis is available after a valid calculation.",
        });
      }
    });
  }

  if (explainBtn) {
    explainBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      await requestExplanation();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", (e) => {
      e.preventDefault();
      resetForm();
      initDefaults();
    });
  }

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const key = btn.getAttribute("data-preset");
      if (key) applyPreset(key);
    });
  });
}

// Guarded so the module can be imported by tests in Node.
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    loadComponents();
    resetForm();
    initDefaults();
    initEvents();
  });
}

export {
  buildExplainPayload,
  computeResults,
  formatProbability,
  formatRatio,
  formatSci,
};
