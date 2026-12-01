import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  autoZoomBarrier,
  buildCN,
  buildGrid,
  buildV,
  draw,
  getViewportBounds,
  initCanvas,
  initPsi,
  isAutoZoomEnabled,
  recenter,
  resize,
  setAutoZoomEnabled,
  setBarrierPotential,
  setBarrierWidthNm,
  setParticleEnergyEv,
  zoomIn,
  zoomOut,
} from "./simulation.js";
import { loadScenario } from "./test-helpers.js";

function createElement(overrides = {}) {
  return {
    value: "",
    checked: false,
    textContent: "",
    ...overrides,
  };
}

function installDom(elements) {
  globalThis.document = {
    getElementById(id) {
      return elements[id] ?? null;
    },
  };
}

describe("smart barrier auto-scaling", () => {
  const originalDocument = globalThis.document;

  beforeEach(() => {
    installDom({
      "i-Vw": createElement({ value: "20.0" }),
      "i-Eev": createElement({ value: "0.0549" }),
      "i-sig": createElement({ value: "5.0" }),
      "i-spd": createElement({ value: "4" }),
      "i-spd-main": createElement({ value: "4" }),
      "spd-live": createElement({ textContent: "4" }),
      "spd-live-main": createElement({ textContent: "4" }),
      "v0-live": createElement({ textContent: "1.00" }),
    });

    buildGrid();
    buildV();
    buildCN();
    initPsi();
    setAutoZoomEnabled(true); // these tests exercise auto zoom; it is off by default
    recenter();
  });

  afterEach(() => {
    setAutoZoomEnabled(false);
    globalThis.document = originalDocument;
  });

  it("leaves the view alone while auto zoom is off and refits when turned on", () => {
    setAutoZoomEnabled(false);
    recenter();
    setBarrierWidthNm(0.1);
    setParticleEnergyEv(0.5);
    setBarrierPotential(2.0);
    expect(getViewportBounds().range).toBeCloseTo(320, 6);

    setAutoZoomEnabled(true);
    expect(getViewportBounds().range).toBeCloseTo(270, 6);
  });

  // Narrow barriers zoom in only as far as keeps the packet start in view:
  // range = 2·(|x0| + 3σ) = 2·(120 + 15) = 270 for the default σ = 5.
  it("auto-fits the viewport for extremely narrow barriers", () => {
    setBarrierWidthNm(0.1);

    const viewport = getViewportBounds();
    expect(viewport.range).toBeCloseTo(270, 6);
    expect(viewport.center).toBeCloseTo(0, 1);
  });

  it("reapplies the smart fit after energy or potential updates", () => {
    setBarrierWidthNm(0.1);
    recenter();
    setParticleEnergyEv(-0.4);

    let viewport = getViewportBounds();
    expect(viewport.range).toBeCloseTo(270, 6);
    expect(viewport.center).toBeCloseTo(0, 1);

    recenter();
    setBarrierPotential(1.0);

    viewport = getViewportBounds();
    expect(viewport.range).toBeCloseTo(270, 6);
    expect(viewport.center).toBeCloseTo(0, 1);
  });

  it("keeps manual zoom centered on the barrier and clamped to the domain", () => {
    setBarrierWidthNm(0.1);
    recenter();
    zoomIn();

    let viewport = getViewportBounds();
    expect(viewport.range).toBeCloseTo(240, 6);
    expect(viewport.center).toBeCloseTo(0, 1);

    autoZoomBarrier();
    zoomOut();
    zoomOut();
    zoomOut();
    zoomOut();

    viewport = getViewportBounds();
    expect(viewport.center).toBeCloseTo(0, 1);
    expect(viewport.min).toBeGreaterThanOrEqual(-160);
    expect(viewport.max).toBeLessThanOrEqual(160);
    expect(viewport.range).toBeLessThanOrEqual(320);
  });
});

describe("auto zoom off freezes the vertical scale", () => {
  const original = { document: globalThis.document, window: globalThis.window };
  afterEach(() => {
    setAutoZoomEnabled(false);
    Object.assign(globalThis, original);
  });

  it("lets barrier-height changes show on screen", () => {
    loadScenario();
    // Recording 2D context: remembers where the "V₀ = …" label is drawn.
    let labelY = null;
    const ctx = new Proxy(
      {},
      {
        get: (t, k) =>
          k === "fillText"
            ? (text, x, y) => {
                if (String(text).startsWith("V₀")) labelY = y;
              }
            : k === "measureText"
              ? () => ({ width: 40 })
              : (t[k] ??= () => {}),
        set: (t, k, v) => ((t[k] = v), true),
      },
    );
    const canvas = {
      getContext: () => ctx,
      parentElement: {
        getBoundingClientRect: () => ({ width: 800, height: 400 }),
      },
    };
    globalThis.window = { devicePixelRatio: 1, addEventListener() {} };
    const getEl = globalThis.document.getElementById;
    globalThis.document.getElementById = (id) =>
      id === "simCanvas" ? canvas : getEl(id);
    initCanvas();
    resize();

    // Auto zoom starts off: the very first frame must already fix the scale.
    expect(isAutoZoomEnabled()).toBe(false);
    draw();
    const off1 = labelY;
    setBarrierPotential(0.5);
    draw();
    expect(labelY).toBeGreaterThan(off1 + 20); // off: half-height barrier sits lower

    setAutoZoomEnabled(true);
    setBarrierPotential(1);
    draw();
    const on1 = labelY;
    setBarrierPotential(0.5);
    draw();
    expect(labelY).toBeCloseTo(on1, 6); // on: barrier rescaled to the same height
  });
});
