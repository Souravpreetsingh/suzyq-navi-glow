/* eslint-disable */
// Plush Morph — Originkit

// Delivered by Originkit · stack: nextjs
"use client";

/**
 * PlushMorph: one furry ball, covered in ~100k individually drawn, back-lit
 * strands. It forms out of a cloud of loose hair, overshooting before the fur
 * settles. With more than one item, every strand lets go, tumbles through a
 * cloud while the studio changes colour, and lands again in the next colours.
 * Hovering parts the fur under the cursor; it closes again behind the hand.
 * Pressing squashes the ball, and with Tap Morph on a tap re-forms it.
 *
 * Built after a "Plush" fur motion study (a 20 s 1080p60 clip). Its on-screen
 * rules are carried over as numbers:
 *   root #7D0A3C → tip #FF4F97, darker toward the root (brightness ×0.3)
 *   strand length 0.15, width 0.007, thick root, fine tip
 *   length ±28 %, direction ±0.4, dozens of hairs gathered into each tuft
 *   rim = (1 − N·V)³ × tip (back light brightens the outline)
 *   tips follow the body through a spring, 2.6 Hz, ζ 0.22 (late, 30 % overshoot)
 *   pointer parts the fur, radius 0.42; it closes again after the hand leaves
 *   press: scale 1 → 0.76 in 5 frames, release spring 3.6 Hz, ζ 0.26
 *
 * Rendering: WebGL2. A skin of undercoat-coloured splats writes depth, so the far
 * side's hair is hidden. Then every strand is drawn as one instanced, tapered
 * ribbon with analytic edge coverage (no MSAA), far to near: strands are sorted
 * by depth once, when the shape is sampled, so they blend in painter's order. Shapes are signed-distance
 * models sampled once on the CPU in time slices and cached for the session.
 */
import { useEffect, useRef, type CSSProperties } from "react";

// ── types ────────────────────────────────────────────────────────────────────

type ShapeKind = "ball";
type BackgroundSource = "item" | "color" | "none";

export interface PlushItem {
    /** Which object the fur forms. */
    shape?: ShapeKind;
    /** Tip colour of the coat (what the eye reads as the fur colour). */
    fur?: string;
    /** Root colour; the coat darkens toward it near the skin. */
    root?: string;
    /** Second coat for patches (unused by the ball). */
    accent?: string;
    /** Studio colour while this object is shown (when Background › Source is Item). */
    background?: string;
}

export interface PlushBackground {
    source: BackgroundSource;
    color: string;
    vignette: number;
    shadow: number;
}

export interface PlushFur {
    density: number;
    length: number;
    thickness: number;
    frizz: number;
    clump: number;
}

export interface PlushPlacement {
    x: number;
    y: number;
    angle: number;
    tilt: number;
}

export interface PlushEntrance {
    animate: boolean;
    delay: number;
    duration: number;
}

export interface PlushResponse {
    reach: number;
    strength: number;
    recover: number;
}

export interface PlushCycle {
    hold: number;
    morph: number;
    sway: number;
    start: number;
}

export interface PlushAdvanced {
    lengthJitter: number;
    directionJitter: number;
    rootShade: number;
    rimPower: number;
    rim: number;
    exposure: number;
    lightAngle: number;
    cloud: number;
    overshoot: number;
    tipHz: number;
    tipDamping: number;
    tipFlex: number;
    pressScale: number;
    pressTime: number;
    releaseHz: number;
    releaseDamping: number;
}

export interface PlushMorphProps {
    /** The objects, in order. Each sets its shape, coat and studio colour. */
    items?: PlushItem[];
    /** Studio ground: per-item colour, one fixed colour, or none (transparent). */
    background?: Partial<PlushBackground>;
    /** The coat itself: how many hairs, how long, thick, frizzy and tufted. */
    fur?: Partial<PlushFur>;
    /** How big the object draws in its frame; 100 % is the reference framing. */
    scale?: number;
    placement?: Partial<PlushPlacement>;
    /** The first object forms out of a cloud of loose hair. */
    entrance?: Partial<PlushEntrance>;
    /** Tap morphs to the next item (a press always squashes the object). */
    tapMorph?: boolean;
    /** Pointer: parting the fur and how it recovers. */
    response?: Partial<PlushResponse>;
    /** Morph through the items on their own, every Cycle › Hold seconds. */
    autoCycle?: boolean;
    /** How the objects follow one another. Hand-timed (rAF): there is no Transition row. */
    cycle?: Partial<PlushCycle>;
    advanced?: Partial<PlushAdvanced>;
    style?: CSSProperties;
}

// ── defaults (one source of truth for signature and panel) ───────────────────

const DEFAULT_ITEMS: PlushItem[] = [
    { shape: "ball", fur: "#FF4F97", root: "#7D0A3C", accent: "#F6E6D2", background: "#2A53CF" },
];
const DEFAULT_ITEM: Required<PlushItem> = { shape: "ball", fur: "#FF4F97", root: "#7D0A3C", accent: "#F6E6D2", background: "#2A53CF" };
const DEFAULT_BACKGROUND: PlushBackground = { source: "item", color: "#2A53CF", vignette: 5, shadow: 5 };
const DEFAULT_FUR: PlushFur = { density: 13, length: 5, thickness: 5, frizz: 3, clump: 1.5 };
const DEFAULT_PLACEMENT: PlushPlacement = { x: 0, y: 0, angle: 0, tilt: 0 };
const DEFAULT_ENTRANCE: PlushEntrance = { animate: true, delay: 0.1, duration: 1.2 };
const DEFAULT_TAP_MORPH = true;
const DEFAULT_RESPONSE: PlushResponse = { reach: 5, strength: 6, recover: 5 };
const DEFAULT_AUTO_CYCLE = true;
const DEFAULT_CYCLE: PlushCycle = { hold: 3.5, morph: 5, sway: 4, start: 0 };
const DEFAULT_ADVANCED: PlushAdvanced = {
    lengthJitter: 28,
    directionJitter: 0.4,
    rootShade: 0.3,
    rimPower: 3,
    rim: 1,
    exposure: 1,
    lightAngle: 35,
    cloud: 1,
    overshoot: 30,
    tipHz: 2.6,
    tipDamping: 0.22,
    tipFlex: 1,
    pressScale: 0.76,
    pressTime: 83,
    releaseHz: 3.6,
    releaseDamping: 0.26,
};

// ── fixed constants (the look) ───────────────────────────────────────────────

/** Reference frame: the clip is 16:9. */
const REF_W = 1200;
const REF_H = 675;
const REF_ASPECT = REF_W / REF_H;
/** One world unit (a ball's radius) spans this share of the frame unit S at 100 %. */
const UNIT_OF_S = 0.34;
/** Camera distance in world units: a mild perspective, like a long studio lens. */
const CAM_DIST = 7;
/** Fitted objects fill this many world units of half-height / half-width. */
const FIT_H = 1.12;
const FIT_W = 1.7;
/** Bytes per hair in the per-frame feedback buffer: five vec4 + one uvec4. */
const TF_STRIDE = 96;
/** Strands sampled per shape (the panel's Density draws a prefix of them). */
const N_GEN = 131072;
/** Floats per strand: root xyz + length, normal xyz + material, tuft pull xyz + tuft seed. */
const STRIDE = 12;
/** Hairs per tuft ("dozens of hairs gather into one tuft"). */
const TUFT = 40;
/** Segments per strand ribbon. */
const SEG = 3;
/** Density slider top: 10 draws every sampled root once, 25 grows ~2.2 hairs per root. */
const DENSITY_MAX = 25;
/** Most a large object's hair count is raised for its extra surface (×), and the ball's own area it is measured against. */
const AREA_MAX = 1.6;
const BALL_AREA_W = 4 * Math.PI * Math.pow(FIT_H / (1 + 0.11), 2);
/** The skin reads every SKIN_STEP-th root (a strided attribute), ~44k splats. */
const SKIN_STEP = 3;
const SKIN_N = Math.floor(N_GEN / SKIN_STEP);
/** Splat radius over the mean root spacing: 4 closes every pinhole between random roots (cheap now that the undercoat draws front to back). */
const SKIN_COVER = 4;
/** Grain cells across a skin splat: about one hair end each at the reference size. */
const SKIN_GRAIN = 9;
/**
 * Strand length and width: the reference's "长 0.15 · 宽 0.007" (length, width)
 * is in its own ball units. Its ball shows a fringe of ~0.11 radius, so both are
 * scaled by 0.11 / 0.15 to keep the clip's length-to-width ratio.
 */
const BASE_LEN = 0.11;
/** The clip's hairs render ~1 px wide at 1080p: finer than its stated ratio gives here. */
const HAIR_FINE = 0.62;
/** Share of guard hairs: longer, finer, standing out of the pile into the soft halo. */
const GUARD = 0.07;
const BASE_WIDTH = 0.007 * (0.11 / 0.15) * HAIR_FINE;
/** Key light level: lit tips land a touch over their own colour, as in the clip. */
const KEY = 1.45;
/** Quality ladder steps: [resolution, share of strands]. Floors at 0.6 / 0.5. */
const LADDER: [number, number][] = [
    [1, 1],
    [0.9, 1],
    [0.9, 0.85],
    [0.8, 0.75],
    [0.8, 0.65],
    [0.7, 0.55],
    [0.6, 0.5],
];
/** Device-pixel budget for the drawing buffer. */
const PIXEL_BUDGET = 2_800_000;
/** Idle time constant of the morph clock (any value this large reads as "settled"). */
const IDLE_T = 1e4;
/** Seconds after landing before a morph counts as finished. */
const SETTLE_TAIL = 1.4;

// ── colour ───────────────────────────────────────────────────────────────────

type RGB = [number, number, number];
const COLOR_CACHE = new Map<string, RGB | null>();

function parseColorRaw(raw: string): RGB | null {
    const s = raw.trim();
    const v = /^var\([^,]+,\s*(.+)\)$/.exec(s);
    if (v) return parseColorRaw(v[1]);
    let m = /^#([0-9a-f]{3,8})$/i.exec(s);
    if (m) {
        const h = m[1];
        if (h.length === 3 || h.length === 4)
            return [parseInt(h[0] + h[0], 16) / 255, parseInt(h[1] + h[1], 16) / 255, parseInt(h[2] + h[2], 16) / 255];
        if (h.length === 6 || h.length === 8)
            return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
        return null;
    }
    m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s);
    if (m) return [+m[1] / 255, +m[2] / 255, +m[3] / 255];
    return null;
}

function parseColor(input: string | undefined, fallback: RGB): RGB {
    if (!input) return fallback;
    let c = COLOR_CACHE.get(input);
    if (c === undefined) {
        c = parseColorRaw(input);
        COLOR_CACHE.set(input, c);
    }
    return c ?? fallback;
}

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

// ── shapes: signed distance models ───────────────────────────────────────────

type Sdf = (x: number, y: number, z: number) => number;
/** Writes [material, length multiplier] for a root at (x, y, z). Material 0 coat, 1 accent, 2 dark detail. */
type MatFn = (x: number, y: number, z: number, out: number[]) => void;

interface ShapeDef {
    bounds: [number, number, number, number, number, number];
    sdf: Sdf;
    /** The solid's distance for crease shading, when the sampled surface is not one solid. */
    field?: Sdf;
    mat?: MatFn;
    /** Share of roots kept at a surface point (0–1): thins faces the camera never sees. */
    weight?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number;
    /** Pose: lean the top toward the camera (°), then turn about the vertical (°). */
    pitch: number;
    yaw: number;
    /** Fur length multiplier and droop from the reference. */
    len: number;
    droop: number;
    /** Tuft lean and pull (×): short stiff pile tufts less, or it reads as scales. */
    tuft?: number;
    /** Glossy beads (eyes, nose) drawn over the coat: [x, y, z, r] in shape units. */
    beads?: [number, number, number, number][];
    /** Shoulder the flagged arm turns about when it waves. */
    wave?: [number, number, number];
    seed: number;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const len3 = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);


const SHAPES: Record<ShapeKind, ShapeDef> = {
    ball: {
        bounds: [-1.08, -1.08, -1.08, 1.08, 1.08, 1.08],
        sdf: (x, y, z) => len3(x, y, z) - 1,
        pitch: 10,
        yaw: 0,
        len: 1,
        droop: 0.06,
        seed: 11,
    },
};

const SHAPE_KINDS: ShapeKind[] = ["ball"];

// ── shape sampling (CPU, time-sliced, cached per session) ───────────────────

interface ShapeData {
    kind: ShapeKind;
    data: Float32Array;
    /** Every SKIN_STEP-th root, near to far: the undercoat draws front to back. */
    skin: Float32Array;
    /** Surface area in object units. */
    area: number;
    /** Centre, half-height, horizontal radius and floor, all in the pitched frame. */
    cx: number;
    cy: number;
    cz: number;
    halfH: number;
    radiusH: number;
    minY: number;
}

function mulberry32(a: number) {
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const GRID = 40;
/** Distances (shape units) at which crease occlusion probes the field. */
const AO_STEPS = [0.06, 0.14, 0.28];

function* sampleShape(kind: ShapeKind): Generator<void, ShapeData, void> {
    const def = SHAPES[kind];
    const sdf = def.sdf;
    const field = def.field ?? sdf;
    const [x0, y0, z0, x1, y1, z1] = def.bounds;
    const cs = Math.max(x1 - x0, y1 - y0, z1 - z0) / GRID;
    const nx = Math.ceil((x1 - x0) / cs), ny = Math.ceil((y1 - y0) / cs), nz = Math.ceil((z1 - z0) / cs);
    // Cells the surface can pass through (with a shell's slack).
    const lim = cs * 1.4;
    const cand: number[] = [];
    for (let k = 0; k < nz; k++) {
        for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
                const d = sdf(x0 + (i + 0.5) * cs, y0 + (j + 0.5) * cs, z0 + (k + 0.5) * cs);
                if (d < lim && d > -lim) cand.push(i, j, k);
            }
        if ((k & 3) === 3) yield;
    }
    const nc = cand.length / 3;
    const rnd = mulberry32(def.seed * 7919 + 17);
    const data = new Float32Array(N_GEN * STRIDE);
    // Points uniform in a thin shell round the surface have uniform surface density;
    // one Newton step then puts each exactly on the surface.
    const H = cs * 0.5;
    const e = cs * 0.03;
    const mat = [0, 1];
    const pitch = (def.pitch * Math.PI) / 180;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
    let n = 0, tries = 0, thinned = 0;
    const grad = (px: number, py: number, pz: number, g: number[]) => {
        const a = sdf(px + e, py - e, pz - e), b = sdf(px - e, py - e, pz + e);
        const c = sdf(px - e, py + e, pz - e), d = sdf(px + e, py + e, pz + e);
        g[0] = (a - b - c + d) / (4 * e);
        g[1] = (-a - b + c + d) / (4 * e);
        g[2] = (-a + b - c + d) / (4 * e);
    };
    const g = [0, 0, 0];
    while (n < N_GEN) {
        tries++;
        const c = ((rnd() * nc) | 0) * 3;
        let px = x0 + (cand[c] + rnd()) * cs;
        let py = y0 + (cand[c + 1] + rnd()) * cs;
        let pz = z0 + (cand[c + 2] + rnd()) * cs;
        let d = sdf(px, py, pz);
        if (d > H || d < -H) continue;
        grad(px, py, pz, g);
        let gl2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
        if (gl2 < 1e-10) continue;
        px -= (g[0] * d) / gl2;
        py -= (g[1] * d) / gl2;
        pz -= (g[2] * d) / gl2;
        d = sdf(px, py, pz);
        grad(px, py, pz, g);
        gl2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
        if (gl2 < 1e-10) continue;
        const il = 1 / Math.sqrt(gl2);
        const nxv = g[0] * il, nyv = g[1] * il, nzv = g[2] * il;
        px -= nxv * d;
        py -= nyv * d;
        pz -= nzv * d;
        if (def.weight && rnd() > def.weight(px, py, pz, nxv, nyv, nzv)) {
            thinned++;
            continue;
        }
        if (def.mat) def.mat(px, py, pz, mat);
        else {
            mat[0] = 0;
            mat[1] = 1;
        }
        // Crease occlusion, baked once: how much of the shape crowds the space just
        // above this root (classic distance-field AO, three steps out along the normal).
        let occ = 0;
        for (let k = 0; k < AO_STEPS.length; k++) {
            const hh = AO_STEPS[k];
            const dd = field(px + nxv * hh, py + nyv * hh, pz + nzv * hh);
            occ += Math.max(0, hh - dd) / hh;
        }
        const ao = clamp(1 - (occ / AO_STEPS.length) * 1.7, 0, 0.999);
        const o = n * STRIDE;
        data[o] = px;
        data[o + 1] = py;
        data[o + 2] = pz;
        data[o + 3] = mat[1];
        data[o + 4] = nxv;
        data[o + 5] = nyv;
        data[o + 6] = nzv;
        data[o + 7] = mat[0] + ao;
        const yq = cp * py - sp * pz, zq = sp * py + cp * pz;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (yq < minY) minY = yq;
        if (yq > maxY) maxY = yq;
        if (zq < minZ) minZ = zq;
        if (zq > maxZ) maxZ = zq;
        n++;
        if ((n & 2047) === 0) yield;
    }
    const area = (nc * cs * cs * cs * ((n + thinned) / tries)) / (2 * H);
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
    let radiusH = 0;
    for (let i = 0; i < N_GEN; i++) {
        if ((i & 32767) === 32767) yield;
        const o = i * STRIDE;
        const x = data[o] - cx;
        const zq = sp * data[o + 1] + cp * data[o + 2] - cz;
        const r = x * x + zq * zq;
        if (r > radiusH) radiusH = r;
    }
    radiusH = Math.sqrt(radiusH);
    yield;

    // Tufts: the first N/TUFT samples are tuft centres (the sample order is random, so
    // they are spread evenly); every hair leans its tip toward the nearest one.
    const nTuft = Math.max(1, Math.floor(N_GEN / TUFT));
    const spacing = Math.sqrt(area / nTuft);
    const cell = spacing * 1.25;
    const buckets = new Map<number, number[]>();
    const tuftOf = new Int32Array(N_GEN);
    const tuftAo = new Float32Array(nTuft);
    const tuftN = new Int32Array(nTuft);
    const keyOf = (ix: number, iy: number, iz: number) => ((ix + 1024) * 2048 + (iy + 1024)) * 2048 + (iz + 1024);
    for (let t = 0; t < nTuft; t++) {
        const o = t * STRIDE;
        const k = keyOf(Math.floor(data[o] / cell), Math.floor(data[o + 1] / cell), Math.floor(data[o + 2] / cell));
        const b = buckets.get(k);
        if (b) b.push(t);
        else buckets.set(k, [t]);
    }
    for (let i = 0; i < N_GEN; i++) {
        const o = i * STRIDE;
        const px = data[o], py = data[o + 1], pz = data[o + 2];
        const ix = Math.floor(px / cell), iy = Math.floor(py / cell), iz = Math.floor(pz / cell);
        let best = -1, bd = 1e9;
        for (let dz = -1; dz <= 1; dz++)
            for (let dy = -1; dy <= 1; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                    const b = buckets.get(keyOf(ix + dx, iy + dy, iz + dz));
                    if (!b) continue;
                    for (let q = 0; q < b.length; q++) {
                        const to = b[q] * STRIDE;
                        const ex = data[to] - px, ey = data[to + 1] - py, ez = data[to + 2] - pz;
                        const dd = ex * ex + ey * ey + ez * ez;
                        if (dd < bd) {
                            bd = dd;
                            best = b[q];
                        }
                    }
                }
        if (best < 0) best = i % nTuft;
        const to = best * STRIDE;
        let ox = data[to] - px, oy = data[to + 1] - py, oz = data[to + 2] - pz;
        const nn = ox * data[o + 4] + oy * data[o + 5] + oz * data[o + 6];
        ox -= data[o + 4] * nn;
        oy -= data[o + 5] * nn;
        oz -= data[o + 6] * nn;
        data[o + 8] = ox;
        data[o + 9] = oy;
        data[o + 10] = oz;
        data[o + 11] = ((Math.imul(best + 1, 0x9e3779b1) >>> 0) % 16777216) / 16777216;
        tuftOf[i] = best;
        const aoI = data[o + 7] - Math.floor(data[o + 7]);
        tuftAo[best] += aoI;
        tuftN[best]++;
        if ((i & 1023) === 1023) yield;
    }
    // Occlusion half per root, half per tuft: a stray probe (a normal caught in a blend)
    // is damped, while the shade still varies smoothly root to root (pure per-tuft
    // values step visibly across a crease).
    for (let i = 0; i < N_GEN; i++) {
        const o = i * STRIDE;
        const t = tuftOf[i];
        const own = data[o + 7] - Math.floor(data[o + 7]);
        data[o + 7] = Math.floor(data[o + 7]) + Math.min(0.5 * own + 0.5 * (tuftAo[t] / Math.max(1, tuftN[t])), 0.999);
        if ((i & 16383) === 16383) yield;
    }
    // Painter's order: far roots first (depth along the posed view), so the coat
    // blends back to front with soft edges and no per-frame sort.
    const yaw = (def.yaw * Math.PI) / 180;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);
    // A counting sort on 16-bit depth bins, in slices: a one-shot comparison sort of
    // 131k roots blocked the main thread for ~80 ms, long enough to drop frames
    // mid-animation while the next shape was being prepared.
    const keys = new Float32Array(N_GEN);
    let kMin = 1e9, kMax = -1e9;
    for (let i = 0; i < N_GEN; i++) {
        const o = i * STRIDE;
        const k = -syw * data[o] + cyw * (sp * data[o + 1] + cp * data[o + 2]);
        keys[i] = k;
        if (k < kMin) kMin = k;
        if (k > kMax) kMax = k;
    }
    yield;
    const BINS = 65536;
    const bins = new Uint16Array(N_GEN);
    const start = new Uint32Array(BINS + 1);
    const kScale = (BINS - 1) / Math.max(kMax - kMin, 1e-9);
    for (let i = 0; i < N_GEN; i++) {
        const b = ((keys[i] - kMin) * kScale) | 0;
        bins[i] = b;
        start[b + 1]++;
    }
    for (let b = 0; b < BINS; b++) start[b + 1] += start[b];
    yield;
    const sorted = new Float32Array(N_GEN * STRIDE);
    for (let i = 0; i < N_GEN; i++) {
        const src = i * STRIDE, dst = start[bins[i]]++ * STRIDE;
        for (let c = 0; c < STRIDE; c++) sorted[dst + c] = data[src + c];
        if ((i & 16383) === 16383) yield;
    }
    // The undercoat's own copy, nearest root first: drawn front to back with a depth
    // test, the GPU rejects every hidden splat pixel before shading it. Drawn far to
    // near it shaded each pixel ~10 times over (the costliest pass at DPR 2).
    const skin = new Float32Array(SKIN_N * STRIDE);
    for (let j = 0; j < SKIN_N; j++) {
        const src = (SKIN_N - 1 - j) * SKIN_STEP * STRIDE, dst = j * STRIDE;
        for (let c = 0; c < STRIDE; c++) skin[dst + c] = sorted[src + c];
    }
    return { kind, data: sorted, skin, area, cx, cy, cz, halfH: (maxY - minY) / 2, radiusH, minY };
}

/** Session cache shared by every instance on the page. */
const SHAPE_CACHE = new Map<ShapeKind, ShapeData>();
const SHAPE_JOBS = new Map<ShapeKind, { gen: Generator<void, ShapeData, void>; listeners: Set<() => void> }>();
const SHAPE_QUEUE: ShapeKind[] = [];
let pumpTimer: ReturnType<typeof setTimeout> | null = null;

/** When background shape work last ran (the frame-time ladder ignores frames near it). */
let shapeWorkAt = -1e9;

/** Run queued sampling jobs in ~6 ms slices so the page never hitches. */
function pump() {
    pumpTimer = null;
    const t0 = performance.now();
    shapeWorkAt = t0;
    while (SHAPE_QUEUE.length && performance.now() - t0 < 6) {
        const kind = SHAPE_QUEUE[0];
        const job = SHAPE_JOBS.get(kind);
        if (!job) {
            SHAPE_QUEUE.shift();
            continue;
        }
        const r = job.gen.next();
        if (r.done) {
            SHAPE_CACHE.set(kind, r.value as ShapeData);
            SHAPE_JOBS.delete(kind);
            SHAPE_QUEUE.shift();
            job.listeners.forEach((f) => f());
        }
    }
    if (SHAPE_QUEUE.length) pumpTimer = setTimeout(pump, 0);
}

function requestShape(kind: ShapeKind, onReady?: () => void, urgent = false): ShapeData | null {
    const done = SHAPE_CACHE.get(kind);
    if (done) return done;
    let job = SHAPE_JOBS.get(kind);
    if (!job) {
        job = { gen: sampleShape(kind), listeners: new Set() };
        SHAPE_JOBS.set(kind, job);
        SHAPE_QUEUE.push(kind);
    }
    if (urgent) {
        const i = SHAPE_QUEUE.indexOf(kind);
        if (i > 0) {
            SHAPE_QUEUE.splice(i, 1);
            SHAPE_QUEUE.unshift(kind);
        }
    }
    if (onReady) job.listeners.add(onReady);
    if (pumpTimer === null) pumpTimer = setTimeout(pump, 0);
    return null;
}

// ── shaders ──────────────────────────────────────────────────────────────────

const ROOT_GLSL = /* glsl */ `
layout(location = 0) in vec4 aA0;
layout(location = 1) in vec4 aA1;
layout(location = 2) in vec4 aA2;
layout(location = 3) in vec4 aB0;
layout(location = 4) in vec4 aB1;
layout(location = 5) in vec4 aB2;
uniform vec4 uMorph;     // seconds since the morph began, flight time, stagger span, cloud size
uniform vec4 uSettle;    // spring omega, damping ratio, overshoot, clock
uniform mat3 uRotA, uRotB;
uniform vec4 uPosA, uPosB;   // world centre, scale
uniform vec4 uShpA, uShpB;   // fur length multiplier, droop, skin radius
uniform vec3 uColA[6];
uniform vec3 uColB[6];
uniform vec4 uBody;      // squash height, squash width, floor y
uniform vec4 uCam;       // focal (px), camera distance, buffer size
uniform vec4 uView;      // lens shift (px), roll cos, roll sin
uniform vec4 uFur;       // length, width, frizz, clump
uniform vec4 uJit;       // length jitter, direction jitter, kept share of strands
uniform int uIdStep;     // instance → strand index (the skin reads every n-th root)
uniform int uIdRev;      // > 0: instances run in reverse (the skin's near-to-far copy), count
uniform int uClones;     // hairs grown per root (Density past 10)
uniform vec2 uTuft;      // tuft strength of shape A, B
uniform vec4 uWaveA, uWaveB; // shoulder (shape units), arm angle (rad) for flagged roots

const float PI = 3.14159265;
uint hashu(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
float h01(uint x) { return float(hashu(x) >> 8) * (1.0 / 16777216.0); }

// The waving arm turns about the shoulder in the picture plane, easing in from the
// shoulder so the fur there bends rather than tears.
void waveRot(inout vec3 p, inout vec3 n, inout vec3 t, vec4 w) {
    vec2 d = p.xy - w.xy;
    float k = smoothstep(0.0, 0.24, length(d)) * w.w;
    float c = cos(k), s = sin(k);
    p.xy = w.xy + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
    n.xy = vec2(c * n.x - s * n.y, s * n.x + c * n.y);
    t.xy = vec2(c * t.x - s * t.y, s * t.x + c * t.y);
}

struct Root { vec3 P; vec3 N; vec3 C; vec3 pull; vec3 root; vec3 tip; float L; float fly; float e; float seed; float droop; float skin; float tuft; float ao; };

Root getRoot() {
    Root r;
    int iid = uIdRev > 0 ? uIdRev - 1 - gl_InstanceID : gl_InstanceID;
    uint id = uint(iid * uIdStep);
    uint hb = hashu(id * 0x9E3779B9u + 0x632BE5ABu);
    // Each hair leaves and lands on its own beat across the stagger span.
    float tau = uMorph.x - h01(hb) * uMorph.z;
    float q = clamp(tau / uMorph.y, 0.0, 1.0);
    float e = q * q * (3.0 - 2.0 * q);
    float fly = max(sin(PI * q), 0.0);
    vec3 pa = aA0.xyz, na = aA1.xyz, ta = aA2.xyz;
    vec3 pb = aB0.xyz, nb = aB1.xyz, tb = aB2.xyz;
    if (aA0.w < 0.0 && uWaveA.w != 0.0) waveRot(pa, na, ta, uWaveA);
    if (aB0.w < 0.0 && uWaveB.w != 0.0) waveRot(pb, nb, tb, uWaveB);
    vec3 PA = uRotA * (pa * uPosA.w) + uPosA.xyz;
    vec3 PB = uRotB * (pb * uPosB.w) + uPosB.xyz;
    vec3 C = mix(uPosA.xyz, uPosB.xyz, e);
    vec3 P = mix(PA, PB, e);
    if (fly > 0.001) {
        // The loose hair swells out into a cloud and churns while it crosses over.
        vec3 rel = P - C;
        float t = uSettle.w;
        vec3 sw = vec3(sin(t * 1.7 + h01(hb + 1u) * 6.2832 + rel.y * 3.0),
                       sin(t * 1.3 + h01(hb + 2u) * 6.2832 + rel.z * 3.0),
                       sin(t * 1.5 + h01(hb + 3u) * 6.2832 + rel.x * 3.0));
        P += (rel * 0.32 + sw * 0.2) * fly * uMorph.w;
    }
    // Press squash, about the floor.
    P.y = uBody.z + (P.y - uBody.z) * uBody.x;
    P.xz = C.xz + (P.xz - C.xz) * uBody.y;
    r.P = P;
    r.C = C;
    r.N = normalize(mix(uRotA * na, uRotB * nb, e) + vec3(1e-4));
    // Material in the integer part, baked crease occlusion in the fraction.
    int mA = int(floor(aA1.w)), mB = int(floor(aB1.w));
    r.ao = mix(fract(aA1.w), fract(aB1.w), e);
    r.root = mix(uColA[mA * 2], uColB[mB * 2], e);
    r.tip = mix(uColA[mA * 2 + 1], uColB[mB * 2 + 1], e);
    float jl = 1.0 + (h01(hb + 4u) * 2.0 - 1.0) * uJit.x;
    float L = uFur.x * mix(abs(aA0.w) * uShpA.x, abs(aB0.w) * uShpB.x, e) * jl * mix(1.0, 0.35, sqrt(fly));
    // Landing: the coat stands up long once (Overshoot) and eases back, a single smooth
    // hump timed by the tip spring. A ringing spring here made the coat pulse two or
    // three times as it landed, which read as a flicker.
    float ts = tau - uMorph.y;
    if (ts > 0.0) {
        float u = ts * uSettle.x * 0.5;
        L *= 1.0 + uSettle.z * u * exp(1.0 - u);
    }
    r.L = L;
    r.pull = mix(uRotA * ta * uPosA.w, uRotB * tb * uPosB.w, e) * (1.0 - fly);
    r.seed = e > 0.5 ? aB2.w : aA2.w;
    r.droop = mix(uShpA.y, uShpB.y, e);
    r.skin = mix(uShpA.z, uShpB.z, e);
    r.tuft = mix(uTuft.x, uTuft.y, e);
    r.pull *= r.tuft;
    // Extra hairs from the same root (higher Density): set beside it on the skin, up to
    // half the root spacing away, so the coat thickens without visible pairs.
    int layer = gl_InstanceID % uClones;
    if (layer > 0) {
        vec3 up = abs(r.N.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 t1 = normalize(cross(up, r.N));
        vec3 t2 = cross(r.N, t1);
        float ca = h01(hb + 9u) * 6.2832;
        r.P += (t1 * cos(ca) + t2 * sin(ca)) * (mix(uShpA.w, uShpB.w, e) * 0.6 * sqrt(h01(hb + 10u)));
    }
    r.fly = fly;
    r.e = e;
    return r;
}

vec4 toClip(vec2 sp, float zc) {
    vec2 q = vec2(sp.x * uView.z - sp.y * uView.w, sp.x * uView.w + sp.y * uView.z) + uView.xy;
    return vec4(q / (0.5 * uCam.zw), (zc - (uCam.y - 3.5)) / 7.0 * 2.0 - 1.0, 1.0);
}
`

const LIGHT_GLSL = /* glsl */ `
uniform vec4 uLight;     // key direction, rim power
uniform vec3 uKey, uAmb;
uniform vec4 uShade;     // root shade, rim strength, exposure, fade
vec3 toSrgb(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
`

/**
 * Per-hair setup, run once per hair per frame through transform feedback: the
 * morph path, tuft lean, hover parting, tumble, droop and tip lag. The ribbon
 * pass below then only bends, projects and lights. Doing this per vertex cost
 * ten times over, and dropped hairs (Density) still cost full price there,
 * because neighbouring hairs run in lockstep on the GPU.
 */
const PREP_VERT = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
${ROOT_GLSL}
uniform vec4 uLag;       // yaw lag, squash lag, flex
uniform vec4 uTrail[6];  // pointer trail: px (pre-roll), strength, radius px
out vec4 o0;             // root, length (0 = not drawn)
out vec4 o1;             // direction, flight
out vec4 o2;             // bend (droop + tuft lean), normal z
out vec4 o3;             // pull into the tuft (× Clump), crease occlusion
out vec4 o4;             // tip lag
flat out uvec4 o5;       // root rgb + tip rgb (half floats), normal xy

void main() {
    gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
    o0 = vec4(0.0); o1 = vec4(0.0); o2 = vec4(0.0); o3 = vec4(0.0); o4 = vec4(0.0); o5 = uvec4(0u);
    // Density: a hashed, even subset of the (depth-sorted) hairs is drawn.
    if (h01(uint(gl_InstanceID) * 0x27D4EB2Du + 0x165667B1u) > uJit.z) return;
    Root r = getRoot();
    // Hair rooted well round the far side lies behind the skin: skip it whole.
    if (r.fly < 0.05 && dot(r.N, normalize(vec3(0.0, 0.0, uCam.y) - r.P)) < -0.3) return;
    uint hb = hashu(uint(gl_InstanceID) * 0x85EBCA6Bu + 0x1B873593u);
    vec3 N = r.N;
    vec3 up = abs(N.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 T1 = normalize(cross(up, N));
    vec3 T2 = cross(N, T1);

    // Each tuft falls its own way; each hair adds its own ±direction jitter.
    float la = h01(uint(r.seed * 16777216.0) + 977u) * 6.2832;
    vec3 lean = T1 * cos(la) + T2 * sin(la);
    float ja = h01(hb) * 6.2832;
    vec3 jit = (T1 * cos(ja) + T2 * sin(ja)) * h01(hb + 1u);
    vec3 D = normalize(N + lean * (0.3 * r.tuft) + jit * (uJit.y * mix(0.6, 1.0, r.tuft)));
    // Guard hairs stand out of the pile: the soft halo round the outline.
    if (h01(hb + 11u) < ${GUARD.toFixed(4)}) {
        r.L *= 1.75;
        D = normalize(mix(D, N, 0.5));
    }

    // Hand through the fur: hairs near the pointer trail lie down away from it.
    float zc0 = uCam.y - r.P.z;
    vec2 pp = r.P.xy * uCam.x / zc0;
    vec2 push = vec2(0.0);
    float amt = 0.0;
    for (int k = 0; k < 6; k++) {
        vec4 tr = uTrail[k];
        if (tr.z <= 0.0) continue;
        vec2 d = pp - tr.xy;
        float dd = dot(d, d);
        float w = tr.z * exp(-dd / (tr.w * tr.w));
        amt += w;
        push += d * (w * inversesqrt(dd + 1.0));
    }
    amt = min(amt, 1.0) * smoothstep(-0.2, 0.35, N.z) * (1.0 - r.fly);
    if (amt > 0.001) {
        vec3 pw = vec3(push, 0.0);
        pw -= N * dot(pw, N);
        float pl = length(pw);
        pw = pl > 1e-5 ? pw / pl : lean;
        D = normalize(mix(D, pw + N * 0.06, amt * 0.92));
    }

    // In flight the hairs tumble.
    vec3 tum = normalize(vec3(h01(hb + 2u) - 0.5, h01(hb + 3u) - 0.5, h01(hb + 4u) - 0.5) + vec3(1e-3));
    D = normalize(mix(D, tum, r.fly));

    vec3 bend = vec3(0.0, -r.droop, 0.0) * (1.0 - r.fly) + lean * 0.22;
    // Tips trail the body on a spring: the turn and the squash both reach them late.
    vec3 rel = r.P - r.C;
    vec3 lag = (cross(vec3(0.0, uLag.x, 0.0), rel) + vec3(0.0, uLag.y * (r.P.y - uBody.z), 0.0)) * uLag.z * (r.L / 0.15);

    o0 = vec4(r.P, max(r.L, 1e-6));
    o1 = vec4(D, r.fly);
    o2 = vec4(bend, N.z);
    o3 = vec4(r.pull * uFur.w, r.ao);
    o4 = vec4(lag, 0.0);
    o5 = uvec4(packHalf2x16(r.root.rg), packHalf2x16(vec2(r.root.b, r.tip.r)), packHalf2x16(r.tip.gb), packHalf2x16(N.xy));
}`;

const PREP_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;
void main() { o = vec4(0.0); }`;

const STRAND_VERT = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec4 sP;
layout(location = 1) in vec4 sD;
layout(location = 2) in vec4 sBend;
layout(location = 3) in vec4 sPull;
layout(location = 4) in vec4 sLag;
layout(location = 5) in uvec4 sPack;
uniform vec4 uCam;       // focal (px), camera distance, buffer size
uniform vec4 uView;      // lens shift (px), roll cos, roll sin
uniform vec4 uFur;       // length, width, frizz, clump
${LIGHT_GLSL}
out vec4 vCol;
out float vDist;
out float vHalf;
const int SEG = ${SEG};
uint hashu(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
float h01(uint x) { return float(hashu(x) >> 8) * (1.0 / 16777216.0); }
vec4 toClip(vec2 sp, float zc) {
    vec2 q = vec2(sp.x * uView.z - sp.y * uView.w, sp.x * uView.w + sp.y * uView.z) + uView.xy;
    return vec4(q / (0.5 * uCam.zw), (zc - (uCam.y - 3.5)) / 7.0 * 2.0 - 1.0, 1.0);
}

void main() {
    float L = sP.w;
    if (L <= 0.0) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vCol = vec4(0.0);
        vDist = 0.0;
        vHalf = 0.0;
        return;
    }
    int seg = gl_VertexID >> 1;
    float side = (gl_VertexID & 1) == 0 ? -1.0 : 1.0;
    float s = float(seg) / float(SEG);
    uint hb = hashu(uint(gl_InstanceID) * 0x85EBCA6Bu + 0x1B873593u);
    // Half-float packing leaves the normal a hair off unit length: renormalise, or N·V
    // can top 1 and pow(1 − N·V, p) turns NaN, which blends as a transparent hole.
    vec3 N = normalize(vec3(unpackHalf2x16(sPack.w), sBend.w));
    vec3 root = vec3(unpackHalf2x16(sPack.x), unpackHalf2x16(sPack.y).x);
    vec3 tip = vec3(unpackHalf2x16(sPack.y).y, unpackHalf2x16(sPack.z));
    vec3 D = sD.xyz;
    float fly = sD.w;
    vec3 up = abs(N.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 T1 = normalize(cross(up, N));
    vec3 B = normalize(cross(D, T1) + vec3(1e-4));
    float fp = h01(hb + 5u) * 6.2832, ff = 3.0 + 5.0 * h01(hb + 6u);
    float fa = uFur.z * 0.12 * L;
    float sw = sin(fp + s * ff);
    float ss = sqrt(s);
    vec3 P = sP.xyz + L * (D * s + sBend.xyz * (0.5 * s * s)) + sPull.xyz * (s * ss) + sLag.xyz * (s * s) + B * (sw * fa * s);
    vec3 dP = L * (D + sBend.xyz * s) + sPull.xyz * (1.5 * ss) + sLag.xyz * (2.0 * s) + B * fa * (sw + s * ff * cos(fp + s * ff));

    float zc = uCam.y - P.z;
    vec2 sp = P.xy * uCam.x / zc;
    vec3 P2 = P + dP * 0.01;
    vec2 sp2 = P2.xy * uCam.x / (uCam.y - P2.z);
    vec2 dir = sp2 - sp;
    vec2 perp = normalize(vec2(-dir.y, dir.x) + vec2(1e-6));
    float guard = h01(hb + 11u) < ${GUARD.toFixed(4)} ? 0.6 : 1.0;
    float wpx = uFur.y * guard * (1.0 - 0.8 * s) * uCam.x / zc * (0.8 + 0.4 * h01(hb + 7u)) * mix(1.0, 1.7, fly);
    float cov = min(wpx, 1.0);
    wpx = max(wpx, 1.0);
    float hw = 0.5 * wpx + 0.6;
    vDist = side * hw;
    vHalf = 0.5 * wpx;
    gl_Position = toClip(sp + perp * (side * hw), zc);

    // Shading: hair diffuse (Kajiya-Kay) under a key from the upper right, the body's own
    // shadow, studio bounce from the ground colour, a sheen, and the back-light rim.
    vec3 V = normalize(vec3(0.0, 0.0, uCam.y) - P);
    vec3 Tn = normalize(dP + vec3(1e-7));
    vec3 Ld = uLight.xyz;
    float tl = dot(Tn, Ld);
    float kd = sqrt(max(1.0 - tl * tl, 0.0));
    float lit = smoothstep(-0.5, 0.75, dot(N, Ld));
    // Looking straight into the pile, the tips on top hide what lies under them:
    // the face toward the camera reads as tip colour, not root.
    float ndv0 = max(dot(N, V), 0.0);
    // At the outline the hair is seen side-on and back-lit: its root reads light, not dark.
    float vs = max(max(s, 0.75 * abs(dot(Tn, V))), (1.0 - ndv0) * (1.0 - ndv0) * 0.8);
    vec3 alb = mix(root, tip, smoothstep(0.0, 0.6, vs));
    // Darker toward the root (brightness × Root Shade), clear of it by mid-length.
    float ao = mix(uShade.x, 1.0, smoothstep(0.0, 0.55, vs));
    vec3 amb = uAmb * (0.55 + 0.45 * N.y);
    vec3 H = normalize(Ld + V);
    float th = dot(Tn, H);
    float sh = sqrt(max(1.0 - th * th, 0.0));
    float spec = (pow(sh, 48.0) * 0.16 + pow(sh, 10.0) * 0.1) * s * lit;
    float ndv = max(dot(N, V), 0.0);
    // rim = (1 − N·V)^p × tip: the back light lifts the outline toward the tip colour.
    float rim = pow(max(1.0 - ndv, 0.0), uLight.w) * s;
    // A dense pile scatters light between hairs, so the cylinder term is softened.
    float diff = mix(kd, 1.0, 0.55) * mix(0.13, 1.0, lit);
    // Baked crease occlusion: neck, armpits and between the legs sink into shade.
    float occ = mix(0.3, 1.0, sPull.w);
    // No visible part of a hair is darker than the undercoat's own darkest grain: a
    // root segment that lands on top of lighter neighbours otherwise shows as a black
    // fleck (the clip's ×0.3 root shade belongs deep in the pile, where it is hidden).
    vec3 base = max(alb * ao, mix(root, tip, 0.45) * mix(uShade.x, 1.0, 0.6));
    vec3 col = base * (uKey * diff * occ + amb * mix(0.5, 1.0, sPull.w))
             + uKey * spec * occ * mix(alb, vec3(1.0), 0.5)
             + (tip * 0.6 + uAmb * 0.5) * rim * uShade.y * (0.2 + 0.8 * smoothstep(-0.6, 0.7, N.y + 0.3 * N.x));
    col *= mix(1.0, 0.42, fly) * uShade.z;
    float a = cov * uShade.w * (1.0 - 0.55 * smoothstep(0.6, 1.0, s));
    vCol = vec4(toSrgb(col) * a, a);
}`;

const STRAND_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec4 vCol;
in float vDist;
in float vHalf;
out vec4 o;
void main() {
    // Analytic coverage across the ribbon: smooth hair without MSAA.
    float cov = clamp(vHalf + 0.5 - abs(vDist), 0.0, 1.0);
    // Never blend a non-finite colour: with premultiplied blending it erases what is
    // under it and the page shows through as a black dot.
    if (!(vCol.a >= 0.0 && vCol.a <= 1.0) || !(vCol.r + vCol.g + vCol.b >= 0.0)) discard;
    o = vCol * cov;
}`;

const SKIN_VERT = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
${ROOT_GLSL}
${LIGHT_GLSL}
out vec2 vUv;
out vec3 vCol;
out vec3 vColR;
flat out uint vId;
void main() {
    Root r = getRoot();
    vId = uint(gl_InstanceID);
    vColR = vec3(0.0);
    vec2 c = vec2((gl_VertexID & 1) == 0 ? -1.0 : 1.0, (gl_VertexID & 2) == 0 ? -1.0 : 1.0);
    // Far-facing undercoat would only peek through the near one's pinholes as dark specks.
    if (r.fly < 0.05 && dot(r.N, normalize(vec3(0.0, 0.0, uCam.y) - r.P)) < -0.1) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vUv = vec2(0.0);
        vCol = vec3(0.0);
        vColR = vec3(0.0);
        return;
    }
    vec3 P = r.P - r.N * 0.02;
    float zc = uCam.y - P.z;
    vec2 sp = P.xy * uCam.x / zc;
    float rad = r.skin * uCam.x / zc * (1.0 - min(r.fly * 4.0, 1.0));
    gl_Position = toClip(sp + c * rad, zc);
    vUv = c;
    // Splats overlap; drawn near to far with a depth test, the nearest one wins each pixel.
    float lit = smoothstep(-0.45, 0.7, dot(r.N, uLight.xyz));
    // Seen between hairs: the undercoat, a little above root colour.
    // Close to the coat's own mean tone, so gaps between fine hairs read as more coat.
    vec3 light = (uKey * mix(0.13, 1.0, lit) * mix(0.3, 1.0, r.ao) + uAmb) * uShade.z;
    // Two ends of the pile, lit: the fragment pass grains between them.
    vCol = toSrgb(r.tip * light);
    vColR = toSrgb(mix(r.root, r.tip, 0.45) * mix(uShade.x, 1.0, 0.6) * light);
}`;

const SKIN_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vCol;
in vec3 vColR;
flat in uint vId;
uniform float uFade;
out vec4 o;
uint hashu(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
void main() {
    float r2 = dot(vUv, vUv);
    if (r2 > 1.0) discard;
    float h = 1.0 - r2;
    // Hair-end grain, fixed to the splat so it travels with the coat: each cell is
    // one hair seen end-on, lit tip or a glimpse down toward its darker root.
    vec2 gp = (vUv * 0.5 + 0.5) * ${SKIN_GRAIN}.0;
    uvec2 cell = uvec2(floor(gp));
    uint hc = hashu(vId * 0x9E3779B1u + cell.x * 0x85EBCA6Bu + cell.y * 0xC2B2AE35u);
    vec2 centre = vec2(float(hc & 1023u), float((hc >> 10) & 1023u)) / 1023.0 * 0.6 + 0.2;
    float tipDot = smoothstep(0.5, 0.12, length(fract(gp) - centre));
    float g = float(hc >> 20) / 4095.0;
    vec3 c = mix(vColR, vCol, 0.3 + 0.7 * tipDot * (0.55 + 0.45 * g)) * mix(0.95, 1.02, h);
    o = vec4(c * uFade, uFade);
}`;

/** Glossy beads (the bear's eyes and nose): lit sphere impostors over the coat. */
const BEAD_VERT = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 uCam;
uniform vec4 uView;
uniform vec4 uBead[6];   // world centre, radius
uniform float uBeadA[6]; // opacity
out vec2 vUv;
out float vA;
void main() {
    vec4 b = uBead[gl_InstanceID];
    vec2 c = vec2((gl_VertexID & 1) == 0 ? -1.0 : 1.0, (gl_VertexID & 2) == 0 ? -1.0 : 1.0);
    float zc = uCam.y - b.z;
    vec2 sp = (b.xy * uCam.x + c * b.w * uCam.x) / zc;
    vec2 q = vec2(sp.x * uView.z - sp.y * uView.w, sp.x * uView.w + sp.y * uView.z) + uView.xy;
    gl_Position = vec4(q / (0.5 * uCam.zw), (zc - b.w - (uCam.y - 3.5)) / 7.0 * 2.0 - 1.0, 1.0);
    vUv = c;
    vA = uBeadA[gl_InstanceID];
}`;

const BEAD_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 uLight;
uniform vec3 uKey, uAmb;
uniform vec4 uShade;
in vec2 vUv;
in float vA;
out vec4 o;
void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    vec3 n = vec3(vUv, sqrt(max(1.0 - r * r, 0.0)));
    // Dark brown glass: a soft key, one sharp highlight, and the studio along the rim.
    vec3 base = vec3(0.032, 0.02, 0.014);
    float lam = max(dot(n, uLight.xyz), 0.0);
    vec3 h = normalize(uLight.xyz + vec3(0.0, 0.0, 1.0));
    float sp = pow(max(dot(n, h), 0.0), 70.0);
    vec3 col = base * (uKey * (0.3 + 0.7 * lam) + uAmb) + uKey * sp * 0.6 + uAmb * pow(max(1.0 - n.z, 0.0), 3.0) * 0.35;
    col *= uShade.z;
    float a = vA * smoothstep(1.0, 0.86, r);
    o = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)) * a, a);
}`;

const BG_VERT = /* glsl */ `#version 300 es
void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const BG_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uBg;        // sRGB
uniform vec4 uShadowP;   // centre (px, GL y-up), radii (px)
uniform vec4 uBgK;       // vignette, shadow strength, opaque, unused
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
    // Studio sweep: brightest just above the middle, falling to a deeper, more
    // saturated shade of the same colour at the edges and the floor.
    vec2 p = (gl_FragCoord.xy - uRes * vec2(0.5, 0.66)) / uRes.y;
    float v = smoothstep(0.0, 1.0, length(p * vec2(0.62, 1.0))) * uBgK.x;
    vec3 deep = max(uBg * 0.55 - 0.04, 0.0);
    vec3 col = mix(uBg, deep, clamp(v, 0.0, 1.0));
    vec2 sd = (gl_FragCoord.xy - uShadowP.xy) / uShadowP.zw;
    float sh = exp(-dot(sd, sd) * 1.8) * uBgK.y;
    col = mix(col, deep * 0.5, sh);
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    o = uBgK.z > 0.5 ? vec4(col, 1.0) : vec4(0.0, 0.0, 0.0, sh * 0.45);
}`;

// ── the bear's wave ──

/** Seconds between waves, the raised arm angle, and the wave's own beats. */
const WAVE_EVERY = 5;
const WAVE_FIRST = 1;
const WAVE_UP = 1.75;
const WAVE_SWING = 0.3;

/** Arm angle (rad) at t seconds into the bear's stay: raise 0.45 s, two waves in 1 s, lower 0.45 s. */
function waveAngle(t: number): number {
    if (t < WAVE_FIRST) return 0;
    const u = (t - WAVE_FIRST) % WAVE_EVERY;
    const ease = (v: number) => v * v * (3 - 2 * v);
    if (u < 0.45) return WAVE_UP * ease(u / 0.45);
    if (u < 1.45) return WAVE_UP + WAVE_SWING * Math.sin(((u - 0.45) / 1.0) * 4 * Math.PI);
    if (u < 1.9) return WAVE_UP * (1 - ease((u - 1.45) / 0.45));
    return 0;
}

// ── GL helpers ───────────────────────────────────────────────────────────────

function compile(gl: WebGL2RenderingContext, vs: string, fs: string, varyings?: string[]): WebGLProgram | null {
    const mk = (type: number, src: string) => {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
            console.warn("PlushMorph shader:", gl.getShaderInfoLog(s));
            return null;
        }
        return s;
    };
    const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    const p = gl.createProgram();
    if (!p) return null;
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    if (varyings) gl.transformFeedbackVaryings(p, varyings, gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(p);
    gl.deleteShader(v);
    gl.deleteShader(f);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
        console.warn("PlushMorph link:", gl.getProgramInfoLog(p));
        return null;
    }
    return p;
}

type Uniforms = Record<string, WebGLUniformLocation | null>;
function locate(gl: WebGL2RenderingContext, p: WebGLProgram, names: string[]): Uniforms {
    const u: Uniforms = {};
    for (const n of names) u[n] = gl.getUniformLocation(p, n);
    return u;
}

const ROOT_UNIFORMS = ["uIdStep", "uIdRev", "uClones", "uTuft", "uWaveA", "uWaveB", "uMorph", "uSettle", "uRotA", "uRotB", "uPosA", "uPosB", "uShpA", "uShpB", "uColA", "uColB", "uBody", "uCam", "uView", "uFur", "uJit", "uLight", "uKey", "uAmb", "uShade"];

/** Rotation: Rx(-tilt) · Ry(yaw) · Rx(pitch), column-major for uniformMatrix3fv. */
function poseMatrix(out: Float32Array, pitch: number, yaw: number, tilt: number) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const ct = Math.cos(-tilt), st = Math.sin(-tilt);
    // M1 = Ry · Rx(pitch)
    const a00 = cy, a01 = sy * sp, a02 = sy * cp;
    const a10 = 0, a11 = cp, a12 = -sp;
    const a20 = -sy, a21 = cy * sp, a22 = cy * cp;
    // M = Rx(-tilt) · M1
    const m00 = a00, m01 = a01, m02 = a02;
    const m10 = ct * a10 - st * a20, m11 = ct * a11 - st * a21, m12 = ct * a12 - st * a22;
    const m20 = st * a10 + ct * a20, m21 = st * a11 + ct * a21, m22 = st * a12 + ct * a22;
    out[0] = m00; out[1] = m10; out[2] = m20;
    out[3] = m01; out[4] = m11; out[5] = m21;
    out[6] = m02; out[7] = m12; out[8] = m22;
}

// ── merged props ─────────────────────────────────────────────────────────────

interface Merged {
    items: Required<PlushItem>[];
    background: PlushBackground;
    fur: PlushFur;
    scale: number;
    placement: PlushPlacement;
    entrance: PlushEntrance;
    tapMorph: boolean;
    response: PlushResponse;
    autoCycle: boolean;
    cycle: PlushCycle;
    advanced: PlushAdvanced;
}

const isKind = (k: unknown): k is ShapeKind => typeof k === "string" && (SHAPE_KINDS as string[]).includes(k);

function resolveItems(items: PlushItem[] | undefined): Required<PlushItem>[] {
    const src = items && items.length ? items : DEFAULT_ITEMS;
    return src.map((it) => {
        const shape = isKind(it?.shape) ? it.shape : "ball";
        const base = DEFAULT_ITEMS.find((d) => d.shape === shape) ?? DEFAULT_ITEM;
        return {
            shape,
            fur: it?.fur || base.fur || DEFAULT_ITEM.fur,
            root: it?.root || base.root || DEFAULT_ITEM.root,
            accent: it?.accent || base.accent || DEFAULT_ITEM.accent,
            background: it?.background || base.background || DEFAULT_ITEM.background,
        };
    });
}

// ── component ────────────────────────────────────────────────────────────────

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 675
 */
function __OriginkitBase_PlushMorph({
    items = [
        { fur: "#FF4F97", root: "#7D0A3C", shape: "ball", accent: "#F6E6D2", background: "#2A53CF" },
        { fur: "#DDBC93", root: "#7A5430", shape: "ball", accent: "#F6E6D2", background: "#007A5D" },
        { fur: "#F2B63A", root: "#A0620E", shape: "ball", accent: "#DCC5A6", background: "#6B46BC" },
        { fur: "#D4EC4C", root: "#3A5206", shape: "ball", accent: "#F6E6D2", background: "#B9387C" },
        { fur: "#FF4F97", root: "#7D0A3C", shape: "ball", accent: "#F6E6D2", background: "#4A4CCB" },
    ],
    background,
    fur,
    scale = 80,
    placement,
    entrance,
    tapMorph = true,
    response,
    autoCycle = true,
    cycle,
    advanced,
    style,
}: PlushMorphProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const resolved = resolveItems(items);
    const merged: Merged = {
        items: resolved,
        background: { ...DEFAULT_BACKGROUND, ...background },
        fur: { ...DEFAULT_FUR, ...fur },
        scale,
        placement: { ...DEFAULT_PLACEMENT, ...placement },
        entrance: { ...DEFAULT_ENTRANCE, ...entrance },
        tapMorph: tapMorph !== false,
        response: { ...DEFAULT_RESPONSE, ...response },
        autoCycle: autoCycle !== false,
        cycle: { ...DEFAULT_CYCLE, ...cycle },
        advanced: { ...DEFAULT_ADVANCED, ...advanced },
    };
    const propsRef = useRef(merged);
    propsRef.current = merged;
    const wakeRef = useRef<() => void>(() => {});

    // Any prop change redraws (and wakes a settled loop).
    useEffect(() => {
        wakeRef.current();
    });

    useEffect(() => {
        const rootEl = rootRef.current;
        const canvas = canvasRef.current;
        if (!rootEl || !canvas) return;
        let disposed = false;

        const reduced = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
        let reduceMotion = !!reduced?.matches;
        const onReduced = () => {
            reduceMotion = !!reduced?.matches;
            wake();
        };
        reduced?.addEventListener?.("change", onReduced);

        // ── GL state ──
        type GLState = {
            gl: WebGL2RenderingContext;
            prep: WebGLProgram;
            bead: WebGLProgram;
            uD: Uniforms;
            strand: WebGLProgram;
            skin: WebGLProgram;
            bg: WebGLProgram;
            uP: Uniforms;
            uS: Uniforms;
            uK: Uniforms;
            uB: Uniforms;
            vao: WebGLVertexArrayObject;
            skinVao: WebGLVertexArrayObject;
            strandVao: WebGLVertexArrayObject;
            tf: WebGLTransformFeedback;
            tfBuf: WebGLBuffer;
            tfCap: number;
            emptyVao: WebGLVertexArrayObject;
            buffers: Map<ShapeKind, WebGLBuffer>;
            boundA: ShapeKind | null;
            boundK: number;
            boundB: ShapeKind | null;
        };
        let G: GLState | null = null;

        const initGL = (): GLState | null => {
            const gl = canvas.getContext("webgl2", {
                alpha: true,
                premultipliedAlpha: true,
                antialias: false,
                depth: true,
                stencil: false,
                powerPreference: "low-power",
                preserveDrawingBuffer: false,
            });
            if (!gl) return null;
            const prep = compile(gl, PREP_VERT, PREP_FRAG, ["o0", "o1", "o2", "o3", "o4", "o5"]);
            const bead = compile(gl, BEAD_VERT, BEAD_FRAG);
            const strand = compile(gl, STRAND_VERT, STRAND_FRAG);
            const skin = compile(gl, SKIN_VERT, SKIN_FRAG);
            const bg = compile(gl, BG_VERT, BG_FRAG);
            const vao = gl.createVertexArray();
            const skinVao = gl.createVertexArray();
            const strandVao = gl.createVertexArray();
            const emptyVao = gl.createVertexArray();
            const tf = gl.createTransformFeedback();
            const tfBuf = gl.createBuffer();
            if (!prep || !bead || !strand || !skin || !bg || !vao || !skinVao || !strandVao || !emptyVao || !tf || !tfBuf) return null;
            // The ribbon pass reads each hair's setup straight from the feedback buffer.
            gl.bindVertexArray(strandVao);
            gl.bindBuffer(gl.ARRAY_BUFFER, tfBuf);
            for (let i = 0; i < 5; i++) {
                gl.enableVertexAttribArray(i);
                gl.vertexAttribPointer(i, 4, gl.FLOAT, false, TF_STRIDE, i * 16);
                gl.vertexAttribDivisor(i, 1);
            }
            gl.enableVertexAttribArray(5);
            gl.vertexAttribIPointer(5, 4, gl.UNSIGNED_INT, TF_STRIDE, 80);
            gl.vertexAttribDivisor(5, 1);
            gl.bindVertexArray(null);
            return {
                gl,
                prep,
                bead,
                uD: locate(gl, bead, ["uCam", "uView", "uBead", "uBeadA", "uLight", "uKey", "uAmb", "uShade"]),
                strand,
                skin,
                bg,
                uP: locate(gl, prep, [...ROOT_UNIFORMS, "uLag", "uTrail"]),
                uS: locate(gl, strand, ROOT_UNIFORMS),
                uK: locate(gl, skin, [...ROOT_UNIFORMS, "uFade"]),
                uB: locate(gl, bg, ["uRes", "uBg", "uShadowP", "uBgK"]),
                vao,
                skinVao,
                strandVao,
                tf,
                tfBuf,
                tfCap: 0,
                emptyVao,
                buffers: new Map(),
                boundA: null,
                boundK: 1,
                boundB: null,
            };
        };

        const bufferFor = (g: GLState, kind: ShapeKind): WebGLBuffer | null => {
            const have = g.buffers.get(kind);
            if (have) return have;
            const sd = SHAPE_CACHE.get(kind);
            if (!sd) return null;
            const b = g.gl.createBuffer();
            if (!b) return null;
            // One buffer per shape: the roots, then the undercoat's near-to-far copy.
            g.gl.bindBuffer(g.gl.ARRAY_BUFFER, b);
            g.gl.bufferData(g.gl.ARRAY_BUFFER, (sd.data.length + sd.skin.length) * 4, g.gl.STATIC_DRAW);
            g.gl.bufferSubData(g.gl.ARRAY_BUFFER, 0, sd.data);
            g.gl.bufferSubData(g.gl.ARRAY_BUFFER, sd.data.length * 4, sd.skin);
            g.buffers.set(kind, b);
            return b;
        };

        const bindPair = (g: GLState, a: ShapeKind, b: ShapeKind, k: number): boolean => {
            if (g.boundA === a && g.boundB === b && g.boundK === k) return true;
            const ba = bufferFor(g, a), bb = bufferFor(g, b);
            if (!ba || !bb) return false;
            const gl = g.gl;
            const set = (buf: WebGLBuffer, base: number, offset: number, div: number) => {
                gl.bindBuffer(gl.ARRAY_BUFFER, buf);
                for (let i = 0; i < 3; i++) {
                    gl.enableVertexAttribArray(base + i);
                    gl.vertexAttribPointer(base + i, 4, gl.FLOAT, false, STRIDE * 4, offset + i * 16);
                    gl.vertexAttribDivisor(base + i, div);
                }
            };
            const skinAt = N_GEN * STRIDE * 4;
            gl.bindVertexArray(g.vao);
            set(ba, 0, 0, k);
            set(bb, 3, 0, k);
            gl.bindVertexArray(g.skinVao);
            set(ba, 0, skinAt, 1);
            set(bb, 3, skinAt, 1);
            g.boundA = a;
            g.boundK = k;
            g.boundB = b;
            // Free shapes that are no longer on screen (kept on the CPU for a quick return).
            g.buffers.forEach((buf, k) => {
                if (k !== a && k !== b) {
                    gl.deleteBuffer(buf);
                    g.buffers.delete(k);
                }
            });
            return true;
        };

        G = initGL();

        // ── layout ──
        let cssW = rootEl.clientWidth || REF_W;
        let cssH = rootEl.clientHeight || REF_H;
        let shown = 1;
        let resQ = 1;
        // Quality ladder. The strand pass is vertex-bound, so after a first small
        // resolution step it sheds hair as well as pixels.
        let ladder = 0;
        let strandQ = 1;
        const setLadder = (l: number) => {
            ladder = l;
            resQ = LADDER[l][0];
            strandQ = LADDER[l][1];
            resizeKeepingTrail();
        };
        /** Resize the buffer; the pointer trail (device px) is rescaled with it so a parting holds still. */
        const resizeKeepingTrail = () => {
            const ow = bufW, oh = bufH;
            applySize();
            if (bufW !== ow || bufH !== oh) {
                const kx = bufW / ow, ky = bufH / oh;
                for (let k = 0; k < TRAIL; k++) {
                    trX[k] *= kx;
                    trY[k] *= ky;
                    trailU[k * 4] *= kx;
                    trailU[k * 4 + 1] *= ky;
                    trailU[k * 4 + 3] *= ky;
                }
            }
        };
        /** Everything sized from the drawing buffer, in one place (read again after any resize). */
        const geom = { shiftX: 0, shiftY: 0, focal: 1 };
        const frameGeometry = (P: Merged) => {
            geom.shiftX = (P.placement.x / 100) * bufW;
            geom.shiftY = -(P.placement.y / 100) * bufH;
            const S = Math.min(bufH, bufW / REF_ASPECT);
            geom.focal = UNIT_OF_S * S * (clamp(P.scale, 10, 200) / 100) * CAM_DIST;
            return geom;
        };
        let bufW = 1, bufH = 1;
        let rect: DOMRect | null = null;
        let rectDirty = true;

        const applySize = () => {
            const base = Math.min(window.devicePixelRatio || 1, 2) * clamp(shown, 1, 2);
            let d = Math.min(base, 2);
            const px = cssW * cssH * d * d;
            if (px > PIXEL_BUDGET) d *= Math.sqrt(PIXEL_BUDGET / px);
            d *= resQ;
            const w = Math.max(1, Math.round(cssW * d)), h = Math.max(1, Math.round(cssH * d));
            if (w !== bufW || h !== bufH) {
                bufW = w;
                bufH = h;
                canvas.width = w;
                canvas.height = h;
            }
        };
        const ro = new ResizeObserver(() => {
            cssW = rootEl.clientWidth || cssW;
            cssH = rootEl.clientHeight || cssH;
            const r = rootEl.getBoundingClientRect();
            shown = rootEl.offsetWidth > 0 ? r.width / rootEl.offsetWidth : 1;
            rect = r;
            rectDirty = false;
            resizeKeepingTrail();
            ladderQuietUntil = performance.now() + 1000;
            dirty = true;
            wake();
        });
        ro.observe(rootEl);
        applySize();

        // ── visibility ──
        let onScreen = true;
        let pageVisible = !document.hidden;
        const io = new IntersectionObserver((es) => {
            onScreen = es.some((e) => e.isIntersecting);
            if (onScreen) wake();
        });
        io.observe(rootEl);
        const onVis = () => {
            pageVisible = !document.hidden;
            if (pageVisible) wake();
        };
        document.addEventListener("visibilitychange", onVis);
        const onScroll = () => {
            rectDirty = true;
        };
        window.addEventListener("scroll", onScroll, { passive: true, capture: true });

        // ── pointer ──
        let ptrX = 0, ptrY = 0, ptrInside = false, ptrMoved = false;
        let pressed = false, downX = 0, downY = 0, downT = 0;
        const TRAIL = 6;
        const trX = new Float32Array(TRAIL), trY = new Float32Array(TRAIL), trS = new Float32Array(TRAIL);
        const trailU = new Float32Array(TRAIL * 4);

        const onMove = (e: PointerEvent) => {
            ptrX = e.clientX;
            ptrY = e.clientY;
            ptrInside = true;
            ptrMoved = true;
            rectDirty = true;
            // Paced by the loop (≤ 60 fps), not drawn per event.
            if (timer) {
                clearTimeout(timer);
                timer = null;
            }
            schedule();
        };
        const onLeave = () => {
            ptrInside = false;
            pressed = false;
            wake();
        };
        const onDown = (e: PointerEvent) => {
            if (e.button !== 0) return;
            onMove(e);
            pressed = true;
            downX = e.clientX;
            downY = e.clientY;
            downT = performance.now();
        };
        const onUp = (e: PointerEvent) => {
            if (!pressed) return;
            pressed = false;
            const quick = performance.now() - downT < 400 && Math.hypot(e.clientX - downX, e.clientY - downY) < 10;
            if (quick && propsRef.current.tapMorph) advance(1);
            if (e.pointerType !== "mouse") ptrInside = false;
            wake();
        };
        rootEl.addEventListener("pointermove", onMove);
        rootEl.addEventListener("pointerenter", onMove);
        rootEl.addEventListener("pointerleave", onLeave);
        rootEl.addEventListener("pointercancel", onLeave);
        rootEl.addEventListener("pointerdown", onDown);
        rootEl.addEventListener("pointerup", onUp);

        // ── sequence state ──
        const P0 = propsRef.current;
        const nItems = () => propsRef.current.items.length;
        const wrap = (i: number) => ((i % nItems()) + nItems()) % nItems();
        let idxA = wrap(Math.round(P0.cycle.start));
        let idxB = idxA;
        let kindA: ShapeKind = P0.items[idxA].shape;
        let kindB: ShapeKind = kindA;
        let morphT = IDLE_T;
        let morphing = false;
        let intro = false;
        let introT = 0;
        let fade = 1;
        let flyDur = 1, stagger = 0.5;
        let holdT = 0;
        let queued: number | null = null;
        let lastStart = Math.round(P0.cycle.start);
        let waitingFor: number | null = null;

        const morphDurations = () => {
            const m = clamp(propsRef.current.cycle.morph, 0, 10);
            flyDur = 1.6 - 0.1 * m;
            stagger = flyDur * 0.5;
        };

        const go = (target: number) => {
            target = wrap(target);
            if (morphing || intro) {
                queued = target;
                return;
            }
            const kind = propsRef.current.items[target].shape;
            if (!SHAPE_CACHE.get(kind)) {
                waitingFor = target;
                requestShape(kind, () => {
                    if (disposed) return;
                    if (waitingFor === target) {
                        waitingFor = null;
                        go(target);
                    }
                }, true);
                return;
            }
            waitingFor = null;
            morphDurations();
            idxA = idxB;
            kindA = kindB;
            idxB = target;
            kindB = kind;
            waveA = waveNow;
            waveT = 0;
            morphT = 0;
            morphing = true;
            holdT = 0;
            // Warm the next one while this plays.
            requestShape(propsRef.current.items[wrap(target + 1)].shape);
            wake();
        };
        const advance = (step: number) => go((waitingFor ?? queued ?? idxB) + step);

        const startIntro = () => {
            const e = propsRef.current.entrance;
            morphDurations();
            if (!e.animate || reduceMotion) {
                intro = false;
                fade = 1;
                morphT = IDLE_T;
                return;
            }
            intro = true;
            ladderQuietUntil = Math.max(ladderQuietUntil, performance.now() + 1000);
            introT = -Math.max(0, e.delay);
            flyDur = clamp(e.duration, 0.2, 4);
            stagger = flyDur * 0.5;
            morphT = flyDur * 0.45 + introT;
            fade = 0;
        };

        // ── springs (fixed substeps, so any refresh rate moves the same) ──
        let press = 1, pressV = 0;
        let yawLag = 0, yawLagV = 0;
        let sqLag = 1, sqLagV = 0;
        let swayClock = 0;
        // The bear waves while it is shown: arm angle now, and the one frozen on the shape leaving.
        let waveT = 0;
        let waveNow = 0;
        let waveA = 0;
        let yawBody = 0;
        let clock = 0;

        // ── colours ──
        const colA = new Float32Array(18), colB = new Float32Array(18);
        const fillCols = (out: Float32Array, it: Required<PlushItem>) => {
            const tip = parseColor(it.fur, [1, 0.31, 0.59]);
            const root = parseColor(it.root, [0.49, 0.04, 0.24]);
            const acc = parseColor(it.accent, [0.96, 0.9, 0.82]);
            for (let i = 0; i < 3; i++) {
                out[i] = toLin(root[i]);
                out[3 + i] = toLin(tip[i]);
                out[6 + i] = toLin(acc[i]) * 0.5;
                out[9 + i] = toLin(acc[i]);
            }
            out[12] = 0.018; out[13] = 0.01; out[14] = 0.008;
            out[15] = 0.05; out[16] = 0.03; out[17] = 0.022;
        };

        // ── per-frame scratch (no allocation in the loop) ──
        const rotA = new Float32Array(9), rotB = new Float32Array(9);
        const posA = new Float32Array(4), posB = new Float32Array(4);
        const shpA = new Float32Array(4), shpB = new Float32Array(4);
        const bgRGB: RGB = [0, 0, 0];

        /** World placement of a shape: rotation into rot, centre + scale into pos. Returns floor y and footprint radius. */
        const place = (sd: ShapeData, rot: Float32Array, pos: Float32Array, yaw: number, tilt: number, out: number[]) => {
            const def = SHAPES[sd.kind];
            const lenW = BASE_LEN * def.len;
            const s = Math.min(FIT_H / (sd.halfH + lenW), FIT_W / (sd.radiusH + lenW));
            const pitch = (def.pitch * Math.PI) / 180;
            const yw = (def.yaw * Math.PI) / 180 + yaw;
            poseMatrix(rot, pitch, yw, tilt);
            // Translation: rotate the pitched centre by yaw and tilt, then negate.
            const cy = Math.cos(yw), sy = Math.sin(yw);
            const ccx = cy * sd.cx + sy * sd.cz;
            const ccz = -sy * sd.cx + cy * sd.cz;
            const ct = Math.cos(-tilt), st = Math.sin(-tilt);
            const ty = ct * sd.cy - st * ccz;
            const tz = st * sd.cy + ct * ccz;
            pos[0] = -ccx * s;
            pos[1] = -ty * s;
            pos[2] = -tz * s;
            pos[3] = s;
            out[0] = (sd.minY - sd.cy) * s;
            out[1] = sd.radiusH * s;
            out[2] = s;
        };
        const footA = [0, 0, 1], footB = [0, 0, 1];
        const beadU = new Float32Array(24);
        const ambU = new Float32Array(3);
        const beadAlpha = new Float32Array(6);

        // ── loop ──
        let raf = 0;
        let timer: ReturnType<typeof setTimeout> | null = null;
        let lastTick = 0;
        let lastDraw = 0;
        let nextDue = 0;
        let dirty = true;
        let slowFrames = 0;
        let fastFrames = 0;
        // No ladder decisions until the first second of drawing is over.
        let ladderQuietUntil = performance.now() + 1500;
        let prevBusy = false;

        const schedule = () => {
            if (raf || disposed) return;
            raf = requestAnimationFrame(tick);
        };
        function wake() {
            if (timer) {
                clearTimeout(timer);
                timer = null;
            }
            dirty = true;
            schedule();
        }
        wakeRef.current = wake;

        const tick = (now: number) => {
            raf = 0;
            if (disposed) return;
            if (!onScreen || !pageVisible) {
                lastTick = 0;
                return;
            }
            const P = propsRef.current;
            const adv = P.advanced;
            const realDt = lastTick ? (now - lastTick) / 1000 : 1 / 60;
            lastTick = now;
            const dt = Math.min(realDt, 0.05);
            clock += dt;

            // Items edited live: follow the start index and the current item's shape.
            const startNow = Math.round(P.cycle.start);
            if (startNow !== lastStart) {
                lastStart = startNow;
                go(startNow);
            }
            if (idxB >= nItems()) idxB = wrap(idxB);
            if (idxA >= nItems()) idxA = wrap(idxA);
            if (!morphing && !intro && P.items[idxB].shape !== kindB) go(idxB);

            // Sequence clock.
            if (intro) {
                introT += dt;
                morphT += dt;
                fade = clamp(introT / 0.35, 0, 1);
                if (morphT > flyDur + stagger + SETTLE_TAIL) {
                    intro = false;
                    morphT = IDLE_T;
                    if (queued !== null) {
                        const q = queued;
                        queued = null;
                        go(q);
                    }
                }
            } else if (morphing) {
                morphT += dt;
                if (morphT > flyDur + stagger + SETTLE_TAIL) {
                    morphing = false;
                    morphT = IDLE_T;
                    idxA = idxB;
                    kindA = kindB;
                    holdT = 0;
                    if (queued !== null) {
                        const q = queued;
                        queued = null;
                        go(q);
                    }
                }
            } else {
                holdT += Math.min(realDt, 5);
                if (P.autoCycle && nItems() > 1 && waitingFor === null && holdT >= Math.max(0.5, P.cycle.hold)) advance(1);
            }

            // Pointer trail (device px, in the scene's pre-roll frame).
            if (ptrInside && (rectDirty || !rect)) {
                rect = rootEl.getBoundingClientRect();
                rectDirty = false;
            }
            const roll = (P.placement.angle * Math.PI) / 180;
            const { shiftX, shiftY, focal } = frameGeometry(P);
            const reachW = 0.12 + 0.06 * clamp(P.response.reach, 0, 10);
            const reachPx = (reachW * focal) / CAM_DIST;
            const recoverTau = 0.12 + 0.14 * clamp(P.response.recover, 0, 10);
            const decay = Math.exp(-dt / recoverTau);
            if (ptrInside && rect && rect.width > 0) {
                const u = (ptrX - rect.left) / rect.width;
                const v = (ptrY - rect.top) / rect.height;
                let px = (u - 0.5) * bufW - shiftX;
                let py = (0.5 - v) * bufH - shiftY;
                const c = Math.cos(-roll), s = Math.sin(-roll);
                const rx = px * c - py * s;
                py = px * s + py * c;
                px = rx;
                if (trS[0] <= 0.02 || Math.hypot(px - trX[0], py - trY[0]) > reachPx * 0.35) {
                    for (let k = TRAIL - 1; k > 0; k--) {
                        trX[k] = trX[k - 1];
                        trY[k] = trY[k - 1];
                        trS[k] = trS[k - 1] * decay;
                    }
                    trS[0] = trS[0] > 0.02 ? trS[1] / Math.max(decay, 1e-3) : 0;
                } else {
                    for (let k = 1; k < TRAIL; k++) trS[k] *= decay;
                }
                trX[0] = px;
                trY[0] = py;
                trS[0] += (1 - trS[0]) * (1 - Math.exp(-dt / 0.06));
            } else {
                for (let k = 0; k < TRAIL; k++) trS[k] *= decay;
            }
            let trailActive = ptrMoved || (ptrInside && trS[0] < 0.997);
            ptrMoved = false;
            const amp = clamp(P.response.strength, 0, 10) / 6;
            for (let k = 0; k < TRAIL; k++) {
                // Below 2 % the parting is invisible: end the tail there.
                if (trS[k] < 0.02) trS[k] = 0;
                else if (k > 0 || !ptrInside) trailActive = true;
                trailU[k * 4] = trX[k];
                trailU[k * 4 + 1] = trY[k];
                trailU[k * 4 + 2] = trS[k] * amp;
                trailU[k * 4 + 3] = reachPx;
            }

            // Springs at 240 Hz.
            const swayAmp = reduceMotion ? 0 : (clamp(P.cycle.sway, 0, 10) * 4 * Math.PI) / 180;
            swayClock += swayAmp > 0 ? dt : 0;
            const wT = 2 * Math.PI * clamp(adv.tipHz, 0.2, 12), zT = clamp(adv.tipDamping, 0.02, 2);
            const wR = 2 * Math.PI * clamp(adv.releaseHz, 0.2, 12), zR = clamp(adv.releaseDamping, 0.02, 2);
            const pressTau = Math.max(0.005, adv.pressTime / 1000 / 3);
            const pressTarget = clamp(adv.pressScale, 0.3, 1.2);
            let steps = Math.max(1, Math.round(dt * 240));
            const h = dt / steps;
            for (; steps > 0; steps--) {
                if (pressed) {
                    press += (pressTarget - press) * (1 - Math.exp(-h / pressTau));
                    pressV = 0;
                } else {
                    pressV += (-wR * wR * (press - 1) - 2 * zR * wR * pressV) * h;
                    press += pressV * h;
                }
                yawBody = swayAmp * Math.sin((swayClock * 2 * Math.PI) / 9);
                yawLagV += (-wT * wT * (yawLag - yawBody) - 2 * zT * wT * yawLagV) * h;
                yawLag += yawLagV * h;
                sqLagV += (-wT * wT * (sqLag - press) - 2 * zT * wT * sqLagV) * h;
                sqLag += sqLagV * h;
            }
            // Wave: a beat after landing, then every WAVE_EVERY seconds: raise, two waves, lower.
            const waving = !reduceMotion && swayAmp > 0 && !morphing && !intro && SHAPES[kindB].wave !== undefined;
            waveT = waving ? waveT + dt : 0;
            waveNow = waving ? waveAngle(waveT) : 0;
            const waveBusy = waveNow !== 0;
            const springBusy =
                pressed || Math.abs(press - 1) > 1e-3 || Math.abs(pressV) > 1e-3 || Math.abs(sqLag - press) > 1e-3 || Math.abs(sqLagV) > 1e-3 || (swayAmp === 0 && Math.abs(yawLag - yawBody) > 2e-4);

            const busy = morphing || intro || trailActive || springBusy || waveBusy;
            const drift = swayAmp > 0;
            const interval = busy ? 1000 / 60 : drift ? 1000 / 30 : Infinity;

            // Due-time pacing: on a 120/144/165 Hz screen the draws still average 60 (or 30) a second.
            if (dirty || now >= nextDue - 1) {
                nextDue = Number.isFinite(interval) ? Math.max(nextDue + interval, now - interval * 0.5) : now;
                // Frame-time ladder: steps only on sustained slowness of the GPU. Frames
                // near startup, a resize, a quality change or background shape work are
                // ignored: their hitches are one-offs, and reacting to them dropped the
                // quality six steps during the intro and climbed back later, a visible
                // pop at every step.
                const settled = now > ladderQuietUntil && performance.now() - shapeWorkAt > 400 && SHAPE_QUEUE.length === 0;
                if (busy && prevBusy && lastDraw && settled) {
                    const gap = now - lastDraw;
                    if (gap > 22) {
                        slowFrames++;
                        fastFrames = 0;
                    } else {
                        slowFrames = Math.max(0, slowFrames - 1);
                        if (gap < 18.5) fastFrames++;
                    }
                    if (slowFrames >= 24 && ladder < LADDER.length - 1) {
                        setLadder(ladder + 1);
                        slowFrames = 0;
                        fastFrames = 0;
                        ladderQuietUntil = now + 1500;
                    } else if (fastFrames > 180 && ladder > 0) {
                        setLadder(ladder - 1);
                        fastFrames = 0;
                        ladderQuietUntil = now + 1500;
                    }
                }
                prevBusy = busy;
                lastDraw = now;
                dirty = false;
                // The ladder above may just have resized the canvas: draw with geometry for
                // the buffer this frame lands in. Drawing with the size read at the top of
                // the tick blew the object up ~12 % for one frame at every quality step.
                const fg = frameGeometry(P);
                draw(P, fg.focal, roll, fg.shiftX, fg.shiftY);
            }

            if (busy || drift || waitingFor !== null) schedule();
            else if (P.autoCycle && nItems() > 1) {
                const left = Math.max(0.05, Math.max(0.5, P.cycle.hold) - holdT);
                lastTick = 0;
                timer = setTimeout(() => {
                    timer = null;
                    holdT += left;
                    schedule();
                }, left * 1000);
            } else lastTick = 0;
        };

        const draw = (P: Merged, focal: number, roll: number, shiftX: number, shiftY: number) => {
            const g = G;
            if (!g || g.gl.isContextLost()) return;
            const gl = g.gl;
            const sdA = SHAPE_CACHE.get(kindA), sdB = SHAPE_CACHE.get(kindB);
            // Hairs per root: fixed by Density alone, so a morph between shapes never
            // re-deals roots mid-flight.
            const density = 0.2 + 0.08 * clamp(P.fur.density, 0, DENSITY_MAX);
            const clones = Math.max(1, Math.ceil(density * AREA_MAX - 1e-6));
            const ready = !!sdA && !!sdB && bindPair(g, kindA, kindB, clones);
            const adv = P.advanced;
            const itA = P.items[wrap(idxA)], itB = P.items[wrap(idxB)];

            // Global crossfade for the studio colour and the shadow.
            const total = flyDur + stagger;
            const gm = morphT >= IDLE_T ? 1 : clamp(morphT / total, 0, 1);
            const gmix = gm * gm * (3 - 2 * gm);
            const cloudy = morphT >= IDLE_T ? 0 : Math.sin(Math.PI * clamp(morphT / total, 0, 1));

            const bgSrc = P.background.source;
            const cA = parseColor(bgSrc === "color" ? P.background.color : itA.background, [0.16, 0.33, 0.81]);
            const cB = parseColor(bgSrc === "color" ? P.background.color : itB.background, [0.16, 0.33, 0.81]);
            for (let i = 0; i < 3; i++) bgRGB[i] = cA[i] + (cB[i] - cA[i]) * gmix;

            gl.viewport(0, 0, bufW, bufH);
            gl.clearColor(0, 0, 0, 0);
            gl.clearDepth(1);
            gl.depthMask(true);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            const tiltR = (clamp(P.placement.tilt, -90, 90) * Math.PI) / 180;
            if (ready && sdA && sdB) {
                place(sdA, rotA, posA, kindA === kindB ? yawBody : 0, tiltR, footA);
                place(sdB, rotB, posB, yawBody, tiltR, footB);
            }

            // Studio + contact shadow.
            gl.disable(gl.DEPTH_TEST);
            gl.disable(gl.BLEND);
            gl.useProgram(g.bg);
            gl.bindVertexArray(g.emptyVao);
            gl.uniform2f(g.uB.uRes, bufW, bufH);
            gl.uniform3f(g.uB.uBg, bgRGB[0], bgRGB[1], bgRGB[2]);
            {
                const floorY = footA[0] + (footB[0] - footA[0]) * gmix;
                const foot = footA[1] + (footB[1] - footA[1]) * gmix;
                const zc = CAM_DIST;
                const sx = 0, sy = (floorY * focal) / zc;
                const cr = Math.cos(roll), sr = Math.sin(roll);
                const rx = foot * (focal / zc) * 1.05;
                const offX = -rx * 0.22;
                const qx = (sx + offX) * cr - sy * sr + shiftX + bufW / 2;
                const qy = (sx + offX) * sr + sy * cr + shiftY + bufH / 2;
                gl.uniform4f(g.uB.uShadowP, qx, qy, Math.max(rx * 1.1, 1), Math.max(rx * 0.24, 1));
                const shadowK = (clamp(P.background.shadow, 0, 10) / 10) * 1.8 * (1 - cloudy * 0.8) * fade * (ready ? 1 : 0);
                gl.uniform4f(g.uB.uBgK, clamp(P.background.vignette, 0, 10) / 5, shadowK, bgSrc === "none" ? 0 : 1, 0);
            }
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            if (!ready || !sdA || !sdB) return;

            // Uniforms shared by the skin and the strands.
            const furP = P.fur;
            const objR = (focal / CAM_DIST) * Math.max(footA[2], footB[2]);
            // A small frame needs fewer hairs for the same look (~0.35 per px² of surface);
            // Density then scales within that, so it acts at every frame size.
            const pxCap = Math.max(6000, 0.35 * 4 * Math.PI * objR * objR);
            // Same hairs per area on every object: a cup and saucer has more skin than the ball.
            const areaF = (sd: ShapeData, s: number) => clamp((sd.area * s * s) / BALL_AREA_W, 0.5, AREA_MAX);
            const areaMix = areaF(sdA, posA[3]) + (areaF(sdB, posB[3]) - areaF(sdA, posA[3])) * gmix;
            const count = Math.max(1000, Math.min(N_GEN, pxCap) * density * areaMix);
            const keep = Math.min(1, count / (N_GEN * clones)) * strandQ;
            const baseLen = BASE_LEN * (0.25 + 0.15 * clamp(furP.length, 0, 10));
            const width = BASE_WIDTH * (0.3 + 0.14 * clamp(furP.thickness, 0, 10));
            const defA = SHAPES[kindA], defB = SHAPES[kindB];
            shpA[0] = defA.len; shpA[1] = defA.droop; shpA[2] = Math.sqrt(sdA.area / (Math.PI * SKIN_N)) * SKIN_COVER * posA[3]; shpA[3] = Math.sqrt(sdA.area / N_GEN) * posA[3];
            shpB[0] = defB.len; shpB[1] = defB.droop; shpB[2] = Math.sqrt(sdB.area / (Math.PI * SKIN_N)) * SKIN_COVER * posB[3]; shpB[3] = Math.sqrt(sdB.area / N_GEN) * posB[3];
            fillCols(colA, itA);
            fillCols(colB, itB);
            const la = (clamp(adv.lightAngle, -90, 90) * Math.PI) / 180;
            let lx = Math.sin(la) * 0.8, ly = 0.75, lz = Math.cos(la) * 0.8;
            const ll = Math.hypot(lx, ly, lz);
            lx /= ll; ly /= ll; lz /= ll;
            const exposure = clamp(adv.exposure, 0.2, 3);
            const floorY = footA[0] + (footB[0] - footA[0]) * gmix;
            const sqH = press, sqW = 1 + (1 - press) * 0.45;
            // Studio bounce: the ground colour, warmed by light scattered inside the coat (the
            // clip's shadow sides stay pink and tan, not the ground's blue or violet).
            for (let i = 0; i < 3; i++) ambU[i] = (toLin(bgRGB[i]) * 0.55 + colB[3 + i] * 0.45) * 0.5;
            const cloud = reduceMotion ? 0 : clamp(adv.cloud, 0, 3);
            const overshoot = reduceMotion ? 0 : clamp(adv.overshoot, 0, 100) / 100;
            const wT = 2 * Math.PI * clamp(adv.tipHz, 0.2, 12);

            const setRoot = (u: Uniforms) => {
                gl.uniform4f(u.uMorph, morphT, flyDur, stagger, cloud);
                gl.uniform4f(u.uSettle, wT, clamp(adv.tipDamping, 0.02, 0.99), overshoot, clock);
                gl.uniformMatrix3fv(u.uRotA, false, rotA);
                gl.uniformMatrix3fv(u.uRotB, false, rotB);
                gl.uniform4fv(u.uPosA, posA);
                gl.uniform4fv(u.uPosB, posB);
                gl.uniform4fv(u.uShpA, shpA);
                gl.uniform4fv(u.uShpB, shpB);
                gl.uniform2f(u.uTuft, defA.tuft ?? 1, defB.tuft ?? 1);
                const wa = defA.wave, wb = defB.wave;
                gl.uniform4f(u.uWaveA, wa ? wa[0] : 0, wa ? wa[1] : 0, wa ? wa[2] : 0, wa ? (kindA === kindB ? waveNow : waveA) : 0);
                gl.uniform4f(u.uWaveB, wb ? wb[0] : 0, wb ? wb[1] : 0, wb ? wb[2] : 0, wb ? waveNow : 0);
                gl.uniform3fv(u.uColA, colA);
                gl.uniform3fv(u.uColB, colB);
                gl.uniform4f(u.uBody, sqH, sqW, floorY, 0);
                gl.uniform4f(u.uCam, focal, CAM_DIST, bufW, bufH);
                gl.uniform4f(u.uView, shiftX, shiftY, Math.cos(roll), Math.sin(roll));
                gl.uniform4f(u.uFur, baseLen, width, clamp(furP.frizz, 0, 10) / 10, clamp(furP.clump, 0, 10) / 10);
                gl.uniform4f(u.uJit, clamp(adv.lengthJitter, 0, 90) / 100, clamp(adv.directionJitter, 0, 2), keep, 0);
                gl.uniform4f(u.uLight, lx, ly, lz, clamp(adv.rimPower, 0.5, 8));
                gl.uniform3f(u.uKey, KEY * 1.04, KEY, KEY * 0.97);
                gl.uniform3fv(u.uAmb, ambU);
                gl.uniform4f(u.uShade, clamp(adv.rootShade, 0, 1), clamp(adv.rim, 0, 4), exposure, fade);
            };

            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LESS);

            // Skin: closes the coat and hides the far side.
            gl.useProgram(g.skin);
            gl.bindVertexArray(g.skinVao);
            setRoot(g.uK);
            gl.uniform1i(g.uK.uIdStep, SKIN_STEP);
            gl.uniform1i(g.uK.uIdRev, SKIN_N);
            gl.uniform1i(g.uK.uClones, 1);
            gl.uniform1f(g.uK.uFade, fade);
            if (fade < 1) {
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            }
            gl.depthMask(true);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, SKIN_N);

            // Hairs, pass 1: each hair's setup, once per hair, into the feedback buffer.
            const inst = N_GEN * clones;
            if (g.tfCap < inst) {
                gl.bindBuffer(gl.ARRAY_BUFFER, g.tfBuf);
                gl.bufferData(gl.ARRAY_BUFFER, inst * TF_STRIDE, gl.DYNAMIC_COPY);
                gl.bindBuffer(gl.ARRAY_BUFFER, null);
                g.tfCap = inst;
            }
            gl.useProgram(g.prep);
            gl.bindVertexArray(g.vao);
            setRoot(g.uP);
            gl.uniform1i(g.uP.uIdStep, 1);
            gl.uniform1i(g.uP.uIdRev, 0);
            gl.uniform1i(g.uP.uClones, clones);
            gl.uniform4f(g.uP.uLag, yawLag - yawBody, sqLag - press, clamp(adv.tipFlex, 0, 4), 0);
            gl.uniform4fv(g.uP.uTrail, trailU);
            gl.enable(gl.RASTERIZER_DISCARD);
            gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, g.tf);
            gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, g.tfBuf);
            gl.beginTransformFeedback(gl.POINTS);
            gl.drawArraysInstanced(gl.POINTS, 0, 1, inst);
            gl.endTransformFeedback();
            gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
            gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
            gl.disable(gl.RASTERIZER_DISCARD);

            // Pass 2: the ribbons, far to near.
            gl.useProgram(g.strand);
            gl.bindVertexArray(g.strandVao);
            setRoot(g.uS);
            gl.depthMask(false);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, inst);

            // Pass 3: glossy beads (eyes, nose) over the coat. The leaving shape's fade out
            // as its hair lets go; the arriving shape's pop in once its hair has landed.
            let nb = 0;
            const addBeads = (sd: ShapeData, rot: Float32Array, pos: Float32Array, alpha: number) => {
                const list = SHAPES[sd.kind].beads;
                if (!list || alpha <= 0.002) return;
                const sc = pos[3];
                for (const b of list) {
                    if (nb >= 6) return;
                    const x = b[0] * sc, y = b[1] * sc, z = b[2] * sc;
                    let wx = rot[0] * x + rot[3] * y + rot[6] * z + pos[0];
                    let wy = rot[1] * x + rot[4] * y + rot[7] * z + pos[1];
                    let wz = rot[2] * x + rot[5] * y + rot[8] * z + pos[2];
                    wy = floorY + (wy - floorY) * sqH;
                    wx = pos[0] + (wx - pos[0]) * sqW;
                    wz = pos[2] + (wz - pos[2]) * sqW;
                    beadU[nb * 4] = wx;
                    beadU[nb * 4 + 1] = wy;
                    beadU[nb * 4 + 2] = wz;
                    beadU[nb * 4 + 3] = b[3] * sc * (0.6 + 0.4 * alpha);
                    beadAlpha[nb] = alpha * fade;
                    nb++;
                }
            };
            if (morphT >= IDLE_T) addBeads(sdB, rotB, posB, 1);
            else {
                if (!intro && kindA !== kindB) addBeads(sdA, rotA, posA, 1 - clamp(morphT / (flyDur * 0.15), 0, 1));
                const land = clamp((morphT - (flyDur * 0.85 + stagger * 0.7)) / (flyDur * 0.15 + stagger * 0.3), 0, 1);
                addBeads(sdB, rotB, posB, land * land * (3 - 2 * land));
            }
            if (nb > 0) {
                gl.useProgram(g.bead);
                gl.bindVertexArray(g.emptyVao);
                gl.uniform4f(g.uD.uCam, focal, CAM_DIST, bufW, bufH);
                gl.uniform4f(g.uD.uView, shiftX, shiftY, Math.cos(roll), Math.sin(roll));
                gl.uniform4fv(g.uD.uBead, beadU);
                gl.uniform1fv(g.uD.uBeadA, beadAlpha);
                gl.uniform4f(g.uD.uLight, lx, ly, lz, 1);
                gl.uniform3f(g.uD.uKey, KEY * 1.04, KEY, KEY * 0.97);
                gl.uniform3fv(g.uD.uAmb, ambU);
                gl.uniform4f(g.uD.uShade, 0, 0, exposure, 0);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nb);
            }
            gl.depthMask(true);
        };

        // ── context loss: pause, then rebuild on restore ──
        const onLost = (e: Event) => {
            e.preventDefault();
            if (raf) cancelAnimationFrame(raf);
            raf = 0;
            G = null;
        };
        const onRestored = () => {
            ladderQuietUntil = performance.now() + 1500;
            G = initGL();
            wake();
        };
        canvas.addEventListener("webglcontextlost", onLost);
        canvas.addEventListener("webglcontextrestored", onRestored);

        // ── start: sample the first shape (in slices), then form it out of a cloud ──
        const first = requestShape(kindB, () => {
            if (disposed) return;
            startIntro();
            requestShape(propsRef.current.items[wrap(idxB + 1)].shape);
            wake();
        }, true);
        if (first) {
            startIntro();
            requestShape(P0.items[wrap(idxB + 1)].shape);
        } else {
            fade = 0;
            morphT = IDLE_T;
        }
        wake();

        return () => {
            disposed = true;
            if (raf) cancelAnimationFrame(raf);
            if (timer) clearTimeout(timer);
            ro.disconnect();
            io.disconnect();
            document.removeEventListener("visibilitychange", onVis);
            window.removeEventListener("scroll", onScroll, { capture: true });
            reduced?.removeEventListener?.("change", onReduced);
            rootEl.removeEventListener("pointermove", onMove);
            rootEl.removeEventListener("pointerenter", onMove);
            rootEl.removeEventListener("pointerleave", onLeave);
            rootEl.removeEventListener("pointercancel", onLeave);
            rootEl.removeEventListener("pointerdown", onDown);
            rootEl.removeEventListener("pointerup", onUp);
            canvas.removeEventListener("webglcontextlost", onLost);
            canvas.removeEventListener("webglcontextrestored", onRestored);
            const g = G;
            if (g && !g.gl.isContextLost()) {
                const gl = g.gl;
                g.buffers.forEach((b) => gl.deleteBuffer(b));
                gl.deleteProgram(g.strand);
                gl.deleteProgram(g.skin);
                gl.deleteProgram(g.bg);
                gl.deleteVertexArray(g.vao);
                gl.deleteVertexArray(g.skinVao);
                gl.deleteVertexArray(g.strandVao);
                gl.deleteTransformFeedback(g.tf);
                gl.deleteBuffer(g.tfBuf);
                gl.deleteProgram(g.prep);
                gl.deleteProgram(g.bead);
                gl.deleteVertexArray(g.emptyVao);
            }
            G = null;
        };
    }, []);

    // Fallback ground (no WebGL): the first item's studio colour.
    const first = merged.items[((Math.round(merged.cycle.start) % merged.items.length) + merged.items.length) % merged.items.length];
    const fallbackBg =
        merged.background.source === "none" ? "transparent" : merged.background.source === "color" ? merged.background.color : first.background;

    return (
        <div
            ref={rootRef}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                aspectRatio: `${REF_W} / ${REF_H}`,
                overflow: "hidden",
                background: fallbackBg,
                touchAction: "pan-y",
                userSelect: "none",
                WebkitUserSelect: "none",
                cursor: merged.tapMorph ? "pointer" : "default",
                ...style,
            }}
        >
            <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
        </div>
    );
}

// ── property controls ────────────────────────────────────────────────────────

const __originkitPresetProps = {
    background: {
        color: "#000000",
        shadow: 5,
        source: "color",
        vignette: 5,
    },
};

export default function PlushMorph(props: Record<string, unknown>) {
    return <__OriginkitBase_PlushMorph {...({ ...__originkitPresetProps, ...props } as unknown as import("react").ComponentProps<typeof __OriginkitBase_PlushMorph>)} />;
}
