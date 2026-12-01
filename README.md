<div align="center">

# ⚛️ Quantum Tunneling Effect Simulator

**Watch an electron's wavefunction hit a potential barrier and partly pass through it, in real time, in your browser.**

A browser-based solver for the 1D time-dependent Schrödinger equation (Crank–Nicolson), with a companion calculator for exact transmission probabilities and optional AI explanations.

[![Live demo](https://img.shields.io/badge/▶_Live_demo-Open_simulator-c0392b?style=for-the-badge)](https://tunnelling-simulator-testing.vercel.app/)

![Status](https://img.shields.io/badge/status-active-brightgreen)
![Tech](https://img.shields.io/badge/tech-HTML5%20%7C%20Canvas%20%7C%20Vanilla%20JS-blue)
![Tests](https://img.shields.io/badge/tests-51%20passing-success)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

<img src="docs/images/simulator-tunneling.png" alt="An electron wavepacket hitting a 0.8 nm, 1 eV barrier: the reflected wave (blue) heads back left while a small transmitted packet (teal) emerges on the right" width="900">

<sub>Default run: a 0.72 eV electron meets a 1.00 eV, 0.8 nm barrier. About 5% of it tunnels through (teal); the rest reflects (blue).</sub>

[Try it](#-try-it-in-60-seconds) · [Experiments](#-experiments-to-try) · [Continuous source](#-continuous-source-packet-train) · [Numerical Mode](#-numerical-mode) · [How it works](#-how-it-works) · [Run locally](#-run-locally)

</div>

---

## ✨ Highlights

|                              |                                                                                                                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 🌊 **Live wave scattering**  | The wavefunction is split into **incident** (red), **reflected** (blue) and **transmitted** (teal) parts, so you can see what tunnels and what bounces back.                                           |
| 📏 **Real electron units**   | Energies in **eV**, lengths in **nm**, time in **fs**. The simulator and Numerical Mode use the same physics, so their results can be compared directly.                                               |
| 🎯 **Honest T / R readouts** | Transmission and reflection are measured relative to the barrier, so the incoming packet never counts as "reflected". With the defaults the result is within 1% of the exact quantum-mechanical value, and within 2.5% across the whole 0.05–10 eV range. |
| 🔁 **Continuous source**     | Fires a steady train of identical wavepackets and reports T/R averaged over the packet train.                                                                                                                        |
| 🧮 **Numerical Mode**        | Exact transmission, below and above the barrier, for electrons, protons, neutrons and alpha particles, with the high/wide-barrier approximation for comparison and ready-made presets.                 |
| 🤖 **Explain with AI**       | Optional Gemini-powered explanation of a Numerical Mode result. The numbers themselves are always computed in your browser.                                                                            |
| 🌗 **Light / dark theme**    | Toggle in the header; your choice is remembered.                                                                                                                                                       |

---

## 🚀 Try it in 60 seconds

Open the **[live simulator](https://tunnelling-simulator-testing.vercel.app/)** and work through this checklist:

- [ ] **Watch the default run.** A packet leaves −33 nm, hits the barrier at 0 and splits. When it's done, the footer shows **T ≈ 0.054** and **R ≈ 0.946**.
- [ ] **Make the barrier thinner.** Set _Barrier width_ to `0.4` nm and press **RESET**. T jumps to about **0.32**.
- [ ] **Go over the barrier.** Set _Particle energy_ to `1.5` eV (above V₀ = 1 eV). Now most of it passes: T ≈ **0.89**.
- [ ] **Turn on the continuous source.** Click **Run / Pause**, tick _Enable continuous source_, then **Apply**, and watch the stream of packets.
- [ ] **Check against theory.** Flip the header toggle to **Numerical** and run the same electron (0.72 eV, 1 eV, 0.8 nm). You get T = 0.0415; the [FAQ](#-faq) explains why it differs from 0.054.

<details>
<summary><b>🎛️ What every control does</b> (click to expand)</summary>

| Control                           | What it does                                                                                                                                                           |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **▶ Simulator / ■ Stop**          | Run or pause the time evolution.                                                                                                                                       |
| **Height (potential) V₀**         | Barrier height in eV (0.1–10).                                                                                                                                         |
| **Barrier width**                 | Slider and input, 0.1–20 nm (default 0.8 nm).                                                                                                                          |
| **Particle energy**               | Log slider and input, 0.05–10 eV (default 0.72 eV).                                                                                                                   |
| **Speed**                         | Solver steps per frame (Normal to 7×). The time step itself never changes, so accuracy is the same at every speed.                                                     |
| **Zoom In / Zoom Out / Recenter** | Change the visible x-range only; the physics is untouched.                                                                                                             |
| **Auto zoom**                     | Off by default. When on, the view refits to the barrier whenever you change its width, height or the energy. When off, your zoom and the vertical scale stay put.      |
| **Menu**                          | Barrier type (single, double, step, delta-like, free particle), width, energy, packet spread σ (0.5–3 nm) and speed.                                                   |
| **Run / Pause**  | Run the evolution, or freeze it as a snapshot. Also holds the **Show layers** toggles (incident, reflected, transmitted, \|ψ\|²) and the **continuous source** switch. |
| **RESET**                         | Restart from a fresh packet using the current settings.                                                                                                                |
| **Side drawer (›)**               | _Info_, _Equation used_ and _Working Process_ panels explaining the physics.                                                                                           |

**Footer readouts:** Transmission T · Reflection R · Energy E (eV) · Norm ‖ψ‖² · T-vs-R bar · elapsed time (fs) and step count.

</details>

---

## 🧪 Experiments to try

All values below come from the simulator's own engine with the default packet (σ = 1.38 nm) and, unless stated, V₀ = 1 eV and E = 0.72 eV. Press **RESET** after changing a setting.

|  #  | Setup                            |   T    |   R    | What to notice                                                                                                                |
| :-: | -------------------------------- | :----: | :----: | ----------------------------------------------------------------------------------------------------------------------------- |
|  1  | **Default**: 0.8 nm barrier      | 0.054  | 0.946  | Genuine tunneling: E < V₀, yet about 5% gets through.                                                                         |
|  2  | Width **0.4 nm**                 | 0.324  | 0.676  | Halving the width multiplies T by about 6. Tunneling is extremely sensitive to width.                                         |
|  3  | Width **1.5 nm**                 | 0.0070 | 0.993  | Nearly opaque.                                                                                                                |
|  4  | Width **3 nm**                   | 0.0059 | 0.994  | T barely falls any more. What's left is the packet's high-energy tail going _over_ the barrier, not tunneling ([FAQ](#-faq)). |
|  5  | Energy **0.3 eV**                | 0.0041 | 0.996  | Lower energy means a deeper barrier to tunnel through, so far less gets through.                                              |
|  6  | Energy **1.5 eV**                | 0.900  | 0.100  | Above the barrier, yet 10% still reflects. A classical particle would never bounce back.                                      |
|  7  | Height **2 eV**                  | 0.0004 | 0.9996 | A taller barrier shuts tunneling down exponentially.                                                                          |
|  8  | **Potential step**, V₀ = 0.5 eV  | 0.872  | 0.128  | Partial reflection off a step the particle has enough energy to climb (exact value 0.872).                                    |
|  9  | **Double barrier**, 0.4 nm walls | 0.194  | 0.806  | Some probability rings back and forth between the walls before leaking out.                                                   |
| 10  | **Delta-like** spike             | 0.487  | 0.513  | A very thin, tall barrier (5·V₀ high, ~0.06 nm wide).                                                                         |

> [!TIP]
> Open **Run / Pause → Show layers → Probability density |ψ|²** to overlay the probability density. You can also hide the incident, reflected or transmitted curves there.

---

## 🔁 Continuous source (packet train)

<img src="docs/images/packet-train.png" alt="A stream of identical packets travelling right; reflected packets (blue) pass back through the incoming ones (red) while a steady transmitted train (teal) moves right" width="900">

Enable it under **Run / Pause → Enable continuous source → Apply**:

- 📤 A fresh copy of the default packet starts at **x = −33 nm** about every **33 fs**. Successive packets are about 16.6 nm apart and move right at about 0.5 nm/fs.
- ↔️ Reflected packets travel back through the incoming ones without disturbing them, because waves superpose.
- 📊 **T/R show "—"** until about half a packet has finished scattering, then settle on the packet-train-averaged split (≈ 0.054 at the defaults, matching a single packet).
- 🔄 Changing energy, width or height, or pressing RESET, starts the train again from an empty box so that two different experiments never mix in one reading.
- ℹ️ **Norm** now shows how much probability is in the box, so it can exceed 1 (roughly one per packet in flight).

---

## 🧮 Numerical Mode

<img src="docs/images/numerical-mode.png" alt="Numerical Mode: inputs for particle, energy, barrier height and width on the left; transmission, reflection and barrier parameters on the right" width="900">

Switch with the **Simulator / Numerical** toggle in the header. It computes, for a rectangular barrier:

- **T and R**, plus E/U₀, the decay constant β, the γ parameter, penetration depth δ = 1/β and the (relativistic) de Broglie wavelength λ. β, δ and λ are shown in the length unit you chose for L.
- **Both regimes:** tunneling (E < U₀) and over-barrier transmission (E ≥ U₀).
- **Particles:** electron, proton, neutron, alpha (He-4).
- **Units:** eV, keV, MeV or J for energy; fm, pm, nm, Å or m for length.
- **Formula choice:** T is always the exact result. When βL ≥ 3 the result panel also shows the high/wide-barrier approximation and how far it is from the exact value. A warning appears when E or U₀ is a noticeable fraction of the particle's rest energy, where the non-relativistic model breaks down.

**Presets:** _Alpha decay_ (a toy model: 3.5 MeV alpha through an 18 MeV, 2.5 fm rectangular barrier) and _STM-like tunneling_ (1 eV electron through a 4 eV, 0.8 nm gap).

<details>
<summary><b>📐 Formulae used</b></summary>

$$\beta^2 = \frac{2m}{\hbar^2}(U_0 - E)$$

$$T(L,E) = \frac{1}{\cosh^2(\beta L) + (\gamma/2)^2 \sinh^2(\beta L)} \qquad \text{(exact)}$$

$$T(L,E) \approx 16\,\frac{E}{U_0}\left(1-\frac{E}{U_0}\right) e^{-2\beta L} \qquad (\beta L \ge 3,\ \text{shown for comparison})$$

$$T = \frac{1}{1 + \dfrac{U_0^2 \sin^2(k_2 L)}{4E(E - U_0)}}, \quad k_2^2 = \frac{2m}{\hbar^2}(E - U_0) \qquad (E > U_0)$$

</details>

**🤖 Explain with AI:** after **Calculate**, this sends the computed numbers (never your key) to a serverless function, [`api/explain.js`](api/explain.js). That function asks Google Gemini for a short plain-language interpretation: summary, regime, meaning and a practical note. See **Deploying** below for setup.

---

## 🔬 How it works

```mermaid
flowchart LR
    A["Controls<br/>(ui.js)"] -->|eV · nm| B["Unit conversion<br/>1 unit = 0.27605 nm"]
    B --> C["Grid & barrier<br/>4195 points, cell-averaged V(x)"]
    C --> D["Crank–Nicolson step<br/>A·ψⁿ⁺¹ = B·ψⁿ (Thomas, O(N))"]
    D --> E["Edge absorbers<br/>damp outgoing waves"]
    E --> D
    E --> F["Readouts<br/>T, R, norm"]
    D --> G["Canvas<br/>incident · reflected · transmitted"]
    H["Continuous source"] -. new packet every ~33 fs .-> D
```

Every animation frame runs `stepsPerFrame` solver steps (`dt` = 0.05, about 0.033 fs), then redraws.

<details>
<summary><b>1 · The equation</b></summary>

The solver evolves the 1D time-dependent Schrödinger equation

$$i\hbar\,\frac{\partial\psi}{\partial t} = \left(-\frac{\hbar^2}{2m}\frac{\partial^2}{\partial x^2} + V(x)\right)\psi$$

in units where ħ = m = 1, on x ∈ [−160, 160]. For an electron with energies in eV, one length unit is ħ/√(mₑ·eV) = **0.27605 nm** and one time unit is ħ/eV = **0.65821 fs**. The domain is therefore about ±44 nm.

</details>

<details>
<summary><b>2 · Crank–Nicolson time stepping</b></summary>

Each step solves

$$\left(I + \tfrac{i\,\Delta t}{2\hbar}H\right)\psi^{n+1} = \left(I - \tfrac{i\,\Delta t}{2\hbar}H\right)\psi^{n}$$

with the kinetic term discretised by the 4th-order compact (Numerov) scheme, H = −(ħ²/2m)·M⁻¹δ²/dx² + V with M = (1, 10, 1)/12. Multiplying both sides by M keeps the system tridiagonal. The system is solved in O(N) with the Thomas algorithm. The scheme is unconditionally stable and **unitary**, so there is no renormalisation step: probability only leaves the box through the absorbing edges.

</details>

<details>
<summary><b>3 · Grid and barrier</b></summary>

- **Grid:** 4195 points, dx ≈ 0.0763 units (≈ 0.021 nm), about 69 points per wavelength at the default energy and 18 at 10 eV.
- **Barrier edges:** cell-averaged. Each grid point receives V₀ times the fraction of its cell that lies inside the barrier, so the discrete barrier has exactly the width you set rather than snapping to whole grid cells.
- **Energy range:** 0.05–10 eV. Up to 10 eV, T stays within 2.5% of the exact packet-averaged value. Below 0.05 eV the wavelength outgrows the edge absorber and part of the wave would bounce back as false reflection.

</details>

<details>
<summary><b>4 · Absorbing edges</b></summary>

The outer 24 units (~6.6 nm) at each end damp ψ smoothly, with a factor of exp(−γ·dt·s²), where γ = 1.5 and s runs from 0 to 1 across the band. Probability removed there is booked as transmitted (right edge) or reflected (left edge). A test packet loses more than 99.8% in the band and fewer than 1 part in 10⁴ bounces back.

</details>

<details>
<summary><b>5 · How T and R are measured</b></summary>

- **T** = |ψ|² beyond the barrier's right edge, plus what the right absorber has taken.
- **R** = the **left-moving** part of ψ (found with an FFT) before the barrier, plus what the left absorber has taken.

The incoming packet moves right, so it never counts towards R. At low energy a Gaussian packet contains a little left-moving content from the very start. That share is measured once and removed, so R only counts genuine reflection.

- **Single packet:** T and R grow from 0 to their final values as the packet scatters.
- **Packet train:** the steady split T/(T+R).

Full details are in [`docs/SIMULATION_LOGIC.md`](docs/SIMULATION_LOGIC.md).

</details>

### ✅ Accuracy

| Check                               |    Simulator    |   Exact   | Error |
| ----------------------------------- | :-------------: | :-------: | :---: |
| Default barrier (packet-averaged T) |     0.0537      |  0.0536   | +0.2% |
| Potential step, V₀ = 0.5 eV         |     0.8719      |  0.8716   |  0.0% |
| E = V₀ = 10 eV, 0.4 nm barrier      |     0.1058      |  0.1076   | −1.7% |
| Norm while scattering               | never increases | (unitary) |   —   |

These checks and 48 more run with `npm test`.

---

## 💻 Run locally

No build step is needed to run the app. It is plain HTML, CSS and JS modules.

```bash
git clone https://github.com/anandsharmacy/tunnelling_simulator_testing.git
cd tunnelling_simulator_testing
python3 -m http.server 8000      # any static server works
```

Then open **http://localhost:8000** (simulator) or **http://localhost:8000/numerical-mode.html**.

> [!NOTE]
> A static server can't run the `/api/explain` serverless function, so **Explain with AI** only works when deployed (or under `vercel dev`). Everything else works offline.

<details>
<summary><b>🛠️ Developer commands</b></summary>

```bash
npm install          # dev tooling only (Vitest, ESLint, Prettier, Tailwind)
npm test             # 51 tests: physics, units, readout, packet train, UI sync
npm run lint         # ESLint
npm run format       # Prettier
npm run build:css    # rebuild css/tailwind.css from src/styles/tailwind.css
npm run watch:css    # same, in watch mode
```

The tests drive the real engine headlessly, with no browser and no mocks; see [`js/utils/test-helpers.js`](js/utils/test-helpers.js).

</details>

<details>
<summary><b>📁 Project structure</b></summary>

```text
├── index.html                 # Simulator page (canvas, controls, info drawer)
├── numerical-mode.html        # Numerical Mode calculator page
├── components/                # Shared header & footer (loaded at runtime)
├── css/                       # styles.css, components.css, numerical-mode.css, tailwind.css
├── js/
│   ├── utils/simulation.js    # Physics engine: grid, CN solver, absorber, T/R, packet train, drawing
│   ├── utils/ui.js            # Event wiring, sliders, modals
│   ├── numerical-mode.js      # Analytic calculator + "Explain with AI" client
│   ├── mode-toggle.js         # Simulator ⇄ Numerical switch
│   ├── theme-toggle.js        # Light / dark theme (persisted)
│   └── utils/*.test.js        # Vitest suites
├── api/explain.js             # Vercel serverless function → Google Gemini
└── docs/                      # Engine docs, design reference, screenshots, plans
```

</details>

---

## ☁️ Deploying (Vercel)

1. Import the repo into [Vercel](https://vercel.com/). No build settings are needed; it's static, plus the `api/` function.
2. To enable **Explain with AI**, add these environment variables:

| Variable         | Required | Default            | Purpose                                                                    |
| ---------------- | :------: | ------------------ | -------------------------------------------------------------------------- |
| `GEMINI_API_KEY` |    ✅    | —                  | Google Gemini API key. It stays server-side and never reaches the browser. |
| `GEMINI_MODEL`   |          | `gemini-2.0-flash` | Gemini model to use.                                                       |

---

## ❓ FAQ

<details>
<summary><b>Why does the simulator give T ≈ 0.054 but Numerical Mode gives 0.0415 for the same electron?</b></summary>

Numerical Mode computes T for an electron with _exactly_ 0.72 eV, a single plane wave. The simulator uses a **wavepacket**, which is localised in space and therefore contains a spread of energies around 0.72 eV. Its higher-energy components tunnel much more easily, so the packet as a whole gets through slightly more. Averaged over the packet's energy spread, the exact answer is 0.0536, which the simulator matches to within 1%.

</details>

<details>
<summary><b>Why does T stop falling once the barrier is thicker than ~1.5 nm?</b></summary>

True tunneling falls off exponentially with width. But about 1.6% of the default packet has _more_ energy than the 1 eV barrier and simply passes over it. For thick barriers, that over-the-barrier part is all that is left, so T levels off near 0.005. A wider packet (larger σ in **Menu**) has a narrower energy spread, so less of it goes over the barrier and T keeps falling for longer.

</details>

<details>
<summary><b>Why does "Norm" go above 1?</b></summary>

Only with the continuous source switched on. Each packet carries probability 1, so the norm counts the packets currently in the box. With a single packet, the norm starts at 1 and only falls as probability leaves through the edges.

</details>

<details>
<summary><b>Why does T/R show "—"?</b></summary>

It's undefined at that moment: there's no barrier (free particle), or the continuous source hasn't yet had half a packet finish scattering.

</details>

<details>
<summary><b>"Explain with AI" does nothing locally. Why?</b></summary>

The explanation comes from a serverless function (`/api/explain`), which a plain static server can't run. Deploy to Vercel with `GEMINI_API_KEY` set, or run `vercel dev`.

</details>

---

## ⚠️ Known limitations

- **1D only:** this is a one-dimensional, single-particle, non-relativistic model.
- **Energy range:** 0.05–10 eV, where the grid and absorbing edges stay accurate.
- **Double barrier:** each wall is capped at about 3.9 nm.
- **Electrons only:** the simulator always models an electron. Other particles are available in Numerical Mode.

---

## 👤 Credits

Developed by **Anand Sharma** for **NMIMS University**, School of Technology Management & Engineering, Hyderabad Campus, under the supervision of **Dr. Soumyajit Seth**.

📧 anandsharmacy@gmail.com · 📄 [MIT License](LICENSE)
