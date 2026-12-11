# Audit Report

## Numerical Mode: calculation accuracy and unit handling

**Date:** 2026-11-28
**Branch:** `feat/ui-redesign` (at `c88eeb2`)
**Scope:** `numerical-mode.html`, `js/numerical-mode.js`, and the payload it sends to `api/explain.js`
**Verdict:** The physics engine and unit conversions are correct. Three bugs change what the user or the AI sees: R is printed as `10 × 10^-1`, the AI is sent T = 0, and the approximate formula shifts the 3rd–4th significant figure. Several smaller issues are listed below. No code was changed during this audit.
**Status:** All 13 findings fixed and re-verified on 2026-11-28. See §5.

---

### 1. How it was tested

- **Code under test:** the real `computeResults()`, `renderResults()` and `buildExplainPayload()` from `js/numerical-mode.js`. They ran unmodified in Node against a stub DOM, so the strings checked are the ones the page would display.
- **Independent reference:** CODATA constants (via `scipy.constants`) and 60-digit decimal arithmetic, which cannot overflow or underflow. The reference uses the textbook form
  T = [1 + U₀² sinh²(βL) / (4E(U₀ − E))]⁻¹,
  which is algebraically independent of the app's γ form. So the γ algebra was checked too.
- **Cases:**
  - 240 unit-equivalence cases: 3 scenarios × every combination of 4 energy units for E, 4 for U₀ and 5 length units.
  - 22 accuracy cases spanning every regime.
  - 8 validation cases.

### 2. What works

**Unit conversion is correct.** For each scenario, all 80 unit combinations gave the same T to within floating-point noise and the same displayed string. This covers eV, keV, MeV and J for energy, and fm, pm, nm, Å and m for length.

| Scenario                     | Unit combos | Spread of T across units | Error vs reference         |
| ---------------------------- | ----------- | ------------------------ | -------------------------- |
| α, 3.5 MeV / 18 MeV / 2.5 fm | 80          | 1.8 × 10⁻¹⁵              | 1.2 × 10⁻⁴ (see NM-03)     |
| e⁻, 1 eV / 4 eV / 0.8 nm     | 80          | 0                        | 6.8 × 10⁻⁷ (approximation) |
| p, 1 MeV / 2 MeV / 10 fm     | 80          | 1.6 × 10⁻¹⁵              | 2.7 × 10⁻¹⁰                |

**Other checks that passed:**

- **Exact formula and γ:** correct. The relative error is ≤ 1 × 10⁻⁹, limited only by the slightly truncated mass constants.
- **λ, δ, γ and E/U₀:** the computed values are correct. Two display issues are listed separately as NM-07 and NM-05.
- **Particle masses:** all four match CODATA to ≤ 5 × 10⁻⁸.
- **Input validation:** negative, zero and empty inputs are all rejected with the right message.
- **README check value:** confirmed. The electron case (0.72 eV, 1 eV, 0.8 nm) gives T = 4.1485 × 10⁻², matching the README's 0.0415.

**Reference values.** These can be reused as regression tests.

| Case                                     | Reference T      | App displays     | Status                            |
| ---------------------------------------- | ---------------- | ---------------- | --------------------------------- |
| STM preset: e⁻, 1 eV, 4 eV, 0.8 nm       | 2.04702 × 10⁻⁶   | `2.047 × 10^-6`  | ✅ T correct, but R wrong (NM-01) |
| Alpha preset: α, 3.5 MeV, 18 MeV, 2.5 fm | 6.03889 × 10⁻⁴   | `6.040 × 10^-4`  | ⚠️ last digit (NM-03)             |
| README: e⁻, 0.72 eV, 1 eV, 0.8 nm        | 4.14851 × 10⁻²   | `4.149 × 10^-2`  | ✅                                |
| e⁻, 30 eV, 40 eV, 0.1 nm (Serway)        | 1.12878 × 10⁻¹   | `1.129 × 10^-1`  | ✅                                |
| e⁻, 30 eV, 40 eV, 1 nm (Serway)          | 2.54225 × 10⁻¹⁴  | `2.542 × 10^-14` | ✅ display; AI gets 0 (NM-02)     |
| p, 1 MeV, 2 MeV, 10 fm                   | 4.83673 × 10⁻²   | `4.837 × 10^-2`  | ✅                                |
| n, 1 eV, 10 eV, 1 pm                     | 4.18130 × 10⁻¹   | `4.181 × 10^-1`  | ✅                                |
| α, 5 MeV, 30 MeV, 10 fm                  | 2.20860 × 10⁻¹⁹  | `2.209 × 10^-19` | ✅                                |
| e⁻, 0.999999 eV, 1 eV, 1 nm              | 1.32244 × 10⁻¹   | `1.322 × 10^-1`  | ✅ (E/U₀ shows `1`, NM-07)        |
| e⁻, 1 eV, 1 MeV, 1 fm                    | 1.32244 × 10⁻¹   | `1.322 × 10^-1`  | ✅ (E/U₀ shows `0`, NM-07)        |
| e⁻, 1 eV, 2 eV, βL = 3                   | 9.86604 × 10⁻³   | `9.915 × 10^-3`  | ❌ 0.5 % high (NM-03)             |
| e⁻, 1 eV, 10 eV, 30 nm                   | 4.62356 × 10⁻⁴⁰¹ | `0`              | ❌ underflow (NM-04)              |
| STM preset entered in J and Å            | 2.04702 × 10⁻⁶   | `2.047 × 10^-6`  | ✅ identical to the eV/nm entry   |

---

### 3. Findings

**Severity levels:**

- **High:** a wrong value reaches the user or the AI in common cases.
- **Medium:** a wrong or misleading value in a reachable case.
- **Low:** an edge case, documentation or polish.

#### NM-01 · High · R is displayed as `10 × 10^-1`

- **Where:** `formatSci`, [js/numerical-mode.js:104-111](../js/numerical-mode.js#L104-L111)
- **Problem:** The exponent is chosen before the mantissa is rounded. So 0.99999795 becomes mantissa 9.9999795, which `toFixed(3)` rounds to `10.000`.
- **Affected cases:**
  - Every result with 10⁻¹⁶ < T ≲ 5 × 10⁻⁵ shows **R = `10 × 10^-1`**. That covers most tunneling cases, including the **STM preset**.
  - When T < 10⁻¹⁶, R shows `1 × 10^0`, which is inconsistent with the 4-digit format used elsewhere.
  - T itself shows `10 × 10^-1` for very thin barriers (T ≥ 0.99995).
- **Fix:** let the engine do the rounding:
  ```js
  const [m, e] = value.toExponential(precision).split("e");
  return `${m} × 10^${Number(e)}`;
  ```

#### NM-02 · High · The AI is sent T = 0 for small transmissions

- **Where:** `buildExplainPayload`, [js/numerical-mode.js:202-205](../js/numerical-mode.js#L202-L205)
- **Problem:** T, R, E/U₀ and γ are rounded to 6 decimal places with `formatFixed(x, 6)`. Any T < 5 × 10⁻⁷ is therefore sent as **0**, with R = 1.
- **Examples:**
  - Serway, 1 nm (T = 2.5 × 10⁻¹⁴): sent as T: 0, R: 1.
  - α, 5 MeV / 30 MeV, 10 fm: sent as T: 0.
  - STM preset: sent as `2e-6` instead of 2.047 × 10⁻⁶.
- **Impact:** Gemini is told "Transmission coefficient T: 0". This invites the physically wrong statement that no tunneling occurs. `api/explain.js` already validates finite numbers.
- **Fix:** send the raw numbers, or round with `Number(x.toPrecision(4))`.

#### NM-03 · Medium · The approximate formula replaces the exact result when βL ≥ 3

- **Where:** [js/numerical-mode.js:361-386](../js/numerical-mode.js#L361-L386)
- **Problem:** `T_exact` is computed and then discarded in favour of 16(E/U₀)(1 − E/U₀)e^(−2βL).
- **Consequences:**
  - **Up to 0.5 % error**, which reaches the 3rd–4th significant figure shown on screen. At βL = 3 the page shows `9.915 × 10^-3` against an exact 9.866 × 10⁻³. The **default alpha preset** shows `6.040 × 10^-4` against an exact 6.039 × 10⁻⁴.
  - **T goes up as the barrier gets wider** at the switch, which is unphysical. For e⁻ at 1 eV / 2 eV, widening L from 0.585556 nm to 0.585595 nm raises T from 9.868 × 10⁻³ to 9.913 × 10⁻³.
- **Fix:** always display the exact T. Keep the approximation as a secondary "approximate formula gives …" line, since it has teaching value.
- **Avoiding overflow:** `cosh²` overflows at βL ≈ 355. To avoid that, use the equivalent overflow-safe exact form, with x = βL and g = (γ/2)²:
  T = 4e^(−2x) / [(1 + g) + 2(1 − g)e^(−2x) + (1 + g)e^(−4x)]

#### NM-04 · Medium · T underflows to `0` for wide or high barriers

- **Where:** [js/numerical-mode.js:376](../js/numerical-mode.js#L376)
- **Problem:** When βL ≳ 372, `Math.exp(−2βL)` underflows. The page then shows **T = `0`, R = `1 × 10^0`**. Example: e⁻ at 1 eV, 10 eV, 30 nm, where the true value is 4.6 × 10⁻⁴⁰¹.
- **Impact:** "0" tells the student that tunneling is impossible, rather than very unlikely.
- **Fix:** compute log₁₀T from the form in NM-03 and format the mantissa and exponent from it:
  log₁₀T = log₁₀(4/[…]) − 2x·log₁₀e

#### NM-05 · Medium · No warning when the non-relativistic model breaks down

- **Where:** the λ calculation at [js/numerical-mode.js:393-394](../js/numerical-mode.js#L393-L394), and the absence of any regime check
- **Problem:** The energy dropdown offers keV and MeV for electrons, but the calculation is purely Schrödinger (non-relativistic):
  - Electron at 0.5 MeV: λ is shown as 1.734 × 10⁻¹² m. The relativistic value is 1.421 × 10⁻¹² m, so the display is **22 % off**.
  - Electron at 10 keV: λ is 0.5 % off, which shows up in the 4 displayed digits.
  - When U₀ > 2mc² (> 1.022 MeV for an electron), the Schrödinger T has no physical meaning (Klein paradox). The page still prints a number with no warning, for example for an electron with U₀ = 4 MeV.
- **Fix:** add a message when max(E, U₀) > 1 % of mc², which is about 5 keV for e⁻, 9 MeV for p/n and 37 MeV for α. Add a stronger warning when U₀ > 2mc². Optionally display the relativistic λ = hc / √(E² + 2E·mc²).

#### NM-06 · Medium · β is never displayed, and T is shown twice

- **Where:** [numerical-mode.html:162-163](../numerical-mode.html#L162-L163)
- **Problem:** The "Transmission coefficient" card shows exactly the same value as "Transmission probability T". In QM these are the same quantity. Meanwhile β is computed but never shown, although the implementation plan lists it among the results ([docs/Numerical_Mode_Implementation_Plan.md:341](Numerical_Mode_Implementation_Plan.md#L341)).
- **Fix:** replace the duplicate card with β (m⁻¹) and/or βL. βL is the quantity that decides the regime.

#### NM-07 · Low · E/U₀ display rounds to `0` or `1`

- **Where:** [js/numerical-mode.js:450-455](../js/numerical-mode.js#L450-L455)
- **Problem:** `toFixed(4)` shows `0` for E/U₀ < 5 × 10⁻⁵ and `1` for E/U₀ ≥ 0.99995. Showing `1` reads as E = U₀, even though the page has computed a tunneling result.
- **Fix:** use `toPrecision(4)`.

#### NM-08 · Low · E ≥ U₀ is not computed (enhancement)

This matches the implementation plan, but it has three drawbacks:

- The simulator page does model E > V₀ (README: "Go over the barrier… T ≈ 0.89"), so Numerical Mode cannot be used to cross-check that regime.
- The refusal is styled as an info message (`ok: true`), not as a warning.
- The formulas are short:
  - E > U₀: T = [1 + U₀² sin²(k₂L) / (4E(E − U₀))]⁻¹, with k₂ = √(2m(E − U₀))/ℏ
  - E = U₀: T = [1 + mU₀L² / (2ℏ²)]⁻¹

Reference values: e⁻ at 2 eV / 1 eV / 1 nm gives T = 0.9049, and at 1 eV / 1 eV / 1 nm gives T = 0.1322. The second value agrees with the E → U₀ limit of the tunneling formula.

#### NM-09 · Low · Wrong error message when E/U₀ underflows

- **Where:** [js/numerical-mode.js:322-327](../js/numerical-mode.js#L322-L327)
- **Problem:** With E = 1e-320 J and U₀ = 1e10 J, the page says "Energy must be less than barrier height". But E is less than U₀; the ratio has simply underflowed to 0. This branch cannot be reached any other way.
- **Fix:** say "E/U₀ is too small to compute", or remove the branch.

#### NM-10 · Low · The implementation plan's expected value is wrong

- **Where:** [docs/Numerical_Mode_Implementation_Plan.md:370](Numerical_Mode_Implementation_Plan.md#L370) and [line 386](Numerical_Mode_Implementation_Plan.md#L386)
- **Problem:** The plan says the alpha preset should give "T on the order of 10⁻⁶". The correct value is **6.04 × 10⁻⁴** (reference 6.0389 × 10⁻⁴). The code is right; the document is wrong.

#### NM-11 · Low · The alpha-decay preset is a toy model but isn't labelled as one

- **Problem:** Real alpha decay tunnels through a Coulomb barrier tens of fm thick, with Gamow factors between 10⁻¹⁵ and 10⁻⁴⁰. The preset uses a rectangular barrier of 18 MeV × 2.5 fm and gives T ≈ 6 × 10⁻⁴. A student could take that as a realistic alpha-decay probability.
- **Fix:** reword the description, for example: "Toy rectangular-barrier model; real Coulomb barriers give far smaller T".

#### NM-12 · Low · Numerical Mode has no automated tests

- **Problem:** `simulation.js` has six vitest files. `numerical-mode.js` has none, and its functions are not exported.
- **Fix:** export `computeResults` and `formatSci`, then add one test built from the reference table in §2. That table would have caught NM-01 to NM-04.

#### NM-13 · Low · Display polish

- Exponents use caret notation (`10^-4`) instead of superscripts.
- δ and λ are always shown in metres. They would be easier to read in the length unit the user chose for L.

---

### 4. Suggested fix order

1. Fix NM-01 and NM-02. Each is a one-line change and both affect common cases.
2. Fix NM-03 and NM-04 together: switch to the overflow-safe exact form plus log-scale formatting.
3. Fix NM-05, NM-06 and NM-07, which correct how results are presented.
4. Add the NM-12 test, using the §2 table as fixtures, and correct the docs for NM-10 and NM-11.

---

### 5. Resolution (2026-11-28)

All findings were fixed in `js/numerical-mode.js`, `numerical-mode.html` and `api/explain.js`. README, DESIGN.md and the implementation plan were updated to match.

**How the fixes were checked:**

- The same independent harness from §1 was re-run: all 270 cases.
- `npm test`: 70 tests pass, including the 19 new ones in `js/numerical-mode.test.js`.
- ESLint is clean.

| ID    | Fix                                                                                                                                                                                                                                                                               |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NM-01 | `formatSci` uses `toExponential`, so the mantissa is rounded before the exponent is chosen. R for the STM preset now reads `1.000 × 10⁰`.                                                                                                                                         |
| NM-02 | The AI payload sends unrounded T, R, E/U₀ and γ, plus `log10T`. The Serway 1 nm case now sends T = 2.542 × 10⁻¹⁴ instead of 0.                                                                                                                                                    |
| NM-03 | T is always the exact result, computed in the overflow-safe form T = 4q / (4q + (1 − q)²/(4r(1 − r))), with q = e^(−2βL). The approximation is reported in the message with its deviation, for example "+0.50 % vs exact" at βL = 3. T now decreases monotonically across βL = 3. |
| NM-04 | `log10T` is computed analytically and used for display when T is below double range. The 30 nm case reads `4.624 × 10⁻⁴⁰¹`; the reference is 4.6236 × 10⁻⁴⁰¹.                                                                                                                     |
| NM-05 | λ uses the relativistic momentum, so a 0.5 MeV electron gives 1.421 × 10⁻¹² m. A message warns when max(E, U₀) > 1 % of mc², and a stronger one warns when U₀ > 2mc² (Klein paradox).                                                                                             |
| NM-06 | The duplicate "Transmission coefficient" card is replaced by "Decay constant β".                                                                                                                                                                                                  |
| NM-07 | `formatRatio` shows `1 − 1.000 × 10⁻⁶` and `1.000 × 10⁻⁶` instead of `1` and `0`.                                                                                                                                                                                                 |
| NM-08 | E > U₀ and E = U₀ are computed with the over-barrier formulas, and the AI accepts null β, γ and δ. Results match the reference: 0.9049 and 0.1322.                                                                                                                                |
| NM-09 | The underflow message now reads "E/U₀ is too small to compute in double precision".                                                                                                                                                                                               |
| NM-10 | The implementation plan now expects T = 6.039 × 10⁻⁴.                                                                                                                                                                                                                             |
| NM-11 | The preset description and the README call the alpha preset a toy model and give the realistic range of 10⁻¹⁵–10⁻⁴⁰.                                                                                                                                                              |
| NM-12 | `js/numerical-mode.test.js` checks the §2 reference values, unit equivalence, monotonicity, underflow, formatting, payload and warnings.                                                                                                                                          |
| NM-13 | Exponents use superscripts (`10⁻⁴`). β, δ and λ are shown in the length unit chosen for L. Messages are HTML-escaped when rendered.                                                                                                                                               |

**Displayed values after the fixes:**

| Case                      | Before                          | After                                  |
| ------------------------- | ------------------------------- | -------------------------------------- |
| STM preset, R             | `10 × 10^-1`                    | `1.000 × 10⁰`                          |
| Alpha preset, T           | `6.040 × 10^-4` (approximation) | `6.039 × 10⁻⁴` (exact)                 |
| e⁻, 1 eV, 2 eV, βL = 3, T | `9.915 × 10^-3`                 | `9.866 × 10⁻³`                         |
| e⁻, 1 eV, 10 eV, 30 nm, T | `0`                             | `4.624 × 10⁻⁴⁰¹`                       |
| e⁻, 0.5 MeV, λ            | `1.734 × 10^-12` m              | `1421` fm, plus a relativistic warning |
| e⁻, 2 eV, 1 eV, 1 nm, T   | `–`                             | `9.049 × 10⁻¹`                         |

### 6. Follow-up (2026-12-11): AI explanation removed

"Explain with AI" and `api/explain.js` were removed, so numerical mode now needs no API key or server. A step-by-step working panel, built in the browser by `buildWorking()`, replaces the AI panel. NM-02 and the AI part of NM-08 are now moot, since no payload is sent anywhere. `computeResults()` is unchanged: it gives bit-identical outputs to the 2026-11-28 version over 1,400 input combinations.
