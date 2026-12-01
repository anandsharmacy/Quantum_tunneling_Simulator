# DESIGN.md

> Quantum Tunneling Effect Simulator — Complete Design & Architecture Reference
> Maintained by: NMIMS University, School of Technology Management & Engineering, Hyderabad Campus
> Supervised by: Dr. Soumyajit Seth

---

## 1. Project Overview

### Project Name
**Quantum Tunneling Effect Simulator**

### Purpose
An interactive, browser-based physics simulator that visualises quantum mechanical tunneling — the phenomenon where a particle passes through a classically forbidden potential energy barrier. The simulator solves the Time-Dependent Schrödinger Equation (TDSE) numerically via the Crank–Nicolson implicit scheme and renders the wavefunction in real time on an HTML5 canvas. A companion Numerical Mode provides an exact/approximate analytic calculator for transmission and reflection probabilities, augmented by Gemini AI-generated explanations.

### Target Users
- Physics and engineering students (undergraduate / postgraduate)
- Academic instructors delivering quantum mechanics courses
- Researchers needing a quick tunneling probability calculator
- General science enthusiasts exploring quantum phenomena

### Main Objectives
1. Provide a real-time, visually rich simulation of wavepacket evolution through a potential barrier.
2. Offer exact analytic transmission calculations (tunneling and over-barrier) for multiple particle types.
3. Integrate AI-generated physical interpretation via Google Gemini.
4. Support both light and dark themes with full preference persistence.
5. Run entirely in the browser with zero user installation required.

### Key Features
- **Live TDSE simulation** using the Crank–Nicolson scheme (unconditionally stable, norm-preserving).
- **Four barrier types**: Single rectangular, double barrier, potential step, delta-like, free particle.
- **Scattering decomposition**: Incident, reflected, and transmitted wave components via FFT-based directional splitting.
- **Continuous source mode**: T/R averaged over the packet train.
- **Numerical Mode calculator**: Supports electron, proton, neutron, alpha particle; energy/length units conversion; exact transmission for E < U₀ and E ≥ U₀, with the high/wide-barrier approximation shown for comparison; relativistic-regime warnings.
- **AI explanation**: Gemini 2.0 Flash interprets numerical results.
- **Quick presets**: Alpha-decay and STM-like tunneling scenarios.
- **Theme toggle**: Light / dark mode with `localStorage` persistence.
- **Mode toggle**: One-click navigation between Simulator and Numerical pages.
- **Real-time footer stats**: T, R, E, ‖ψ‖², T vs R bar, simulation time and step counter.

### Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla HTML5, CSS3 (custom properties), ES Modules (JavaScript) |
| Physics engine | Custom Crank–Nicolson TDSE solver in pure JS (Float64Arrays) |
| Signal processing | Custom in-place FFT for directional wave splitting |
| Canvas rendering | HTML5 Canvas 2D API with DPR-aware scaling |
| Styling | Tailwind CSS (compiled) + custom `styles.css` + `components.css` |
| Typography | Google Fonts: Inter (UI), Crimson Pro (equations/readouts) |
| Backend / API | Serverless function (`api/explain.js`) — Vercel-compatible handler |
| AI | Google Gemini 2.0 Flash (`gemini-2.0-flash`) via REST API |
| Build tools | Tailwind CSS CLI, PostCSS, Autoprefixer |
| Linting / formatting | ESLint, Prettier |
| Testing | Vitest with `@fast-check/vitest` (property-based tests) |
| Hosting | Static file hosting (e.g., Vercel) with serverless function support |

---

## 2. Design Philosophy

### UI Principles
- **Minimal chrome**: The canvas simulation is the hero element; controls stay compact in a right sidebar.
- **Information on demand**: Educational content (equations, working process) lives behind a collapsible left drawer so it never clutters the simulation view.
- **Consistent red accent**: `#c0392b` (NMIMS brand red) is used for all primary interactive elements, creating a strong visual identity.
- **Crisp physics typography**: Equations and numeric readouts use *Crimson Pro* (serif) for legibility and academic feel; UI chrome uses *Inter* (sans-serif).

### UX Goals
- Zero configuration to get started — sensible defaults load instantly.
- Parameter changes take effect immediately (no page reload).
- The footer status bar provides constant real-time feedback on the simulation state.
- Drawer state persists across page loads via `localStorage`.

### Responsive Design Approach
The layout is a fixed `100vh` flex column (header → body → footer) designed for desktop-first use. The body row is a three-column flex: left nav | canvas | right controls. No mobile breakpoints are currently defined; the layout is intended for screens ≥ 900 px wide.

### Accessibility Considerations
- `aria-label` on the info drawer (`<nav aria-label="Information drawer">`).
- `aria-expanded` toggled on the drawer toggle button.
- `aria-controls` linking the toggle to the panel it controls.
- `for`/`id` associations on all form labels.
- `accent-color: var(--red)` on checkboxes for themed focus indication.
- **Note**: Full WCAG 2.1 compliance has not been formally audited; keyboard navigation and screen-reader testing is recommended before production deployment.

### Color Palette

| Token | Light value | Dark value | Usage |
|---|---|---|---|
| `--red` | `#c0392b` | `#c0392b` | Primary buttons, accents |
| `--red-l` | `#e74c3c` | `#e74c3c` | Hover state |
| `--red-h` | `#a93226` | `#a93226` | Pressed / dark variant |
| `--gray` | `#4a4e54` | `#293341` | Secondary buttons, left nav |
| `--blue` | `#2980b9` | `#4aa3df` | Speed slider, energy readout |
| `--green` | `#27ae60` | `#42c97a` | Transmission value |
| `--text` | `#1a1a2e` | `#e8edf7` | Body copy |
| `--text2` | `#4a4a6a` | `#c0cad9` | Secondary text |
| `--text3` | `#9a9ab0` | `#8e9bb2` | Labels, captions |
| `--white` | `#ffffff` | `#1a2330` | Card/modal surfaces |
| `--off` | `#f4f5f7` | `#0f141c` | Page background |
| `--border` | `#dde0e6` | `#2f3a4a` | Dividers, input borders |

### Wave Colors (canvas-rendered)

| Wave | Color |
|---|---|
| Potential V(x) | `#7c9ec5` (steel-blue) |
| Incident wave | `#d62728` (red) |
| Reflected wave | `#1a3fbf` (deep blue) |
| Transmitted wave | `#16a085` (teal) |
| Probability density \|ψ\|² | `#a263ea` (purple) |

### Typography
- **UI elements**: Inter 300/400/500/600/700
- **Equations & numeric readouts**: Crimson Pro 300/400/600, italic variants
- Base font size: browser default (16 px); UI uses `rem` units throughout.

### Spacing System
- Base gap unit: 10–14 px between flex children.
- Border radius: 8 px (inputs), 12–16 px (cards/panels), 14 px (buttons), 20+ px (modal, canvas wrapper).
- Button padding: 15 px 12 px (primary), 9 px (modal actions).

### Animation Philosophy
- Transitions are fast (0.14–0.25 s) and purposeful: button hover, drawer expand, toast slide-in/out.
- The simulation itself runs at `requestAnimationFrame` rate (~60 fps).
- No decorative motion; every animation communicates a state change.

### Loading States
- Header and footer are fetched asynchronously (`fetch("components/header.html")`); until loaded, the containers are empty but the simulation initialises immediately.
- The AI explanation panel shows "Gemini is interpreting the tunneling result…" while the API call is in flight.
- The Explain button text changes to "Thinking…" and is disabled during the request.

### Error States
- API failures render an error message inside the `#ai-explanation` panel with an `.is-error` class (red-tinted background).
- Numerical calculator validation errors render inside `#message-area` with `.error` class.
- Component fetch failures are logged to the console; the page degrades gracefully (no header/footer but simulation works).

---

## 3. Project Architecture

### Folder Structure

```
/
├── index.html                  # Main simulator page
├── numerical-mode.html         # Numerical calculator page
├── components/
│   ├── header.html             # Shared header fragment (fetched at runtime)
│   └── footer.html             # Shared footer fragment (fetched at runtime)
├── css/
│   ├── styles.css              # Core design system: tokens, layout, components
│   ├── components.css          # Header, footer, modal, toast, quick-slider styles
│   ├── numerical-mode.css      # Styles exclusive to numerical-mode.html
│   └── tailwind.css            # Compiled Tailwind output (utility classes)
├── js/
│   ├── theme-toggle.js         # Theme (light/dark) logic + localStorage
│   ├── mode-toggle.js          # Page navigation toggle (Simulator ↔ Numerical)
│   └── utils/
│       ├── simulation.js       # Physics engine + canvas renderer (core module)
│       ├── ui.js               # Event wiring for index.html
│       ├── simulation.*.test.js # Vitest test suites
│       └── ...
├── api/
│   └── explain.js              # Serverless handler: Gemini AI explanation
├── src/
│   └── styles/
│       └── tailwind.css        # Tailwind source (input for build)
├── package.json
├── tailwind.config.cjs
├── postcss.config.cjs
└── eslint.config.mjs
```

### Components
- **Header** (`components/header.html`): NMIMS logo shield, university name, page title, mode toggle switch, theme toggle switch. Loaded via `fetch` and injected into `#header-container`.
- **Footer** (`components/footer.html`): Real-time stats bar (T, R, E, ‖ψ‖², T vs R bar, time/step). Attribution line. Injected into `#footer-container`.

### Pages

| Page | File | Description |
|---|---|---|
| Simulator | `index.html` | Main simulation page with canvas, left info drawer, right controls panel |
| Numerical Calculator | `numerical-mode.html` | Analytic tunneling calculator with AI explanation |

### Routing
Client-side only. Navigation between pages uses `window.location.href`. The mode toggle in the header reads `window.location.pathname` to determine the active page and navigates accordingly.

### State Management
All state is held in module-level variables inside `simulation.js`:

| Variable | Type | Description |
|---|---|---|
| `k0` | `number` | Wave vector (momentum); energy = k0²/2 |
| `sigma` | `number` | Wavepacket spread σ |
| `V0_` | `number` | Barrier height (internal units, ≈ eV) |
| `Vw_` | `number` | Barrier width (nm) |
| `pot_type` | `string` | Barrier type: `single`, `double`, `step`, `delta`, `none` |
| `psiR / psiI` | `Float64Array` | Wavefunction real/imaginary parts |
| `running` | `boolean` | Animation running flag |
| `timeDependent` | `boolean` | TD vs TI mode |
| `stepsPerFrame` | `number` | Simulation speed (1–7) |
| `continuousSourceActive` | `boolean` | Repeating packet-train injection mode |
| `view_x_min / view_x_max` | `number` | Viewport pan/zoom bounds |
| `step` | `number` | Frame counter |

Theme preference is stored in `localStorage` under key `qp-theme-preference`.
Drawer open state is stored in `localStorage` under key `qt-info-drawer-open`.

### API Flow
```
Numerical Mode Page
  → user clicks "Explain with AI"
  → POST /api/explain (JSON payload with T, R, particle params)
  → api/explain.js validates payload
  → builds prompt → calls Gemini REST API
  → parses JSON response → returns { explanation: { summary, regime, interpretation, practicalNote } }
  → UI renders in #ai-explanation panel
```

### Authentication Flow
No user authentication. The Gemini API key is a server-side environment variable (`GEMINI_API_KEY`) — never exposed to the client.

---

## 4. Complete Page Breakdown

### 4.1 Simulator Page (`index.html`)

**Purpose**: Real-time quantum tunneling wavepacket simulation.

**Layout regions**:
- **Left nav / Info Drawer** — collapsible panel with three info sub-pages.
- **Center** — `<canvas id="simCanvas">` with overlaying info panels and the height toast.
- **Right controls** — vertical stack of buttons and sliders.
- **Footer** — live statistics bar.
- **Modals** — "Barrier Width & Type" modal, "Simulation Mode" modal (fixed overlays).

**User interactions**:
- Start / stop simulation.
- Adjust barrier height (V₀) via prompt dialog.
- Adjust barrier width and particle energy via inline sliders + number inputs.
- Set simulation speed (1×–7×).
- Open "Menu" modal to set barrier type, width, energy, σ, speed.
- Open "Mode" modal to switch TD/TI, toggle wave layers, enable continuous source.
- Zoom in/out/recenter the canvas viewport.
- Reset the simulation to defaults.
- View info panels (About, Equations, Working Process).
- Toggle light/dark theme.
- Navigate to Numerical Mode.
- Close the height-change educational toast.

**API calls**: None directly. (Footer stats are computed in `simulation.js`.)

**Validation**: Numeric inputs clamp values on `blur` using `sanitizeNumberInput` (defined in `ui.js`).

**Error handling**: Missing DOM elements guarded with optional chaining. Component fetch failures logged to console.

---

### 4.2 Numerical Mode Page (`numerical-mode.html`)

**Purpose**: Analytic calculation of transmission T, reflection R, decay constant β, penetration depth δ, de Broglie wavelength λ (relativistic), and γ parameter for a rectangular barrier, both below (tunneling) and above the barrier top. Optional AI-generated physical interpretation via Gemini.

**Layout regions**:
- **Inputs section** — particle type, energy (value + unit), barrier height (value + unit), barrier width (value + unit), action buttons, preset buttons.
- **Results section** — 7 result cards, AI analysis panel, formulae notes.

**User interactions**:
- Select particle type from dropdown.
- Enter energy, barrier height, barrier width with associated unit dropdowns.
- Click "Calculate" to run analytic computation.
- Click "Explain with AI" (enabled only after a valid calculation) to fetch Gemini interpretation.
- Click "Reset" to clear all inputs and results.
- Apply a preset ("Alpha decay" or "STM-like tunneling") to pre-fill inputs.

**API calls**: `POST /api/explain` — triggered by "Explain with AI".

**Validation**:
- All three numeric inputs must be positive and finite.
- E ≥ U₀ is computed with the over-barrier formula; β, γ and δ show `–` there.
- Invalid inputs render error messages in `#message-area`.

**Error handling**: API errors displayed inline in `#ai-explanation` panel. Network errors caught and shown as user-readable messages.

---

## 5. Component Documentation

### 5.1 Header (`components/header.html`)

**Purpose**: Global navigation and branding bar rendered on all pages.

**Sub-components**:

| Sub-component | Element | Description |
|---|---|---|
| NMIMS Shield logo | `.shield` div | Red shield with "NMIMS" + "EST. 1981" |
| Institution text | `.logo-meta` | University name, school, campus |
| Page title | `h1` inside `.header-center` | "Quantum Tunneling Effect Simulator" |
| Mode toggle | `#modeToggle` checkbox + `.switch` | Navigates Simulator ↔ Numerical |
| Theme toggle | `#themeToggle` checkbox + `.switch` | Switches light ↔ dark theme |

**Events**: Bound dynamically by `mode-toggle.js` and `theme-toggle.js` after the header HTML is injected. Uses `MutationObserver` + interval retry (max 30 × 200 ms) to handle async injection timing.

**Reusability**: Shared across `index.html` and `numerical-mode.html` via `fetch("components/header.html")`.

---

### 5.2 Footer (`components/footer.html`)

**Purpose**: Real-time simulation statistics bar (Simulator page only; renders but shows static `—` on Numerical page).

**Live readout elements**:

| ID | Label | Color | Updated by |
|---|---|---|---|
| `#sT` | Transmission T | green | `draw()` in simulation.js |
| `#sR` | Reflection R | red | `draw()` in simulation.js |
| `#sE` | Energy E (eV) | blue | `draw()` in simulation.js |
| `#sN` | Norm ‖ψ‖² | default text | `draw()` in simulation.js |
| `#bT` | T bar (width %) | green gradient | `draw()` in simulation.js |
| `#bR` | R bar (width %) | red gradient | `draw()` in simulation.js |
| `#tDisp` | Simulation time t | muted | `draw()` in simulation.js |
| `#stDisp` | Step counter | muted | `draw()` in simulation.js |

**Attribution**: "Built under the supervision of Dr. Soumyajit Seth"

---

### 5.3 Canvas Simulation (`#simCanvas`)

**Purpose**: Renders the time-evolving wavefunction and potential profile.

**Props (simulation parameters)**:
- `k0`: wave vector → particle energy E = k0²/2
- `V0_`: barrier height
- `Vw_`: barrier width
- `pot_type`: barrier shape
- `sigma`: wavepacket spread
- `stepsPerFrame`: render speed

**States**: `running`, `timeDependent`, `continuousSourceActive`

**Rendering pipeline** (per animation frame):
1. Clear canvas; fill background and plot area.
2. Draw grid lines (x at 40-unit intervals, y at computed nice tick step).
3. Draw axis labels.
4. Draw potential V(x) as filled region + outline.
5. Perform FFT directional split of ψ into positive-k (right-moving) and negative-k (left-moving) components.
6. Draw incident (red), reflected (blue), transmitted (teal) waves per visibility flags.
7. Optionally draw |ψ|² probability density (purple).
8. Draw zero line.
9. Draw legend box (top-right of plot area).
10. Compute T, R by region integration (or flux-based in continuous mode); update footer DOM elements.

**Dependencies**: `simulation.js` (full physics + rendering), `ui.js` (event wiring)

---

### 5.4 Info Drawer (`#info-drawer`)

**Purpose**: Collapsible left-side panel providing educational content about quantum tunneling.

**States**: collapsed (44 px wide) / expanded (170 px wide). State persisted in localStorage.

**Sub-panels** (shown one at a time as overlays on the canvas):
- `#panel-info` — conceptual explanation of quantum tunneling.
- `#panel-equation` — all equations used (TDSE, CN scheme, Gaussian, T/R, WKB).
- `#panel-working` — 8-step numbered process of how the simulator works.

**Events**: Toggle button `#btn-drawer-toggle` flips open/closed. Nav buttons `#btn-info`, `#btn-equation`, `#btn-working` show the corresponding panel.

---

### 5.5 Height Toast (`#height-toast`)

**Purpose**: Educational popup that appears when barrier height V₀ is changed, explaining the physical effect.

**States**: hidden (opacity 0, translateY 8px) / shown (`.show` class, opacity 1, translateY 0). Auto-dismisses after 5 seconds.

**Content variants**:
- **Increase** (delta > 0): Red title, lists 5-step explanation of why tunneling decreases.
- **Decrease** (delta < 0): Green title, explains why tunneling increases; handles V₀ → E and V₀ < E edge cases.

**Close control**: `#btn-close-toast` (✕ button, top-right of toast).

---

### 5.6 Barrier Width & Type Modal (`#m-width`)

**Purpose**: Modal dialog for configuring barrier type, width, particle energy, wavepacket spread σ, and simulation speed.

**Fields**:

| Field | ID | Type | Range | Default |
|---|---|---|---|---|
| Barrier type | `#i-pot` | select | 5 options | Single Rectangular |
| Barrier width (nm) | `#i-Vw` | number | 0.1–60 | 20 |
| Particle energy (eV) | `#i-Eev` | number | 0.001–50 | 0.0549 |
| Wavepacket spread σ | `#i-sig` | number | 2–14 | 5 |
| Sim speed | `#i-spd` range | range | 1–7 | 4 |

**Actions**: Apply (`#btn-apply-width`), Cancel (`#btn-cancel-width`), Close (`#btn-close-width`).

---

### 5.7 Simulation Mode Modal (`#m-mode`)

**Purpose**: Switch between Time-Dependent and Paused modes; control wave layer visibility; enable continuous source.

**Fields**:

| Field | ID | Type | Default |
|---|---|---|---|
| Simulation mode | `#i-mode` | select | Time-Dependent |
| Show incident wave | `#i-show-incident` | checkbox | checked |
| Show reflected wave | `#i-show-reflected` | checkbox | checked |
| Show transmitted wave | `#i-show-transmitted` | checkbox | checked |
| Show |ψ|² | `#i-show-probability` | checkbox | unchecked |
| Continuous source | `#i-continuous-source` | checkbox | unchecked |

**Actions**: Apply (`#btn-apply-mode`), Cancel (`#btn-cancel-mode`), Close (`#btn-close-mode`).

---

## 6. Button Documentation

### 6.1 Simulator Page Buttons

| Button | ID | Location | Purpose | Icon | Default State | Hover State | Click Behavior | API | Success | Failure | Navigation |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ▶ Simulator | `#btn-simulator` | Right controls, top | Start/resume simulation | ▶ | Red `.rbtn` | Lighter red, lift | Sets `running = true`, shows simulation canvas | None | Animation resumes | — | Hides info panels, shows canvas |
| ■ Stop | `#btn-stop` | Right controls, top | Pause simulation | ■ | Gray `.rbtn` | Darker gray | Sets `running = false` | None | Animation pauses | — | No navigation |
| Height (potential) V₀ | `#btn-open-height` | Right controls | Edit barrier potential V₀ | None | Red quick-param | Lighter red | Opens `window.prompt()` dialog | None | Updates V₀, rebuilds grid, shows toast | User cancels → no change | None |
| Zoom In | `#btn-zoom-in` | Right controls | Zoom in on canvas viewport | None | Gray `.rbtn.rbtn-sm` | Darker gray | Shrinks view range by 12.5% each side | None | Canvas re-renders zoomed | Does nothing if range < 20 | None |
| Zoom Out | `#btn-zoom-out` | Right controls | Zoom out canvas viewport | None | Gray `.rbtn.rbtn-sm` | Darker gray | Expands view range by 16.6% each side | None | Canvas re-renders | Clamps to domain bounds [−160, 160] | None |
| Auto zoom | `#btn-auto-zoom` | Canvas toolbar, between Zoom Out and Recenter | Toggle automatic viewport fitting | Magnifier; slash when off | Round `.icon-btn`, caption "Auto zoom: On/Off" | Lighter circle | Calls `setAutoZoomEnabled()`; sets `aria-pressed` | None | On: refits the view now and after width/height/energy changes. Off (default): x-view and vertical scale stay fixed | — | None |
| Recenter | `#btn-zoom-reset` | Right controls | Reset viewport to full domain | None | Gray `.rbtn.rbtn-sm` | Darker gray | Resets `view_x_min/max` to ±160 | None | Full domain shown | — | None |
| Menu | `#btn-open-width` | Right controls | Open Barrier Width & Type modal | None | Red `.rbtn` | Lighter red | Adds `.open` to `#m-width` backdrop | None | Modal appears | — | None |
| RESET | `#btn-reset` | Right controls | Full simulation reset | None | Gray `.rbtn` | Darker gray | Calls `resetSim()`, rebuilds grid, reinitialises ψ | None | Simulation restarts from t=0 | — | None |
| Time Dependent / Independent | `#btn-open-mode` | Right controls | Open Simulation Mode modal | None | Red `.rbtn` with badge | Lighter red | Syncs modal fields, opens `#m-mode` | None | Modal appears | — | None |
| Info | `#btn-info` | Left drawer | Show About panel | None | Gray nav-item | Gray-h | Shows `#panel-info`, hides others | None | Panel shown | — | None |
| Equation used | `#btn-equation` | Left drawer | Show Equations panel | None | Gray nav-item | Gray-h | Shows `#panel-equation` | None | Panel shown | — | None |
| Working Process | `#btn-working` | Left drawer | Show Working Process panel | None | Gray nav-item | Gray-h | Shows `#panel-working` | None | Panel shown | — | None |
| Info drawer toggle | `#btn-drawer-toggle` | Left drawer top | Expand/collapse info drawer | ›/‹ | Red toggle button | Lighter red | Toggles `.open` on `#info-drawer`; saves to localStorage | None | Drawer expands/collapses | — | None |
| Apply (width modal) | `#btn-apply-width` | Width modal | Apply barrier config changes | None | Red `.mok` | Lighter red | Calls `applyWidth()`, closes modal | None | New simulation starts | — | Modal closes |
| Cancel (width modal) | `#btn-cancel-width` | Width modal | Discard width modal changes | None | Off-white `.mcancel` | Border highlight | Closes modal without applying | None | Modal closes | — | None |
| ✕ (width modal) | `#btn-close-width` | Width modal | Close width modal | ✕ | Muted `.mclose` | White | Removes `.open` from `#m-width` | None | Modal closes | — | None |
| Apply (mode modal) | `#btn-apply-mode` | Mode modal | Apply mode & visibility changes | None | Red `.mok` | Lighter red | Calls `applyMode()`, closes modal | None | Mode/visibility updated | — | Modal closes |
| Cancel (mode modal) | `#btn-cancel-mode` | Mode modal | Discard mode modal changes | None | Off-white `.mcancel` | Border highlight | Closes modal without applying | None | Modal closes | — | None |
| ✕ (mode modal) | `#btn-close-mode` | Mode modal | Close mode modal | ✕ | Muted `.mclose` | White | Removes `.open` from `#m-mode` | None | Modal closes | — | None |
| ✕ (toast close) | `#btn-close-toast` | Height toast | Dismiss educational toast | ✕ | Ghost button inside toast | White | Removes `.show`, clears timer | None | Toast hidden | — | None |

---

### 6.2 Header Buttons / Toggles

| Control | ID | Type | Purpose | Click/Change Behavior | Persistence |
|---|---|---|---|---|---|
| Mode toggle | `#modeToggle` | Checkbox (styled as switch) | Navigate between Simulator and Numerical Mode | `checked=false` → `index.html`; `checked=true` → `numerical-mode.html` | None (stateless navigation) |
| "Simulator" label | `.mode-label.left` | Clickable `<span>` | Navigate to Simulator page | Sets `modeToggle.checked = false`, navigates | — |
| "Numerical" label | `.mode-label.right` | Clickable `<span>` | Navigate to Numerical Mode page | Sets `modeToggle.checked = true`, navigates | — |
| Theme toggle | `#themeToggle` | Checkbox (styled as switch) | Switch light ↔ dark theme | Applies `data-theme` attribute on `<html>`, saves to localStorage | `localStorage["qp-theme-preference"]` |
| "Light" label | `.theme-label.left` | Clickable `<span>` | Force light theme | Calls `applyTheme("light")` | localStorage |
| "Dark" label | `.theme-label.right` | Clickable `<span>` | Force dark theme | Calls `applyTheme("dark")` | localStorage |

---

### 6.3 Numerical Mode Buttons

| Button | ID | Location | Purpose | Default State | Click Behavior | API | Success | Failure |
|---|---|---|---|---|---|---|---|---|
| Calculate | `#btn-calc` | Input section | Run analytic tunneling calculation | Red `.rbtn`, always enabled | Reads form, calls `computeResults()`, renders to result cards | None | Result cards populated; "Explain with AI" enabled | Error message in `#message-area`; AI button stays disabled |
| Explain with AI | `#btn-explain` | Input section | Fetch Gemini AI interpretation | Gray `.rbtn`, **disabled** until valid calc | Calls `requestExplanation()` → POST `/api/explain` | POST `/api/explain` | AI analysis shown in `#ai-explanation` panel | Error message in `#ai-explanation` panel |
| Reset | `#btn-reset` | Input section | Clear all inputs and results | Gray `.rbtn`, always enabled | Clears inputs, resets results to `–`, disables AI button, re-applies default preset | None | Form and results cleared | — |
| Alpha decay preset | `[data-preset="alpha-decay"]` | Preset section | Load alpha decay scenario | Gray `.rbtn` | Calls `applyPreset("alpha-decay")`, fills all inputs | None | Inputs filled; description shown | — |
| STM-like tunneling preset | `[data-preset="stm"]` | Preset section | Load STM tunneling scenario | Gray `.rbtn` | Calls `applyPreset("stm")`, fills all inputs | None | Inputs filled; description shown | — |

---

## 7. Form Documentation

### 7.1 Inline Quick Controls (Simulator Page, Right Panel)

These are not a traditional form — they update state immediately on input without a submit step.

**Barrier Width Slider Panel**

| Field | ID | Type | Range | Default | Validation |
|---|---|---|---|---|---|
| Width (number input) | `#i-bw-main` | `<input type="number">` | 0.1–60 nm | 20.0 | Clamped on `change`/`blur` |
| Width (range slider) | `#r-bw-main` | `<input type="range">` | 0.1–60 | 20.0 | Direct binding |

On change: calls `setBarrierWidthNm()` → rebuilds V(x), CN matrices, and auto-zooms the viewport if Auto zoom is on.

**Particle Energy Slider Panel**

| Field | ID | Type | Range | Default | Validation |
|---|---|---|---|---|---|
| Energy (number input) | `#i-pe-main` | `<input type="number">` | 0.001–50 eV | 0.0549 | Clamped on `change`/`blur` |
| Energy (log range slider) | `#r-pe-main` | `<input type="range">` | 0–1000 (log-mapped) | 367 | Log conversion |

Log slider: `sliderPositionToEnergy()` maps 0–1000 → 0.001–50 eV logarithmically, giving fine control at low energies.

**Simulation Speed Control**

| Field | ID | Type | Range | Default |
|---|---|---|---|---|
| Speed slider | `#i-spd-main` | `<input type="range">` | 1–7 | 4 |
| Speed labels | `li[data-speed]` | Clickable list items | 1–7 | 4 (active) |

---

### 7.2 Barrier Width & Type Modal Form

| Field | ID | Type | Range | Default | Required |
|---|---|---|---|---|---|
| Barrier type | `#i-pot` | select | 5 options | `single` | Yes |
| Barrier width (nm) | `#i-Vw` | number | 0.1–60 | 20 | Yes |
| Particle energy (eV) | `#i-Eev` | number | 0.001–50 | 0.0549 | Yes |
| Wavepacket spread σ | `#i-sig` | number | 2–14 | 5 | Yes |
| Sim speed | `#i-spd` | range | 1–7 | 4 | Yes |

**Validation**: Applied on `blur` via `sanitizeNumberInput`. Values outside range are clamped silently.
**Submission**: "Apply" button calls `applyWidth()` which reads all five fields and rebuilds the full simulation state.
**Success**: Modal closes, simulation restarts with new parameters.
**Failure**: No server errors possible (pure client-side).

---

### 7.3 Numerical Calculator Form (`numerical-mode.html`)

| Field | ID | Type | Options / Range | Required | Validation |
|---|---|---|---|---|---|
| Particle type | `#particle-type` | select | Electron, Proton, Neutron, Alpha | Yes | Must match known mass |
| Particle energy E | `#energy-value` | number | > 0 | Yes | Must be positive finite |
| Energy unit | `#energy-unit` | select | eV, keV, MeV, J | Yes | Must be recognised |
| Barrier height U₀ | `#barrier-height-value` | number | > 0 | Yes | Must be positive finite |
| Barrier height unit | `#barrier-height-unit` | select | eV, keV, MeV, J | Yes | Must be recognised |
| Barrier width L | `#barrier-width-value` | number | > 0 | Yes | Must be positive finite |
| Barrier width unit | `#barrier-width-unit` | select | fm, pm, nm, Å, m | Yes | Must be recognised |

**Validation rules**:
- All numeric values must be positive and finite.
- If E ≥ U₀: T and R use the over-barrier formula; β, γ and δ show `–` (no evanescent decay).

**Error messages**: Displayed in `#message-area` div with `.error` class (red background).
**Info messages**: Displayed in `#message-area` with `.info` class — the regime and βL value, the high/wide-barrier approximation and its deviation from the exact T (βL ≥ 3), and relativistic or Klein-paradox warnings.

**Submission**: Click "Calculate" button. No server call — pure in-browser computation.
**Success**: 7 result cards populated with scientific notation values.
**Failure**: Error messages rendered; AI button remains disabled.

**AI submission flow**:
1. User clicks "Explain with AI" (only enabled after a valid Calculate).
2. `buildExplainPayload()` assembles the request body.
3. `POST /api/explain` is called.
4. Response is rendered in `#ai-explanation` panel.

---

## 8. Navigation Flow

### Header Navigation
- **NMIMS Logo/Text**: No link — static branding.
- **Mode toggle** (`#modeToggle`): `index.html` ↔ `numerical-mode.html`. The toggle reads current page from `window.location.pathname` and navigates on change.
- **"Simulator" / "Numerical" text labels**: Clickable shortcuts to the same toggle behavior.

### Left Drawer Navigation (Simulator Page)
- **Info button**: Shows `#panel-info` (About quantum tunneling).
- **Equation used**: Shows `#panel-equation`.
- **Working Process**: Shows `#panel-working`.
- **▶ Simulator button** (right panel): Hides all panels, returns to canvas view.

### Footer Links
None — footer is a status bar with no navigation links.


---

## 9. User Flow

### 9.1 First Visit
1. Browser loads `index.html`.
2. Theme is resolved from `localStorage` or system preference.
3. Header and footer components are fetched and injected.
4. Simulation initialises: grid built, CN matrices assembled, Gaussian wavepacket placed at x₀ ≈ −100, animation loop starts.
5. Canvas shows the wavepacket moving right toward the barrier.
6. Footer stats begin updating in real time.

### 9.2 Adjusting Barrier Height
1. Click the red "Height (potential) V₀" button.
2. A `window.prompt()` appears pre-filled with current V₀.
3. User enters new value (clamped 0.1–10).
4. `setBarrierPotential()` rebuilds V(x) and CN matrices.
5. Height toast slides in from bottom-right, explaining the physical effect.
6. Toast auto-dismisses after 5 s, or user clicks ✕.

### 9.3 Changing Simulation Mode
1. Click "Time Dependent / Independent" button.
2. Mode modal opens, pre-filled with current settings via `syncModeModalFields()`.
3. User selects mode, adjusts wave visibility checkboxes, optionally enables continuous source.
4. Click "Apply" → `applyMode()` runs. Badge on button updates to "T-DEPENDENT" or "PAUSED".
5. If continuous source is enabled: existing wavepacket is cleared, source injection begins ramping in over 200 steps.

### 9.4 Using Numerical Mode
1. Toggle the header switch to "Numerical" (or click "Numerical" label).
2. Page navigates to `numerical-mode.html`.
3. Alpha-decay preset is loaded by default.
4. User adjusts inputs or applies a different preset.
5. Click "Calculate" — results appear in 7 cards.
6. Click "Explain with AI" — Gemini is called; "Thinking…" state shown; explanation appears in panel.

### 9.5 Error Recovery
- **API failure** (Gemini down): Error message shown in the AI panel; user can retry by clicking "Explain with AI" again.
- **Invalid input** (non-numeric, out of range): Error in `#message-area`; results cleared; AI disabled.
- **Component load failure** (header/footer fetch 404): Console error; page remains functional without header/footer.

---

## 10. Backend Interaction

### 10.1 API Endpoint: `POST /api/explain`

**File**: `api/explain.js` (Vercel-compatible serverless handler)

**Method**: `POST`
**Content-Type**: `application/json`

**Request body schema**:
```json
{
  "particleType": "string",
  "energyLabel": "string",
  "barrierHeightLabel": "string",
  "barrierWidthLabel": "string",
  "T": "number",
  "log10T": "number | null",
  "R": "number",
  "ratio": "number",
  "gamma": "number | null",
  "delta": "number | null",
  "lambda": "number",
  "betaL": "number | null",
  "regime": "string",
  "messages": ["string"]
}
```

**Response (200)**:
```json
{
  "explanation": {
    "summary": "string",
    "regime": "string",
    "interpretation": "string",
    "practicalNote": "string"
  }
}
```

**Error responses**:

| Status | Cause |
|---|---|
| 400 | Missing/invalid fields in request body |
| 405 | Non-POST request method |
| 503 | `GEMINI_API_KEY` not configured on server |
| 502 | Gemini API unreachable or returned empty response |
| 500+ | Gemini returned its own error status |

### 10.2 Request Flow

```
Client (numerical-mode.js)
  → assembles payload via buildExplainPayload()
  → fetch("POST /api/explain", JSON.stringify(payload))

Server (api/explain.js)
  → normalizeBody(req.body)
  → validatePayload() — checks all required text/number fields
  → buildPrompt() — constructs Gemini instruction string
  → fetch Gemini REST API (gemini-2.0-flash)
  → extractTextFromGemini(data)
  → normalizeExplanation(text) — JSON.parse, sanitize each field
  → sendJson(res, 200, { explanation })
```

### 10.3 Gemini Configuration
- Model: `gemini-2.0-flash` (overridable via `GEMINI_MODEL` env var)
- Temperature: `0.2` (low, for deterministic scientific output)
- Max output tokens: `400`
- Response MIME type: `application/json`

### 10.4 Security Notes
- API key is accessed only server-side via `process.env.GEMINI_API_KEY`.
- All string fields from the request are sanitized with `sanitizeText()` (max 240 chars, whitespace collapsed) before being embedded in the prompt.
- All numeric fields validated with `isFiniteNumber()`.
- `escapeHtml()` used when rendering AI content into the DOM.

---

## 11. State Management

### Global Simulation State (simulation.js module scope)

| Variable | Description | Persistence |
|---|---|---|
| `k0` | Wave vector | In-memory; reset on `resetSim()` |
| `sigma` | Wavepacket spread | In-memory; set via modal |
| `V0_` | Barrier height | In-memory; set via prompt/sliders |
| `Vw_` | Barrier width | In-memory; set via sliders/modal |
| `pot_type` | Barrier type | In-memory; set via modal |
| `psiR, psiI` | Wavefunction arrays | In-memory Float64Array; reset on `initPsi()` |
| `running` | Animation flag | In-memory |
| `timeDependent` | TD/TI mode | In-memory |
| `stepsPerFrame` | Speed setting | In-memory |
| `continuousSourceActive` | Source injection flag | In-memory |
| `view_x_min/max` | Viewport bounds | In-memory; reset on `recenter()` |
| `step` | Frame counter | In-memory |
| `absorbedLeft/RightProb` | Accumulated absorbed probability | In-memory; cleared on reset |
| `leftFluxAccum, rightFluxAccum` | Flux accumulators (continuous mode) | In-memory; cleared on reset |

### Local Storage

| Key | Type | Description |
|---|---|---|
| `qp-theme-preference` | `"light"` \| `"dark"` | User's selected theme |
| `qt-info-drawer-open` | `"1"` \| `"0"` | Info drawer open/closed state |

### Session / Cookies
None used.

### Numerical Mode State (numerical-mode.js module scope)

| Variable | Description |
|---|---|
| `lastExplainPayload` | Last valid calculation result payload; `null` if no valid calc or after reset |
| `explainRequestToken` | Incrementing token to cancel stale AI requests |

---

## 12. Security

### Input Validation
- All numeric inputs are validated with `Number.isFinite()` and range-clamped before use.
- String inputs from the API request body pass through `sanitizeText()` which trims, collapses whitespace, and truncates to safe lengths.
- The `escapeHtml()` function is applied to all AI-generated content before injecting into the DOM, preventing XSS from the AI response.

### XSS Prevention
- AI explanation content is HTML-escaped before rendering (`escapeHtml`).
- No `innerHTML` is used with user-controlled data except after escaping.
- Preset descriptions are set via `textContent`, not `innerHTML`.

### CSRF Protection
- The API endpoint only accepts `POST` requests.
- No CSRF tokens are implemented — **Assumed Behavior**: a deployment on Vercel with CORS restrictions on the serverless function would mitigate cross-origin requests.

### API Key Protection
- `GEMINI_API_KEY` is a server-side environment variable, never bundled into client-side JavaScript.

### SQL Injection Prevention
- No database is used. Not applicable.

### Secure API Communication
- All API calls use HTTPS in production.
- The Gemini URL is constructed as a template literal — the API key is appended as a query parameter (Gemini's standard auth mechanism).

---

## 13. Responsive Design

The project is designed exclusively for desktop/laptop screens. No responsive breakpoints are defined in the CSS.

| Viewport | Behavior |
|---|---|
| Desktop (≥ 1200 px) | Full three-column layout; all controls visible |
| Laptop (900–1199 px) | Layout may be tight but functional |
| Tablet (< 900 px) | **Not supported** — layout will overflow horizontally |
| Mobile (< 600 px) | **Not supported** — controls and canvas not usable |

**Recommended minimum**: 960 px wide, 600 px tall.

The canvas uses a `ResizeObserver` to fill its container at any size, with DPR-aware scaling for crisp rendering on HiDPI displays (capped at 3×).

---

## 14. Animations

### Hover Animations
- **All `.rbtn` buttons**: `background` 0.14 s ease, `transform translateY(-1px)` 0.1 s, `box-shadow` 0.14 s.
- **`.rbtn:active`**: `transform translateY(0)` — snap back.
- **`.nav-item`**: `background` 0.18 s, `color` 0.18 s.
- **Height ±/Speed ± buttons**: `transform scale(1.04)` on hover; `scale(0.97)` on active.
- **Toast close button**: `color` transition to white.

### Drawer Animation
- Left info drawer: `width` 0.24 s ease, `box-shadow` 0.24 s ease on the container.
- Panel content: `opacity` 0.18 s ease + `transform translateX` 0.24 s ease.
- Toggle icon (›/‹): `transform rotate(180deg)` 0.24 s ease when drawer opens.

### Toast Animation
- Height toast: `opacity` 0.25 s + `transform translateY(8px → 0)` 0.25 s when `.show` class is added. Reverse on hide.

### Modal Animation
- Modals use `display: none → flex` via `.open` class. No CSS transition — instant. **(Opportunity for improvement: add a fade/scale transition.)**

### Canvas Animation
- Runs at `requestAnimationFrame` (~60 fps).
- Each frame advances `stepsPerFrame` physics steps (1–7) then redraws.
- T vs R bar widths animate via `transition: width 0.2s`.

### Loading Animations (AI Panel)
- No spinner animation currently — the panel text changes to "Gemini is interpreting…" while loading. **(Opportunity: add a CSS spinner via `.is-loading` class.)**

---

## 15. Error Handling

### Validation Errors
- **Simulator page**: Numeric inputs are silently clamped on blur. No inline error messages shown.
- **Numerical Mode**: Errors are collected in a `messages` array and rendered in `#message-area` with `.error` class (red background, red border-left).

### API Failures
- **Network error**: Caught in the `catch` block; "Unable to reach Gemini right now." rendered in the AI panel with `.is-error` class.
- **HTTP error**: Error message from `data.error` (or a fallback) shown in the AI panel.
- **Empty Gemini response**: "Gemini returned an empty response." shown.
- **Missing API key**: Server returns 503 with "Gemini API key is not configured on the server." — shown to user in AI panel.

### Component Load Failures
- If `components/header.html` or `components/footer.html` fetch fails, the error is `console.error`-ed and the `#header-container` / `#footer-container` remain empty. The application continues to function.

### 404 Pages
- No custom 404 page is defined. The hosting platform (e.g., Vercel) will serve a default 404.

### Empty States
- Result cards show `–` by default and after a reset.
- AI panel shows "Calculate first, then use Explain with AI." by default.
- Footer stats show `—` on Numerical Mode page.

### Offline Behavior
- No service worker / offline support. The simulation itself is pure client-side and will continue to run after initial load, but the AI feature requires network access.

### Stale Request Handling
The AI explanation uses a `explainRequestToken` counter. Each new request increments the token; the response handler checks if the token still matches before updating the UI, discarding stale responses from concurrent requests.

---

## 16. Performance

### Canvas Rendering
- **DPR scaling**: Canvas backing store is scaled by `window.devicePixelRatio` (capped at 3) for crisp HiDPI rendering without blurry upscaling.
- **ResizeObserver**: Used instead of `window.resize` event for precise container size tracking.
- **CSS pixel drawing**: All drawing commands use CSS pixel coordinates; the DPR transform is applied once via `ctx.setTransform`.
- **`{ alpha: false, desynchronized: true }`** context options on the 2D context reduce compositing overhead.

### Physics Performance
- **Float64Array**: All wavefunction and matrix data stored in typed arrays for cache-friendly memory layout and fast numerical operations.
- **Thomas algorithm**: O(N) complex tridiagonal solver instead of O(N³) general matrix inversion.
- **FFT**: Custom in-place Cooley-Tukey FFT for directional wave splitting — O(N log N).
- **CN matrix precomputation**: The forward-sweep coefficients (`cpR`, `cpI`) are precomputed once per configuration change, not per frame.
- **Norm clamp**: Applied every 40 steps, not every frame, to reduce overhead.
- **Grid size**: N = 700 points — a balance between accuracy and frame-rate.

### Bundle Size
- No bundler is used. Each script is loaded as an ES module directly.
- Tailwind CSS is pre-compiled and minified (`build:css` script).
- No external JavaScript libraries — all simulation, FFT, and UI logic is handwritten.

### Lazy Loading
- Header and footer components are fetched asynchronously but not lazily — they load on every page load. This is acceptable given their small size (~1 KB each).

### Code Splitting
- The physics engine (`simulation.js`) and UI wiring (`ui.js`) are separate modules, preventing the numerical mode page from loading simulation code unnecessarily.

### Image Optimization
- No images are used in the runtime UI (the NMIMS shield is pure CSS).

### SEO
- Basic: `<title>` and `<meta charset>` are set. No `<meta description>`, Open Graph, or structured data. Not a primary concern for an internal academic tool.

---

## 17. Future Improvements

### Physics / Simulation
- [ ] 2D potential barriers and double-slit diffraction patterns.
- [ ] Non-rectangular barrier profiles (Gaussian, triangular, harmonic oscillator).
- [ ] Multi-barrier / superlattice configurations.
- [ ] Complex potential for resonance tunneling (Fabry-Pérot analogy).
- [ ] Exportable wavefunction data (CSV/JSON download).
- [ ] WebAssembly (WASM) port of the CN solver for ~10× performance improvement.

### UI / UX
- [ ] Mobile-responsive layout with a simplified control drawer.
- [ ] Modal open/close animations (fade + scale).
- [ ] CSS spinner in the AI loading state.
- [ ] Keyboard shortcuts (Space = start/stop, R = reset, Z = zoom reset).
- [ ] Shareable URL state (encode parameters in query string).
- [ ] Print / export current simulation frame as PNG.
- [ ] Tooltip help text on each control.
- [ ] Full WCAG 2.1 AA accessibility audit and remediation.

### Numerical Mode
- [x] Over-barrier scattering formulas (E ≥ U₀ regime).
- [ ] WKB approximation with display of comparison vs exact.
- [ ] Arbitrary barrier shape input (numerical integration).
- [ ] Export calculation results as PDF or LaTeX.
- [ ] History of recent calculations.

### Infrastructure
- [ ] `GEMINI_API_KEY` validation at startup with a clear deployment error message.
- [ ] Rate limiting on `/api/explain` to prevent abuse.
- [ ] Response caching for identical calculation inputs.
- [ ] Error monitoring (e.g., Sentry integration).
- [ ] CI/CD pipeline with automated test runs (`vitest --run`) and lint checks.
- [ ] Progressive Web App (PWA) manifest + service worker for offline use.

---

## 18. Appendix

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes (for AI feature) | Google Gemini API key — server-side only |
| `GEMINI_MODEL` | No | Override Gemini model name (default: `gemini-2.0-flash`) |

### Build Commands

```bash
# Install dependencies
npm install

# Build (minify) Tailwind CSS
npm run build:css

# Watch Tailwind CSS for changes during development
npm run watch:css

# Format all files with Prettier
npm run format

# Lint with ESLint
npm run lint

# Run tests (single pass, no watch mode)
npm test
```

### Running Locally

```bash
# Using Python (built-in, no install required)
python3 -m http.server 3000
# → http://localhost:3000

# Using Node.js serve package
npx serve . -p 3000
```

> **Note**: The `/api/explain` serverless function requires a Vercel-like environment to run. When serving locally with Python, the AI "Explain with AI" feature will return a network error. Use the Vercel CLI (`vercel dev`) for full local functionality including the API.

### Deployment

**Assumed Behavior** — The project is structured for Vercel deployment:
1. Connect the GitHub repository to a Vercel project.
2. Set the `GEMINI_API_KEY` environment variable in Vercel project settings.
3. Vercel automatically detects `api/explain.js` as a serverless function.
4. Static files are served from the root; `api/*` routes are handled as functions.
5. `npm run build:css` should be run as part of the build step, or the compiled `css/tailwind.css` should be committed to the repository.

### Dependencies

**Dev dependencies** (from `package.json`):

| Package | Version | Purpose |
|---|---|---|
| `tailwindcss` | ^3.4.19 | Utility CSS framework |
| `autoprefixer` | ^10.5.0 | CSS vendor prefixes |
| `postcss` | ^8.5.14 | CSS transformation pipeline |
| `eslint` | ^10.0.2 | JavaScript linting |
| `@eslint/js` | ^10.0.1 | ESLint core rules |
| `prettier` | ^3.8.1 | Code formatter |
| `vitest` | ^4.1.0 | Test runner |
| `@fast-check/vitest` | ^0.3.0 | Property-based testing integration |
| `fast-check` | ^4.6.0 | Property-based testing library |

**No runtime dependencies** — the application has zero npm packages loaded in the browser.

### External Services

| Service | Usage | Fallback behavior |
|---|---|---|
| Google Gemini API | AI explanation of tunneling results | Error message shown; core calculator still works |
| Google Fonts (Inter + Crimson Pro) | Typography | Browser falls back to `sans-serif` / `serif` |

### Test Files

| File | Coverage area |
|---|---|
| `simulation.autoscale.test.js` | `autoZoomBarrier()` zoom behavior |
| `simulation.continuous-source.test.js` | Continuous source injection and flux T/R |
| `simulation.exploratory.test.js` | Exploratory / property-based simulation tests |
| `simulation.fix-check.test.js` | Regression tests for specific bug fixes |
| `simulation.preservation.test.js` | Norm preservation during CN evolution |
| `simulation.reset.test.js` | `resetSim()` correctness |
