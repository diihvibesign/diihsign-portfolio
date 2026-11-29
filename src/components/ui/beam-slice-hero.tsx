import { useEffect, useId, useRef, useState } from "react";
import * as THREE from "three";
import { motion } from "motion/react";

export interface BeamSliceHeroProps {
  ready: boolean;
  onIntroComplete?: () => void;
  tagline?: string;
  revealHeadline?: string;
  className?: string;
}

const SLICE_ANGLE_DEG = 7; // Ascending left-to-right diagonal slash (-7deg in CSS coords)
const SLICE_TAN = Math.tan((SLICE_ANGLE_DEG * Math.PI) / 180);
const FOV = 35;
const SAMPLES = 240;

const SVG_W = 640;
const SVG_H = 210;
const BASELINE_Y = 142;

const clamp01 = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Pre-allocated math helpers for zero GC in the WebGL animation loop
const _op = new THREE.Vector3();
const _ot = new THREE.Vector3();
const _up = new THREE.Vector3();
const _side = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _vp = new THREE.Vector3();
const _headPos = new THREE.Vector3();
const _headTan = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0);

interface SealRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface HandwritingStroke {
  d: string;
  width: number;
  weight: number; // relative time share
  purple: boolean;
  isDot?: boolean;
  seal?: SealRect;
}

interface DotBlocker {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

interface HandwritingPlan {
  bodyStrokes: HandwritingStroke[];
  dotBlockers: DotBlocker[];
  dotStrokes: HandwritingStroke[];
}

interface InkBounds {
  minX: number; // relative to glyph origin x
  maxX: number;
  minY: number; // absolute SVG viewBox y (baseline = BASELINE_Y)
  maxY: number;
}

interface MeasuredI {
  dotOffsetX: number;
  dotY: number;
  dotRx: number;
  dotRy: number;
  stemMinX: number;
  stemMaxX: number;
  stemTop: number;
  stemBottom: number;
}

interface GlyphBox {
  originX: number;
  L: number;
  R: number;
  T: number;
  B: number;
}

function measureSoloGlyphCanvas(
  ctx: CanvasRenderingContext2D,
  ch: string,
  cw: number,
  chH: number,
  originX: number
): InkBounds | null {
  ctx.clearRect(0, 0, cw, chH);
  ctx.fillText(ch, originX, BASELINE_Y);
  const data = ctx.getImageData(0, 0, cw, chH).data;
  let minX = cw;
  let maxX = -1;
  let minY = chH;
  let maxY = -1;

  for (let y = 0; y < chH; y++) {
    const rowOff = y * cw * 4;
    for (let x = 0; x < cw; x++) {
      if (data[rowOff + x * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return {
    minX: minX - originX,
    maxX: maxX - originX,
    minY,
    maxY,
  };
}

function measureSoloIGlyph(
  ctx: CanvasRenderingContext2D,
  cw: number,
  chH: number,
  originX: number
): MeasuredI | null {
  ctx.clearRect(0, 0, cw, chH);
  ctx.fillText("i", originX, BASELINE_Y);
  const data = ctx.getImageData(0, 0, cw, chH).data;

  // Scan row-by-row to separate the floating dot island from the vertical stem
  const rowHasInk = new Uint8Array(chH);
  const rowMinX = new Int16Array(chH).fill(cw);
  const rowMaxX = new Int16Array(chH).fill(-1);

  for (let y = 0; y < chH; y++) {
    const rowOff = y * cw * 4;
    for (let x = 0; x < cw; x++) {
      if (data[rowOff + x * 4 + 3] > 10) {
        rowHasInk[y] = 1;
        if (x < rowMinX[y]) rowMinX[y] = x;
        if (x > rowMaxX[y]) rowMaxX[y] = x;
      }
    }
  }

  // Find contiguous vertical ink bands
  const bands: { y0: number; y1: number; minX: number; maxX: number }[] = [];
  let y = 0;
  while (y < chH) {
    if (!rowHasInk[y]) {
      y++;
      continue;
    }
    const y0 = y;
    let bMinX = cw;
    let bMaxX = -1;
    while (y < chH && rowHasInk[y]) {
      if (rowMinX[y] < bMinX) bMinX = rowMinX[y];
      if (rowMaxX[y] > bMaxX) bMaxX = rowMaxX[y];
      y++;
    }
    bands.push({ y0, y1: y - 1, minX: bMinX, maxX: bMaxX });
  }

  if (bands.length < 2) return null;
  const dotBand = bands[0];
  const stemBand = bands[bands.length - 1];

  return {
    dotOffsetX: (dotBand.minX + dotBand.maxX) * 0.5 - originX,
    dotY: (dotBand.y0 + dotBand.y1) * 0.5,
    dotRx: Math.max(4, (dotBand.maxX - dotBand.minX) * 0.5),
    dotRy: Math.max(4, (dotBand.y1 - dotBand.y0) * 0.5),
    stemMinX: stemBand.minX - originX,
    stemMaxX: stemBand.maxX - originX,
    stemTop: stemBand.y0,
    stemBottom: stemBand.y1,
  };
}

// Fallback glyph boxes matching Style Script at 152px centered at x=320
const FALLBACK_ORIGINS = [118, 212, 246, 280, 338, 386, 420, 474];
const FALLBACK_BOXES: GlyphBox[] = [
  { originX: 118, L: 112, R: 212, T: 36, B: 146 }, // D
  { originX: 212, L: 212, R: 246, T: 84, B: 144 }, // i1
  { originX: 246, L: 246, R: 280, T: 84, B: 144 }, // i2
  { originX: 280, L: 278, R: 342, T: 34, B: 145 }, // h
  { originX: 338, L: 336, R: 388, T: 82, B: 145 }, // s
  { originX: 386, L: 386, R: 420, T: 84, B: 144 }, // i3
  { originX: 420, L: 404, R: 476, T: 82, B: 196 }, // g
  { originX: 474, L: 472, R: 540, T: 82, B: 145 }, // n
];

const FALLBACK_I: MeasuredI = {
  dotOffsetX: 24,
  dotY: 64,
  dotRx: 7,
  dotRy: 7,
  stemMinX: 0,
  stemMaxX: 34,
  stemTop: 84,
  stemBottom: 144,
};

function buildPlanFromMeasurements(
  boxes: GlyphBox[],
  iMetrics: MeasuredI
): HandwritingPlan {
  const f = (n: number) => n.toFixed(1);
  const [gD, gI1, gI2, gH, gS, gI3, gG, gN] = boxes;

  const wD = Math.max(20, gD.R - gD.L);
  const hD = Math.max(20, gD.B - gD.T);
  const wH = Math.max(20, gH.R - gH.L);
  const hH = Math.max(20, gH.B - gH.T);
  const wS = Math.max(20, gS.R - gS.L);
  const hS = Math.max(20, gS.B - gS.T);
  const wG = Math.max(20, gG.R - gG.L);
  const hG = Math.max(20, gG.B - gG.T);
  const wN = Math.max(20, gN.R - gN.L);
  const hN = Math.max(20, gN.B - gN.T);

  const iIndices = [gI1, gI2, gI3];
  const dotBlockers: DotBlocker[] = iIndices.map((gi) => {
    const cx = gi.originX + iMetrics.dotOffsetX;
    const cy = iMetrics.dotY;
    const rx = iMetrics.dotRx + 5;
    // Clamp blocker bottom strictly above the i stem so it NEVER bites into the stem
    const maxRy = Math.max(4, iMetrics.stemTop - cy - 2.5);
    const ry = Math.min(iMetrics.dotRy + 5, maxRy);
    return { cx, cy, rx, ry };
  });

  const makeIStemStroke = (gi: GlyphBox, purple: boolean): HandwritingStroke => {
    const sL = gi.originX + iMetrics.stemMinX;
    const sR = gi.originX + iMetrics.stemMaxX;
    const sW = Math.max(12, sR - sL);
    const sT = iMetrics.stemTop;
    const sB = iMetrics.stemBottom;
    return {
      d: `M ${f(sL + sW * 0.62)} ${f(sT + 4)} Q ${f(sL + sW * 0.42)} ${f((sT + sB) * 0.52)} ${f(sL + sW * 0.34)} ${f(sB - 4)} Q ${f(sL + sW * 0.72)} ${f(sB + 1)} ${f(sR + 2)} ${f(sB - 10)}`,
      width: Math.max(28, sW * 0.92),
      weight: 0.72,
      purple,
      seal: {
        x: sL - 4,
        y: sT - 3,
        w: sW + 8,
        h: sB - sT + 10,
      },
    };
  };

  // X-height top measured from lowercase 's' & 'n'
  const xTop = Math.min(gS.T, gN.T, iMetrics.stemTop);

  const bodyStrokes: HandwritingStroke[] = [
    // 1. Capital D — vertical cursive downstroke
    {
      d: `M ${f(gD.L + wD * 0.44)} ${f(gD.T + 4)} Q ${f(gD.L + wD * 0.26)} ${f(gD.T + hD * 0.52)} ${f(gD.L + wD * 0.12)} ${f(gD.B - 2)}`,
      width: Math.max(40, wD * 0.42),
      weight: 0.95,
      purple: true,
    },
    // 2. Capital D — sweeping top flourish & wide bowl (seals 100% of D cleanly as stroke ends)
    {
      d: `M ${f(gD.L + wD * 0.04)} ${f(gD.T + hD * 0.18)} C ${f(gD.L + wD * 0.48)} ${f(gD.T - 6)} ${f(gD.R + 4)} ${f(gD.T + hD * 0.08)} ${f(gD.R - 2)} ${f(gD.T + hD * 0.50)} C ${f(gD.R - 4)} ${f(gD.B + 4)} ${f(gD.L + wD * 0.42)} ${f(gD.B + 6)} ${f(gD.L + wD * 0.06)} ${f(gD.B - hD * 0.12)}`,
      width: Math.max(44, wD * 0.48),
      weight: 2.05,
      purple: true,
      seal: {
        x: gD.L - 10,
        y: gD.T - 10,
        w: wD + 16,
        h: hD + 20,
      },
    },
    // 3. First 'i' stem (dot blocked by Layer 3 until finale)
    makeIStemStroke(gI1, true),
    // 4. Second 'i' stem
    makeIStemStroke(gI2, true),
    // 5. 'h' — tall ascender loop, downstroke, cursive arch & exit tail
    {
      d: `M ${f(gH.L + wH * 0.22)} ${f(xTop + 18)} C ${f(gH.L + wH * 0.48)} ${f(gH.T + hH * 0.28)} ${f(gH.L + wH * 0.72)} ${f(gH.T + 2)} ${f(gH.L + wH * 0.52)} ${f(gH.T + 2)} C ${f(gH.L + wH * 0.34)} ${f(gH.T + 2)} ${f(gH.L + wH * 0.20)} ${f(gH.T + hH * 0.54)} ${f(gH.L + wH * 0.14)} ${f(gH.B - 2)} C ${f(gH.L + wH * 0.30)} ${f(xTop + 6)} ${f(gH.L + wH * 0.70)} ${f(xTop + 2)} ${f(gH.L + wH * 0.66)} ${f(gH.B - 14)} C ${f(gH.L + wH * 0.64)} ${f(gH.B + 2)} ${f(gH.R - 4)} ${f(gH.B + 2)} ${f(gH.R + 2)} ${f(gH.B - 14)}`,
      width: Math.max(40, wH * 0.56),
      weight: 2.0,
      purple: true,
      seal: {
        x: gH.L - 6,
        y: gH.T - 10,
        w: wH + 12,
        h: hH + 20,
      },
    },
    // 6. 's' — cursive entry, upper peak, curved belly & exit connector
    {
      d: `M ${f(gS.L + wS * 0.18)} ${f(gS.B - 14)} Q ${f(gS.L + wS * 0.56)} ${f(gS.T + 2)} ${f(gS.L + wS * 0.72)} ${f(gS.T + 4)} C ${f(gS.R + 2)} ${f(gS.T + hS * 0.48)} ${f(gS.L + wS * 0.66)} ${f(gS.B + 4)} ${f(gS.L + wS * 0.14)} ${f(gS.B - 4)} Q ${f(gS.L + wS * 0.66)} ${f(gS.B + 2)} ${f(gS.R + 2)} ${f(gS.B - 12)}`,
      width: Math.max(40, wS * 0.74),
      weight: 1.45,
      purple: false,
      seal: {
        x: gS.L - 6,
        y: gS.T - 8,
        w: wS + 10,
        h: hS + 16,
      },
    },
    // 7. Third 'i' stem
    makeIStemStroke(gI3, false),
    // 8. 'g' — round upper counter, plunging cursive descender loop & diagonal return
    {
      d: `M ${f(gG.R - wG * 0.10)} ${f(gG.T + 8)} C ${f(gG.L + wG * 0.46)} ${f(gG.T - 4)} ${f(gG.L + wG * 0.24)} ${f(gG.T + hS * 0.48)} ${f(gG.L + wG * 0.34)} ${f(BASELINE_Y - 4)} C ${f(gG.L + wG * 0.56)} ${f(BASELINE_Y + 4)} ${f(gG.R - wG * 0.12)} ${f(gG.T + hS * 0.44)} ${f(gG.R - wG * 0.08)} ${f(gG.T + 10)} L ${f(gG.L + wG * 0.44)} ${f(gG.B - 6)} C ${f(gG.L + wG * 0.18)} ${f(gG.B + 6)} ${f(gG.L - 2)} ${f(gG.B - 14)} ${f(gG.L + wG * 0.22)} ${f(BASELINE_Y + 18)} Q ${f(gG.L + wG * 0.66)} ${f(BASELINE_Y)} ${f(gG.R + 2)} ${f(BASELINE_Y - 14)}`,
      width: Math.max(42, wG * 0.58),
      weight: 2.2,
      purple: false,
      seal: {
        x: gG.L - 10,
        y: gG.T - 8,
        w: wG + 14,
        h: hG + 20,
      },
    },
    // 9. 'n' — twin cursive arches & finishing exit tail (extends past right edge cleanly)
    {
      d: `M ${f(gN.L + wN * 0.10)} ${f(gN.T + 14)} C ${f(gN.L + wN * 0.24)} ${f(gN.T - 2)} ${f(gN.L + wN * 0.38)} ${f(gN.T + 2)} ${f(gN.L + wN * 0.20)} ${f(gN.B - 2)} C ${f(gN.L + wN * 0.44)} ${f(gN.T)} ${f(gN.L + wN * 0.72)} ${f(gN.T)} ${f(gN.L + wN * 0.62)} ${f(gN.B - 6)} C ${f(gN.L + wN * 0.60)} ${f(gN.B + 4)} ${f(gN.R - 4)} ${f(gN.B + 2)} ${f(gN.R + 6)} ${f(gN.T + hN * 0.38)}`,
      width: Math.max(42, wN * 0.58),
      weight: 1.75,
      purple: false,
      seal: {
        x: gN.L - 6,
        y: gN.T - 10,
        w: wN + 22,
        h: hN + 20,
      },
    },
  ];

  // Layer 4: Finale — ONLY the three 'i' accents get dotted at the end
  const dotStrokes: HandwritingStroke[] = dotBlockers.map((dot, idx) => ({
    d: `M ${f(dot.cx - 3)} ${f(dot.cy - 3)} L ${f(dot.cx + 3)} ${f(dot.cy + 3)}`,
    width: Math.max(dot.rx, dot.ry) * 2 + 12,
    weight: 0.44,
    purple: idx < 2,
    isDot: true,
  }));

  return { bodyStrokes, dotBlockers, dotStrokes };
}

function measureStyleScriptPlan(textEl: SVGTextElement | null): HandwritingPlan {
  let origins = FALLBACK_ORIGINS;
  if (textEl && typeof textEl.getStartPositionOfChar === "function") {
    try {
      if (textEl.getNumberOfChars() === 8) {
        const nextOrigins: number[] = [];
        let ok = true;
        for (let i = 0; i < 8; i++) {
          const pt = textEl.getStartPositionOfChar(i);
          if (!pt || !Number.isFinite(pt.x)) {
            ok = false;
            break;
          }
          nextOrigins.push(pt.x);
        }
        if (ok) origins = nextOrigins;
      }
    } catch {
      origins = FALLBACK_ORIGINS;
    }
  }

  try {
    const cw = 260;
    const chH = 240;
    const originX = 72;
    const offCanvas = document.createElement("canvas");
    offCanvas.width = cw;
    offCanvas.height = chH;
    const ctx = offCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return buildPlanFromMeasurements(FALLBACK_BOXES, FALLBACK_I);

    ctx.font = '400 152px "Style Script", cursive';
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";

    const chars = ["D", "i", "i", "h", "s", "i", "g", "n"];
    const uniqueCache: Record<string, InkBounds | null> = {};
    for (const ch of ["D", "i", "h", "s", "g", "n"]) {
      uniqueCache[ch] = measureSoloGlyphCanvas(ctx, ch, cw, chH, originX);
    }
    const iMetrics = measureSoloIGlyph(ctx, cw, chH, originX) ?? FALLBACK_I;

    const boxes: GlyphBox[] = chars.map((ch, idx) => {
      const m = uniqueCache[ch];
      const ox = origins[idx];
      if (!m) return FALLBACK_BOXES[idx];
      return {
        originX: ox,
        L: ox + m.minX,
        R: ox + m.maxX,
        T: m.minY,
        B: m.maxY,
      };
    });

    return buildPlanFromMeasurements(boxes, iMetrics);
  } catch {
    return buildPlanFromMeasurements(FALLBACK_BOXES, FALLBACK_I);
  }
}

const DEFAULT_PLAN = buildPlanFromMeasurements(FALLBACK_BOXES, FALLBACK_I);

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement("canvas");
    const gl =
      probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const BEAM_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BEAM_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uPulse;
  uniform float uCoreSharpness;
  uniform vec3 uColorOuter;
  uniform vec3 uColorCore;
  varying vec2 vUv;

  void main() {
    float across = abs(vUv.y - 0.5) * 2.0;

    float headTaper = smoothstep(1.0, 0.87, vUv.x);
    float tailTaper = smoothstep(0.0, 0.36, vUv.x);
    float envelope = pow(headTaper, 0.7) * pow(tailTaper, 1.15);

    float radial = clamp(across / max(0.14, mix(0.22, 1.0, envelope)), 0.0, 1.0);
    float glow = pow(1.0 - radial, uCoreSharpness);

    float pulseWave1 = 0.80 + 0.20 * sin(vUv.x * 16.0 - uTime * 5.2);
    float pulseWave2 = 0.88 + 0.12 * sin(vUv.x * 32.0 + uTime * 2.4);
    float surgeBand = exp(-pow(fract(vUv.x * 1.5 - uTime * 0.65) - 0.5, 2.0) * 18.0) * 0.45;
    float headFlare = exp(-pow((vUv.x - 0.92) * 10.5, 2.0)) * (0.8 + 0.38 * uPulse);

    float strength = (glow * envelope * pulseWave1 * pulseWave2 + glow * (headFlare + surgeBand * envelope) * smoothstep(1.0, 0.94, vUv.x)) * uIntensity * (0.9 + 0.3 * uPulse);
    if (strength < 0.004) discard;

    float coreMix = smoothstep(0.26, 0.88, glow) + headFlare * 0.5 + surgeBand * 0.28;
    vec3 col = mix(uColorOuter, uColorCore, clamp(coreMix, 0.0, 1.0));

    gl_FragColor = vec4(col, clamp(strength, 0.0, 1.0));
  }
`;

const ORB_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ORB_FRAGMENT_SHADER = `
  uniform float uIntensity;
  uniform float uPulse;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float core = exp(-r * r * 14.0);
    float midGlow = exp(-r * r * 3.6) * (0.78 + 0.26 * uPulse);
    float starCross = exp(-abs(p.x) * 18.0 - abs(p.y) * 2.8) * 0.48 + exp(-abs(p.y) * 18.0 - abs(p.x) * 3.6) * 0.32;

    float energy = (core * 1.25 + midGlow * 0.86 + starCross * (1.0 - r)) * uIntensity;
    if (energy < 0.005) discard;

    vec3 outerCol = vec3(0.478, 0.302, 0.961);
    vec3 coreCol = vec3(1.0, 0.98, 1.0);
    vec3 col = mix(outerCol, coreCol, clamp(core + starCross * 0.65, 0.0, 1.0));

    gl_FragColor = vec4(col, clamp(energy, 0.0, 1.0));
  }
`;

const TRAIL_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aAlpha;
  uniform float uPixelRatio;
  uniform float uMaxPointSize;
  uniform float uDistScale;
  varying float vAlpha;

  void main() {
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float dist = max(1.5, -mvPosition.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (uDistScale / dist), 1.5, uMaxPointSize);
  }
`;

const TRAIL_FRAGMENT_SHADER = `
  uniform float uIntensity;
  varying float vAlpha;

  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float glow = pow(1.0 - r, 2.3);
    float alpha = glow * vAlpha * uIntensity;
    if (alpha < 0.008) discard;

    vec3 violet = vec3(0.478, 0.302, 0.961);
    vec3 core = vec3(0.97, 0.94, 1.0);
    vec3 col = mix(violet, core, smoothstep(0.32, 0.92, glow));
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const INK_MOTE_COUNT = 7;

/**
 * Unified Handwriting Loader + Scroll-Driven Beam Slice Hero:
 * The exact same "Diihsign" Style Script SVG wordmark acts as BOTH the
 * opening calligraphy loader AND the live Hero centerpiece — zero element swap,
 * zero position jump. Upon landing, a luminous calligraphic nib writes "Diihsign"
 * stroke-by-stroke (including dotting the three i's), then seamlessly settles into
 * the Hero as the obsidian veil dissolves. Scrolling ignites the 3D purple light
 * beam to slice that exact wordmark cleanly in half.
 */
export function BeamSliceHero({
  ready,
  onIntroComplete,
  tagline = "Design that stops the scroll.",
  revealHeadline = "BUILT TO CONVERT.",
  className = "",
}: BeamSliceHeroProps) {
  const maskId = useId().replace(/:/g, "");

  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const shakeWrapRef = useRef<HTMLDivElement>(null);
  const wholeWordRef = useRef<HTMLDivElement>(null);
  const splitWrapRef = useRef<HTMLDivElement>(null);
  const topHalfRef = useRef<HTMLDivElement>(null);
  const bottomHalfRef = useRef<HTMLDivElement>(null);
  const riftGlowRef = useRef<HTMLDivElement>(null);
  const revealWrapRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);

  // Unified handwriting loader refs
  const measureTextRef = useRef<SVGTextElement>(null);
  const strokePathRefs = useRef<(SVGPathElement | null)[]>([]);
  const sealRectRefs = useRef<(SVGRectElement | null)[]>([]);
  const fullCoverRectRef = useRef<SVGRectElement>(null);
  const penGroupRef = useRef<SVGGElement>(null);
  const penAuraRef = useRef<SVGCircleElement>(null);
  const penCoreRef = useRef<SVGCircleElement>(null);
  const moteRefs = useRef<(SVGCircleElement | null)[]>([]);

  const onIntroCompleteRef = useRef(onIntroComplete);
  onIntroCompleteRef.current = onIntroComplete;

  const [reducedMotion, setReducedMotion] = useState(false);
  const [plan, setPlan] = useState<HandwritingPlan>(DEFAULT_PLAN);
  const [writingComplete, setWritingComplete] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    if (mq.matches) {
      setWritingComplete(true);
      onIntroCompleteRef.current?.();
    }
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // =========================================================================
  // UNIFIED CALLIGRAPHY HANDWRITING LOADER (SAME WORDMARK ELEMENT AS HERO)
  // =========================================================================
  useEffect(() => {
    if (reducedMotion) return;

    let cancelled = false;
    let rafId = 0;
    let settleTimer = 0;
    let finished = false;

    const cleanupListeners = () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheelBlock);
      window.removeEventListener("touchmove", onTouchBlock);
      window.removeEventListener("click", onPointerSkip);
    };

    const finishWriting = () => {
      if (finished || cancelled) return;
      finished = true;
      cancelAnimationFrame(rafId);
      clearTimeout(settleTimer);
      cleanupListeners();
      if (fullCoverRectRef.current) {
        fullCoverRectRef.current.style.opacity = "1";
      }
      if (penGroupRef.current) {
        penGroupRef.current.style.opacity = "0";
      }
      for (const m of moteRefs.current) {
        if (m) m.style.opacity = "0";
      }
      setWritingComplete(true);
      onIntroCompleteRef.current?.();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " ") {
        finishWriting();
      }
    };
    const onPointerSkip = () => {
      finishWriting();
    };
    const onWheelBlock = (e: WheelEvent) => {
      if (!finished) {
        e.preventDefault();
      }
    };
    const onTouchBlock = (e: TouchEvent) => {
      if (!finished) {
        e.preventDefault();
      }
    };

    // If user lands via hash link or scroll restoration below the hero, skip intro immediately
    if (window.scrollY > 40) {
      finishWriting();
      return;
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheelBlock, { passive: false });
    window.addEventListener("touchmove", onTouchBlock, { passive: false });
    window.addEventListener("click", onPointerSkip);

    const startHandwriting = async () => {
      // Wait cleanly for Style Script font so glyph measurements are 100% exact
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((res) => window.setTimeout(res, 450)),
        ]);
      } catch {
        // Proceed with fallback spans if fonts API unavailable
      }

      if (cancelled || finished) return;

      // Measure exact pixel-true glyph bounds & i-dot positions of Style Script
      const activePlan = measureStyleScriptPlan(measureTextRef.current);
      const activeStrokes = [
        ...activePlan.bodyStrokes,
        ...activePlan.dotStrokes,
      ];
      setPlan(activePlan);

      // Wait two frames so updated SVG mask paths & seal rects commit cleanly to DOM
      rafId = requestAnimationFrame(() => {
        if (cancelled || finished) return;
        rafId = requestAnimationFrame(() => {
          if (cancelled || finished) return;

          const paths = strokePathRefs.current;
          const seals = sealRectRefs.current;
          const lengths = activeStrokes.map((_, idx) => {
            const el = paths[idx];
            if (!el) return 1;
            const len = Math.max(1, el.getTotalLength());
            el.setAttribute("visibility", "hidden");
            el.setAttribute("opacity", "0");
            el.style.strokeDasharray = `${len.toFixed(2)} ${(len + 24).toFixed(2)}`;
            el.style.strokeDashoffset = `${(len + 1).toFixed(2)}`;
            const sealEl = seals[idx];
            if (sealEl) {
              sealEl.setAttribute("visibility", "hidden");
              sealEl.setAttribute("opacity", "0");
            }
            return len;
          });

          const totalWeight = activeStrokes.reduce((acc, s) => acc + s.weight, 0);
          const schedule: {
            start: number;
            end: number;
            purple: boolean;
            isDot: boolean;
          }[] = [];
          let cursor = 0;
          for (const s of activeStrokes) {
            const span = s.weight / totalWeight;
            schedule.push({
              start: cursor,
              end: cursor + span,
              purple: s.purple,
              isDot: Boolean(s.isDot),
            });
            cursor += span;
          }

          const moteHistory = Array.from({ length: INK_MOTE_COUNT }, () => ({
            x: 0,
            y: 0,
            life: 0,
            vx: 0,
            vy: 0,
            purple: true,
          }));
          let moteCursor = 0;
          let lastMoteSpawn = 0;

          const durationMs = 1780;
          const startTime = performance.now();

          const animateStroke = (now: number) => {
            if (cancelled || finished) return;

            const rawT = clamp01((now - startTime) / durationMs);
            const progress =
              rawT < 0.08
                ? (rawT / 0.08) * (rawT / 0.08) * 0.06
                : mix(0.06, 1, clamp01((rawT - 0.08) / 0.92));

            let penX = -100;
            let penY = -100;
            let penPurple = true;
            let penActive = false;
            let penPulse = 1;

            for (let i = 0; i < activeStrokes.length; i++) {
              const el = paths[i];
              if (!el) continue;
              const seg = schedule[i];
              const len = lengths[i];
              const sealEl = seals[i];

              if (progress <= seg.start) {
                el.setAttribute("visibility", "hidden");
                el.setAttribute("opacity", "0");
                el.style.strokeDashoffset = `${(len + 1).toFixed(2)}`;
                if (sealEl) {
                  sealEl.setAttribute("visibility", "hidden");
                  sealEl.setAttribute("opacity", "0");
                }
              } else if (progress >= seg.end) {
                el.setAttribute("visibility", "visible");
                el.setAttribute("opacity", "1");
                el.style.strokeDashoffset = "0";
                if (sealEl) {
                  sealEl.setAttribute("visibility", "visible");
                  sealEl.setAttribute("opacity", "1");
                }
              } else {
                el.setAttribute("visibility", "visible");
                el.setAttribute("opacity", "1");
                const localRaw = clamp01(
                  (progress - seg.start) / Math.max(0.0001, seg.end - seg.start)
                );
                const localEased = seg.isDot
                  ? 1 - (1 - localRaw) * (1 - localRaw)
                  : localRaw * localRaw * (3 - 2 * localRaw);

                const drawn = len * localEased;
                el.style.strokeDashoffset = `${(len - drawn).toFixed(2)}`;

                // Silently seal any microscopic edge pixel of this letter right as its stroke completes
                if (sealEl) {
                  const sealAlpha = smooth(0.76, 1.0, localRaw);
                  if (sealAlpha > 0.005) {
                    sealEl.setAttribute("visibility", "visible");
                    sealEl.setAttribute("opacity", sealAlpha.toFixed(3));
                  } else {
                    sealEl.setAttribute("visibility", "hidden");
                    sealEl.setAttribute("opacity", "0");
                  }
                }

                const pt = el.getPointAtLength(drawn);
                penX = pt.x;
                penY = pt.y;
                penPurple = seg.purple;
                penActive = true;
                penPulse = seg.isDot ? 1.35 : 1 + 0.15 * Math.sin(localRaw * Math.PI);
              }
            }

          // Update live luminous calligraphy pen nib
          if (penGroupRef.current) {
            if (penActive) {
              const fadeEdge =
                smooth(0, 0.03, rawT) * smooth(0, 0.05, 1 - rawT);
              penGroupRef.current.style.opacity = fadeEdge.toFixed(3);
              penGroupRef.current.setAttribute(
                "transform",
                `translate(${penX.toFixed(1)}, ${penY.toFixed(1)}) scale(${penPulse.toFixed(3)})`
              );
              if (penAuraRef.current) {
                penAuraRef.current.setAttribute(
                  "fill",
                  penPurple
                    ? "rgba(138, 96, 255, 0.55)"
                    : "rgba(236, 228, 255, 0.48)"
                );
              }
              if (penCoreRef.current) {
                penCoreRef.current.setAttribute(
                  "fill",
                  penPurple ? "#EFE9FF" : "#FFFFFF"
                );
              }

              // Spawn subtle floating ink-light sparks off the moving nib
              if (now - lastMoteSpawn > 38) {
                lastMoteSpawn = now;
                const m = moteHistory[moteCursor % INK_MOTE_COUNT];
                moteCursor++;
                m.x = penX + (Math.random() - 0.5) * 4;
                m.y = penY + (Math.random() - 0.5) * 4;
                m.vx = (Math.random() - 0.5) * 0.45 - 0.25;
                m.vy = -0.35 - Math.random() * 0.55;
                m.life = 1;
                m.purple = penPurple;
              }
            } else {
              penGroupRef.current.style.opacity = "0";
            }
          }

          // Update trailing ink motes
          for (let i = 0; i < INK_MOTE_COUNT; i++) {
            const m = moteHistory[i];
            const el = moteRefs.current[i];
            if (!el) continue;
            if (m.life > 0.02) {
              m.x += m.vx;
              m.y += m.vy;
              m.life *= 0.91;
              el.setAttribute("cx", m.x.toFixed(1));
              el.setAttribute("cy", m.y.toFixed(1));
              el.setAttribute("r", (1.4 + m.life * 2.1).toFixed(2));
              el.setAttribute("fill", m.purple ? "#B699FF" : "#F4F1FA");
              el.style.opacity = (m.life * 0.72).toFixed(3);
            } else {
              el.style.opacity = "0";
            }
          }

          if (rawT < 1) {
            rafId = requestAnimationFrame(animateStroke);
          } else {
            // Ensure 100% of every Style Script serif/flourish is cleanly uncovered, then seamlessly hand off to Hero
            if (fullCoverRectRef.current) {
              fullCoverRectRef.current.style.opacity = "1";
            }
            if (penGroupRef.current) {
              penGroupRef.current.style.opacity = "0";
            }
            for (const el of moteRefs.current) {
              if (el) el.style.opacity = "0";
            }
            settleTimer = window.setTimeout(() => {
              finishWriting();
            }, 140);
          }
        };

          rafId = requestAnimationFrame(animateStroke);
        });
      });
    };

    startHandwriting();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearTimeout(settleTimer);
      cleanupListeners();
    };
  }, [reducedMotion]);

  // =========================================================================
  // SCROLL-DRIVEN 3D PHOTONIC PURPLE BEAM SLICE
  // =========================================================================
  useEffect(() => {
    if (reducedMotion) return;

    const track = trackRef.current;
    const stage = stageRef.current;
    const host = canvasHostRef.current;
    if (!track || !stage || !host) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isMobileInit = window.innerWidth < 768;

    const canvas = document.createElement("canvas");
    canvas.className = "ribbon-gl-canvas";
    host.appendChild(canvas);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl && !isMobileInit,
      alpha: true,
      powerPreference: isMobileInit ? "default" : "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

    const pathP: THREE.Vector3[] = [];
    const pathT: THREE.Vector3[] = [];
    let PATH_L = 1;

    let W = 1;
    let H = 1;
    let asp = 1;
    let currentDpr = 1;
    let beamWidthScale = 1;
    let orbSizeScale = 1;
    let particleSpreadScale = 1;

    const rebuildSliceRail = () => {
      const depth = 10;
      const halfH = depth * Math.tan((camera.fov * Math.PI) / 360);
      const halfW = halfH * asp;
      const reachX = halfW * 1.48;

      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const x = mix(-reachX, reachX, u);
        const y = x * SLICE_TAN;
        const zBow = -depth + Math.sin(u * Math.PI) * 1.15;
        pts.push(new THREE.Vector3(x, y, zBow));
      }

      const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
      curve.arcLengthDivisions = 400;
      PATH_L = curve.getLength();
      pathP.length = 0;
      pathT.length = 0;
      for (let i = 0; i <= SAMPLES; i++) {
        const u = i / SAMPLES;
        pathP.push(curve.getPointAt(u));
        pathT.push(curve.getTangentAt(u));
      }
    };

    const atRail = (s: number, op: THREE.Vector3, ot: THREE.Vector3) => {
      const f = clamp01(s / PATH_L) * SAMPLES;
      const i = Math.min(SAMPLES - 1, Math.floor(f));
      const k = f - i;
      op.lerpVectors(pathP[i], pathP[i + 1], k);
      ot.lerpVectors(pathT[i], pathT[i + 1], k);
      ot.normalize();
    };

    const SEG_X = isMobileInit ? 36 : 72;
    const SEG_Y = isMobileInit ? 1 : 2;

    const createBeamLayer = (
      width: number,
      coreSharpness: number,
      intensity: number,
      outerHex: number,
      coreHex: number,
      helicalOffset = 0,
      helicalFreq = 0
    ) => {
      const geo = new THREE.PlaneGeometry(1, 1, SEG_X, SEG_Y);
      const mat = new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX_SHADER,
        fragmentShader: BEAM_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 0 },
          uPulse: { value: 0.5 },
          uCoreSharpness: { value: coreSharpness },
          uColorOuter: { value: new THREE.Color(outerHex) },
          uColorCore: { value: new THREE.Color(coreHex) },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      scene.add(mesh);
      return {
        geo,
        mat,
        mesh,
        width,
        baseIntensity: intensity,
        helicalOffset,
        helicalFreq,
      };
    };

    const beamLayers = [
      createBeamLayer(2.2, 2.0, 0.88, 0x5c26eb, 0xa584ff, 0, 0),
      createBeamLayer(0.46, 3.8, 1.0, 0x7a4df5, 0xfaf7ff, 0, 0),
      createBeamLayer(0.2, 3.0, 0.9, 0x7a4df5, 0xe8dcff, 0.22, 0.85),
    ];

    const orbGeo = new THREE.PlaneGeometry(1, 1);
    const orbMat = new THREE.ShaderMaterial({
      vertexShader: ORB_VERTEX_SHADER,
      fragmentShader: ORB_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uIntensity: { value: 0 },
        uPulse: { value: 0.5 },
      },
    });
    const orbMesh = new THREE.Mesh(orbGeo, orbMat);
    orbMesh.frustumCulled = false;
    orbMesh.visible = false;
    scene.add(orbMesh);

    const PARTICLE_COUNT = isMobileInit ? 32 : 84;
    const trailPositions = new Float32Array(PARTICLE_COUNT * 3);
    const trailSizes = new Float32Array(PARTICLE_COUNT);
    const trailAlphas = new Float32Array(PARTICLE_COUNT);
    const particleSeeds = Array.from({ length: PARTICLE_COUNT }, (_, idx) => {
      const h1 = (((idx + 1) * 2654435761) >>> 0) / 4294967296;
      const h2 = (((idx + 17) * 2246822519) >>> 0) / 4294967296;
      const h3 = (((idx + 53) * 3266489917) >>> 0) / 4294967296;
      return {
        phase: h1,
        angle: h2 * Math.PI * 2,
        spread: 0.12 + h3 * 0.58,
        speed: 0.25 + h2 * 0.42,
        baseSize: 0.32 + h3 * 0.85,
      };
    });

    const trailGeo = new THREE.BufferGeometry();
    const trailPosAttr = new THREE.BufferAttribute(trailPositions, 3);
    const trailSizeAttr = new THREE.BufferAttribute(trailSizes, 1);
    const trailAlphaAttr = new THREE.BufferAttribute(trailAlphas, 1);
    trailGeo.setAttribute("position", trailPosAttr);
    trailGeo.setAttribute("aSize", trailSizeAttr);
    trailGeo.setAttribute("aAlpha", trailAlphaAttr);

    const trailMat = new THREE.ShaderMaterial({
      vertexShader: TRAIL_VERTEX_SHADER,
      fragmentShader: TRAIL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: 1 },
        uMaxPointSize: { value: isMobileInit ? 15.0 : 24.0 },
        uDistScale: { value: isMobileInit ? 124.0 : 148.0 },
        uIntensity: { value: 0 },
      },
    });
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    trailPoints.frustumCulled = false;
    trailPoints.visible = false;
    scene.add(trailPoints);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const updateClipPaths = () => {
      const dyPct = clamp01(((W * 0.5) * SLICE_TAN) / Math.max(1, H)) * 100;
      const yLeft = (50 + dyPct).toFixed(3);
      const yRight = (50 - dyPct).toFixed(3);
      if (topHalfRef.current) {
        topHalfRef.current.style.clipPath = `polygon(0% 0%, 100% 0%, 100% ${yRight}%, 0% ${yLeft}%)`;
      }
      if (bottomHalfRef.current) {
        bottomHalfRef.current.style.clipPath = `polygon(0% ${yLeft}%, 100% ${yRight}%, 100% 100%, 0% 100%)`;
      }
    };

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      asp = W / H;

      const isSmallPhone = W < 480;
      const isMobileNow = W < 768;
      const maxDpr = isSmallPhone ? 1.35 : isMobileNow ? 1.5 : 2;
      currentDpr = isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, maxDpr);
      renderer.setPixelRatio(currentDpr);
      renderer.setSize(W, H, false);

      trailMat.uniforms.uPixelRatio.value = currentDpr;
      trailMat.uniforms.uMaxPointSize.value = isSmallPhone
        ? 13.0
        : isMobileNow
          ? 16.0
          : 24.0;
      trailMat.uniforms.uDistScale.value = isMobileNow ? 124.0 : 148.0;

      camera.aspect = asp;
      camera.fov = FOV;
      camera.updateProjectionMatrix();

      beamWidthScale = isSmallPhone ? 0.56 : isMobileNow ? 0.72 : 1.0;
      orbSizeScale = isSmallPhone ? 0.64 : isMobileNow ? 0.78 : 1.0;
      particleSpreadScale = isSmallPhone ? 0.52 : isMobileNow ? 0.68 : 1.0;

      rebuildSliceRail();
      updateClipPaths();
    };

    const updateBeamGeometry = (
      layer: (typeof beamLayers)[number],
      tailS: number,
      headS: number,
      elapsed: number,
      pulse: number,
      riftExpand: number
    ) => {
      const pos = layer.geo.attributes.position as THREE.BufferAttribute;
      const pulseWiden = (0.94 + 0.16 * pulse) * (1 + riftExpand * 0.45);
      const effHelical = layer.helicalOffset * beamWidthScale;
      for (let ix = 0; ix <= SEG_X; ix++) {
        const u = ix / SEG_X;
        const s = mix(tailS, headS, u);
        atRail(s, _op, _ot);

        _camDir.copy(camera.position).sub(_op).normalize();
        _side.crossVectors(_ot, _camDir);
        if (_side.lengthSq() < 0.0001) {
          _side.copy(_Y).addScaledVector(_ot, -_Y.dot(_ot));
        }
        _side.normalize();
        _up.crossVectors(_side, _ot).normalize();

        if (effHelical > 0) {
          const phase = s * layer.helicalFreq - elapsed * 2.8;
          const fade = Math.sin(u * Math.PI);
          _op.addScaledVector(_side, Math.cos(phase) * effHelical * fade);
          _op.addScaledVector(_up, Math.sin(phase) * effHelical * 0.55 * fade);
        }

        const widthScale = (0.45 + 0.55 * Math.sin(u * Math.PI)) * pulseWiden;
        const halfW = layer.width * beamWidthScale * 0.5 * widthScale;

        for (let iy = 0; iy <= SEG_Y; iy++) {
          const lv = (0.5 - iy / SEG_Y) * 2;
          const k = iy * (SEG_X + 1) + ix;
          _vp.copy(_op).addScaledVector(_side, lv * halfW);
          pos.setXYZ(k, _vp.x, _vp.y, _vp.z);
        }
      }
      pos.needsUpdate = true;
    };

    const updateTrailParticles = (
      tailS: number,
      headS: number,
      elapsed: number,
      velBoost: number,
      riftExpand: number
    ) => {
      const spanS = Math.max(0.1, headS - tailS);
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const seed = particleSeeds[i];
        const u = 1 - ((seed.phase + elapsed * seed.speed) % 1);
        const s = tailS + u * spanS;
        atRail(s, _op, _ot);

        _camDir.copy(camera.position).sub(_op).normalize();
        _side.crossVectors(_ot, _camDir);
        if (_side.lengthSq() < 0.0001) {
          _side.copy(_Y).addScaledVector(_ot, -_Y.dot(_ot));
        }
        _side.normalize();
        _up.crossVectors(_side, _ot).normalize();

        const age = 1 - u;
        const radius =
          seed.spread *
          particleSpreadScale *
          (0.16 + age * (0.85 + velBoost * 0.4 + riftExpand * 0.9));
        const theta = seed.angle + elapsed * 1.3 + age * 2.6;

        _vp
          .copy(_op)
          .addScaledVector(_side, Math.cos(theta) * radius)
          .addScaledVector(_up, Math.sin(theta) * radius);

        const idx3 = i * 3;
        trailPositions[idx3] = _vp.x;
        trailPositions[idx3 + 1] = _vp.y;
        trailPositions[idx3 + 2] = _vp.z;

        const twinkle = 0.7 + 0.3 * Math.sin(elapsed * 5.8 + i * 1.7);
        const fade = Math.sin(u * Math.PI) * (0.35 + 0.65 * u);
        trailSizes[i] = seed.baseSize * (0.65 + 0.55 * u + velBoost * 0.3);
        trailAlphas[i] = fade * twinkle;
      }
      trailPosAttr.needsUpdate = true;
      trailSizeAttr.needsUpdate = true;
      trailAlphaAttr.needsUpdate = true;
    };

    let target = 0;
    let p = 0;
    let scrollVel = 0;
    let inView = true;
    let disposed = false;
    let frameId = 0;
    let loopRunning = false;
    let lastTime = performance.now();
    let lastDrawTime = 0;
    const startTime = performance.now();

    const readScroll = () => {
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - stage.offsetHeight);
      target = clamp01(-rect.top / scrollable);
      wake();
    };

    const renderFrame = (elapsed: number, dt: number) => {
      const pp = p;
      const isMobileNow = W < 768;

      const rawVel = clamp01(Math.abs(target - pp) * 28);
      scrollVel += (rawVel - scrollVel) * (1 - Math.exp(-8 * dt));
      const breathPulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4);
      const dynamicPulse = clamp01(breathPulse * 0.65 + scrollVel * 0.7);

      const slash = smooth(0.015, 0.94, pp);
      const open = smooth(0.22, 0.72, pp);
      const reveal = smooth(0.32, 0.68, pp);
      const exitFade = smooth(0.82, 0.99, pp);
      const shakeAmp = smooth(0.18, 0.24, pp) * (1 - smooth(0.26, 0.36, pp));
      const shakeX = Math.sin(pp * 780) * 5.5 * shakeAmp;
      const shakeY = shakeX * 0.35;

      if (shakeWrapRef.current) {
        shakeWrapRef.current.style.transform =
          shakeAmp > 0.002
            ? `translate3d(${shakeX.toFixed(2)}px, ${shakeY.toFixed(2)}px, 0)`
            : "translate3d(0, 0, 0)";
      }

      const isSplit = open > 0.002;
      if (wholeWordRef.current) {
        wholeWordRef.current.style.opacity = isSplit ? "0" : "1";
        wholeWordRef.current.style.visibility = isSplit ? "hidden" : "visible";
      }
      if (splitWrapRef.current) {
        splitWrapRef.current.style.opacity = isSplit ? String(1 - exitFade) : "0";
        splitWrapRef.current.style.visibility = isSplit ? "visible" : "hidden";
      }

      const splitTravelY = isMobileNow ? 86 : 122;
      const splitTravelX = isMobileNow ? 10 : 18;
      if (topHalfRef.current) {
        const dx = -splitTravelX * open;
        const dy = -splitTravelY * open;
        const rot = -3.1 * open;
        topHalfRef.current.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg)`;
      }
      if (bottomHalfRef.current) {
        const dx = splitTravelX * open;
        const dy = splitTravelY * open;
        const rot = 2.6 * open;
        bottomHalfRef.current.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg)`;
      }

      if (taglineRef.current) {
        const tagOut = smooth(0.12, 0.34, pp);
        taglineRef.current.style.opacity = String(1 - tagOut);
        taglineRef.current.style.transform = `translate3d(0, ${(tagOut * 14).toFixed(1)}px, 0)`;
      }

      if (riftGlowRef.current) {
        const riftStrength = open * (1 - exitFade);
        riftGlowRef.current.style.opacity = String(riftStrength * 0.92);
        riftGlowRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(-${SLICE_ANGLE_DEG}deg) scaleY(${(0.18 + open * 1.15).toFixed(3)})`;
      }

      if (revealWrapRef.current) {
        const revAlpha = reveal * (1 - exitFade);
        const revScale = 0.92 + 0.08 * reveal;
        const revY = (1 - reveal) * 20 - exitFade * 18;
        revealWrapRef.current.style.opacity = String(revAlpha);
        revealWrapRef.current.style.transform = `translate3d(0, ${revY.toFixed(2)}px, 0) scale(${revScale.toFixed(4)})`;
      }

      const beamLength = PATH_L * (0.52 + 0.24 * open + 0.16 * scrollVel);
      const headS = mix(0, PATH_L + beamLength, slash);
      const tailS = headS - beamLength;
      const clampedTail = clamp01(tailS / PATH_L) * PATH_L;
      const clampedHead = clamp01(headS / PATH_L) * PATH_L;
      const beamVisible =
        slash > 0.002 && slash < 0.998 && clampedHead - clampedTail > 0.05;

      const fadeInOut =
        smooth(0, 0.07, slash) * smooth(0, 0.14, 1 - slash) * (1 - exitFade * 0.6);

      for (const layer of beamLayers) {
        layer.mesh.visible = beamVisible;
        layer.mat.uniforms.uTime.value = elapsed;
        layer.mat.uniforms.uPulse.value = dynamicPulse;
        layer.mat.uniforms.uIntensity.value = layer.baseIntensity * fadeInOut;
        if (beamVisible) {
          updateBeamGeometry(
            layer,
            clampedTail,
            clampedHead,
            elapsed,
            dynamicPulse,
            open
          );
        }
      }

      const orbVisible = beamVisible && headS <= PATH_L + 0.4;
      orbMesh.visible = orbVisible;
      orbMat.uniforms.uPulse.value = dynamicPulse;
      orbMat.uniforms.uIntensity.value =
        fadeInOut * smooth(0, 1.2, PATH_L + 0.4 - headS);

      if (orbVisible) {
        const orbS = clamp01((headS - 0.12) / PATH_L) * PATH_L;
        atRail(orbS, _headPos, _headTan);
        orbMesh.position.copy(_headPos);
        orbMesh.quaternion.copy(camera.quaternion);
        const orbScale = (1.85 + 0.6 * dynamicPulse) * orbSizeScale;
        orbMesh.scale.set(orbScale, orbScale, 1);
      }

      trailPoints.visible = beamVisible;
      trailMat.uniforms.uIntensity.value =
        fadeInOut * (0.82 + 0.35 * scrollVel);
      if (beamVisible) {
        updateTrailParticles(
          clampedTail,
          clampedHead,
          elapsed,
          scrollVel,
          open
        );
      }

      renderer.render(scene, camera);
      return beamVisible;
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (!inView || document.hidden) {
        loopRunning = false;
        return;
      }

      const minInterval = isSoftwareGl ? 60 : W < 768 ? 20 : 0;
      if (minInterval > 0 && now - lastDrawTime < minInterval) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastDrawTime = now;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      const alpha = 1 - Math.exp(-8.5 * dt);
      p += (target - p) * alpha;
      const settled = Math.abs(target - p) < 0.00008;
      if (settled) p = target;

      const beamActive = renderFrame(elapsed, dt);

      if (settled && !beamActive && scrollVel < 0.005) {
        loopRunning = false;
        return;
      }

      frameId = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (disposed || !inView || document.hidden) return;
      if (!loopRunning) {
        loopRunning = true;
        lastTime = performance.now();
        frameId = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) {
          readScroll();
          wake();
        }
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(track);

    const onVisibility = () => {
      if (!document.hidden && inView) wake();
    };

    const onResize = () => {
      const rect = stage.getBoundingClientRect();
      const isUrlBarJitter =
        W < 768 &&
        Math.abs(rect.width - W) < 2 &&
        Math.abs(rect.height - H) < 110;
      if (isUrlBarJitter) {
        readScroll();
        return;
      }
      resize();
      readScroll();
      renderFrame((performance.now() - startTime) / 1000, 0.016);
      wake();
    };

    resize();
    readScroll();
    renderFrame(0, 0.016);

    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      io.disconnect();
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);

      for (const layer of beamLayers) {
        layer.geo.dispose();
        layer.mat.dispose();
        scene.remove(layer.mesh);
      }
      orbGeo.dispose();
      orbMat.dispose();
      scene.remove(orbMesh);
      trailGeo.dispose();
      trailMat.dispose();
      scene.remove(trailPoints);

      renderer.dispose();
      if (canvas.parentElement === host) {
        host.removeChild(canvas);
      }
    };
  }, [reducedMotion]);

  // Pixel-identical SVG wordmark shared between the intact handwriting stage and the two split halves
  const svgClass =
    "w-[min(90vw,680px)] h-auto overflow-visible select-none drop-shadow-[0_0_34px_rgba(122,77,245,0.44)]";

  const renderSplitWordmark = () => (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      className={svgClass}
      aria-hidden="true"
    >
      <text
        x={SVG_W / 2}
        y={BASELINE_Y}
        textAnchor="middle"
        className="font-brand text-[152px]"
      >
        <tspan fill="#7a4df5">Diih</tspan>
        <tspan fill="var(--ink)">sign</tspan>
      </text>
    </svg>
  );

  if (reducedMotion) {
    return (
      <section
        aria-label="Diihsign Hero"
        className={`relative min-h-[calc(100svh-56px)] sm:min-h-[calc(100svh-64px)] flex items-center justify-center px-5 ${className}`}
      >
        <div className="flex flex-col items-center text-center">
          <h1 aria-label="Diihsign">{renderSplitWordmark()}</h1>
          <p className="mt-4 font-display text-[clamp(18px,2.4vw,26px)] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--ink)]/85">
            {tagline}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={trackRef}
      aria-label="Diihsign Hero"
      className={`relative h-[195svh] md:h-[225svh] ${className}`}
    >
      <div
        ref={stageRef}
        className={`sticky top-14 sm:top-16 h-[calc(100svh-56px)] sm:h-[calc(100svh-64px)] w-full overflow-hidden bg-transparent ${
          !writingComplete ? "cursor-pointer" : ""
        }`}
      >
        {/* Luminous purple energy rift glow expanding behind the parted wordmark */}
        <div
          ref={riftGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-[1] w-[140vw] h-[180px] sm:h-[220px] will-change-transform"
          style={{
            opacity: 0,
            transform: `translate3d(-50%, -50%, 0) rotate(-${SLICE_ANGLE_DEG}deg) scaleY(0.18)`,
            background:
              "radial-gradient(ellipse 68% 50% at 50% 50%, rgba(122,77,245,0.44) 0%, rgba(164,135,255,0.16) 44%, rgba(10,6,20,0) 76%)",
          }}
        />

        {/* Core statement emerging cleanly inside the parted light rift */}
        <div
          ref={revealWrapRef}
          className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center px-6 text-center will-change-transform"
          style={{ opacity: 0 }}
        >
          <p className="font-display text-[clamp(22px,4.2vw,48px)] font-bold tracking-[0.06em] uppercase text-white drop-shadow-[0_0_28px_rgba(122,77,245,0.7)]">
            {revealHeadline}
          </p>
        </div>

        {/* Impact-jolt container holding the unified loader/hero wordmark & split halves */}
        <div
          ref={shakeWrapRef}
          className="absolute inset-0 z-[3] pointer-events-none will-change-transform"
        >
          {/* THE SINGLE UNIFIED WORDMARK: Written live by hand as the loader, then stays in place as the Hero */}
          <div
            ref={wholeWordRef}
            className="absolute inset-0 flex items-center justify-center px-5"
          >
            <h1 aria-label="Diihsign" className="flex items-center justify-center">
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className={svgClass}
                role="img"
                aria-label="Diihsign"
              >
                <defs>
                  <mask
                    id={maskId}
                    maskUnits="userSpaceOnUse"
                    x="-40"
                    y="-40"
                    width={SVG_W + 80}
                    height={SVG_H + 80}
                  >
                    <rect
                      x="-40"
                      y="-40"
                      width={SVG_W + 80}
                      height={SVG_H + 80}
                      fill="black"
                    />
                    {/* Layer 2: Calligraphic letter-body strokes + per-letter completion seals */}
                    {plan.bodyStrokes.map((stroke, idx) => (
                      <g key={`body-${idx}`}>
                        <path
                          ref={(el) => {
                            strokePathRefs.current[idx] = el;
                          }}
                          d={stroke.d}
                          fill="none"
                          stroke="white"
                          strokeWidth={stroke.width}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          visibility="hidden"
                          opacity="0"
                        />
                        {stroke.seal && (
                          <rect
                            ref={(el) => {
                              sealRectRefs.current[idx] = el;
                            }}
                            x={stroke.seal.x}
                            y={stroke.seal.y}
                            width={Math.max(1, stroke.seal.w)}
                            height={Math.max(1, stroke.seal.h)}
                            fill="white"
                            visibility="hidden"
                            opacity="0"
                          />
                        )}
                      </g>
                    ))}

                    {/* Layer 3: Strict black blockers over ONLY the three 'i' accents until the finale */}
                    {plan.dotBlockers.map((dot, idx) => (
                      <ellipse
                        key={`blocker-${idx}`}
                        cx={dot.cx}
                        cy={dot.cy}
                        rx={dot.rx}
                        ry={dot.ry}
                        fill="black"
                      />
                    ))}

                    {/* Layer 4: Finale — ONLY the three 'i' accents are dotted on top of the blockers */}
                    {plan.dotStrokes.map((stroke, dotIdx) => {
                      const globalIdx = plan.bodyStrokes.length + dotIdx;
                      return (
                        <path
                          key={`dot-${dotIdx}`}
                          ref={(el) => {
                            strokePathRefs.current[globalIdx] = el;
                          }}
                          d={stroke.d}
                          fill="none"
                          stroke="white"
                          strokeWidth={stroke.width}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          visibility="hidden"
                          opacity="0"
                        />
                      );
                    })}

                    {/* Zero-flicker unmask handoff once writing finishes */}
                    <rect
                      ref={fullCoverRectRef}
                      x="-40"
                      y="-40"
                      width={SVG_W + 80}
                      height={SVG_H + 80}
                      fill="white"
                      style={{
                        opacity: writingComplete ? 1 : 0,
                      }}
                    />
                  </mask>

                  <filter
                    id={`${maskId}-nibGlow`}
                    x="-120%"
                    y="-120%"
                    width="340%"
                    height="340%"
                  >
                    <feGaussianBlur stdDeviation="5.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Primary live wordmark — starts 100% invisible and writes purely from zero */}
                <text
                  ref={measureTextRef}
                  x={SVG_W / 2}
                  y={BASELINE_Y}
                  textAnchor="middle"
                  mask={writingComplete ? undefined : `url(#${maskId})`}
                  className="font-brand text-[152px]"
                >
                  <tspan fill="#7a4df5">Diih</tspan>
                  <tspan fill="var(--ink)">sign</tspan>
                </text>

                {/* Live calligraphic luminous pen tip & subtle trailing ink-light motes */}
                {!writingComplete && (
                  <g aria-hidden="true">
                    {Array.from({ length: INK_MOTE_COUNT }).map((_, i) => (
                      <circle
                        key={i}
                        ref={(el) => {
                          moteRefs.current[i] = el;
                        }}
                        cx="0"
                        cy="0"
                        r="2"
                        fill="#B699FF"
                        style={{ opacity: 0 }}
                      />
                    ))}

                    <g
                      ref={penGroupRef}
                      style={{ opacity: 0 }}
                      filter={`url(#${maskId}-nibGlow)`}
                    >
                      <circle
                        ref={penAuraRef}
                        cx="0"
                        cy="0"
                        r="11"
                        fill="rgba(138, 96, 255, 0.55)"
                      />
                      <circle
                        ref={penCoreRef}
                        cx="0"
                        cy="0"
                        r="3.2"
                        fill="#EFE9FF"
                      />
                    </g>
                  </g>
                )}
              </svg>
            </h1>
          </div>

          {/* Two exact subpixel-clipped halves parting cleanly along the -7deg purple beam slash */}
          <div
            ref={splitWrapRef}
            aria-hidden="true"
            className="absolute inset-0"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            <div
              ref={topHalfRef}
              className="absolute inset-0 flex items-center justify-center px-5 will-change-transform"
            >
              {renderSplitWordmark()}
            </div>
            <div
              ref={bottomHalfRef}
              className="absolute inset-0 flex items-center justify-center px-5 will-change-transform"
            >
              {renderSplitWordmark()}
            </div>
          </div>

          {/* Minimalist tagline glides smoothly into place directly below the already-written wordmark */}
          <div
            ref={taglineRef}
            className="absolute inset-x-0 top-[calc(50%+clamp(58px,11.5vw,106px))] flex justify-center px-5 will-change-transform"
          >
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{
                duration: 0.58,
                delay: 0.14,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="w-[90vw] max-w-[30ch] text-center font-display text-[clamp(17px,2.3vw,24px)] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--ink)]/85 text-balance"
            >
              {tagline}
            </motion.p>
          </div>
        </div>

        {/* Dedicated 3D WebGL Photonic Purple Light Beam slashing through the center */}
        <div
          ref={canvasHostRef}
          aria-hidden="true"
          className="absolute inset-0 z-[4] pointer-events-none"
        />
      </div>
    </section>
  );
}

export default BeamSliceHero;
