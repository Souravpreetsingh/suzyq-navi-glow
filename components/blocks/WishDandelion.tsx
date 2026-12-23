/* eslint-disable */
// Wish Dandelion — Originkit

// Delivered by Originkit · stack: nextjs
"use client";

/**
 * WishDandelion — a dandelion seed head ("clock") on a plain background or a
 * slowly drifting painted sky. Hold anywhere to blow: the seeds peel off the side facing your
 * breath, rise out of the frame and drift back down as parachutes at every
 * depth, soft when they pass close to the lens. Hovering bursts seeds off the
 * part of the head under the pointer. The
 * clock regrows on its own (or on a tap), seed by seed. The component draws
 * no UI of its own: sky and regrow choices are panel controls.
 *
 * Rendering: WebGL2. Every seed is one instance; achene, beak, pappus glint
 * and every bristle are generated in the vertex shader from gl_VertexID, so
 * a frame uploads ~16 floats per seed. Lines use analytic coverage in device
 * pixels (sub-pixel bristles keep their area as alpha) and a depth-of-field
 * ramp that widens a line while keeping its ink constant. The sky is a
 * domain-warped noise field through a banded palette, drawn at half
 * resolution and only 30 times a second.
 */
import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";

// ─── Types ─────────────────────────────────────────────────────────────────

type SkyName = "blossom" | "amber" | "dusk" | "meadow" | "midnight" | "plain";

interface SeedheadSettings {
  /** Seeds on a full head. */
  seeds: number;
  /** Bristles on each seed's parachute. */
  bristles: number;
  /** Green bracts hanging under the head. */
  bracts: number;
  /** Loose seeds always drifting through the air. */
  drifters: number;
}

interface LookSettings {
  /** Backlight on the fluff, 0–10. */
  glow: number;
  /** Amount of out-of-focus light discs, 0–10. */
  bokeh: number;
  /** Brush texture and banding of the sky, 0–10. */
  paint: number;
  /** Softness of seeds passing near or far from the lens, 0–10. */
  depthBlur: number;
}

interface PlacementSettings {
  x: number;
  y: number;
  angle: number;
  tilt: number;
}

interface EntranceSettings {
  animate: boolean;
  delay: number;
  duration: number;
}

interface InteractionSettings {
  hold: boolean;
  hover: boolean;
  reach: number;
  strength: number;
  float: number;
  regrow: "auto" | "tap";
  regrowAfter: number;
}

interface AdvancedSettings {
  fluff: number;
  lens: number;
  lightAngle: number;
  cloudScale: number;
  haze: number;
  sway: number;
  breeze: number;
  pixelRatio: number;
}

export interface WishDandelionProps {
  /** Off: plain Background colour. On: the painted sky chosen in Sky Style. */
  skyOn?: boolean;
  sky?: SkyName;
  background?: string;
  seedhead?: Partial<SeedheadSettings>;
  scale?: number;
  look?: Partial<LookSettings>;
  placement?: Partial<PlacementSettings>;
  entrance?: Partial<EntranceSettings>;
  interaction?: Partial<InteractionSettings>;
  /** Drift of the sky, bokeh and breeze, 0–10. Seeds' fall is set by Float. */
  speed?: number;
  advanced?: Partial<AdvancedSettings>;
  style?: CSSProperties;
}

// ─── Defaults ──────────────────────────────────────────────────────────────

const DEFAULT_SEEDHEAD: SeedheadSettings = { seeds: 300, bristles: 44, bracts: 12, drifters: 8 };
const DEFAULT_LOOK: LookSettings = { glow: 5, bokeh: 5, paint: 6, depthBlur: 5 };
const DEFAULT_PLACEMENT: PlacementSettings = { x: 0, y: 0, angle: 0, tilt: 0 };
const DEFAULT_ENTRANCE: EntranceSettings = { animate: true, delay: 0.2, duration: 2.4 };
const DEFAULT_INTERACTION: InteractionSettings = {
    hold: true,
    hover: true,
    reach: 5,
    strength: 5,
    float: 5,
    regrow: "auto",
    regrowAfter: 6,
};
const DEFAULT_ADVANCED: AdvancedSettings = {
    fluff: 55,
    lens: 30,
    lightAngle: 40,
    cloudScale: 1,
    haze: 50,
    sway: 3,
    breeze: 3,
    pixelRatio: 2,
};

// ─── Fixed look constants ──────────────────────────────────────────────────

/** Reference frame (intrinsic size); the composition is laid out for it. */
const REF_W = 1200;
const REF_H = 610;
const REF_ASPECT = REF_W / REF_H;
/** Visible fluff radius in world units (head centre at the origin). */
const HEAD_R = 0.95;
/** Fluff radius as a share of the frame unit S. */
const HEAD_FRAC = 0.32;
/** Head centre sits this far above the frame's middle, in S. */
const HEAD_LIFT = 0.042;
/** Seed anatomy in world units: achene base radius, achene, beak, bristles. */
const R_BASE = 0.15;
const L_ACH = 0.12;
const L_BEAK = 0.38;
const L_PAP = 0.34;
/** Half widths: achene, beak, bristle. */
const W_ACH = 0.016;
const W_BEAK = 0.0032;
const W_BRI = 0.001;
/** Pappus half-angle on the head and once the parachute has opened in air. */
const OPEN_HEAD = 0.72;
const OPEN_FREE = 1.15;
/** Receptacle ball and stem. */
const R_REC = 0.16;
const W_STEM = 0.043;
/** Lowest seed on the head (local y): leaves the cap where the stem joins. */
const SEED_Y_MIN = -0.93;
const MAX_SEEDS = 400;
const MAX_FLY = 900;
const MAX_BOKEH = 56;
const MAX_SEG = 24 * 10 + 4;
/** Seed-density map over head-local directions (equirect), feeds the fluff body. */
const DENS_W = 32;
const DENS_H = 16;
/** Pixel budget for the drawing buffer. */
const MAX_PIXELS = 4.2e6;

interface Scene {
    pal: number[]; // 6 stops × rgb, dark → light along the noise field
    light: [number, number, number];
    shadow: [number, number, number];
    receptacle: [number, number, number];
    skyAlpha: number;
}

const SCENES: Record<SkyName, Scene> = {
    blossom: {
        pal: [0.08, 0.2, 0.27, 0.26, 0.45, 0.52, 0.6, 0.56, 0.78, 0.8, 0.6, 0.68, 0.71, 0.52, 0.54, 0.8, 0.62, 0.6],
        light: [1.0, 0.84, 0.87],
        shadow: [0.3, 0.22, 0.25],
        receptacle: [0.66, 0.62, 0.48],
        skyAlpha: 1,
    },
    amber: {
        pal: [0.45, 0.27, 0.13, 0.54, 0.33, 0.18, 0.62, 0.39, 0.23, 0.69, 0.43, 0.245, 0.77, 0.5, 0.3, 0.88, 0.6, 0.4],
        light: [1.0, 0.79, 0.6],
        shadow: [0.36, 0.22, 0.11],
        receptacle: [0.68, 0.6, 0.45],
        skyAlpha: 1,
    },
    dusk: {
        pal: [0.12, 0.1, 0.24, 0.28, 0.18, 0.38, 0.55, 0.3, 0.45, 0.82, 0.45, 0.43, 0.93, 0.6, 0.46, 0.97, 0.76, 0.55],
        light: [1.0, 0.86, 0.74],
        shadow: [0.22, 0.15, 0.22],
        receptacle: [0.76, 0.66, 0.54],
        skyAlpha: 1,
    },
    meadow: {
        pal: [0.1, 0.22, 0.18, 0.22, 0.4, 0.32, 0.45, 0.58, 0.45, 0.66, 0.73, 0.57, 0.83, 0.83, 0.67, 0.92, 0.89, 0.77],
        light: [1.0, 0.97, 0.88],
        shadow: [0.2, 0.24, 0.18],
        receptacle: [0.74, 0.74, 0.54],
        skyAlpha: 1,
    },
    midnight: {
        pal: [0.02, 0.04, 0.1, 0.05, 0.1, 0.2, 0.1, 0.18, 0.32, 0.18, 0.28, 0.45, 0.3, 0.38, 0.55, 0.45, 0.5, 0.65],
        light: [0.86, 0.9, 1.0],
        shadow: [0.1, 0.12, 0.18],
        receptacle: [0.5, 0.52, 0.46],
        skyAlpha: 1,
    },
    plain: {
        pal: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
        light: [1.0, 0.96, 0.93],
        shadow: [0.3, 0.27, 0.27],
        receptacle: [0.76, 0.72, 0.56],
        skyAlpha: 0,
    },
};

const ACHENE: [number, number, number] = [0.3, 0.19, 0.11];
const STEM: [number, number, number] = [0.55, 0.58, 0.33];
const BRACT: [number, number, number] = [0.24, 0.33, 0.13];
const RECEPTACLE_FULL: [number, number, number] = [0.42, 0.27, 0.14];
/** Seconds for a sky change to cross-fade. */
const SCENE_FADE = 1.6;

// ─── Small helpers ─────────────────────────────────────────────────────────

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const num = (v: unknown, d: number) => (typeof v === "number" && isFinite(v) ? v : d);

function mulberry32(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const smooth = (a: number, b: number, x: number) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
};

// ─── Shaders ───────────────────────────────────────────────────────────────

const PROJ = /* glsl */ `
uniform vec2 uRes;      // drawing buffer, device px
uniform vec2 uOrigin;   // head centre on screen, device px (y down)
uniform vec2 uRot;      // Placement angle (cos, sin)
uniform vec2 uTilt;     // Placement tilt (cos, sin)
uniform float uF;       // focal length, device px
uniform float uD;       // camera distance to the head
uniform float uBlur;    // depth-of-field strength
uniform vec3 uHead;     // head centre (world), for tilt pivot
vec3 proj(vec3 p) {
  p -= uHead;
  p = vec3(p.x, p.y * uTilt.x + p.z * uTilt.y, -p.y * uTilt.y + p.z * uTilt.x);
  p += uHead;
  float z = max(uD - p.z, 0.25);
  vec2 s = uF * vec2(p.x, -p.y) / z;
  s = vec2(s.x * uRot.x - s.y * uRot.y, s.x * uRot.y + s.y * uRot.x);
  return vec3(uOrigin + s, z);
}
vec4 clip(vec2 s) { return vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0); }
// Line coverage set-up shared by every segment: half width h (device px,
// clamped to half a pixel with the rest carried as alpha), ramp width k
// (1 px of AA plus the circle of confusion) and the factor that keeps the
// blurred line's ink equal to the sharp line's.
out vec2 vP;
flat out vec4 vW;      // w0, w1, k, length
flat out vec4 vCol;    // rgb, alpha
flat out int vMode;
flat out float vOcc;   // how much the stroke hides what is behind (1 = opaque ink, lower = glow)
void lineSetup(vec3 A, vec3 B, float hw0, float hw1, vec3 col, float alpha, int mode, int corner) {
  float zAvg = 0.5 * (A.z + B.z);
  float coc = uBlur * uF * abs(1.0 / zAvg - 1.0 / uD);
  float h0 = uF * hw0 / A.z, h1 = uF * hw1 / B.z;
  float hm = max(h0, h1);
  if (hm < 0.5) { alpha *= hm / 0.5; h0 *= 0.5 / hm; h1 *= 0.5 / hm; hm = 0.5; }
  float k = 1.0 + 2.0 * coc;
  float hAvg = 0.5 * (h0 + h1);
  float I = k > 2.0 * hAvg ? (2.0 * hAvg + k) * (2.0 * hAvg + k) / (4.0 * k) : 2.0 * hAvg;
  alpha *= 2.0 * hAvg / I;
  vec2 d = B.xy - A.xy; float L = length(d);
  vec2 dir = L > 1e-4 ? d / L : vec2(0.0, 1.0);
  vec2 n = vec2(dir.y, -dir.x);
  float e = hm + 0.5 * k;
  float ct = (corner == 1 || corner == 2 || corner == 4) ? 1.0 : 0.0;
  float cs = (corner == 2 || corner == 4 || corner == 5) ? 1.0 : -1.0;
  float along = ct > 0.5 ? L + 0.5 * k : -0.5 * k;
  vec2 s = A.xy + dir * along + n * cs * e;
  vP = vec2(cs * e, along);
  vW = vec4(h0, h1, k, L);
  vCol = vec4(col, alpha);
  vMode = mode;
  vOcc = 1.0;
  gl_Position = clip(s);
}
void dotSetup(vec3 C, float r, vec3 col, float alpha, int mode, int corner) {
  float ct = (corner == 1 || corner == 2 || corner == 4) ? 1.0 : -1.0;
  float cs = (corner == 2 || corner == 4 || corner == 5) ? 1.0 : -1.0;
  float e = r + 1.0;
  vP = vec2(ct, cs) * e;
  vW = vec4(r, r, 1.0, 0.0);
  vCol = vec4(col, alpha);
  vMode = mode;
  vOcc = 0.0;
  gl_Position = clip(C.xy + vP);
}
`;

const SEED_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 iA; // achene base xyz, scale
layout(location = 1) in vec4 iB; // axis xyz, pappus half-angle
layout(location = 2) in vec4 iC; // u xyz (perpendicular), growth 0..1
layout(location = 3) in vec4 iD; // alpha, kind (0 head, 1 flying), hash, unused
${PROJ}
uniform float uNB;
uniform vec2 uL2;       // light direction in the picture plane (x right, y up)
uniform vec3 uLight, uShadow, uAch, uHazeCol;
uniform float uHazeK;
uniform vec4 uGeo;      // achene, beak, bristle length, base radius
uniform vec3 uWid;      // half widths: achene, beak, bristle
float h1(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  int seg = gl_VertexID / 6;
  int corner = gl_VertexID - seg * 6;
  vec3 base = iA.xyz; float sc = iA.w;
  vec3 ax = iB.xyz; float open = iB.w;
  vec3 u = iC.xyz; float g = iC.w;
  vec3 v = cross(ax, u);
  float A = iD.x, kind = iD.y, hs = iD.z;
  float gA = smoothstep(0.0, 0.35, g), gB = smoothstep(0.15, 0.7, g), gP = smoothstep(0.35, 1.0, g);
  vec3 aTop = base + ax * uGeo.x * sc * gA;
  vec3 pc = aTop + ax * uGeo.y * sc * gB * mix(0.8 + 0.36 * h1(hs * 5.7), 1.0, kind);
  float fly = kind;
  if (A <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

  vec3 p0, p1; float hw0, hw1; vec3 col; float alpha = A; int mode = 0;
  vec3 m;
  if (seg == 0) {
    p0 = base; p1 = aTop; hw0 = hw1 = uWid.x * sc * gA * mix(0.45, 1.0, fly); col = mix(mix(uAch * 1.3, uShadow, 0.35), uAch, fly); mode = 1;
    m = p0;
  } else if (seg == 1) {
    p0 = aTop; p1 = pc; hw0 = hw1 = uWid.y * sc * gB * mix(0.55, 1.0, fly);
    m = 0.5 * (p0 + p1) - uHead;
    float rn = length(m) / ${HEAD_R.toFixed(3)};
    float l2 = dot(normalize(m.xy + 1e-5), uL2);
    // On the head the beaks are thin dark spokes in the fluff's shade.
    float lit = mix(mix(0.05, 0.45, smoothstep(0.45, 0.68, rn)) * mix(0.5, 1.0, 0.5 + 0.5 * l2), 0.92, fly);
    col = mix(uShadow, uLight, lit);
    alpha *= mix(0.7, 0.95, fly) * smoothstep(0.1, 0.4, gB);
  } else if (seg == 2) {
    vec3 C = proj(pc);
    m = pc - uHead;
    float rn = length(m) / ${HEAD_R.toFixed(3)};
    float l2 = dot(normalize(m.xy + 1e-5), uL2);
    float lit = mix(smoothstep(0.45, 0.8, rn) * (0.5 + 0.5 * l2), 0.6, fly);
    float r = max(0.7, uF * 0.005 * sc / C.z);
    // On the head, glints sparkle in the core (pappus centres seen end-on),
    // not around the shell.
    float a = A * lit * gP * (m.z < 0.0 && fly < 0.5 ? 0.5 : 1.0) * mix(0.12 + 0.5 * smoothstep(0.4, 0.8, m.z / max(length(m), 1e-4)), 1.0, fly);
    dotSetup(C, r, uLight, a, 4, corner);
    return;
  } else {
    float k = float(seg - 3);
    float phi = 6.2831853 * (k + 0.6 * h1(hs + k * 1.7)) / uNB;
    float th = mix(0.06, open, gP) + (h1(hs * 3.1 + k) - 0.5) * 0.42;
    float lr = h1(hs * 7.3 + k * 2.1);
    float len = uGeo.z * sc * gP * (0.7 + 0.45 * lr + 0.22 * step(0.93, lr) * (1.0 - fly)) * (0.85 + 0.3 * h1(hs * 1.9));
    vec3 d = ax * cos(th) + (u * cos(phi) + v * sin(phi)) * sin(th);
    p0 = pc; p1 = pc + d * len; hw0 = hw1 = uWid.z * sc; mode = 5;
    m = 0.5 * (p0 + p1) - uHead;
    float rn = length(m) / ${HEAD_R.toFixed(3)};
    float l2 = dot(normalize(m.xy + 1e-5), uL2);
    // Backlit: hairs on the silhouette and behind glow; hairs facing the
    // camera sit in the head's own shadow.
    float facing = smoothstep(0.15, 0.95, m.z / max(length(m), 1e-4));
    float headLit = mix(0.25, 1.0, smoothstep(0.35, 1.0, rn)) * mix(0.32, 1.0, 0.5 + 0.5 * l2) * mix(1.0, 0.6, facing);
    vec2 d2 = normalize(d.xy + 1e-5);
    float flyLit = 0.72 + 0.28 * (0.5 + 0.5 * dot(d2, uL2));
    float lit = mix(headLit, flyLit, fly);
    col = mix(uShadow, uLight, lit);
    alpha *= mix(0.44 * (0.35 + 0.65 * lit) * (m.z < 0.0 ? 0.8 : 1.0), 0.62, fly) * smoothstep(0.3, 0.6, gP);
  }
  vec3 P0 = proj(p0), P1 = proj(p1);
  float hz = clamp((0.5 * (P0.z + P1.z) - uD) * uHazeK, 0.0, 0.7);
  col = mix(col, uHazeCol, hz);
  alpha *= 1.0 - 0.45 * hz;
  lineSetup(P0, P1, hw0, hw1, col, alpha, mode, corner);
  // Backlit hairs scatter light: they add more than they cover.
  vOcc = seg >= 3 ? mix(0.7, 0.85, fly) : seg == 1 ? 0.9 : 1.0;
}
`;

const SEG_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 iA; // p0 xyz, half width 0
layout(location = 1) in vec4 iB; // p1 xyz, half width 1
layout(location = 2) in vec4 iC; // rgb, mode
layout(location = 3) in vec4 iD; // alpha
${PROJ}
void main() {
  int corner = gl_VertexID;
  int mode = int(iC.w + 0.5);
  vec3 A = proj(iA.xyz);
  if (mode == 3 || mode == 6) { dotSetup(A, uF * iA.w / A.z, iC.rgb, iD.x, mode, corner); return; }
  vec3 B = proj(iB.xyz);
  lineSetup(A, B, iA.w, iB.w, iC.rgb, iD.x, mode, corner);
}
`;

const LINE_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vP;
flat in vec4 vW;
flat in vec4 vCol;
flat in int vMode;
flat in float vOcc;
uniform vec2 uL2;
uniform vec2 uRot;
uniform vec3 uLight;
uniform mat3 uRT;       // inverse head rotation (view → head local)
uniform sampler2D uDens; // seed density over head-local directions
uniform float uFluff;
out vec4 o;
float dens(vec3 d) {
  vec2 uv = vec2(atan(d.z, d.x) * 0.15915 + 0.5, acos(clamp(d.y, -1.0, 1.0)) * 0.31831);
  return texture(uDens, uv).r;
}
float h3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
// Distance from unit vector p (pole on z) to the nearest of n points of a
// spherical Fibonacci lattice: the inverse mapping of Keinert et al. 2015.
float sfDist(vec3 p, float n) {
  const float PI = 3.14159265, PHI = 1.61803399;
  float phi = min(atan(p.y, p.x), PI);
  float cosT = p.z;
  float k = max(2.0, floor(log(n * PI * sqrt(5.0) * (1.0 - cosT * cosT)) / log(PHI * PHI)));
  float Fk = pow(PHI, k) / sqrt(5.0);
  float F0 = floor(Fk + 0.5), F1 = floor(Fk * PHI + 0.5);
  float b00 = 2.0 * PI * (fract((F0 + 1.0) * (PHI - 1.0)) - (PHI - 1.0));
  float b01 = 2.0 * PI * (fract((F1 + 1.0) * (PHI - 1.0)) - (PHI - 1.0));
  float b10 = -2.0 * F0 / n, b11 = -2.0 * F1 / n;
  float det = b00 * b11 - b01 * b10;
  vec2 v = vec2(phi, cosT - (1.0 - 1.0 / n));
  vec2 c = floor(vec2(b11 * v.x - b01 * v.y, -b10 * v.x + b00 * v.y) / det);
  float d = 9.0;
  for (int s = 0; s < 4; s++) {
    vec2 uv = vec2(float(s - 2 * (s / 2)), float(s / 2)) + c;
    float ct = b10 * uv.x + b11 * uv.y + (1.0 - 1.0 / n);
    ct = clamp(ct, -1.0, 1.0) * 2.0 - ct;
    float i = floor(n * 0.5 - ct * n * 0.5);
    float ph = 2.0 * PI * fract(i * (PHI - 1.0));
    ct = 1.0 - (2.0 * i + 1.0) / n;
    float st = sqrt(max(0.0, 1.0 - ct * ct));
    vec3 q = vec3(cos(ph) * st, sin(ph) * st, ct);
    d = min(d, dot(q - p, q - p));
  }
  return sqrt(d);
}
void main() {
  vec3 col = vCol.rgb;
  float a;
  if (vMode == 6) {
    // Fluff body: a translucent shell of fine hair between the pappus
    // centres and the tips. Opacity follows the path length through the
    // shell and the seeds actually attached in that direction.
    vec2 qs = vP / vW.x;
    qs = vec2(qs.x * uRot.x + qs.y * uRot.y, -qs.x * uRot.y + qs.y * uRot.x);
    vec2 q = vec2(qs.x, -qs.y);
    float rho2 = dot(q, q);
    float rho = sqrt(rho2);
    const float r0 = 0.42, rm = 0.75;
    float half_ = sqrt(max(1.0 - rho2, 0.0)) - sqrt(max(r0 * r0 - rho2, 0.0));
    float zm = sqrt(max(rm * rm - rho2, 0.0));
    float df = dens(uRT * normalize(vec3(q, zm) + vec3(0.0, 0.0, 1e-4)));
    float db = dens(uRT * normalize(vec3(q, -zm) - vec3(0.0, 0.0, 1e-4)));
    float ang = atan(q.y, q.x);
    float fib = 0.5 + 0.28 * sin(ang * 211.0 + sin(ang * 37.0) * 4.0 + rho * 9.0)
                    + 0.22 * sin(ang * 487.0 + sin(ang * 53.0 + rho * 5.0) * 6.0);
    // The camera-side half sits in the head's own shade and barely veils
    // the core and stem.
    // Fine hair grain, about 3 device px apart whatever the drawn size, so it
    // reads as hair up close and never shimmers small.
    float nf = floor(clamp(vW.x * 1.9, 60.0, 1400.0));
    float fine = 0.5 + 0.5 * sin(ang * nf + sin(ang * 13.0 + rho * 3.0) * 9.0 + rho * 30.0);
    fib *= 0.7 + 0.6 * fine * fine;
    float tau = uFluff * half_ * (0.22 * df + db) * fib;
    float edge = 0.86 + 0.06 * sin(ang * 23.0 + sin(ang * 7.0) * 2.0);
    a = (1.0 - exp(-tau)) * smoothstep(edge + 0.1, edge - 0.14, rho);
    float l2 = dot(q / max(rho, 1e-4), uL2);
    float lit = mix(0.4, 0.92, smoothstep(0.2, 1.0, rho)) * mix(0.4, 1.0, 0.5 + 0.5 * l2);
    vec3 hz = mix(col, uLight, lit);
    // Core mat: the packed achenes and beak bases, a dark fibrous disc
    // flecked with glints. It thins with the seeds facing the camera.
    float fr = sin(ang * 260.0 + sin(ang * 31.0) * 3.0 + rho * 40.0) * 0.5 + 0.5;
    float fleck = step(0.985, fract(sin(dot(floor(q * 220.0), vec2(12.9898, 78.233))) * 43758.5453));
    float cr = 0.26 + 0.025 * sin(ang * 17.0 + sin(ang * 5.0) * 2.0) + 0.015 * sin(ang * 61.0);
    float mat = smoothstep(cr + 0.035, cr - 0.05, rho) * smoothstep(0.25, 0.75, df) * (0.82 + 0.18 * fr);
    vec3 mc = mix(vec3(0.4, 0.26, 0.15), col, 0.35) * (0.75 + 0.35 * fr) + uLight * fleck * 0.6;
    float ha = a * vCol.a;
    o = vec4(mc * mat + hz * ha * (1.0 - mat), mat + ha * 0.9 * (1.0 - mat));
    return;
  } else if (vMode == 4) {
    float r = length(vP);
    a = clamp(0.5 + (vW.x - r), 0.0, 1.0);
    a *= a;
  } else if (vMode == 3) {
    // Receptacle: a pitted ball (sphere impostor).
    float R = vW.x;
    vec2 q = vP / R;
    float r = length(q);
    a = clamp(0.5 + (1.0 - r) * R, 0.0, 1.0);
    vec2 qs = vec2(q.x * uRot.x + q.y * uRot.y, -q.x * uRot.y + q.y * uRot.x);
    vec3 n = vec3(qs.x, -qs.y, sqrt(max(0.0, 1.0 - dot(qs, qs))));
    vec3 ln = uRT * n;
    // Seed sockets: one per seed site, on a spherical Fibonacci lattice
    // (nearest lattice point found analytically), so the craters pack evenly
    // with no grid and foreshorten toward the rim. Dark socket, a raised pale
    // lip, fine grain between.
    float f1 = sfDist(ln.xzy, 300.0);
    float aa = 1.2 / max(R, 1.0);
    float pit = smoothstep(0.084 + aa, 0.084 - aa, f1);
    float core = smoothstep(0.065, 0.02, f1);
    float lip = smoothstep(0.08, 0.097, f1) * smoothstep(0.13, 0.1, f1);
    float grain = h3(floor(ln * 90.0)) - 0.5;
    vec3 L = normalize(vec3(uL2 * 0.7, 0.75));
    float lam = 0.5 + 0.45 * max(0.0, dot(n, L));
    lam *= 0.82 + 0.18 * n.z; // limb darkening
    lam *= mix(0.78, 1.0, smoothstep(-0.9, 0.2, n.y)); // underside in its own shade
    vec3 base = col * (1.0 + 0.1 * lip + 0.05 * grain);
    vec3 socket = mix(base * 0.45, vec3(0.2, 0.15, 0.1), 0.45 + 0.4 * core);
    col = mix(base, socket, pit) * lam + uLight * 0.22 * pow(1.0 - n.z, 3.0);
  } else {
    float L = vW.w, k = vW.z;
    float a0 = 1.0;
    float t = clamp(vP.y / max(L, 1e-3), 0.0, 1.0);
    float hw = mix(vW.x, vW.y, t);
    // Bristles fade in from the pappus centre, so the many hairs meeting
    // there do not stack into a hard star.
    if (vMode == 5) a0 = mix(0.25, 1.0, smoothstep(0.0, 0.45, t));
    if (vMode == 1) hw *= 1.15 * pow(clamp(t * 1.25, 0.0, 1.0), 0.45) * pow(1.0 - t, 0.75) + 0.08;
    float d = abs(vP.x);
    a = clamp(0.5 + (hw - d) / k, 0.0, 1.0)
      * clamp(0.5 + vP.y / k, 0.0, 1.0)
      * clamp(0.5 + (L - vP.y) / k, 0.0, 1.0) * a0;
    if (vMode == 7) {
      // Bract: a flat green ribbon with a pale midrib, darker margins and a
      // backlit edge, yellowing toward its base.
      float s = clamp(vP.x / max(hw, 0.5), -1.0, 1.0);
      float rib = exp(-s * s * 28.0);
      vec3 c7 = mix(col * vec3(1.18, 1.12, 0.95), col, smoothstep(0.0, 0.35, t));
      c7 *= 0.78 + 0.22 * (1.0 - s * s) + 0.14 * rib;
      c7 *= 0.88 + 0.16 * max(0.0, s * sign(uL2.x + 1e-4));
      col = c7 + uLight * 0.14 * s * s;
    }
    if (vMode == 1 || vMode == 2) {
      float s = clamp(vP.x / max(hw, 0.5), -1.0, 1.0);
      float nz = sqrt(max(0.0, 1.0 - s * s));
      float lam = 0.5 + 0.45 * max(0.0, s * uL2.x * 0.8 + nz * 0.5);
      float rim = pow(1.0 - nz, 3.0);
      if (vMode == 1) {
        col = col * (0.75 + 0.6 * max(0.0, s * sign(uL2.x + 1e-4))) * (0.9 + 0.1 * sin(t * 38.0));
        col += uLight * 0.12 * rim;
      } else {
        // Stem: matte olive with fine lengthwise striations.
        float str = 0.5 + 0.5 * sin(asin(s) * 22.0);
        col = col * lam * (0.92 + 0.08 * str) + uLight * 0.24 * rim;
      }
    }
  }
  a *= vCol.a;
  float occ = vMode == 3 ? 1.0 : vOcc;
  o = vec4(col * a, a * occ);
}
`;

const QUAD_VS = /* glsl */ `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const SKY_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uNoise;
uniform vec2 uRes;
uniform float uS;        // frame unit in this buffer's pixels
uniform float uT;
uniform float uPaint;
uniform float uCloud;
uniform vec3 uPalA[6];
uniform vec3 uPalB[6];
uniform float uMix;
out vec4 o;
float vn(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise, (i + f + 0.5) / 256.0).r;
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { s += a * vn(p); p = m * p + vec2(3.1, 1.7); a *= 0.5; }
  return s;
}
vec3 pal(int i) { return mix(uPalA[i], uPalB[i], uMix); }
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uS / uCloud;
  float t = uT;
  vec2 q = vec2(fbm(p * 0.6 + vec2(0.0, t * 0.04)), fbm(p * 0.6 + vec2(5.2, 1.3) - t * 0.035));
  // Brush strokes: a flat brush dragged mostly sideways. The field is read
  // through blocky dabs — strips across the stroke, cut into lengths along
  // it, each shifted by its own amount — so colour edges step like paint
  // laid down with a flat brush, plus a faint bristle grain.
  float ang = (q.y - 0.5) * 1.2 + 0.08;
  vec2 dir = vec2(cos(ang), sin(ang));
  vec2 nrm = vec2(-dir.y, dir.x);
  float c = dot(p, nrm) * 16.0;
  float sc = floor(c);
  float al = dot(p, dir) * 3.2 + texture(uNoise, vec2(sc + 0.5, 17.5) / 256.0).b * 9.0;
  vec2 cell = vec2(sc, floor(al));
  vec3 hb = texture(uNoise, (mod(cell, 256.0) + 0.5) / 256.0).rgb - 0.5;
  float patchy = smoothstep(0.35, 0.65, vn(p * 1.7 + 4.0));
  vec2 ps = p + (dir * hb.x * 0.16 + nrm * hb.y * 0.03) * uPaint * patchy;
  float f = fbm(ps * 0.8 + 1.3 * q + vec2(t * 0.025, -t * 0.01));
  float streak = vn(vec2(dot(p, dir) * 5.0, dot(p, nrm) * 90.0)) - 0.5;
  float dab = hb.z * patchy;
  f += (dab * 0.03 + streak * 0.005) * uPaint;
  float x = clamp((f - 0.2) / 0.5, 0.0, 0.9999) * 5.0;
  int i = int(floor(x));
  float fr = fract(x);
  float e = mix(0.5, 0.2, uPaint);
  fr = smoothstep(0.5 - e, 0.5 + e, fr);
  vec3 col = mix(pal(i), pal(min(i + 1, 5)), fr);
  col *= 1.0 + (streak * 0.025 + dab * 0.04) * uPaint;
  o = vec4(col, 1.0);
}
`;

const BLIT_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uA;
out vec4 o;
void main() {
  vec3 c = texture(uTex, gl_FragCoord.xy / uRes).rgb;
  o = vec4(c * uA, uA);
}
`;

const BOKEH_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 iA; // x, y (device px), radius, alpha
uniform vec2 uRes;
out vec2 vQ;
flat out float vA;
flat out float vR;
void main() {
  int c = gl_VertexID;
  float cx = (c == 1 || c == 2 || c == 4) ? 1.0 : -1.0;
  float cy = (c == 2 || c == 4 || c == 5) ? 1.0 : -1.0;
  vQ = vec2(cx, cy) * 1.05;
  vA = iA.w; vR = iA.z;
  vec2 s = iA.xy + vQ * iA.z;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
}
`;

const BOKEH_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vQ;
flat in float vA;
flat in float vR;
uniform vec3 uCol;
out vec4 o;
void main() {
  float d = length(vQ);
  float soft = clamp(6.0 / vR, 0.06, 0.4);
  float a = smoothstep(1.0, 1.0 - soft, d) * (0.82 + 0.25 * smoothstep(0.5, 0.95, d));
  a *= vA;
  o = vec4(uCol * a, a);
}
`;

// ─── WebGL plumbing ────────────────────────────────────────────────────────

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram | null {
    const mk = (type: number, src: string) => {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
            console.warn("WishDandelion shader:", gl.getShaderInfoLog(s));
            return null;
        }
        return s;
    };
    const v = mk(gl.VERTEX_SHADER, vs);
    const f = mk(gl.FRAGMENT_SHADER, fs);
    const p = gl.createProgram();
    if (!v || !f || !p) return null;
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
        console.warn("WishDandelion link:", gl.getProgramInfoLog(p));
        return null;
    }
    return p;
}

type Uniforms = Record<string, WebGLUniformLocation | null>;
function uniforms(gl: WebGL2RenderingContext, p: WebGLProgram, names: string[]): Uniforms {
    const u: Uniforms = {};
    for (const n of names) u[n] = gl.getUniformLocation(p, n);
    return u;
}

const PROJ_U = ["uRes", "uOrigin", "uRot", "uTilt", "uF", "uD", "uBlur", "uHead"];

function instancedVAO(gl: WebGL2RenderingContext, buf: WebGLBuffer, vec4s: number) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (let i = 0; i < vec4s; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, vec4s * 16, i * 16);
        gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    return vao;
}

// ─── Settings merged at render ─────────────────────────────────────────────

interface Settings {
    sky: SkyName;
    seedhead: SeedheadSettings;
    scale: number;
    look: LookSettings;
    placement: PlacementSettings;
    entrance: EntranceSettings;
    interaction: InteractionSettings;
    speed: number;
    advanced: AdvancedSettings;
}

// ─── Component ─────────────────────────────────────────────────────────────

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 610
 */
function __OriginkitBase_WishDandelion({
    skyOn = true,
    sky = "dusk",
    background = "#000000",
    seedhead,
    scale = 100,
    look,
    placement,
    entrance,
    interaction,
    speed = 5,
    advanced,
    style,
}: WishDandelionProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const settings: Settings = {
        // "plain" is the sky-off state: no sky drawn, neutral light, so the
        // Background colour shows through the canvas.
        sky: skyOn && SCENES[sky] && sky !== "plain" ? sky : "plain",
        seedhead: { ...DEFAULT_SEEDHEAD, ...seedhead },
        scale: num(scale, 100),
        look: { ...DEFAULT_LOOK, ...look },
        placement: { ...DEFAULT_PLACEMENT, ...placement },
        entrance: { ...DEFAULT_ENTRANCE, ...entrance },
        interaction: { ...DEFAULT_INTERACTION, ...interaction },
        speed: num(speed, 5),
        advanced: { ...DEFAULT_ADVANCED, ...advanced },
    };
    const settingsRef = useRef(settings);
    settingsRef.current = settings;
    const wakeRef = useRef<() => void>(() => {});

    useEffect(() => {
        wakeRef.current();
    });

    useEffect(() => {
        const root = rootRef.current;
        const canvas = canvasRef.current;
        if (!root || !canvas) return;

        // ── Layout & visibility ──
        let W = 0;
        let H = 0;
        let shown = 1;
        let visible = true;
        let rectDirty = true;
        let rectL = 0;
        let rectT = 0;
        let rectW = 1;
        let rectH = 1;
        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");

        // ── GL state ──
        let gl: WebGL2RenderingContext | null = null;
        let seedProg: WebGLProgram | null = null;
        let segProg: WebGLProgram | null = null;
        let skyProg: WebGLProgram | null = null;
        let blitProg: WebGLProgram | null = null;
        let bokehProg: WebGLProgram | null = null;
        let uSeed: Uniforms = {};
        let uSeg: Uniforms = {};
        let uSky: Uniforms = {};
        let uBlit: Uniforms = {};
        let uBokeh: Uniforms = {};
        let seedBuf: WebGLBuffer | null = null;
        let segBuf: WebGLBuffer | null = null;
        let bokehBuf: WebGLBuffer | null = null;
        let seedVAO: WebGLVertexArrayObject | null = null;
        let segVAO: WebGLVertexArrayObject | null = null;
        let bokehVAO: WebGLVertexArrayObject | null = null;
        let emptyVAO: WebGLVertexArrayObject | null = null;
        let noiseTex: WebGLTexture | null = null;
        let densTex: WebGLTexture | null = null;
        let skyTex: WebGLTexture | null = null;
        let skyFbo: WebGLFramebuffer | null = null;
        let skyW = 0;
        let skyH = 0;
        let skyDirty = true;
        let lost = false;

        const seedData = new Float32Array((MAX_SEEDS + MAX_FLY) * 16);
        const segData = new Float32Array(MAX_SEG * 16);
        const bokehData = new Float32Array(MAX_BOKEH * 4);

        // ── Head layout ──
        let N = 0;
        const sAx = new Float32Array(MAX_SEEDS * 3);
        const sU = new Float32Array(MAX_SEEDS * 3);
        const sGrip = new Float32Array(MAX_SEEDS);
        const sHash = new Float32Array(MAX_SEEDS);
        const sOn = new Uint8Array(MAX_SEEDS);
        const sG0 = new Float32Array(MAX_SEEDS);
        const sGLen = new Float32Array(MAX_SEEDS);
        const sLean = new Float32Array(MAX_SEEDS);
        // Seed density over head-local directions. densRef is a full head, so
        // the map stores the share of seeds still on (1 = untouched).
        const densAcc = new Float32Array(DENS_W * DENS_H);
        const densRef = new Float32Array(DENS_W * DENS_H);
        const densPx = new Uint8Array(DENS_W * DENS_H);
        let densDirty = true;
        const splat = (out: Float32Array, i: number, w: number) => {
            const ax = sAx[i * 3];
            const ay = sAx[i * 3 + 1];
            const az = sAx[i * 3 + 2];
            const x = (Math.atan2(az, ax) / (Math.PI * 2) + 0.5) * DENS_W - 0.5;
            const y = (Math.acos(clamp(ay, -1, 1)) / Math.PI) * DENS_H - 0.5;
            const x0 = Math.floor(x);
            const y0 = Math.floor(y);
            for (let dy = -2; dy <= 2; dy++) {
                const yy = y0 + dy;
                if (yy < 0 || yy >= DENS_H) continue;
                for (let dx = -2; dx <= 2; dx++) {
                    const xx = (((x0 + dx) % DENS_W) + DENS_W) % DENS_W;
                    const ex = x0 + dx - x;
                    const ey = yy - y;
                    out[yy * DENS_W + xx] += w * Math.exp(-(ex * ex + ey * ey) / 1.6);
                }
            }
        };
        function updateDensity() {
            densAcc.fill(0);
            for (let i = 0; i < N; i++) {
                if (!sOn[i]) continue;
                let g = (now - sG0[i]) / sGLen[i];
                g = g <= 0 ? 0 : g >= 1 ? 1 : g;
                if (g > 0) splat(densAcc, i, g * g);
            }
            for (let k = 0; k < densAcc.length; k++) {
                const r = densRef[k];
                densPx[k] = r > 0.05 ? Math.round(clamp((densAcc[k] / r) * Math.min(1, r * 2.5), 0, 1) * 255) : 0;
            }
        }
        const sTouch = new Float32Array(MAX_SEEDS); // brushed-by-pointer energy
        const sPush = new Float32Array(MAX_SEEDS); // current lean away from the pointer
        const sPushX = new Float32Array(MAX_SEEDS);
        const sPushY = new Float32Array(MAX_SEEDS);

        function layoutHead(n: number, growFrom: number | null) {
            N = n;
            densDirty = true;
            const rnd = mulberry32(1234 + n);
            const GA = Math.PI * (3 - Math.sqrt(5));
            for (let i = 0; i < n; i++) {
                const y = 0.985 - ((i + 0.5) / n) * (0.985 - SEED_Y_MIN);
                const r = Math.sqrt(Math.max(0, 1 - y * y));
                const ph = i * GA + (rnd() - 0.5) * 0.9;
                let ax = Math.cos(ph) * r + (rnd() - 0.5) * 0.12;
                let ay = y + (rnd() - 0.5) * 0.1;
                let az = Math.sin(ph) * r + (rnd() - 0.5) * 0.12;
                const l = Math.hypot(ax, ay, az);
                ax /= l;
                ay /= l;
                az /= l;
                sAx[i * 3] = ax;
                sAx[i * 3 + 1] = ay;
                sAx[i * 3 + 2] = az;
                // A perpendicular with a random roll.
                const tx = Math.abs(ay) < 0.9 ? 0 : 1;
                const ty = Math.abs(ay) < 0.9 ? 1 : 0;
                let ux = ty * az - 0 * ay;
                let uy = 0 * ax - tx * az;
                let uz = tx * ay - ty * ax;
                let ul = Math.hypot(ux, uy, uz);
                ux /= ul;
                uy /= ul;
                uz /= ul;
                const vx = ay * uz - az * uy;
                const vy = az * ux - ax * uz;
                const vz = ax * uy - ay * ux;
                const roll = rnd() * Math.PI * 2;
                const c = Math.cos(roll);
                const s = Math.sin(roll);
                sU[i * 3] = ux * c + vx * s;
                sU[i * 3 + 1] = uy * c + vy * s;
                sU[i * 3 + 2] = uz * c + vz * s;
                sGrip[i] = rnd();
                sHash[i] = rnd() * 100;
                sLean[i] = 0.5 + rnd();
                sOn[i] = 1;
                if (growFrom === null) {
                    sG0[i] = -10;
                    sGLen[i] = 1;
                } else {
                    const dur = Math.max(0.3, settingsRef.current.entrance.duration);
                    sG0[i] = growFrom + rnd() * 0.45 * dur;
                    sGLen[i] = 0.55 * dur;
                }
            }
        }

        // ── Flying seeds (ring buffer) ──
        const fP = new Float32Array(MAX_FLY * 3);
        const fV = new Float32Array(MAX_FLY * 3);
        const fAx = new Float32Array(MAX_FLY * 3);
        const fU = new Float32Array(MAX_FLY * 3);
        const fOpen = new Float32Array(MAX_FLY);
        const fAge = new Float32Array(MAX_FLY);
        const fHash = new Float32Array(MAX_FLY);
        const fSpin = new Float32Array(MAX_FLY);
        const fOn = new Uint8Array(MAX_FLY);
        const fDrift = new Uint8Array(MAX_FLY);
        const fS = new Float32Array(MAX_FLY * 3); // scatter: each seed's own wander
        let drifting = 0;
        let seeded = false;
        let driftDue = 0;
        let fNext = 0;
        const bp = new Float32Array(33);
        const pA = [0, 0];
        const pB = [0, 0];
        let flying = 0;
        const frnd = mulberry32(99);

        // ── Bokeh ──
        const bX = new Float32Array(MAX_BOKEH);
        const bY = new Float32Array(MAX_BOKEH);
        const bR = new Float32Array(MAX_BOKEH);
        const bA = new Float32Array(MAX_BOKEH);
        const bVX = new Float32Array(MAX_BOKEH);
        const bVY = new Float32Array(MAX_BOKEH);
        {
            const r = mulberry32(7);
            for (let i = 0; i < MAX_BOKEH; i++) {
                bX[i] = r();
                bY[i] = r();
                const big = r();
                bR[i] = 0.01 + 0.05 * big * big;
                bA[i] = 0.12 + 0.22 * r();
                bVX[i] = (r() - 0.5) * 0.012;
                bVY[i] = -0.004 - 0.01 * r();
            }
        }

        // ── Simulation state ──
        let clock = 0; // sky / breeze time (scaled by Speed)
        let now = 0; // real seconds since mount (growth, physics)
        let blowE = 0;
        let blowI = 0;
        let lastDetach = -1e9;
        let windX = 0;
        let windY = 0.4;
        let windZ = -1;
        let headX = 0;
        let headY = 0;
        const R = new Float32Array(9);

        // Scene cross-fade
        let sceneFrom: Scene = SCENES[settingsRef.current.sky];
        let sceneTo: Scene = sceneFrom;
        let sceneName: SkyName = settingsRef.current.sky;
        let sceneT = 1;
        const palA = new Float32Array(18);
        const palB = new Float32Array(18);

        // Pointer
        let pDown = false;
        // Hover (mouse/pen over the frame, or a finger moving on it)
        let hIn = false;
        let hTouch = false;
        let hX = 0;
        let hY = 0;
        let hLx = -1;
        let hLy = -1;
        let hSpeed = 0;
        let brushAX = 0;
        let brushAY = 0;
        let brushSpd = 0;
        let pId = -1;
        let pX = 0;
        let pY = 0;
        let pX0 = 0;
        let pY0 = 0;
        let pLastX = 0;
        let pLastY = 0;
        let pT0 = 0;
        let brushOnly = false;
        let blowing = false;

        function layoutRef() {
            densRef.fill(0);
            for (let i = 0; i < N; i++) splat(densRef, i, 1);
        }

        // ── Init ──
        const ent = settingsRef.current.entrance;
        layoutHead(
            clamp(Math.round(settingsRef.current.seedhead.seeds), 20, MAX_SEEDS),
            ent.animate && !reduced?.matches ? Math.max(0, ent.delay) : null
        );
        layoutRef();

        function initGL(): boolean {
            const ctx = canvas!.getContext("webgl2", {
                alpha: true,
                premultipliedAlpha: true,
                antialias: false,
                depth: false,
                stencil: false,
                powerPreference: "low-power",
                preserveDrawingBuffer: false,
            });
            if (!ctx) return false;
            gl = ctx;
            seedProg = compile(gl, SEED_VS, LINE_FS);
            segProg = compile(gl, SEG_VS, LINE_FS);
            skyProg = compile(gl, QUAD_VS, SKY_FS);
            blitProg = compile(gl, QUAD_VS, BLIT_FS);
            bokehProg = compile(gl, BOKEH_VS, BOKEH_FS);
            if (!seedProg || !segProg || !skyProg || !blitProg || !bokehProg) return false;
            const lineU = ["uL2", "uLight", "uRT"];
            uSeed = uniforms(gl, seedProg, [
                ...PROJ_U,
                ...lineU,
                "uNB",
                "uShadow",
                "uAch",
                "uHazeCol",
                "uHazeK",
                "uGeo",
                "uWid",
            ]);
            uSeg = uniforms(gl, segProg, [...PROJ_U, ...lineU, "uDens", "uFluff"]);
            uSky = uniforms(gl, skyProg, ["uNoise", "uRes", "uS", "uT", "uPaint", "uCloud", "uPalA", "uPalB", "uMix"]);
            uBlit = uniforms(gl, blitProg, ["uTex", "uRes", "uA"]);
            uBokeh = uniforms(gl, bokehProg, ["uRes", "uCol"]);

            seedBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
            gl.bufferData(gl.ARRAY_BUFFER, seedData.byteLength, gl.DYNAMIC_DRAW);
            segBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, segBuf);
            gl.bufferData(gl.ARRAY_BUFFER, segData.byteLength, gl.DYNAMIC_DRAW);
            bokehBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, bokehBuf);
            gl.bufferData(gl.ARRAY_BUFFER, bokehData.byteLength, gl.DYNAMIC_DRAW);
            seedVAO = instancedVAO(gl, seedBuf!, 4);
            segVAO = instancedVAO(gl, segBuf!, 4);
            bokehVAO = instancedVAO(gl, bokehBuf!, 1);
            emptyVAO = gl.createVertexArray();

            // Value-noise lattice for the sky.
            const r = mulberry32(42);
            const px = new Uint8Array(256 * 256 * 4);
            for (let i = 0; i < px.length; i++) px[i] = Math.floor(r() * 256);
            noiseTex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, noiseTex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
            densTex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, densTex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, DENS_W, DENS_H, 0, gl.RED, gl.UNSIGNED_BYTE, null);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            densDirty = true;
            skyTex = null;
            skyFbo = null;
            skyW = 0;
            skyH = 0;
            skyDirty = true;
            return true;
        }

        function ensureSky(w: number, h: number) {
            if (!gl) return;
            if (skyTex && w === skyW && h === skyH) return;
            if (skyTex) gl.deleteTexture(skyTex);
            if (skyFbo) gl.deleteFramebuffer(skyFbo);
            skyTex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, skyTex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            skyFbo = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, skyFbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skyTex, 0);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            skyW = w;
            skyH = h;
            skyDirty = true;
        }

        // ── Loop & pacing ──
        let raf = 0;
        let running = false;
        let lastT = 0;
        let vsyncN = 1;
        const gaps: number[] = [];
        const sorted: number[] = [];
        let period = 16.7;
        let tick = 0;
        let quality = 1;
        let slowRun = 0;
        let fastRun = 0;
        let raiseLockUntil = 0;
        let lastRaise = -1e9;
        let skyFrame = 0;
        let acc = 0;
        let started = false;

        function wake() {
            if (running || !visible || lost || document.hidden) return;
            running = true;
            lastT = 0;
            raf = requestAnimationFrame(frame);
        }
        wakeRef.current = () => {
            skyDirty = true;
            wake();
        };

        function frame(ts: number) {
            if (!running) return;
            raf = requestAnimationFrame(frame);
            if (lastT) {
                const gap = ts - lastT;
                gaps.push(gap);
                if (gaps.length > 15) gaps.shift();
            }
            lastT = ts;
            tick++;
            // Draw every Nth vsync so motion runs at ~60 fps on any panel.
            if (gaps.length >= 5) {
                for (let i = 0; i < gaps.length; i++) sorted[i] = gaps[i];
                sorted.length = gaps.length;
                sorted.sort((a, b) => a - b);
                period = sorted[sorted.length >> 1];
                vsyncN = Math.max(1, Math.floor(16.7 / period + 0.1));
            }
            if (tick % vsyncN !== 0) return;
            if (W <= 0 || H <= 0) return;
            const dt = Math.min(0.05, gaps.length ? (gaps[gaps.length - 1] * vsyncN) / 1000 : 1 / 60);
            const active = step(dt);
            draw();
            adapt(dt);
            if (!active) {
                running = false;
                cancelAnimationFrame(raf);
            }
        }

        function adapt(dt: number) {
            if (tick < 40) return;
            const target = (vsyncN * period) / 1000;
            const ratio = dt / Math.max(target, 1e-3);
            if (ratio > 1.4) {
                slowRun++;
                fastRun = 0;
            } else if (ratio < 1.1) {
                fastRun++;
                slowRun = 0;
            }
            if (slowRun > 24 && quality > 0.6) {
                if (now - lastRaise < 4) raiseLockUntil = now + 60;
                quality = Math.max(0.6, quality * 0.85);
                slowRun = 0;
                resize();
            } else if (fastRun > 240 && quality < 1 && now > raiseLockUntil) {
                quality = Math.min(1, quality / 0.85);
                lastRaise = now;
                fastRun = 0;
                resize();
            }
        }

        // ── Sizing ──
        let bufScale = 1;
        function resize() {
            if (!gl || W <= 0 || H <= 0) return;
            const adv = settingsRef.current.advanced;
            const dpr = Math.min(window.devicePixelRatio || 1, clamp(adv.pixelRatio, 0.5, 2));
            let s = dpr * clamp(shown, 1, 2) * quality;
            if (W * H * s * s > MAX_PIXELS) s = Math.sqrt(MAX_PIXELS / (W * H));
            bufScale = s;
            const cw = Math.max(1, Math.round(W * s));
            const ch = Math.max(1, Math.round(H * s));
            if (canvas!.width !== cw || canvas!.height !== ch) {
                canvas!.width = cw;
                canvas!.height = ch;
            }
            ensureSky(Math.max(1, Math.ceil(cw * 0.5)), Math.max(1, Math.ceil(ch * 0.5)));
            skyDirty = true;
            wake();
        }

        // ── Camera numbers (CSS px; multiplied by bufScale for the GPU) ──
        function camera() {
            const st = settingsRef.current;
            const S = Math.min(H, W / REF_ASPECT);
            const tanH = Math.tan(((clamp(st.advanced.lens, 10, 80) * Math.PI) / 180) / 2);
            const D = (HEAD_R * 0.5) / (HEAD_FRAC * tanH);
            const f = ((0.5 * S) / tanH) * clamp(st.scale, 10, 200) / 100;
            const ox = W / 2 + (clamp(st.placement.x, -50, 50) / 100) * W;
            const oy = H / 2 - HEAD_LIFT * S + (clamp(st.placement.y, -50, 50) / 100) * H;
            return { S, D, f, ox, oy };
        }

        function regrowMissing(at: number) {
            const dur = Math.max(0.3, settingsRef.current.entrance.duration);
            const r = mulberry32(Math.floor(at * 1000) + 5);
            for (let i = 0; i < N; i++) {
                if (sOn[i]) continue;
                sOn[i] = 1;
                densDirty = true;
                sG0[i] = at + r() * 0.45 * dur;
                sGLen[i] = 0.55 * dur;
            }
            blowE = 0;
        }

        function detach(i: number, st: Settings, brush = false) {
            sOn[i] = 0;
            densDirty = true;
            lastDetach = now;
            const k = slot();
            flying++;
            fOn[k] = 1;
            // World pose of the seed at the moment it lets go.
            const ax = sAx[i * 3];
            const ay = sAx[i * 3 + 1];
            const az = sAx[i * 3 + 2];
            const wx = R[0] * ax + R[1] * ay + R[2] * az;
            const wy = R[3] * ax + R[4] * ay + R[5] * az;
            const wz = R[6] * ax + R[7] * ay + R[8] * az;
            fP[k * 3] = headX + wx * R_BASE;
            fP[k * 3 + 1] = headY + wy * R_BASE;
            fP[k * 3 + 2] = wz * R_BASE;
            fAx[k * 3] = wx;
            fAx[k * 3 + 1] = wy;
            fAx[k * 3 + 2] = wz;
            const ux = sU[i * 3];
            const uy = sU[i * 3 + 1];
            const uz = sU[i * 3 + 2];
            fU[k * 3] = R[0] * ux + R[1] * uy + R[2] * uz;
            fU[k * 3 + 1] = R[3] * ux + R[4] * uy + R[5] * uz;
            fU[k * 3 + 2] = R[6] * ux + R[7] * uy + R[8] * uz;
            // The fluff first lifts off as one sheet (shared upward speed, a
            // push along the breath), then each seed wanders off on its own
            // scatter vector, so the sheet breaks up into rain across the
            // whole frame and through its depth.
            const s = clamp(st.interaction.strength, 0, 10);
            if (brush) {
                // Brushed loose: the seed slides out along its own spoke,
                // achene first, is pushed away from the pointer, then tumbles
                // upright and drifts off on its own.
                const out = (0.45 + 0.35 * frnd()) * (0.7 + 0.04 * s) + 0.25 * brushSpd;
                const push = 0.2 + 0.3 * brushSpd;
                fV[k * 3] = wx * out + brushAX * push;
                fV[k * 3 + 1] = wy * out + brushAY * push - 0.15;
                fV[k * 3 + 2] = wz * out;
                const a = frnd() * Math.PI * 2;
                const m = (0.35 + 0.08 * s) * Math.sqrt(0.2 + 0.8 * frnd());
                fS[k * 3] = Math.cos(a) * m + brushAX * m * 0.8;
                fS[k * 3 + 1] = (frnd() - 0.6) * m * 0.6;
                fS[k * 3 + 2] = Math.sin(a) * m;
            } else {
                const sp = (0.2 + 0.05 * s) * (0.6 + 0.8 * frnd());
                const up = (0.16 + 0.035 * s) * (0.85 + 0.3 * frnd());
                fV[k * 3] = windX * sp + wx * 0.25;
                fV[k * 3 + 1] = Math.max(0, windY) * sp + up;
                fV[k * 3 + 2] = windZ * sp * 0.5 + wz * 0.25;
                const a = frnd() * Math.PI * 2;
                const m = (0.6 + 0.16 * s) * Math.sqrt(0.15 + 0.85 * frnd());
                fS[k * 3] = Math.cos(a) * m * 1.25 + windX * m * 0.5;
                fS[k * 3 + 1] = (frnd() - 0.45) * m * 1.1;
                fS[k * 3 + 2] = Math.sin(a) * m + windZ * m * 0.3;
            }
            sTouch[i] = 0;
            sPush[i] = 0;
            fOpen[k] = OPEN_HEAD;
            fAge[k] = 0;
            fHash[k] = sHash[i];
            fSpin[k] = (frnd() - 0.5) * 1.6;
            fDrift[k] = 0;
        }

        /** Free slot in the ring, preferring dead ones. */
        function slot(): number {
            for (let n = 0; n < MAX_FLY; n++) {
                const k = (fNext + n) % MAX_FLY;
                if (!fOn[k]) {
                    fNext = (k + 1) % MAX_FLY;
                    return k;
                }
            }
            const k = fNext;
            fNext = (fNext + 1) % MAX_FLY;
            if (fDrift[k]) drifting--;
            flying--;
            return k;
        }

        /** A loose seed drifting in from above (or anywhere, when seeding the
         *  first frame). */
        function spawnDrifter(cam: { D: number; f: number; ox: number; oy: number }, anywhere: boolean) {
            const k = slot();
            fOn[k] = 1;
            fDrift[k] = 1;
            flying++;
            drifting++;
            const z = -6 + frnd() * 8.4;
            const zc = cam.D - z;
            const halfW = (Math.max(W - cam.ox, cam.ox) / cam.f) * zc;
            const top = (cam.oy / cam.f) * zc;
            const bot = ((H - cam.oy) / cam.f) * zc;
            fP[k * 3] = (frnd() * 2 - 1) * halfW * 1.1;
            fP[k * 3 + 1] = anywhere ? -bot + frnd() * (top + bot) : top + 0.5 + frnd() * 0.8;
            fP[k * 3 + 2] = z;
            const a = frnd() * Math.PI * 2;
            const tl = 0.2 * frnd();
            fAx[k * 3] = Math.sin(tl) * Math.cos(a);
            fAx[k * 3 + 1] = Math.cos(tl);
            fAx[k * 3 + 2] = Math.sin(tl) * Math.sin(a);
            const ux = Math.cos(a + 1.3);
            const uz = Math.sin(a + 1.3);
            const d = ux * fAx[k * 3] + uz * fAx[k * 3 + 2];
            const ul = Math.hypot(ux - fAx[k * 3] * d, -fAx[k * 3 + 1] * d, uz - fAx[k * 3 + 2] * d) || 1;
            fU[k * 3] = (ux - fAx[k * 3] * d) / ul;
            fU[k * 3 + 1] = (-fAx[k * 3 + 1] * d) / ul;
            fU[k * 3 + 2] = (uz - fAx[k * 3 + 2] * d) / ul;
            fV[k * 3] = 0;
            fV[k * 3 + 1] = -0.3;
            fV[k * 3 + 2] = 0;
            fS[k * 3] = fS[k * 3 + 1] = fS[k * 3 + 2] = 0;
            fOpen[k] = OPEN_FREE;
            fAge[k] = 10;
            fHash[k] = frnd() * 100;
            fSpin[k] = (frnd() - 0.5) * 1.2;
        }

        // ── Simulation step; returns whether anything still moves ──
        function step(dt: number): boolean {
            const st = settingsRef.current;
            const rm = !!reduced?.matches;
            const rate = rm ? 0 : clamp(st.speed, 0, 10) / 5;
            const adv = st.advanced;
            now += dt;
            clock += dt * rate;

            // Seed count / scene changes.
            const want = clamp(Math.round(st.seedhead.seeds), 20, MAX_SEEDS);
            if (want !== N) {
                layoutHead(want, null);
                layoutRef();
            }
            if (st.sky !== sceneName) {
                const m = smooth(0, 1, sceneT);
                const mixed: Scene = blendScene(sceneFrom, sceneTo, m);
                sceneFrom = mixed;
                sceneTo = SCENES[st.sky];
                sceneName = st.sky;
                sceneT = 0;
            }
            let moving = rate > 0;
            if (sceneT < 1) {
                sceneT = Math.min(1, sceneT + dt / SCENE_FADE);
                skyDirty = true;
                moving = true;
            }

            // Pointer: a press blows. On touch a finger that moves is brushing
            // seeds loose instead (Hover Scatter), so it never blows.
            const it = st.interaction;
            if (pDown) {
                moving = true;
                const moved = Math.hypot(pX - pX0, pY - pY0);
                if (!blowing && !brushOnly) {
                    if (hTouch && it.hover && moved > 6 * (rectW / Math.max(W, 1))) brushOnly = true;
                    else if (it.hold && now - pT0 > 0.09) blowing = true;
                }
            }

            const cam = camera();
            // Wind direction: from the pointer toward the head.
            if (blowing && rectDirty) readRect();
            if (blowing) {
                const lx = ((pX - rectL) / rectW) * W;
                const ly = ((pY - rectT) / rectH) * H;
                let dx = cam.ox - lx;
                let dy = cam.oy - ly;
                const a = (-st.placement.angle * Math.PI) / 180;
                const rx = dx * Math.cos(a) - dy * Math.sin(a);
                const ry = dx * Math.sin(a) + dy * Math.cos(a);
                dx = rx;
                dy = ry;
                const headPx = (cam.f * HEAD_R) / cam.D;
                const near = clamp(Math.hypot(dx, dy) / (headPx * 0.6), 0, 1);
                let wx = (dx / Math.max(1, Math.hypot(dx, dy))) * near;
                let wy = (-dy / Math.max(1, Math.hypot(dx, dy))) * near + 0.3;
                let wz = -1 + 0.6 * near;
                const l = Math.hypot(wx, wy, wz);
                wx /= l;
                wy /= l;
                wz /= l;
                windX += (wx - windX) * Math.min(1, dt * 10);
                windY += (wy - windY) * Math.min(1, dt * 10);
                windZ += (wz - windZ) * Math.min(1, dt * 10);
            }
            blowI += ((blowing ? 1 : 0) - blowI) * Math.min(1, dt / (blowing ? 0.22 : 0.3));
            if (blowI < 1e-3) blowI = 0;
            if (blowI > 0) moving = true;
            const s = clamp(it.strength, 0, 10);
            if (blowing) blowE += dt * blowI * (0.6 + 0.16 * s);

            // Head pose.
            const sway = rm ? 0 : clamp(adv.sway, 0, 10) / 3;
            headX = sway * 0.03 * Math.sin(clock * 0.7) + blowI * windX * 0.03;
            headY = sway * 0.008 * Math.sin(clock * 0.9 + 1.3);
            const yw = sway * 0.06 * Math.sin(clock * 0.35);
            const pt = blowI * -windZ * 0.05;
            const cy = Math.cos(yw);
            const sy = Math.sin(yw);
            const cp = Math.cos(pt);
            const sp = Math.sin(pt);
            R[0] = cy;
            R[1] = 0;
            R[2] = sy;
            R[3] = sp * sy;
            R[4] = cp;
            R[5] = -sp * cy;
            R[6] = -cp * sy;
            R[7] = sp;
            R[8] = cp * cy;

            // Hover scatter: seeds under the pointer lean away and burst loose.
            const brushing = it.hover && hIn && !blowing && (hTouch || !pDown) && W > 0;
            const pushDecay = Math.exp(-dt / 0.12);
            const touchDecay = Math.exp(-dt / 2);
            let pushing = false;
            if (brushing) {
                if (rectDirty) readRect();
                const lx = ((hX - rectL) / rectW) * W;
                const ly = ((hY - rectT) / rectH) * H;
                const headPx = (cam.f * HEAD_R) / cam.D;
                if (hLx >= 0 && dt > 0) {
                    const v = Math.hypot(lx - hLx, ly - hLy) / dt / Math.max(headPx, 1);
                    hSpeed += (v - hSpeed) * Math.min(1, dt * 12);
                }
                hLx = lx;
                hLy = ly;
                brushSpd = Math.min(hSpeed, 4);
                const rb = headPx * (0.14 + 0.05 * clamp(it.reach, 0, 10));
                const gain = (0.8 + 4.5 * brushSpd) * (0.5 + 0.1 * s);
                const ang = (clamp(st.placement.angle, -180, 180) * Math.PI) / 180;
                const ca = Math.cos(ang);
                const sa = Math.sin(ang);
                const tl = (clamp(st.placement.tilt, -60, 60) * Math.PI) / 180;
                const ct = Math.cos(tl);
                const stl = Math.sin(tl);
                const projX = (x: number, y: number, z: number, out: number[]) => {
                    const qy = (y - headY) * ct + z * stl + headY;
                    const qz = -(y - headY) * stl + z * ct;
                    const zc = Math.max(cam.D - qz, 0.25);
                    const sx = (cam.f * x) / zc;
                    const sy = (-cam.f * qy) / zc;
                    out[0] = cam.ox + sx * ca - sy * sa;
                    out[1] = cam.oy + sx * sa + sy * ca;
                };
                for (let i = 0; i < N; i++) {
                    if (!sOn[i]) continue;
                    const g = (now - sG0[i]) / sGLen[i];
                    if (g < 0.9) continue;
                    const ax = sAx[i * 3];
                    const ay = sAx[i * 3 + 1];
                    const az = sAx[i * 3 + 2];
                    const wx = R[0] * ax + R[1] * ay + R[2] * az;
                    const wy = R[3] * ax + R[4] * ay + R[5] * az;
                    const wz = R[6] * ax + R[7] * ay + R[8] * az;
                    projX(headX + wx * 0.3, headY + wy * 0.3, wz * 0.3, pA);
                    projX(headX + wx * 0.95, headY + wy * 0.95, wz * 0.95, pB);
                    // Distance from the pointer to the seed's spoke on screen.
                    const ex = pB[0] - pA[0];
                    const ey = pB[1] - pA[1];
                    const el = ex * ex + ey * ey;
                    const t = el > 1e-6 ? clamp(((lx - pA[0]) * ex + (ly - pA[1]) * ey) / el, 0, 1) : 0;
                    const dx = pA[0] + ex * t - lx;
                    const dy = pA[1] + ey * t - ly;
                    const d = Math.hypot(dx, dy);
                    sTouch[i] *= touchDecay;
                    if (d >= rb) {
                        sPush[i] *= pushDecay;
                        continue;
                    }
                    let w = 1 - d / rb;
                    w *= w * (0.35 + 0.65 * smooth(-0.7, 0.2, wz));
                    // Away from the pointer, in the picture plane, unrotated.
                    let px = pB[0] - lx;
                    let py = pB[1] - ly;
                    const pl = Math.hypot(px, py) || 1;
                    px /= pl;
                    py /= pl;
                    sPushX[i] = px * ca + py * sa;
                    sPushY[i] = -(-px * sa + py * ca);
                    sPush[i] = Math.max(sPush[i] * pushDecay, w);
                    pushing = true;
                    sTouch[i] += dt * w * gain;
                    if (sTouch[i] > 0.22 + 0.7 * sGrip[i]) {
                        brushAX = sPushX[i];
                        brushAY = sPushY[i];
                        detach(i, st, true);
                    }
                }
                moving = true;
            } else {
                hLx = -1;
                hSpeed = 0;
                for (let i = 0; i < N; i++) {
                    sTouch[i] *= touchDecay;
                    if (sPush[i] > 0.002) {
                        sPush[i] *= pushDecay;
                        pushing = true;
                    } else sPush[i] = 0;
                }
            }
            if (pushing) moving = true;

            // Growth & detaching.
            let attached = 0;
            let growing = false;
            for (let i = 0; i < N; i++) {
                if (!sOn[i]) continue;
                attached++;
                const g = (now - sG0[i]) / sGLen[i];
                if (g < 1) growing = true;
                if (blowing && g >= 0.9) {
                    const ax = sAx[i * 3];
                    const ay = sAx[i * 3 + 1];
                    const az = sAx[i * 3 + 2];
                    const wxl = R[0] * ax + R[1] * ay + R[2] * az;
                    const wyl = R[3] * ax + R[4] * ay + R[5] * az;
                    const wzl = R[6] * ax + R[7] * ay + R[8] * az;
                    const facing = 0.5 - 0.5 * (wxl * windX + wyl * windY + wzl * windZ);
                    if (blowE > sGrip[i] * 0.75 + 0.25 * (1 - facing)) {
                        detach(i, st);
                        attached--;
                    }
                }
            }
            if (growing) {
                moving = true;
                densDirty = true;
            }

            // Regrow.
            if (attached < N && !pDown && it.regrow === "auto" && now - lastDetach > Math.max(0.5, it.regrowAfter)) {
                regrowMissing(now);
                moving = true;
            }

            // Flying seeds: parachutes settle to a slow fall under a breeze.
            // Loose seeds always drifting through.
            const wantDrift = rm ? 0 : clamp(Math.round(num(st.seedhead.drifters, 0)), 0, 60);
            if (drifting < wantDrift) {
                if (!seeded) {
                    while (drifting < wantDrift) spawnDrifter(cam, true);
                } else {
                    driftDue += dt * wantDrift * (0.12 + (10 - clamp(it.float, 0, 10)) * 0.07) * 0.32;
                    if (driftDue >= 1) {
                        driftDue = 0;
                        spawnDrifter(cam, false);
                    }
                }
            }
            seeded = true;
            if (flying > 0) {
                moving = true;
                const vt = 0.12 + (10 - clamp(it.float, 0, 10)) * 0.07;
                const br = (clamp(adv.breeze, 0, 10) / 3) * (rm ? 0.3 : 1);
                const relax = 1 - Math.exp(-dt / 0.9);
                const turnFast = 1 - Math.exp(-dt / 0.3);
                const turnSlow = 1 - Math.exp(-dt / 0.8);
                const bottomK = (H - cam.oy) / cam.f + 0.1;
                let alive = 0;
                for (let k = 0; k < MAX_FLY; k++) {
                    if (!fOn[k]) continue;
                    const o = k * 3;
                    const h = fHash[k];
                    const px = fP[o];
                    const py = fP[o + 1];
                    const pz = fP[o + 2];
                    const age = fAge[k];
                    const env = smooth(0.15, 0.9, age) * Math.exp(-age / 4);
                    let ax = br * (0.12 + 0.22 * Math.sin(clock * 0.7 + py * 0.8 + h)) + fS[o] * env;
                    let ay = br * 0.05 * Math.sin(clock * 0.9 + px * 0.6 + h * 1.3) + fS[o + 1] * env;
                    let az = br * 0.18 * Math.sin(clock * 0.5 + px * 0.5 + h * 0.7) + fS[o + 2] * env;
                    if (blowI > 0) {
                        const d2 = (px - headX) ** 2 + (py - headY) ** 2 + pz * pz;
                        const w = blowI * (0.1 + 0.03 * s) * Math.exp(-d2 / 2);
                        ax += windX * w;
                        ay += windY * w;
                        az += windZ * w;
                    }
                    ay -= vt * (0.6 + 0.8 * ((h * 7.31) % 1)) * smooth(0.1, 1.1, age);
                    fV[o] += (ax - fV[o]) * relax;
                    fV[o + 1] += (ay - fV[o + 1]) * relax;
                    fV[o + 2] += (az - fV[o + 2]) * relax;
                    fP[o] += fV[o] * dt;
                    fP[o + 1] += fV[o + 1] * dt;
                    fP[o + 2] += fV[o + 2] * dt;
                    // Parachute rights itself: pappus up, with a lazy sway and
                    // a lean against the air it moves through.
                    const sw = 0.22;
                    let tx = sw * Math.sin(now * 1.3 + h) - (fV[o] - ax) * 0.12;
                    let ty = 1;
                    let tz = sw * Math.cos(now * 1.1 + h * 1.7) - (fV[o + 2] - az) * 0.12;
                    const tl = Math.hypot(tx, ty, tz);
                    tx /= tl;
                    ty /= tl;
                    tz /= tl;
                    const turn = age < 1.5 ? turnFast : turnSlow;
                    let nx = fAx[o] + (tx - fAx[o]) * turn;
                    let ny = fAx[o + 1] + (ty - fAx[o + 1]) * turn;
                    let nz = fAx[o + 2] + (tz - fAx[o + 2]) * turn;
                    const nl = Math.hypot(nx, ny, nz) || 1;
                    nx /= nl;
                    ny /= nl;
                    nz /= nl;
                    fAx[o] = nx;
                    fAx[o + 1] = ny;
                    fAx[o + 2] = nz;
                    // Carry the roll vector along (parallel transport) and spin.
                    let ux = fU[o];
                    let uy = fU[o + 1];
                    let uz = fU[o + 2];
                    const du = ux * nx + uy * ny + uz * nz;
                    ux -= nx * du;
                    uy -= ny * du;
                    uz -= nz * du;
                    const a = fSpin[k] * dt;
                    const vx = ny * uz - nz * uy;
                    const vy = nz * ux - nx * uz;
                    const vz = nx * uy - ny * ux;
                    const c = Math.cos(a);
                    const sn = Math.sin(a);
                    ux = ux * c + vx * sn;
                    uy = uy * c + vy * sn;
                    uz = uz * c + vz * sn;
                    const ul = Math.hypot(ux, uy, uz) || 1;
                    fU[o] = ux / ul;
                    fU[o + 1] = uy / ul;
                    fU[o + 2] = uz / ul;
                    fOpen[k] += (OPEN_FREE - fOpen[k]) * (1 - Math.exp(-dt / 0.5));
                    fAge[k] += dt;
                    const zc = cam.D - fP[o + 2];
                    if (fP[o + 1] < -bottomK * zc - 0.2 || zc < 0.35 || fAge[k] > 90 || Math.abs(fP[o]) > 40) {
                        fOn[k] = 0;
                        if (fDrift[k]) drifting--;
                        fDrift[k] = 0;
                    } else alive++;
                }
                flying = alive;
            }

            // Bokeh drift.
            if (rate > 0) {
                for (let i = 0; i < MAX_BOKEH; i++) {
                    bX[i] += bVX[i] * dt * rate * (H / Math.max(W, 1));
                    bY[i] += bVY[i] * dt * rate;
                    if (bY[i] < -0.08) bY[i] += 1.16;
                    if (bX[i] < -0.06) bX[i] += 1.12;
                    if (bX[i] > 1.06) bX[i] -= 1.12;
                }
            }
            if (!started) {
                started = true;
                moving = true;
            }
            return moving || skyDirty;
        }

        function blendScene(a: Scene, b: Scene, m: number): Scene {
            const l = (x: number[], y: number[]) => x.map((v, i) => v + (y[i] - v) * m);
            return {
                pal: l(a.pal, b.pal),
                light: l(a.light, b.light) as [number, number, number],
                shadow: l(a.shadow, b.shadow) as [number, number, number],
                receptacle: l(a.receptacle, b.receptacle) as [number, number, number],
                skyAlpha: a.skyAlpha + (b.skyAlpha - a.skyAlpha) * m,
            };
        }

        // ── Draw ──
        function setProj(u: Uniforms, cam: ReturnType<typeof camera>, st: Settings) {
            if (!gl) return;
            const b = bufScale;
            const ang = (clamp(st.placement.angle, -180, 180) * Math.PI) / 180;
            const tilt = (clamp(st.placement.tilt, -60, 60) * Math.PI) / 180;
            gl.uniform2f(u.uRes, canvas!.width, canvas!.height);
            gl.uniform2f(u.uOrigin, cam.ox * b, cam.oy * b);
            gl.uniform2f(u.uRot, Math.cos(ang), Math.sin(ang));
            gl.uniform2f(u.uTilt, Math.cos(tilt), Math.sin(tilt));
            gl.uniform1f(u.uF, cam.f * b);
            gl.uniform1f(u.uD, cam.D);
            gl.uniform1f(u.uBlur, (clamp(st.look.depthBlur, 0, 10) / 5) * 0.02 * (cam.D / 5.54));
            gl.uniform3f(u.uHead, headX, headY, 0);
        }

        function draw() {
            if (!gl || lost) return;
            const st = settingsRef.current;
            const cam = camera();
            const cw = canvas!.width;
            const ch = canvas!.height;
            const m = smooth(0, 1, sceneT);
            const scene = sceneT >= 1 ? sceneTo : blendScene(sceneFrom, sceneTo, m);
            const glow = 0.7 + 0.08 * clamp(st.look.glow, 0, 10);
            const light: [number, number, number] = [
                scene.light[0] * glow,
                scene.light[1] * glow,
                scene.light[2] * glow,
            ];
            const la = (clamp(st.advanced.lightAngle, -180, 180) * Math.PI) / 180;
            const l2x = Math.sin(la);
            const l2y = Math.cos(la);

            // Sky (half resolution, ~30 fps).
            skyFrame++;
            const rate = reduced?.matches ? 0 : clamp(st.speed, 0, 10) / 5;
            if (skyTex && skyFbo && (skyDirty || (rate > 0 && skyFrame % 2 === 0))) {
                gl.bindFramebuffer(gl.FRAMEBUFFER, skyFbo);
                gl.viewport(0, 0, skyW, skyH);
                gl.disable(gl.BLEND);
                gl.useProgram(skyProg);
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, noiseTex);
                gl.uniform1i(uSky.uNoise, 0);
                gl.uniform2f(uSky.uRes, skyW, skyH);
                // The sky is background, not composition: its brush and cloud size
                // follow the frame's area (equal to S at the reference frame), so a
                // phone-shaped frame shows more of the same sky rather than a
                // busier, shrunken one.
                gl.uniform1f(uSky.uS, Math.sqrt((skyW * skyH) / REF_ASPECT));
                gl.uniform1f(uSky.uT, clock);
                gl.uniform1f(uSky.uPaint, clamp(st.look.paint, 0, 10) / 10);
                gl.uniform1f(uSky.uCloud, clamp(st.advanced.cloudScale, 0.3, 3));
                for (let i = 0; i < 18; i++) {
                    palA[i] = sceneFrom.pal[i];
                    palB[i] = sceneTo.pal[i];
                }
                gl.uniform3fv(uSky.uPalA, palA);
                gl.uniform3fv(uSky.uPalB, palB);
                gl.uniform1f(uSky.uMix, sceneT >= 1 ? 1 : m);
                gl.bindVertexArray(emptyVAO);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                skyDirty = false;
            }

            gl.viewport(0, 0, cw, ch);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

            if (scene.skyAlpha > 0.001 && skyTex) {
                gl.useProgram(blitProg);
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, skyTex);
                gl.uniform1i(uBlit.uTex, 0);
                gl.uniform2f(uBlit.uRes, cw, ch);
                gl.uniform1f(uBlit.uA, scene.skyAlpha);
                gl.bindVertexArray(emptyVAO);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
            }

            // Bokeh: count and strength follow Look → Bokeh.
            const bk = clamp(st.look.bokeh, 0, 10);
            const nB = Math.round(MAX_BOKEH * Math.min(1, bk / 6));
            const bAlpha = 0.25 + 0.15 * bk;
            const S = Math.sqrt((W * H) / REF_ASPECT) * bufScale;
            let nBack = 0;
            for (let pass = 0; pass < 2; pass++) {
                for (let i = 0; i < nB; i++) {
                    const front = i % 5 === 0;
                    if ((pass === 0) === front) continue;
                    const o = nBack * 4;
                    bokehData[o] = bX[i] * cw;
                    bokehData[o + 1] = bY[i] * ch;
                    bokehData[o + 2] = bR[i] * S;
                    bokehData[o + 3] = Math.min(0.6, bA[i] * bAlpha * (front ? 0.55 : 1));
                    nBack++;
                }
                if (pass === 0) frontStart = nBack;
            }
            const nBokeh = nBack;
            gl.bindBuffer(gl.ARRAY_BUFFER, bokehBuf);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, bokehData, 0, nBokeh * 4);
            const drawBokeh = (from: number, to: number) => {
                if (to <= from || !gl) return;
                gl.useProgram(bokehProg);
                gl.uniform2f(uBokeh.uRes, cw, ch);
                gl.uniform3f(uBokeh.uCol, light[0] * 0.95, light[1] * 0.95, light[2] * 0.95);
                gl.bindVertexArray(bokehVAO);
                // Offset the instance range by re-pointing the attribute.
                gl.bindBuffer(gl.ARRAY_BUFFER, bokehBuf);
                gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, from * 16);
                gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, to - from);
            };
            drawBokeh(0, frontStart);

            // Seeds: write back group (flying, then head), then front group.
            let n = 0;
            const write = (
                bx: number,
                by: number,
                bz: number,
                ax: number,
                ay: number,
                az: number,
                open: number,
                ux: number,
                uy: number,
                uz: number,
                g: number,
                alpha: number,
                kind: number,
                hash: number
            ) => {
                const o = n * 16;
                seedData[o] = bx;
                seedData[o + 1] = by;
                seedData[o + 2] = bz;
                seedData[o + 3] = 1;
                seedData[o + 4] = ax;
                seedData[o + 5] = ay;
                seedData[o + 6] = az;
                seedData[o + 7] = open;
                seedData[o + 8] = ux;
                seedData[o + 9] = uy;
                seedData[o + 10] = uz;
                seedData[o + 11] = g;
                seedData[o + 12] = alpha;
                seedData[o + 13] = kind;
                seedData[o + 14] = hash;
                seedData[o + 15] = 0;
                n++;
            };
            const lean = blowI;
            const writeHead = (front: boolean) => {
                for (let i = 0; i < N; i++) {
                    if (!sOn[i]) continue;
                    const lx = sAx[i * 3];
                    const ly = sAx[i * 3 + 1];
                    const lz = sAx[i * 3 + 2];
                    let ax = R[0] * lx + R[1] * ly + R[2] * lz;
                    let ay = R[3] * lx + R[4] * ly + R[5] * lz;
                    let az = R[6] * lx + R[7] * ly + R[8] * lz;
                    const bx = headX + ax * R_BASE;
                    const by = headY + ay * R_BASE;
                    const bz = az * R_BASE;
                    if (bz + az * 0.3 >= 0 !== front) continue;
                    const hp = sPush[i];
                    if (lean > 0 || hp > 0.002) {
                        const fl = lean * 0.3 * sLean[i] * (0.75 + 0.25 * Math.sin(now * 19 + sHash[i]));
                        const fh = hp * 0.45 * (0.85 + 0.15 * Math.sin(now * 23 + sHash[i]));
                        ax += windX * fl + sPushX[i] * fh;
                        ay += windY * fl + sPushY[i] * fh;
                        az += windZ * fl;
                        const l = Math.hypot(ax, ay, az);
                        ax /= l;
                        ay /= l;
                        az /= l;
                    }
                    const ulx = sU[i * 3];
                    const uly = sU[i * 3 + 1];
                    const ulz = sU[i * 3 + 2];
                    let ux = R[0] * ulx + R[1] * uly + R[2] * ulz;
                    let uy = R[3] * ulx + R[4] * uly + R[5] * ulz;
                    let uz = R[6] * ulx + R[7] * uly + R[8] * ulz;
                    if (lean > 0 || hp > 0.002) {
                        const d = ux * ax + uy * ay + uz * az;
                        ux -= ax * d;
                        uy -= ay * d;
                        uz -= az * d;
                        const l = Math.hypot(ux, uy, uz) || 1;
                        ux /= l;
                        uy /= l;
                        uz /= l;
                    }
                    let g = (now - sG0[i]) / sGLen[i];
                    g = g <= 0 ? 0 : g >= 1 ? 1 : g * g * (3 - 2 * g);
                    if (g <= 0) continue;
                    write(bx, by, bz, ax, ay, az, OPEN_HEAD, ux, uy, uz, g, 1, 0, sHash[i]);
                }
            };
            const writeFly = (front: boolean) => {
                for (let k = 0; k < MAX_FLY; k++) {
                    if (!fOn[k]) continue;
                    const o = k * 3;
                    if (fP[o + 2] >= 0 !== front) continue;
                    write(
                        fP[o],
                        fP[o + 1],
                        fP[o + 2],
                        fAx[o],
                        fAx[o + 1],
                        fAx[o + 2],
                        fOpen[k],
                        fU[o],
                        fU[o + 1],
                        fU[o + 2],
                        1,
                        1,
                        Math.min(1, fAge[k] * 1.5),
                        fHash[k]
                    );
                }
            };
            writeFly(false);
            writeHead(false);
            const backCount = n;
            writeHead(true);
            writeFly(true);
            const total = n;
            gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, seedData, 0, total * 16);

            const nb = clamp(Math.round(st.seedhead.bristles), 4, 96);
            const hazeK = (clamp(st.advanced.haze, 0, 100) / 100) * 0.1 * scene.skyAlpha;
            const hz = [
                (scene.pal[6] + scene.pal[9]) * 0.5,
                (scene.pal[7] + scene.pal[10]) * 0.5,
                (scene.pal[8] + scene.pal[11]) * 0.5,
            ];
            const drawSeeds = (from: number, to: number) => {
                if (to <= from || !gl) return;
                gl.useProgram(seedProg);
                setProj(uSeed, cam, st);
                gl.uniform2f(uSeed.uL2, l2x, l2y);
                gl.uniform3f(uSeed.uLight, light[0], light[1], light[2]);
                gl.uniform3f(uSeed.uShadow, scene.shadow[0], scene.shadow[1], scene.shadow[2]);
                gl.uniform3f(uSeed.uAch, ACHENE[0], ACHENE[1], ACHENE[2]);
                gl.uniform3f(uSeed.uHazeCol, hz[0], hz[1], hz[2]);
                gl.uniform1f(uSeed.uHazeK, hazeK);
                gl.uniform1f(uSeed.uNB, nb);
                gl.uniform4f(uSeed.uGeo, L_ACH, L_BEAK, L_PAP, R_BASE);
                gl.uniform3f(uSeed.uWid, W_ACH, W_BEAK, W_BRI);
                gl.uniformMatrix3fv(uSeed.uRT, false, R);
                gl.bindVertexArray(seedVAO);
                gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
                for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, from * 64 + i * 16);
                gl.drawArraysInstanced(gl.TRIANGLES, 0, (3 + nb) * 6, to - from);
            };
            drawSeeds(0, backCount);

            // Stem, bracts, receptacle.
            let ns = 0;
            const seg = (
                x0: number,
                y0: number,
                z0: number,
                w0: number,
                x1: number,
                y1: number,
                z1: number,
                w1: number,
                c: [number, number, number],
                mode: number,
                alpha: number
            ) => {
                const o = ns * 16;
                segData[o] = x0;
                segData[o + 1] = y0;
                segData[o + 2] = z0;
                segData[o + 3] = w0;
                segData[o + 4] = x1;
                segData[o + 5] = y1;
                segData[o + 6] = z1;
                segData[o + 7] = w1;
                segData[o + 8] = c[0];
                segData[o + 9] = c[1];
                segData[o + 10] = c[2];
                segData[o + 11] = mode;
                segData[o + 12] = alpha;
                segData[o + 13] = 0;
                segData[o + 14] = 0;
                segData[o + 15] = 0;
                ns++;
            };
            const nBr = clamp(Math.round(st.seedhead.bracts), 0, 24);
            // Bracts: reflexed ribbons that leave from under the ball heading
            // out and slightly up, arch over and hang, tips flicking outward.
            // Each is traced as BRACT_SEGS straight pieces along a turning
            // elevation, every piece nudged past its end so the opaque joins
            // leave no seam.
            const BRACT_SEGS = 10;
            const bractPath = (j: number) => {
                const h = (Math.sin(j * 12.9898) * 43758.5453) % 1;
                const hh = Math.abs(h);
                const h2 = Math.abs((Math.sin(j * 78.233) * 43758.5453) % 1);
                const psi = (j / Math.max(1, nBr)) * Math.PI * 2 + (hh - 0.5) * 0.45;
                const len = 0.36 + 0.18 * h2;
                const e0 = -0.6 - 0.3 * hh;
                const e1 = -1.45 - 0.15 * h2;
                const ox = Math.cos(psi);
                const oz = Math.sin(psi);
                let x = ox * 0.085;
                let y = -0.12;
                let z = oz * 0.085;
                bp[0] = x;
                bp[1] = y;
                bp[2] = z;
                const step = len / BRACT_SEGS;
                for (let q = 0; q < BRACT_SEGS; q++) {
                    const sm = (q + 0.5) / BRACT_SEGS;
                    const e = e0 + (e1 - e0) * smooth(0.0, 0.75, sm) + 0.3 * smooth(0.82, 1.0, sm);
                    const ce = Math.cos(e);
                    x += ox * ce * step;
                    y += Math.sin(e) * step;
                    z += oz * ce * step;
                    bp[(q + 1) * 3] = x;
                    bp[(q + 1) * 3 + 1] = y;
                    bp[(q + 1) * 3 + 2] = z;
                }
                return hh;
            };
            const toWorld = (k: number, out: number[]) => {
                const lx = bp[k * 3];
                const ly = bp[k * 3 + 1];
                const lz = bp[k * 3 + 2];
                out[0] = headX + R[0] * lx + R[1] * ly + R[2] * lz;
                out[1] = headY + R[3] * lx + R[4] * ly + R[5] * lz;
                out[2] = R[6] * lx + R[7] * ly + R[8] * lz;
            };
            const pa = [0, 0, 0];
            const pb = [0, 0, 0];
            const writeBracts = (front: boolean) => {
                for (let j = 0; j < nBr; j++) {
                    const hh = bractPath(j);
                    toWorld(BRACT_SEGS >> 1, pa);
                    if (pa[2] >= 0 !== front) continue;
                    const tint = 0.85 + 0.3 * hh;
                    const c: [number, number, number] = [BRACT[0] * tint, BRACT[1] * tint, BRACT[2] * tint];
                    for (let q = 0; q < BRACT_SEGS; q++) {
                        const s0 = q / BRACT_SEGS;
                        const s1 = (q + 1) / BRACT_SEGS;
                        toWorld(q, pa);
                        toWorld(q + 1, pb);
                        const ex = pb[0] - pa[0];
                        const ey = pb[1] - pa[1];
                        const ez = pb[2] - pa[2];
                        const el = Math.hypot(ex, ey, ez) || 1;
                        const ov = q < BRACT_SEGS - 1 ? 0.004 / el : 0;
                        const wd = (sv: number) =>
                            0.0008 +
                            0.014 * Math.pow(1 - sv, 0.75) * (0.6 + 0.4 * smooth(0, 0.15, sv)) *
                                (0.8 + 0.2 * Math.abs(Math.cos(sv * 3 + j)));
                        seg(pa[0], pa[1], pa[2], wd(s0), pb[0] + ex * ov, pb[1] + ey * ov, pb[2] + ez * ov, wd(s1), c, 7, 1);
                    }
                }
            };
            writeBracts(false);
            const sTop = [headX + R[1] * -0.11, headY + R[4] * -0.11, R[7] * -0.11];
            const sNeck = [headX + R[1] * -0.26, headY + R[4] * -0.26, R[7] * -0.26];
            seg(sNeck[0], sNeck[1], sNeck[2], W_STEM, 0, -12, 0, W_STEM * 1.15, STEM, 2, 1);
            seg(sTop[0], sTop[1], sTop[2], W_STEM * 1.45, sNeck[0], sNeck[1] - 0.004, sNeck[2], W_STEM, STEM, 2, 1);
            let frac = 0;
            for (let i = 0; i < N; i++) if (sOn[i]) frac += Math.min(1, Math.max(0, (now - sG0[i]) / sGLen[i]));
            frac = N ? frac / N : 0;
            const rc: [number, number, number] = [
                scene.receptacle[0] + (RECEPTACLE_FULL[0] - scene.receptacle[0]) * frac,
                scene.receptacle[1] + (RECEPTACLE_FULL[1] - scene.receptacle[1]) * frac,
                scene.receptacle[2] + (RECEPTACLE_FULL[2] - scene.receptacle[2]) * frac,
            ];
            seg(headX, headY, 0, R_REC, headX, headY, 0, R_REC, rc, 3, 1);
            writeBracts(true);
            const fluff = clamp(st.advanced.fluff, 0, 100) / 100;
            if (fluff > 0) seg(headX, headY, 0, HEAD_R * 1.02, headX, headY, 0, 0, scene.shadow, 6, 1);
            if (densDirty && densTex) {
                updateDensity();
                gl.bindTexture(gl.TEXTURE_2D, densTex);
                gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
                gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, DENS_W, DENS_H, gl.RED, gl.UNSIGNED_BYTE, densPx);
                densDirty = false;
            }
            gl.bindBuffer(gl.ARRAY_BUFFER, segBuf);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, segData, 0, ns * 16);
            gl.useProgram(segProg);
            setProj(uSeg, cam, st);
            gl.uniform2f(uSeg.uL2, l2x, l2y);
            gl.uniform3f(uSeg.uLight, light[0], light[1], light[2]);
            gl.uniformMatrix3fv(uSeg.uRT, false, R);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, densTex);
            gl.uniform1i(uSeg.uDens, 0);
            gl.uniform1f(uSeg.uFluff, 4.5 * fluff);
            gl.bindVertexArray(segVAO);
            gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, ns);

            drawSeeds(backCount, total);
            drawBokeh(frontStart, nBokeh);
            gl.bindVertexArray(null);
        }
        let frontStart = 0;

        // ── Observers & events ──
        const ro = new ResizeObserver((entries) => {
            const e = entries[0];
            const box = e.contentRect;
            W = box.width;
            H = box.height;
            rectDirty = true;
            const r = root.getBoundingClientRect();
            shown = W > 0 ? r.width / W : 1;
            resize();
        });
        const io = new IntersectionObserver((entries) => {
            visible = entries[0].isIntersecting;
            if (visible) wake();
            else {
                running = false;
                cancelAnimationFrame(raf);
            }
        });
        const onVis = () => {
            if (document.hidden) {
                running = false;
                cancelAnimationFrame(raf);
            } else wake();
        };
        const onScroll = () => {
            rectDirty = true;
        };
        const readRect = () => {
            const r = root.getBoundingClientRect();
            rectL = r.left;
            rectT = r.top;
            rectW = Math.max(1, r.width);
            rectH = Math.max(1, r.height);
            rectDirty = false;
        };
        const onDown = (e: PointerEvent) => {
            if (pDown || (e.pointerType === "mouse" && e.button !== 0)) return;
            const it = settingsRef.current.interaction;
            if (!it.hold && !it.hover && it.regrow !== "tap") return;
            pDown = true;
            pId = e.pointerId;
            pX = pX0 = pLastX = e.clientX;
            pY = pY0 = pLastY = e.clientY;
            pT0 = now;
            brushOnly = false;
            blowing = false;
            hTouch = e.pointerType === "touch";
            readRect();
            try {
                root.setPointerCapture(e.pointerId);
            } catch {
                /* capture can fail on synthetic events */
            }
            wake();
        };
        const onMove = (e: PointerEvent) => {
            const touch = e.pointerType === "touch";
            if (!touch || (pDown && e.pointerId === pId)) {
                hX = e.clientX;
                hY = e.clientY;
                hIn = true;
                hTouch = touch;
                rectDirty = true;
                if (settingsRef.current.interaction.hover) wake();
            }
            if (!pDown || e.pointerId !== pId) return;
            pX = e.clientX;
            pY = e.clientY;
            rectDirty = true;
        };
        const onLeave = (e: PointerEvent) => {
            if (e.pointerType !== "touch") hIn = false;
        };
        const onUp = (e: PointerEvent) => {
            if (!pDown || e.pointerId !== pId) return;
            const it = settingsRef.current.interaction;
            const quick = now - pT0 < 0.25 && !brushOnly;
            let attached = 0;
            for (let i = 0; i < N; i++) attached += sOn[i];
            if (quick && it.regrow === "tap" && attached < N * 0.15) {
                blowing = false;
                regrowMissing(now);
            }
            pDown = false;
            pId = -1;
            brushOnly = false;
            blowing = false;
            if (e.pointerType === "touch") hIn = false;
            wake();
        };
        const onLost = (e: Event) => {
            e.preventDefault();
            lost = true;
            running = false;
            cancelAnimationFrame(raf);
        };
        const onRestored = () => {
            lost = false;
            if (initGL()) {
                resize();
                wake();
            }
        };

        if (!initGL()) {
            gl = null;
            return;
        }
        ro.observe(root);
        io.observe(root);
        document.addEventListener("visibilitychange", onVis);
        window.addEventListener("scroll", onScroll, { passive: true, capture: true });
        root.addEventListener("pointerdown", onDown);
        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerup", onUp);
        root.addEventListener("pointercancel", onUp);
        root.addEventListener("pointerleave", onLeave);
        canvas.addEventListener("webglcontextlost", onLost);
        canvas.addEventListener("webglcontextrestored", onRestored);
        reduced?.addEventListener?.("change", wakeRef.current);
        wake();

        return () => {
            running = false;
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            document.removeEventListener("visibilitychange", onVis);
            window.removeEventListener("scroll", onScroll, { capture: true });
            root.removeEventListener("pointerdown", onDown);
            root.removeEventListener("pointermove", onMove);
            root.removeEventListener("pointerup", onUp);
            root.removeEventListener("pointercancel", onUp);
            root.removeEventListener("pointerleave", onLeave);
            canvas.removeEventListener("webglcontextlost", onLost);
            canvas.removeEventListener("webglcontextrestored", onRestored);
            reduced?.removeEventListener?.("change", wakeRef.current);
            wakeRef.current = () => {};
            // Not calling WEBGL_lose_context here: React StrictMode mounts the
            // effect twice in development, and a forcibly lost context cannot
            // be reused by the second mount. The context is released with the
            // canvas when React removes it.
            gl = null;
        };
    }, []);

    return (
        <div
            ref={rootRef}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                aspectRatio: `${REF_W} / ${REF_H}`,
                overflow: "hidden",
                background,
                touchAction: "pan-y",
                userSelect: "none",
                WebkitUserSelect: "none",
                cursor: "pointer",
                ...style,
            }}
        >
            <canvas
                ref={canvasRef}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
            />
        </div>
    );
}

// ─── Property controls ─────────────────────────────────────────────────────

// Control order arranged in the builder.

const __originkitPresetProps = {
  "interaction": {
    "drag": true,
    "hold": true,
    "float": 5,
    "hover": true,
    "reach": 5,
    "regrow": "auto",
    "strength": 5,
    "regrowAfter": 6
  },
  "advanced": {
    "haze": 50,
    "lens": 30,
    "sway": 3,
    "fluff": 55,
    "breeze": 3,
    "inertia": 0.6,
    "cloudScale": 1,
    "lightAngle": 40,
    "pixelRatio": 2
  }
};

export default function WishDandelion(props: Record<string, unknown>) {
  return <__OriginkitBase_WishDandelion {...({ ...__originkitPresetProps, ...props } as unknown as import("react").ComponentProps<typeof __OriginkitBase_WishDandelion>)} />;
}
