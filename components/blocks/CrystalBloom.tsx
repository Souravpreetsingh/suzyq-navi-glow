/* eslint-disable */
// Crystal Bloom — Originkit

"use client";

import * as React from "react";
import { useEffect, useRef } from "react";

/*
 * CrystalBloom — a ball of clear crystal built from clusters of wedge-shaped shards.
 * It tumbles slowly, flashing star glints as its facets catch the studio lights, and on
 * a tap it blooms open: every cluster slides out along its own axis, the shards inside
 * each cluster part a little and turn, the whole bloom swirls, then it snaps back
 * together with a small springy lock.
 *
 * How it is built:
 *  - Geometry. Cluster axes are spread evenly over a sphere; each cluster is split into a
 *    pinwheel of shards. A shard is the Voronoi cell of its axis among all shard axes, so
 *    every side face is a plane through the centre and the shards tile the ball exactly,
 *    tips meeting in the middle. Its outside is a sloped crown facet (all the facets of a
 *    cluster meet at the cluster's peak, turned by the pinwheel twist) plus a rim bevel.
 *  - Glass. Nothing is faked with screen-space refraction: each pixel follows its ray
 *    through the shard's own planes (closed form, a dozen planes), across air gaps into
 *    the neighbouring shard (or out of the ball), with Fresnel and total internal
 *    reflection at every face and three wavelengths at every exit for the rainbow fringes.
 *  - Light. An HDR studio (softboxes, a warm floor bounce, small hot lamps) baked once
 *    into a mipmapped cubemap. Pixels that catch a hot lamp spill into a glint buffer
 *    that is streaked into a four-point star with chromatic beads, plus a soft glow.
 *  - Smoothness. Vsync-locked 60 fps, idle when nothing moves or off screen, a resolution
 *    ladder judged on GPU time / late frames, a light shader tier on weak GPUs, MSAA for
 *    clean facet edges, and context-loss recovery.
 */

// ── reference frame and fixed look ──────────────────────

const REF_W = 1200;
const REF_H = 800;
const REF_ASPECT = REF_W / REF_H;
/** Assembled ball's diameter as a share of the reference frame's height. */
const BALL_SHARE = 0.42;
/** Max planes per shard (≈7 Voronoi sides + crown + bevel + tip). */
const MAXP = 16;
/** Total buffer pixels before the resolution is capped. */
const MAX_PIXELS = 1.6e6;
const ENV_RES = 256;
/** Resolution ladder steps (share of the full buffer). */
/** Internal render-resolution ladder (share of the canvas buffer); the canvas itself never
 *  drops below the layout size, the scene is drawn smaller and upsampled. Light tier from 2. */
const LEVELS = [1, 0.84, 0.7, 0.6, 0.5, 0.4];
/** Drag: coast decay (s) + linear tail (rad/s²), fling window (ms), press→drag slop (px). */
const COAST_TAU = 0.6;
const COAST_TAIL = 0.35;
const FLING_MS = 80;
const DRAG_SLOP = 6;

// ── props ────────────────────────────────────────────────

export interface Crystal {
    /** Number of clusters round the ball. */
    clusters: number;
    /** Shards in each cluster (the blades of its pinwheel). */
    shards: number;
    /** How high each cluster's crown rises above the valleys between them (0–10). */
    peak: number;
    /** How far each crown's facets turn, pinwheel-like (0–10). */
    twist: number;
}

export interface Look {
    /** Strength of the four-point star glints (0–100). */
    sparkle: number;
    /** Length of the star rays (0–100). */
    starLength: number;
    /** Strength of the rainbow fringes (0–100). */
    dispersion: number;
    /** Soft halo round the brightest glints (0–100). */
    glow: number;
}

export interface Placement {
    x: number;
    y: number;
    angle: number;
    tilt: number;
}

export interface Entrance {
    /** Assemble from an open bloom when it first comes into view. */
    animate: boolean;
    /** Wait before the entrance starts (s). */
    delay: number;
}

export interface Bloom {
    /** What opens the bloom. */
    trigger: "tap" | "hover" | "loop";
    /** Loop: seconds between blooms. */
    every: number;
    /** How far the clusters fly apart (0–10). */
    spread: number;
    /** How long it stays open before closing (s). */
    hold: number;
}

interface Interaction {
    drag: boolean;
    sensitivity: number;
    lean: number;
}

export interface Advanced {
    seed: number;
    fov: number;
    ior: number;
    bevelPx: number;
    bevelBend: number;
    edgeGlow: number;
    facetCurve: number;
    milk: number;
    haze: number;
    exposure: number;
    glintThreshold: number;
    openMs: number;
    closeMs: number;
    bounce: number;
    shardSpin: number;
    swirl: number;
    stagger: number;
    clusterSplit: number;
    maxPixelRatio: number;
}

export interface CrystalBloomProps {
    /** Colour of the glass. White is clear crystal; a colour stains light by path length. */
    tint?: string;
    /** Colour behind the crystal. */
    background?: string;
    crystal?: Partial<Crystal>;
    look?: Partial<Look>;
    /** Size of the assembled ball (100 = 42% of the frame's height). */
    scale?: number;
    placement?: Partial<Placement>;
    entrance?: Partial<Entrance>;
    bloom?: Partial<Bloom>;
    /** Drag to spin the ball; it coasts after a flick. */
    drag?: boolean;
    /** Spin per pointer travel while dragging (0–10). 5 turns ~216° across the frame's width. */
    dragSensitivity?: number;
    /** How far the ball leans toward the pointer (0–10). */
    lean?: number;
    /** Idle tumble speed (0–10). 0 holds it still. */
    speed?: number;
    advanced?: Partial<Advanced>;
    style?: React.CSSProperties;
}

const DEFAULT_CRYSTAL: Crystal = { clusters: 10, shards: 6, peak: 6, twist: 6 };
const DEFAULT_LOOK: Look = { sparkle: 60, starLength: 50, dispersion: 55, glow: 35 };
const DEFAULT_PLACEMENT: Placement = { x: 0, y: 0, angle: 0, tilt: 0 };
const DEFAULT_ENTRANCE: Entrance = { animate: true, delay: 0 };
const DEFAULT_BLOOM: Bloom = { trigger: "tap", every: 6, spread: 5, hold: 1.75 };
const DEFAULT_INTERACTION: Interaction = { drag: true, sensitivity: 5, lean: 3 };
const DEFAULT_ADVANCED: Advanced = {
    seed: 7,
    fov: 32,
    ior: 152,
    bevelPx: 4,
    bevelBend: 60,
    edgeGlow: 14,
    facetCurve: 45,
    milk: 15,
    haze: 40,
    exposure: 70,
    glintThreshold: 60,
    openMs: 1350,
    closeMs: 1300,
    bounce: 30,
    shardSpin: 22,
    swirl: 40,
    stagger: 160,
    clusterSplit: 65,
    maxPixelRatio: 2,
};
const DEFAULTS = {
    tint: "#FFFFFF",
    background: "#000000",
    scale: 100,
    speed: 5,
};

// ── small maths ──────────────────────────────────────────

type V3 = [number, number, number];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const num = (v: unknown, fb: number) => (typeof v === "number" && isFinite(v) ? v : fb);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mulS = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
};
const dist2 = (a: V3, b: V3) => {
    const d = sub(a, b);
    return dot(d, d);
};

function mulberry32(seed: number) {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

type RGB = [number, number, number];
const colorCache = new Map<string, RGB>();
function parseColor(c: unknown, fb: RGB): RGB {
    if (typeof c !== "string") return fb;
    const hit = colorCache.get(c);
    if (hit) return hit;
    let out: RGB | null = null;
    const s = c.trim();
    if (s[0] === "#") {
        let h = s.slice(1);
        if (h.length === 3 || h.length === 4) h = h.split("").map((x) => x + x).join("");
        if (h.length >= 6) {
            const n = parseInt(h.slice(0, 6), 16);
            if (!isNaN(n)) out = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
        }
    } else {
        const m = s.match(/rgba?\(([^)]+)\)/i);
        if (m) {
            const v = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
            if (v.length >= 3 && v.slice(0, 3).every((x) => !isNaN(x))) out = [v[0] / 255, v[1] / 255, v[2] / 255];
        }
    }
    const r = out ?? fb;
    if (colorCache.size > 64) colorCache.clear();
    colorCache.set(c, r);
    return r;
}

/** Tangent basis (u, v) for a unit axis. */
function basis(a: V3): [V3, V3] {
    const h: V3 = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(h, a));
    return [u, cross(a, u)];
}

// ── geometry: the crystal ball ───────────────────────────

interface Face {
    pts: V3[];
    pl: number;
}

/** Plane kinds stored with each plane (read by the tracer). */
const KIND_SIDE = 0;
const KIND_CAP = 1;

interface Shard {
    start: number;
    count: number;
    np: number;
    /** centroid (rest ball frame) */
    c: V3;
    /** unit outward axis of the shard and of its cluster */
    axis: V3;
    lobe: V3;
    /** per-shard burst character */
    spinAxis: V3;
    spin: number;
    delay: number;
    reach: number;
}

function dedupeLoop(pts: V3[]): V3[] {
    const out: V3[] = [];
    for (const p of pts) if (out.length === 0 || dist2(out[out.length - 1], p) > 1e-14) out.push(p);
    while (out.length > 1 && dist2(out[0], out[out.length - 1]) <= 1e-14) out.pop();
    return out;
}
function dedupeSet(pts: V3[]): V3[] {
    const out: V3[] = [];
    for (const p of pts) if (!out.some((q) => dist2(q, p) < 1e-12)) out.push(p);
    return out;
}

/** Clips a convex polytope by n·p ≤ d; the cut becomes a cap face on plane `pl`. */
function clipPoly(faces: Face[], n: V3, d: number, pl: number): Face[] {
    const out: Face[] = [];
    const cap: V3[] = [];
    for (const f of faces) {
        const res: V3[] = [];
        const m = f.pts.length;
        for (let i = 0; i < m; i++) {
            const a = f.pts[i];
            const b = f.pts[(i + 1) % m];
            const da = dot(n, a) - d;
            const db = dot(n, b) - d;
            if (da <= 0) {
                res.push(a);
                if (da > -1e-9) cap.push(a);
            }
            if (da <= 0 !== db <= 0) {
                const t = da / (da - db);
                const q: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
                res.push(q);
                cap.push(q);
            }
        }
        const clean = dedupeLoop(res);
        if (clean.length >= 3) out.push({ pts: clean, pl: f.pl });
    }
    const cp = dedupeSet(cap);
    if (cp.length >= 3) {
        const c: V3 = [0, 0, 0];
        for (const p of cp) for (let k = 0; k < 3; k++) c[k] += p[k] / cp.length;
        const [u, v] = basis(n);
        cp.sort((p, q) => {
            const dp = sub(p, c);
            const dq = sub(q, c);
            return Math.atan2(dot(dp, v), dot(dp, u)) - Math.atan2(dot(dq, v), dot(dq, u));
        });
        out.push({ pts: cp, pl });
    }
    return out;
}

function boxFaces(h: number): Face[] {
    const P = (x: number, y: number, z: number): V3 => [x * h, y * h, z * h];
    return [
        { pts: [P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)], pl: -1 },
        { pts: [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], pl: -2 },
        { pts: [P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1)], pl: -3 },
        { pts: [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], pl: -4 },
        { pts: [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], pl: -5 },
        { pts: [P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), P(1, -1, -1)], pl: -6 },
    ];
}

/** Evenly spread unit axes: a jittered Fibonacci sphere relaxed by mutual repulsion. */
function spreadAxes(n: number, rnd: () => number): V3[] {
    const pts: V3[] = [];
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
        const z = 1 - (2 * (i + 0.5)) / n;
        const r = Math.sqrt(Math.max(0, 1 - z * z));
        const t = i * ga;
        pts.push(norm([r * Math.cos(t) + (rnd() - 0.5) * 0.25, r * Math.sin(t) + (rnd() - 0.5) * 0.25, z + (rnd() - 0.5) * 0.25]));
    }
    for (let it = 0; it < 40; it++) {
        const f: V3[] = pts.map(() => [0, 0, 0]);
        for (let i = 0; i < n; i++)
            for (let j = i + 1; j < n; j++) {
                const d = sub(pts[i], pts[j]);
                const l2 = Math.max(1e-4, dot(d, d));
                const k = 1 / (l2 * Math.sqrt(l2));
                f[i] = add(f[i], mulS(d, k));
                f[j] = sub(f[j], mulS(d, k));
            }
        for (let i = 0; i < n; i++) pts[i] = norm(add(pts[i], mulS(f[i], 0.02 / n)));
    }
    return pts;
}

interface Built {
    verts: Float32Array;
    planes: Float32Array;
    shards: Shard[];
}

function buildCrystal(clusters: number, perCluster: number, peak: number, twist: number, seed: number): Built {
    const rnd = mulberry32(seed * 7919 + clusters * 131 + perCluster * 17 + 3);
    const lobes = spreadAxes(clusters, rnd);
    // cap radius of one cluster on the unit sphere (equal-area share)
    const thL = Math.acos(clamp(1 - 2 / clusters, -1, 1));
    const beta = thL * (0.12 + 0.035 * peak);
    const tau = twist * 0.075;
    interface Site {
        axis: V3;
        lobe: number;
        phi: number;
        apex: number;
    }
    const sites: Site[] = [];
    const apexes: number[] = lobes.map(() => 1 - 0.06 * rnd());
    lobes.forEach((A, li) => {
        const [u, v] = basis(A);
        const ph0 = rnd() * Math.PI * 2;
        const alpha = perCluster > 1 ? thL * 0.5 : 0;
        for (let j = 0; j < perCluster; j++) {
            const phi = ph0 + (j * 2 * Math.PI) / perCluster + (rnd() - 0.5) * 0.25;
            const dir = add(mulS(u, Math.cos(phi)), mulS(v, Math.sin(phi)));
            const a = norm(add(mulS(A, Math.cos(alpha)), mulS(dir, Math.sin(alpha))));
            sites.push({ axis: a, lobe: li, phi, apex: apexes[li] });
        }
    });

    const verts: number[] = [];
    const planeRows: Float32Array[] = [];
    const shards: Shard[] = [];
    // index of each site in the final shard list (cells that fail are dropped)
    const finalIdx: number[] = sites.map(() => -1);
    interface Pending {
        si: number;
        used: { n: V3; d: number; kind: number; nb: number }[];
        poly: Face[];
    }
    const pend: Pending[] = [];
    for (let i = 0; i < sites.length; i++) {
        const s = sites[i];
        const A = lobes[s.lobe];
        const [u, v] = basis(A);
        const planes: { n: V3; d: number; kind: number; nb: number }[] = [];
        let poly = boxFaces(1.4);
        // Voronoi sides: planes through the centre, so neighbours share them exactly
        for (let j = 0; j < sites.length && poly.length >= 4; j++) {
            if (j === i) continue;
            const n = norm(sub(sites[j].axis, s.axis));
            planes.push({ n, d: 0, kind: KIND_SIDE, nb: j });
            poly = clipPoly(poly, n, 0, planes.length - 1);
        }
        if (poly.length < 4) continue;
        // crown facet: tilted from the cluster axis toward the shard's turned azimuth,
        // passing through the cluster's peak so a cluster's facets meet at one point
        const az = s.phi + tau;
        const dirT = add(mulS(u, Math.cos(az)), mulS(v, Math.sin(az)));
        const m = norm(add(mulS(A, Math.cos(beta)), mulS(dirT, Math.sin(beta))));
        const dm = s.apex * Math.cos(beta);
        planes.push({ n: m, d: dm, kind: KIND_CAP, nb: -1 });
        poly = clipPoly(poly, m, dm, planes.length - 1);
        // rim: a steep facet round the crown's outer edge, so each cluster stands proud of
        // the deep notches between them
        const b2 = beta + 0.8 + 0.06 * peak;
        const th = thL * 0.66;
        const rAt = (s.apex * Math.cos(beta)) / Math.max(0.2, Math.cos(th - beta));
        const dirS = add(mulS(u, Math.cos(s.phi)), mulS(v, Math.sin(s.phi)));
        const P = mulS(norm(add(mulS(A, Math.cos(th)), mulS(dirS, Math.sin(th)))), rAt);
        const m2 = norm(add(mulS(A, Math.cos(b2)), mulS(dirS, Math.sin(b2))));
        planes.push({ n: m2, d: dot(m2, P), kind: KIND_CAP, nb: -1 });
        poly = clipPoly(poly, m2, dot(m2, P), planes.length - 1);
        // blunt the tip a hair so no face degenerates at the centre
        const nt = mulS(s.axis, -1);
        planes.push({ n: nt, d: -0.015, kind: KIND_CAP, nb: -1 });
        poly = clipPoly(poly, nt, -0.015, planes.length - 1);
        if (poly.length < 4) continue;
        const usedIdx: number[] = [];
        for (const f of poly) if (f.pl >= 0 && !usedIdx.includes(f.pl)) usedIdx.push(f.pl);
        if (usedIdx.length > MAXP || poly.some((f) => f.pl < 0)) continue;
        const remap = new Map<number, number>();
        usedIdx.forEach((p, k) => remap.set(p, k));
        pend.push({
            si: i,
            used: usedIdx.map((p) => planes[p]),
            poly: poly.map((f) => ({ pts: f.pts, pl: remap.get(f.pl) as number })),
        });
    }
    pend.forEach((p, k) => (finalIdx[p.si] = k));
    for (const p of pend) {
        const id = shards.length;
        const s = sites[p.si];
        const row = new Float32Array(MAXP * 8);
        p.used.forEach((pl, k) => {
            row.set([pl.n[0], pl.n[1], pl.n[2], pl.d], k * 8);
            const nb = pl.kind === KIND_SIDE ? finalIdx[pl.nb] : -1;
            // same-cluster neighbours are optically one piece of glass while closed
            const same = pl.kind === KIND_SIDE && sites[pl.nb].lobe === s.lobe ? 1 : 0;
            row.set([nb, pl.kind, same, 0], k * 8 + 4);
        });
        planeRows.push(row);
        let all: V3[] = [];
        for (const f of p.poly) all = all.concat(f.pts);
        all = dedupeSet(all);
        const c: V3 = [0, 0, 0];
        for (const q of all) for (let k = 0; k < 3; k++) c[k] += q[k] / all.length;
        const start = verts.length / 5;
        for (const f of p.poly) {
            const pn = p.used[f.pl].n;
            let pts = f.pts;
            const nw: V3 = [0, 0, 0];
            for (let k = 0; k < pts.length; k++) {
                const a = pts[k];
                const b = pts[(k + 1) % pts.length];
                nw[0] += (a[1] - b[1]) * (a[2] + b[2]);
                nw[1] += (a[2] - b[2]) * (a[0] + b[0]);
                nw[2] += (a[0] - b[0]) * (a[1] + b[1]);
            }
            if (dot(nw, pn) < 0) pts = pts.slice().reverse();
            for (let k = 1; k + 1 < pts.length; k++)
                for (const q of [pts[0], pts[k], pts[k + 1]]) verts.push(q[0], q[1], q[2], f.pl, id);
        }
        const sa = norm(cross(s.axis, norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5])));
        shards.push({
            start,
            count: verts.length / 5 - start,
            np: p.used.length,
            c,
            axis: s.axis,
            lobe: lobes[s.lobe],
            spinAxis: sa,
            spin: (rnd() < 0.5 ? -1 : 1) * (0.5 + 0.5 * rnd()),
            delay: 0.55 * rnd() + 0.45 * ((s.lobe * 0.618) % 1),
            reach: 0.85 + 0.3 * rnd(),
        });
    }
    const planes = new Float32Array(MAXP * 8 * Math.max(1, shards.length));
    planeRows.forEach((r, i) => planes.set(r, i * MAXP * 8));
    return { verts: new Float32Array(verts), planes, shards };
}

// ── matrices (row-major mat3; uploaded with transpose) ───

function axisAngle(o: Float64Array, ax: V3, a: number) {
    const [x, y, z] = ax;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const t = 1 - c;
    o[0] = c + x * x * t;
    o[1] = x * y * t - z * s;
    o[2] = x * z * t + y * s;
    o[3] = y * x * t + z * s;
    o[4] = c + y * y * t;
    o[5] = y * z * t - x * s;
    o[6] = z * x * t - y * s;
    o[7] = z * y * t + x * s;
    o[8] = c + z * z * t;
}
function mul3(o: Float64Array, a: Float64Array, b: Float64Array) {
    for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
}
function rotXY(o: Float64Array, ax: number, ay: number) {
    const cx = Math.cos(ax);
    const sx = Math.sin(ax);
    const cy = Math.cos(ay);
    const sy = Math.sin(ay);
    o[0] = cy;
    o[1] = 0;
    o[2] = sy;
    o[3] = sx * sy;
    o[4] = cx;
    o[5] = -sx * cy;
    o[6] = -cx * sy;
    o[7] = sx;
    o[8] = cx * cy;
}
/** Quaternion [x, y, z, w] turned by a view-space rotation vector (rad), on the left. */
function turnQ(q: Float64Array, vx: number, vy: number, vz: number) {
    const a = Math.hypot(vx, vy, vz);
    if (a < 1e-12) return;
    const s = Math.sin(a / 2) / a;
    const dx = vx * s;
    const dy = vy * s;
    const dz = vz * s;
    const dw = Math.cos(a / 2);
    const x = q[0];
    const y = q[1];
    const z = q[2];
    const w = q[3];
    q[0] = dw * x + dx * w + dy * z - dz * y;
    q[1] = dw * y - dx * z + dy * w + dz * x;
    q[2] = dw * z + dx * y - dy * x + dz * w;
    q[3] = dw * w - dx * x - dy * y - dz * z;
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    for (let i = 0; i < 4; i++) q[i] /= l;
}
function quatMat(o: Float64Array, q: Float64Array) {
    const x = q[0];
    const y = q[1];
    const z = q[2];
    const w = q[3];
    o[0] = 1 - 2 * (y * y + z * z);
    o[1] = 2 * (x * y - z * w);
    o[2] = 2 * (x * z + y * w);
    o[3] = 2 * (x * y + z * w);
    o[4] = 1 - 2 * (x * x + z * z);
    o[5] = 2 * (y * z - x * w);
    o[6] = 2 * (x * z - y * w);
    o[7] = 2 * (y * z + x * w);
    o[8] = 1 - 2 * (x * x + y * y);
}

// ── studio ───────────────────────────────────────────────

/**
 * Softboxes as [azimuth°, elevation°, half-width, half-height, intensity, r, g, b].
 * Azimuth 0 faces the camera, 90 is to the right, 180 is behind the crystal. Half sizes
 * are tangents of the half-angle. A bright dome keeps the glass light grey between them.
 */
const LIGHTS: number[][] = [
    [15, 60, 0.95, 0.38, 2.2, 0.97, 0.98, 1],
    [148, 34, 0.55, 0.3, 2.0, 0.96, 0.98, 1],
    [-88, 12, 0.2, 0.95, 2.1, 1, 1, 1],
    [92, -4, 0.22, 0.8, 1.7, 0.9, 0.88, 1],
    [155, -52, 0.95, 0.42, 1.3, 1, 0.94, 0.66],
    [0, -22, 0.75, 0.25, 1.1, 0.96, 0.98, 1],
    [-140, 40, 0.5, 0.18, 1.4, 0.92, 1, 0.92],
    // a yellow-green bounce low on the left and a lavender wash high on the right: the warm
    // and cool casts the crystal carries in its shadowed and lit lobes
    [-150, -24, 0.8, 0.45, 1.9, 0.82, 1, 0.5],
    [110, 38, 0.7, 0.4, 1.9, 0.84, 0.76, 1],
];
/** Small hot lamps that make the star glints: [azimuth°, elevation°, radius, intensity]. */
const SPOTS: number[][] = [
    [38, 34, 0.03, 70],
    [-128, 24, 0.028, 60],
    [118, -30, 0.026, 55],
    [-32, -46, 0.026, 50],
    [168, 46, 0.03, 45],
];

function dirOf(azDeg: number, elDeg: number): V3 {
    const A = (azDeg * Math.PI) / 180;
    const E = (elDeg * Math.PI) / 180;
    return [Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)];
}
const f4 = (x: number) => x.toFixed(4);
const v3s = (a: number[]) => `vec3(${f4(a[0])}, ${f4(a[1])}, ${f4(a[2])})`;

function studioGLSL(): string {
    const lines: string[] = [];
    for (const [az, el, w, h, I, r, g, b] of LIGHTS) {
        const c = dirOf(az, el);
        const up: V3 = Math.abs(c[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0];
        const ax = norm(cross(up, c));
        const ay = cross(c, ax);
        lines.push(`  e += ${v3s([I * r, I * g, I * b])} * rectL(d, ${v3s(c)}, ${v3s(ax)}, ${v3s(ay)}, vec2(${f4(w)}, ${f4(h)}));`);
    }
    for (const [az, el, rad, I] of SPOTS) {
        const c = dirOf(az, el);
        lines.push(`  e += vec3(${f4(I)}) * spot(d, ${v3s(c)}, ${f4(rad)});`);
    }
    return lines.join("\n");
}

// ── shaders ──────────────────────────────────────────────

const FS_TRI = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID & 1) << 2) - 1.0, float((gl_VertexID & 2) << 1) - 1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

/** Bakes one cubemap face of the studio. ENC 1 = sqrt-encoded RGBA8 (no float targets). */
const envFrag = (enc: number) => `#version 300 es
precision highp float;
uniform int uFace;
out vec4 o;
float rectL(vec3 d, vec3 c, vec3 ax, vec3 ay, vec2 hs) {
  float z = dot(d, c);
  if (z <= 0.05) return 0.0;
  vec2 a = abs(vec2(dot(d, ax), dot(d, ay))) / z;
  vec2 e = hs - a;
  vec2 q = a / hs;
  float s = 0.012;
  return smoothstep(-s, s, e.x) * smoothstep(-s, s, e.y) * (1.0 - 0.3 * dot(q, q));
}
float spot(vec3 d, vec3 c, float r) {
  float a = acos(clamp(dot(d, c), -1.0, 1.0));
  return exp(-(a * a) / (r * r));
}
void main() {
  vec2 st = gl_FragCoord.xy / ${ENV_RES}.0 * 2.0 - 1.0;
  float sc = st.x;
  float tc = st.y;
  vec3 d = uFace == 0 ? vec3(1.0, -tc, -sc) : uFace == 1 ? vec3(-1.0, -tc, sc)
         : uFace == 2 ? vec3(sc, 1.0, tc) : uFace == 3 ? vec3(sc, -1.0, -tc)
         : uFace == 4 ? vec3(sc, -tc, 1.0) : vec3(-sc, -tc, -1.0);
  d = normalize(d);
  // bright neutral dome: the glass reads light grey between the softboxes
  vec3 e = vec3(0.12, 0.125, 0.14) + vec3(0.26, 0.27, 0.30) * smoothstep(-0.3, 1.0, d.y)
         + vec3(0.12, 0.115, 0.09) * smoothstep(0.2, -1.0, d.y);
  // a black backdrop straight behind the crystal: what is seen right through thin glass
  // goes dark, which is where the depth between the bright facets comes from
  e *= mix(1.0, 0.06, smoothstep(0.5, 0.88, -d.z));
${studioGLSL()}
  ${enc === 1 ? "o = vec4(sqrt(clamp(e / 64.0, 0.0, 1.0)), 1.0);" : "o = vec4(e, 1.0);"}
}`;

const VERT = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aMeta;
uniform highp sampler2D uPose;
uniform mat3 uBall;
uniform float uBallS;
uniform vec3 uBallT;
uniform vec3 uCamB;
uniform mat4 uProj;
uniform float uCamZ;
uniform vec2 uRoll;
uniform vec2 uShift;
out vec3 vRest;
flat out int vPl;
flat out int vId;
flat out int vNP;
flat out vec3 vCam;
flat out mat3 vM;
void main() {
  int id = int(aMeta.y + 0.5);
  vec4 r0 = texelFetch(uPose, ivec2(0, id), 0);
  vec4 r1 = texelFetch(uPose, ivec2(1, id), 0);
  vec4 r2 = texelFetch(uPose, ivec2(2, id), 0);
  vec4 r3 = texelFetch(uPose, ivec2(3, id), 0);
  mat3 Rt = mat3(r0.xyz, r1.xyz, r2.xyz);
  mat3 R = transpose(Rt);
  vec3 t = vec3(r0.w, r1.w, r2.w);
  // a hair of growth about the shard's centre closes raster seams between neighbours
  vec3 p = r3.xyz + (aPos - r3.xyz) * 1.0015;
  vRest = p;
  vPl = int(aMeta.x + 0.5);
  vId = id;
  vNP = int(floor(r3.w + 0.001));
  vCam = Rt * (uCamB - t);
  vM = uBall * R;
  vec3 w = uBall * ((R * p + t) * uBallS) + uBallT;
  vec3 v = vec3(w.xy, w.z - uCamZ);
  // Placement Angle rolls the camera about its view axis
  v.xy = vec2(v.x * uRoll.x + v.y * uRoll.y, -v.x * uRoll.y + v.y * uRoll.x);
  gl_Position = uProj * vec4(v, 1.0);
  // Placement offsets: a lens shift, so perspective does not swing
  gl_Position.xy += uShift * gl_Position.w;
}`;

/** Glass tracer; nb = path steps (bounces + shard crossings). */
const glassFrag = (nb: number, enc: number) => `#version 300 es
precision highp float;
precision highp int;
#define MAXP ${MAXP}
#define NB ${nb}
in vec3 vRest;
flat in int vPl;
flat in int vId;
flat in int vNP;
flat in vec3 vCam;
flat in mat3 vM;
uniform highp sampler2D uPlanes;
uniform highp sampler2D uPose;
uniform samplerCube uEnv;
uniform mat3 uBall;
uniform float uIor;
uniform float uDisp;
uniform float uBevelPx;
uniform float uBevel;
uniform float uEdge;
uniform float uExpo;
uniform float uGlintT;
uniform float uDpr;
uniform vec3 uAbs;
uniform float uCurve;
uniform float uMilk;
uniform float uHaze;
layout(location = 0) out vec4 oCol;
layout(location = 1) out vec4 oGlint;

vec4 PL(int id, int k) { return texelFetch(uPlanes, ivec2(2 * k, id), 0); }
vec4 PM(int id, int k) { return texelFetch(uPlanes, ivec2(2 * k + 1, id), 0); }

vec3 env(vec3 d, float lod) {
  vec3 c = textureLod(uEnv, d, lod).rgb;
  ${enc === 1 ? "return c * c * 64.0;" : "return c;"}
}

// How far the current shard has come away (0 closed … 1 open). Light passing through an
// open shard looks out past the bloom at the dark page behind it rather than at the
// studio dome, so loose shards stay see-through glass instead of reading as pale solids.
float gK = 0.0;
const float SEE_DARK = 0.06;
vec3 envT(vec3 d, float lod) {
  return env(d, lod) * mix(1.0, SEE_DARK, gK * smoothstep(0.1, 0.75, -d.z));
}

// GAP: a neighbour that has moved further than this from the current shard is out of reach
// of light leaving it (the rays miss it anyway), so its slab test is skipped. A distance,
// not an openness: close blades keep showing glass through glass all the way open.
const float GAP = 0.1;
bool nearN(int nb, vec4 w3, mat3 Ri, vec3 ti, vec3 cI) {
  vec4 w0 = texelFetch(uPose, ivec2(0, nb), 0);
  vec4 w1 = texelFetch(uPose, ivec2(1, nb), 0);
  vec4 w2 = texelFetch(uPose, ivec2(2, nb), 0);
  // each shard turns about its own centre, so R·c + t − c is how far it has travelled
  vec3 oJ = transpose(mat3(w0.xyz, w1.xyz, w2.xyz)) * w3.xyz + vec3(w0.w, w1.w, w2.w) - w3.xyz;
  vec3 dd = oJ - (Ri * cI + ti - cI);
  return dot(dd, dd) < GAP * GAP;
}

float fres(float c, float F0) {
  float m = clamp(1.0 - c, 0.0, 1.0);
  float m2 = m * m;
  return F0 + (1.0 - F0) * m2 * m2 * m;
}

// Light leaving through a face with outward normal n: one ray per colour channel, each
// sampled a little blurred by the spread between channels so the fringe is a smooth band.
// T keeps what reflects back inside.
vec3 glassExit(vec3 rd, vec3 n, mat3 M, float F0, inout vec3 T) {
  float c = dot(rd, n);
  float sn2 = max(0.0, 1.0 - c * c);
  vec3 tg = rd - c * n;
  vec3 eta = vec3(uIor - uDisp, uIor, uIor + uDisp);
  vec3 s2 = eta * eta * sn2;
  vec3 L = vec3(0.0);
  vec3 Fr = vec3(1.0);
  float spread = 0.0;
  vec3 dR = vec3(0.0);
  vec3 dB = vec3(0.0);
  if (s2.r < 1.0) { float ct = sqrt(1.0 - s2.r); Fr.r = fres(ct, F0); dR = tg * eta.r + n * ct; }
  if (s2.b < 1.0) { float ct = sqrt(1.0 - s2.b); Fr.b = fres(ct, F0); dB = tg * eta.b + n * ct; }
  if (s2.r < 1.0 && s2.b < 1.0) spread = length(dB - dR);
  float lod = clamp(log2(max(spread * 0.6, 0.004) * ${ENV_RES}.0), uHaze, 6.0);
  if (s2.r < 1.0) L.r = (1.0 - Fr.r) * envT(M * dR, lod).r;
  if (s2.g < 1.0) {
    float ct = sqrt(1.0 - s2.g);
    Fr.g = fres(ct, F0);
    L.g = (1.0 - Fr.g) * envT(M * (tg * eta.g + n * ct), lod).g;
  }
  if (s2.b < 1.0) L.b = (1.0 - Fr.b) * envT(M * dB, lod).b;
  vec3 o = T * L;
  T *= Fr;
  return o;
}

void main() {
  int id = vId;
  int np = vNP;
  vec3 p = vRest;
  vec3 rd = normalize(p - vCam);
  vec3 dx = dFdx(p);
  vec3 dy = dFdy(p);
  float pxo = max(1e-6, sqrt(max(dot(dx, dx), dot(dy, dy))));
  float cssO = pxo * uDpr;
  float F0 = pow((uIor - 1.0) / (uIor + 1.0), 2.0);
  vec3 nk = PL(id, vPl).xyz;
  // outer facets are a touch pillowed (normal leans toward the radius), so each one
  // carries a soft gradient instead of one flat colour
  bool cap0 = PM(id, vPl).y > 0.5;
  vec3 nC = normalize(mix(nk, normalize(p), uCurve * (cap0 ? 1.0 : 0.5)));

  // rounded edges: bend the entry normal toward the nearest neighbouring face
  float best = 1e9;
  vec3 nj = nk;
  for (int j = 0; j < MAXP; j++) {
    if (j >= np) break;
    if (j == vPl) continue;
    vec4 pj = PL(id, j);
    float c = dot(pj.xyz, nk);
    float s2 = 1.0 - c * c;
    if (s2 < 1e-3) continue;
    float dd = (pj.w - dot(pj.xyz, p)) * inversesqrt(s2);
    if (dd < best) { best = dd; nj = pj.xyz; }
  }
  float edPx = max(best, 0.0) / cssO;
  float b = 1.0 - smoothstep(0.0, max(uBevelPx, 0.01), edPx);
  vec3 Nb = normalize(mix(nC, nj, 0.5 * uBevel * b * b));
  float line = (1.0 - smoothstep(0.3, 1.3, edPx)) * uEdge;

  mat3 M = vM;
  vec3 col = vec3(0.0);
  // mirror reflection off the entry face (flat Fresnel: bent normals at the silhouette
  // would speckle into dotted lines)
  float F = fres(clamp(-dot(rd, nk), 0.0, 1.0), F0);
  col += env(M * reflect(rd, Nb), 0.0) * F;
  col += vec3(line) * 1.4;
  // a little light scattered in the body: crystal reads luminous, not like black glass
  col += (1.0 - F) * uMilk * env(M * nC, 4.0);

  vec3 T = vec3(1.0 - F);
  vec3 r = refract(rd, Nb, 1.0 / uIor);
  // current shard's pose (rest → ball)
  vec4 q0 = texelFetch(uPose, ivec2(0, id), 0);
  vec4 q1 = texelFetch(uPose, ivec2(1, id), 0);
  vec4 q2 = texelFetch(uPose, ivec2(2, id), 0);
  mat3 Ri = transpose(mat3(q0.xyz, q1.xyz, q2.xyz));
  vec3 ti = vec3(q0.w, q1.w, q2.w);
  vec4 q3 = texelFetch(uPose, ivec2(3, id), 0);
  float openI = fract(q3.w);
  vec3 cI = q3.xyz;
  gK = smoothstep(0.02, 0.9, openI);

  for (int bn = 0; bn < NB; bn++) {
    // exit face of the current shard
    float tm = 1e9;
    int jx = 0;
    for (int j = 0; j < MAXP; j++) {
      if (j >= np) break;
      vec4 pj = PL(id, j);
      float dn = dot(pj.xyz, r);
      if (dn > 1e-5) {
        float t = (pj.w - dot(pj.xyz, p)) / dn;
        if (t < tm) { tm = t; jx = j; }
      }
    }
    tm = clamp(tm, 0.0, 4.0);
    p += r * tm;
    T *= exp(-uAbs * tm);
    vec4 px = PL(id, jx);
    vec3 nx = px.xyz;
    int nb = int(PM(id, jx).x);
    float c = dot(r, nx);
    float s2 = uIor * uIor * (1.0 - c * c);
    bool crossed = false;
    if (nb >= 0) {
      vec4 w3 = texelFetch(uPose, ivec2(3, nb), 0);
      float openJ = fract(w3.w);
      bool flush = max(openI, openJ) < 0.01;
      bool fused = flush && PM(id, jx).z > 0.5;
      // a neighbour that has drifted out of reach: the side face simply lets light out to
      // the studio (below). Gated on distance, not openness: an openness cut-off flipped
      // every shard from glass-through-glass to lone shard at once, a few % into the bloom.
      if (fused || (s2 < 1.0 && (flush || nearN(nb, w3, Ri, ti, cI)))) {
        vec4 w0 = texelFetch(uPose, ivec2(0, nb), 0);
        vec4 w1 = texelFetch(uPose, ivec2(1, nb), 0);
        vec4 w2 = texelFetch(uPose, ivec2(2, nb), 0);
        mat3 Rjt = mat3(w0.xyz, w1.xyz, w2.xyz);
        vec3 tj = vec3(w0.w, w1.w, w2.w);
        vec3 pj0 = Rjt * (Ri * p + ti - tj);
        bool go = true;
        if (fused) {
          // a closed cluster's blades are one piece of glass: carry straight on
          p = pj0;
          r = Rjt * (Ri * r);
        } else {
          float ct = sqrt(1.0 - s2);
          float Fx = fres(ct, F0);
          go = Fx < 0.5;
          if (go && flush) {
            // a closed hairline gap between clusters: both faces lie on one plane, so
            // what crosses keeps its direction and pays two Fresnel losses
            T *= (1.0 - Fx) * (1.0 - Fx);
            p = pj0;
            r = Rjt * (Ri * r);
          } else if (go) {
            // a narrow opening gap: find where the ray, out in the air, meets the neighbour
            vec3 ra = r * uIor + nx * (ct - uIor * c);
            vec3 rj = Rjt * (Ri * ra);
            int npj = int(floor(w3.w + 0.001));
            float tin = -1e9;
            float tout = 1e9;
            int ke = 0;
            for (int j = 0; j < MAXP; j++) {
              if (j >= npj) break;
              vec4 pk = PL(nb, j);
              float dn = dot(pk.xyz, rj);
              float dist = pk.w - dot(pk.xyz, pj0);
              if (abs(dn) < 1e-6) { if (dist < -1e-4) tout = -1.0; }
              else {
                float t = dist / dn;
                if (dn < 0.0) { if (t > tin) { tin = t; ke = j; } }
                else tout = min(tout, t);
              }
            }
            go = tin <= tout + 1e-5 && tout > 1e-4;
            if (go) {
              vec3 ne = PL(nb, ke).xyz;
              float ce = -dot(rj, ne);
              T *= (1.0 - Fx) * (1.0 - fres(clamp(ce, 0.0, 1.0), F0));
              p = pj0 + rj * max(tin, 0.0);
              r = refract(rj, ne, 1.0 / uIor);
              if (dot(r, r) < 0.5) r = reflect(rj, ne);
            }
          }
        }
        if (go) {
          id = nb;
          np = int(floor(w3.w + 0.001));
          openI = openJ;
          cI = w3.xyz;
          gK = smoothstep(0.02, 0.9, openI);
          Ri = transpose(Rjt);
          ti = tj;
          M = uBall * Ri;
          crossed = true;
        }
      }
    }
    if (!crossed) {
      vec3 ne = nx;
      if (PM(id, jx).y > 0.5) {
        ne = normalize(mix(nx, normalize(p), uCurve));
        if (dot(r, ne) <= 0.02) ne = nx;
      }
      col += glassExit(r, ne, M, F0, T);
      vec3 rr = reflect(r, ne);
      r = dot(rr, nx) < 0.0 ? rr : reflect(r, nx);
    }
    if (max(T.r, max(T.g, T.b)) < 0.01) break;
  }
  // what is left after the last step: a soft look at the studio along the ray (sharper in a
  // loose shard, where a blur would wash its facets into one flat tone)
  col += T * envT(M * r, mix(3.0, uHaze, gK)) * 0.8;

  vec3 hdr = max(col * uExpo, vec3(0.0));
  // filmic curve (ACES fit), then sRGB
  vec3 tm = clamp((hdr * (2.51 * hdr + 0.03)) / (hdr * (2.43 * hdr + 0.59) + 0.14), 0.0, 1.0);
  oCol = vec4(pow(tm, vec3(1.0 / 2.2)), 1.0);
  vec3 g = max(hdr - uGlintT, vec3(0.0));
  oGlint = vec4(g / (1.0 + g), 1.0);
}`;

/** Glint buffer → half res, decoded back to linear energy. */
const DOWN_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uTexel;
out vec4 o;
vec3 dec(vec3 e) { return e / max(vec3(1e-3), 1.0 - e); }
void main() {
  vec2 uv = gl_FragCoord.xy * 2.0 * uTexel;
  vec3 s = dec(texture(uSrc, uv + vec2(-0.5, -0.5) * uTexel).rgb)
         + dec(texture(uSrc, uv + vec2(0.5, -0.5) * uTexel).rgb)
         + dec(texture(uSrc, uv + vec2(-0.5, 0.5) * uTexel).rgb)
         + dec(texture(uSrc, uv + vec2(0.5, 0.5) * uTexel).rgb);
  o = vec4(min(s * 0.25, vec3(64.0)), 1.0);
}`;

/** One streak pass: 7 taps along uDir, falling off as uFall^|k|, chromatic beads on the first. */
const STREAK_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uDir;
uniform vec2 uInv;
uniform float uFall;
uniform float uChroma;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uInv;
  vec3 s = vec3(0.0);
  float wsum = 0.0;
  for (int k = -3; k <= 3; k++) {
    float fk = float(k);
    float w = pow(uFall, abs(fk));
    vec3 tint = 1.0 + uChroma * cos(abs(fk) * 1.7 + vec3(0.0, 2.1, 4.2));
    s += texture(uSrc, uv + uDir * fk).rgb * w * tint;
    wsum += w;
  }
  o = vec4(s / wsum, 1.0);
}`;

/** Separable blur for the glow. */
const BLUR_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uDir;
uniform vec2 uInv;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uInv;
  vec3 s = texture(uSrc, uv).rgb * 0.227;
  s += (texture(uSrc, uv + uDir * 1.38).rgb + texture(uSrc, uv - uDir * 1.38).rgb) * 0.316;
  s += (texture(uSrc, uv + uDir * 3.23).rgb + texture(uSrc, uv - uDir * 3.23).rgb) * 0.070;
  o = vec4(s, 1.0);
}`;

const COMP_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uSH;
uniform sampler2D uSV;
uniform sampler2D uGlow;
uniform vec2 uInv;
uniform float uStar;
uniform float uGlowK;
uniform float uFade;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uInv;
  vec4 sc = texture(uScene, uv);
  vec3 a = (texture(uSH, uv).rgb + texture(uSV, uv).rgb) * uStar + texture(uGlow, uv).rgb * uGlowK;
  a = 1.0 - exp(-a);
  vec3 c = (sc.rgb + a * (1.0 - sc.rgb)) * uFade;
  float al = max(sc.a, max(a.r, max(a.g, a.b))) * uFade;
  o = vec4(min(c, vec3(al)), al);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
    const s = gl.createShader(type);
    if (!s) throw new Error("shader");
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        const log = gl.getShaderInfoLog(s);
        gl.deleteShader(s);
        throw new Error(log || "shader");
    }
    return s;
}
function link(gl: WebGL2RenderingContext, vs: string, fs: string) {
    const p = gl.createProgram();
    if (!p) throw new Error("program");
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) || "link");
    return p;
}

/** Starts a link without waiting for it (the driver may compile on its own threads). */
function startLink(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
    const p = gl.createProgram() as WebGLProgram;
    for (const [t, src] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
    ] as [number, string][]) {
        const sh = gl.createShader(t) as WebGLShader;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        gl.attachShader(p, sh);
        gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    return p;
}
/** Has a started link finished (never blocks when KHR_parallel_shader_compile exists)? */
function linkDone(gl: WebGL2RenderingContext, par: { COMPLETION_STATUS_KHR: number } | null, p: WebGLProgram) {
    return !par || !!gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR);
}
function finishLink(gl: WebGL2RenderingContext, p: WebGLProgram): Prog {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) || "link");
    return { p, u: new Map() };
}

type Prog = { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> };
function prog(gl: WebGL2RenderingContext, vs: string, fs: string): Prog {
    return { p: link(gl, vs, fs), u: new Map() };
}
function U(gl: WebGL2RenderingContext, pr: Prog, name: string) {
    let l = pr.u.get(name);
    if (l === undefined) {
        l = gl.getUniformLocation(pr.p, name);
        pr.u.set(name, l);
    }
    return l;
}

/** One level deep, so Framer's no-op re-renders draw nothing. */
function sameProps(a: Record<string, unknown> | null, b: Record<string, unknown>): boolean {
    if (!a) return false;
    const ka = Object.keys(a);
    if (ka.length !== Object.keys(b).length) return false;
    for (const k of ka) {
        const x = a[k];
        const y = b[k];
        if (x === y || k === "style") continue;
        if (x && y && typeof x === "object" && typeof y === "object") {
            const ox = x as Record<string, unknown>;
            const oy = y as Record<string, unknown>;
            const kx = Object.keys(ox);
            if (kx.length !== Object.keys(oy).length || kx.some((q) => ox[q] !== oy[q])) return false;
            continue;
        }
        return false;
    }
    return true;
}

interface Target {
    fb: WebGLFramebuffer;
    tex: WebGLTexture;
    w: number;
    h: number;
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */
export default function CrystalBloom(props: CrystalBloomProps) {
    const { background = DEFAULTS.background, style } = props;
    const rootRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const lastPropsRef = useRef<Record<string, unknown> | null>(null);
    const wakeRef = useRef<() => void>(() => {});
    // groups merged once per render, so the loop allocates nothing
    const merged = {
        props,
        crystal: { ...DEFAULT_CRYSTAL, ...(props.crystal ?? {}) },
        look: { ...DEFAULT_LOOK, ...(props.look ?? {}) },
        pl: { ...DEFAULT_PLACEMENT, ...(props.placement ?? {}) },
        ent: { ...DEFAULT_ENTRANCE, ...(props.entrance ?? {}) },
        bloom: { ...DEFAULT_BLOOM, ...(props.bloom ?? {}) },
        ix: {
            drag: props.drag ?? DEFAULT_INTERACTION.drag,
            sensitivity: props.dragSensitivity ?? DEFAULT_INTERACTION.sensitivity,
            lean: props.lean ?? DEFAULT_INTERACTION.lean,
        } as Interaction,
        adv: { ...DEFAULT_ADVANCED, ...(props.advanced ?? {}) },
    };
    const mergedRef = useRef(merged);
    mergedRef.current = merged;

    useEffect(() => {
        const p = props as unknown as Record<string, unknown>;
        if (!sameProps(lastPropsRef.current, p)) {
            lastPropsRef.current = p;
            wakeRef.current();
        }
    });

    useEffect(() => {
        const root = rootRef.current;
        const canvas = canvasRef.current;
        if (!root || !canvas) return;
        const glMaybe = canvas.getContext("webgl2", {
            antialias: false,
            alpha: true,
            premultipliedAlpha: true,
            depth: false,
            preserveDrawingBuffer: false,
            powerPreference: "low-power",
        });
        if (!glMaybe) return;
        const gl: WebGL2RenderingContext = glMaybe;

        // ── GL resources (rebuilt after a context loss) ──
        let ok = false;
        let lost = false;
        let enc = 0;
        let floatRT = false;
        let envTex: WebGLTexture | null = null;
        let planeTex: WebGLTexture | null = null;
        let poseTex: WebGLTexture | null = null;
        let vao: WebGLVertexArrayObject | null = null;
        let vbo: WebGLBuffer | null = null;
        let triVao: WebGLVertexArrayObject | null = null;
        const tiers: (Prog | null)[] = [null, null];
        let pDown: Prog | null = null;
        let pStreak: Prog | null = null;
        let pBlur: Prog | null = null;
        let pComp: Prog | null = null;
        let shards: Shard[] = [];
        let geoKey = "";
        let poseData = new Float32Array(16);
        // render targets
        let msFb: WebGLFramebuffer | null = null;
        let msCol: WebGLRenderbuffer | null = null;
        let msGl: WebGLRenderbuffer | null = null;
        let msDepth: WebGLRenderbuffer | null = null;
        let rsFb: WebGLFramebuffer | null = null;
        let sceneTex: WebGLTexture | null = null;
        let glintTex: WebGLTexture | null = null;
        let half: Target | null = null;
        let sh: Target[] = [];
        let sv: Target[] = [];
        let gq: Target[] = [];
        let tw = 0;
        let th = 0;
        let samples = 4;
        let timerExt: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;
        const queries: { q: WebGLQuery; level: number; busy: boolean }[] = [];
        const pendingQ: { q: WebGLQuery; level: number; busy: boolean }[] = [];

        const mkTex = (w: number, h: number, fl: boolean, filter: number) => {
            const t = gl.createTexture() as WebGLTexture;
            gl.bindTexture(gl.TEXTURE_2D, t);
            if (fl) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
            else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            return t;
        };
        const mkTarget = (w: number, h: number): Target => {
            const tex = mkTex(w, h, floatRT, gl.LINEAR);
            const fb = gl.createFramebuffer() as WebGLFramebuffer;
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
            return { fb, tex, w, h };
        };
        const freeTarget = (t: Target | null) => {
            if (!t) return;
            gl.deleteFramebuffer(t.fb);
            gl.deleteTexture(t.tex);
        };
        const freeTargets = () => {
            gl.deleteFramebuffer(msFb);
            gl.deleteRenderbuffer(msCol);
            gl.deleteRenderbuffer(msGl);
            gl.deleteRenderbuffer(msDepth);
            gl.deleteFramebuffer(rsFb);
            gl.deleteTexture(sceneTex);
            gl.deleteTexture(glintTex);
            freeTarget(half);
            for (const t of sh) freeTarget(t);
            for (const t of sv) freeTarget(t);
            for (const t of gq) freeTarget(t);
            msFb = rsFb = null;
            msCol = msGl = msDepth = null;
            sceneTex = glintTex = null;
            half = null;
            sh = [];
            sv = [];
            gq = [];
            tw = th = 0;
        };
        const allocTargets = (w: number, h: number, light: boolean) => {
            freeTargets();
            const maxS = gl.getParameter(gl.MAX_SAMPLES) as number;
            // light tier: 2× MSAA, so a small upsampled buffer still has clean facet edges
            samples = Math.max(0, Math.min(light || w * h > 2.6e6 ? 2 : 4, maxS || 0));
            msFb = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, msFb);
            const rb = (fmt: number) => {
                const r = gl.createRenderbuffer() as WebGLRenderbuffer;
                gl.bindRenderbuffer(gl.RENDERBUFFER, r);
                if (samples > 0) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h);
                else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h);
                return r;
            };
            msCol = rb(gl.RGBA8);
            msGl = rb(gl.RGBA8);
            msDepth = rb(gl.DEPTH_COMPONENT24);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msCol);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.RENDERBUFFER, msGl);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msDepth);
            gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
            sceneTex = mkTex(w, h, false, gl.LINEAR);
            glintTex = mkTex(w, h, false, gl.LINEAR);
            rsFb = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, rsFb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, glintTex, 0);
            const hw = Math.max(1, Math.ceil(w / 2));
            const hh = Math.max(1, Math.ceil(h / 2));
            half = mkTarget(hw, hh);
            // streaks: long axis at quarter res (smooth along the ray), thin axis at half
            const qw = Math.max(1, Math.ceil(w / 4));
            const qh = Math.max(1, Math.ceil(h / 4));
            sh = [mkTarget(qw, hh), mkTarget(qw, hh)];
            sv = [mkTarget(hw, qh), mkTarget(hw, qh)];
            gq = [mkTarget(qw, qh), mkTarget(qw, qh)];
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            tw = w;
            th = h;
        };

        // Bakes the studio cubemap; `first` is the already-linked program for encoding `e0`.
        const bakeEnv = (first: WebGLProgram | null, e0: number) => {
            let ep: WebGLProgram | null = null;
            const fbo = gl.createFramebuffer();
            const tryBake = (e: number): boolean => {
                try {
                    if (first && e === e0) {
                        ep = finishLink(gl, first).p;
                        first = null;
                    } else ep = link(gl, FS_TRI, envFrag(e));
                } catch {
                    return false;
                }
                envTex = gl.createTexture();
                gl.bindTexture(gl.TEXTURE_CUBE_MAP, envTex);
                gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
                gl.useProgram(ep);
                gl.viewport(0, 0, ENV_RES, ENV_RES);
                gl.disable(gl.BLEND);
                gl.disable(gl.DEPTH_TEST);
                gl.disable(gl.CULL_FACE);
                gl.bindVertexArray(triVao);
                const uf = gl.getUniformLocation(ep, "uFace");
                let good = true;
                // every face exists before any is attached (ANGLE/D3D rejects a partial cube)
                for (let f = 0; f < 6; f++) {
                    const target = gl.TEXTURE_CUBE_MAP_POSITIVE_X + f;
                    if (e === 0) gl.texImage2D(target, 0, gl.RGBA16F, ENV_RES, ENV_RES, 0, gl.RGBA, gl.HALF_FLOAT, null);
                    else gl.texImage2D(target, 0, gl.RGBA8, ENV_RES, ENV_RES, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
                }
                for (let f = 0; f < 6; f++) {
                    const target = gl.TEXTURE_CUBE_MAP_POSITIVE_X + f;
                    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, target, envTex, 0);
                    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
                        good = false;
                        break;
                    }
                    gl.uniform1i(uf, f);
                    gl.drawArrays(gl.TRIANGLES, 0, 3);
                }
                gl.deleteProgram(ep);
                if (!good) {
                    gl.deleteTexture(envTex);
                    envTex = null;
                    return false;
                }
                gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
                gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
                return true;
            };
            enc = e0 === 0 && tryBake(0) ? 0 : tryBake(1) ? 1 : -1;
            if (first) gl.deleteProgram(first);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.deleteFramebuffer(fbo);
        };

        const useTier = (t: number): Prog | null => {
            if (t === 1 && !tiers[1]) {
                if (!lightPend) lightPend = startLink(gl, VERT, glassFrag(3, enc));
                if (!linkDone(gl, par, lightPend)) return tiers[0];
                try {
                    tiers[1] = finishLink(gl, lightPend);
                } catch {
                    tiers[1] = tiers[0];
                }
                lightPend = null;
            }
            return tiers[t];
        };

        // Everything links in parallel at start-up; the loop polls until all are done, then
        // bakes the studio. No compile ever blocks the page.
        let par: { COMPLETION_STATUS_KHR: number } | null = null;
        let pend: WebGLProgram[] = [];
        let encTry = 0;
        let lightPend: WebGLProgram | null = null;
        let ready = false;
        const finishInit = (): boolean => {
            const [pe, pg, pd, ps, pb, pc] = pend;
            pend = [];
            try {
                pDown = finishLink(gl, pd);
                pStreak = finishLink(gl, ps);
                pBlur = finishLink(gl, pb);
                pComp = finishLink(gl, pc);
            } catch {
                return false;
            }
            bakeEnv(pe, encTry);
            if (enc < 0 || !envTex) return false;
            try {
                // a float-target failure falls back to the 8-bit studio: relink the glass for it
                tiers[0] = enc === encTry ? finishLink(gl, pg) : prog(gl, VERT, glassFrag(8, enc));
            } catch {
                return false;
            }
            if (enc !== encTry) gl.deleteProgram(pg);
            return true;
        };

        const init = () => {
            ok = false;
            tiers[0] = tiers[1] = null;
            geoKey = "";
            floatRT = !!gl.getExtension("EXT_color_buffer_float");
            gl.getExtension("OES_texture_float_linear");
            par = gl.getExtension("KHR_parallel_shader_compile");
            triVao = gl.createVertexArray();
            ready = false;
            lightPend = null;
            encTry = floatRT ? 0 : 1;
            pend = [
                startLink(gl, FS_TRI, envFrag(encTry)),
                startLink(gl, VERT, glassFrag(8, encTry)),
                startLink(gl, FS_TRI, DOWN_FRAG),
                startLink(gl, FS_TRI, STREAK_FRAG),
                startLink(gl, FS_TRI, BLUR_FRAG),
                startLink(gl, FS_TRI, COMP_FRAG),
            ];
            vao = gl.createVertexArray();
            vbo = gl.createBuffer();
            gl.bindVertexArray(vao);
            gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
            gl.enableVertexAttribArray(1);
            gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
            gl.bindVertexArray(null);
            planeTex = gl.createTexture();
            poseTex = gl.createTexture();
            for (const t of [planeTex, poseTex]) {
                gl.bindTexture(gl.TEXTURE_2D, t);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
            }
            tw = th = 0;
            msFb = null;
            timerExt = gl.getExtension("EXT_disjoint_timer_query_webgl2");
            queries.length = 0;
            pendingQ.length = 0;
            if (timerExt)
                for (let i = 0; i < 4; i++) {
                    const q = gl.createQuery();
                    if (q) queries.push({ q, level: 0, busy: false });
                }
            ok = true;
        };
        init();
        if (!ok) return;

        // ── size, visibility, pointer ──
        let W = Math.max(1, root.offsetWidth);
        let H = Math.max(1, root.offsetHeight);
        let shown = 1;
        let rectL = 0;
        let rectT = 0;
        let rectW = W;
        let rectH = H;
        let rectDirty = true;
        const readRect = () => {
            const r = root.getBoundingClientRect();
            rectL = r.left;
            rectT = r.top;
            rectW = r.width || 1;
            rectH = r.height || 1;
            const s = rectW / Math.max(1, W);
            if (Math.abs(s - shown) / shown > 0.05) shown = s;
            rectDirty = false;
        };
        const ro = new ResizeObserver((entries) => {
            const cr = entries[0]?.contentRect;
            if (cr) {
                W = Math.max(1, cr.width);
                H = Math.max(1, cr.height);
            }
            readRect();
            dirty = true;
            wake();
        });
        ro.observe(root);

        let onScreen = true;
        let pageVisible = typeof document === "undefined" ? true : !document.hidden;
        const io =
            typeof IntersectionObserver === "function"
                ? new IntersectionObserver((es) => {
                      for (const e of es) onScreen = e.isIntersecting;
                      wake();
                  })
                : null;
        io?.observe(root);
        const onVis = () => {
            pageVisible = !document.hidden;
            wake();
        };
        document.addEventListener("visibilitychange", onVis);
        const onScroll = () => {
            rectDirty = true;
        };
        window.addEventListener("scroll", onScroll, { passive: true, capture: true });

        const ptr = { cx: 0, cy: 0, moved: false, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, over: 0, tover: 0 };
        const drag = { active: false, id: -1, lx: 0, ly: 0, dx: 0, dy: 0, dist: 0, moved: false, release: false };
        let tapPending = false;
        const cursorFor = () => (mergedRef.current.ix.drag !== false ? "grab" : mergedRef.current.bloom.trigger === "tap" ? "pointer" : "");
        const endDrag = () => {
            if (!drag.active) return;
            drag.active = false;
            drag.release = true;
            try {
                root.releasePointerCapture(drag.id);
            } catch {}
            root.style.cursor = cursorFor();
            wake();
        };
        const onMove = (e: PointerEvent) => {
            if (drag.active && e.pointerId === drag.id) {
                if (e.pointerType === "mouse" && e.buttons === 0) return endDrag();
                const dx = e.clientX - drag.lx;
                const dy = e.clientY - drag.ly;
                drag.lx = e.clientX;
                drag.ly = e.clientY;
                drag.dist += Math.abs(dx) + Math.abs(dy);
                if (drag.dist > DRAG_SLOP) {
                    drag.moved = true;
                    drag.dx += dx;
                    drag.dy += dy;
                }
                wake();
                return;
            }
            // Chrome re-sends identical moves after layout; a resting cursor stays idle
            if (e.clientX === ptr.cx && e.clientY === ptr.cy && ptr.tover === 1) return;
            ptr.cx = e.clientX;
            ptr.cy = e.clientY;
            ptr.moved = true;
            ptr.tover = 1;
            wake();
        };
        const onLeave = () => {
            ptr.tover = 0;
            wake();
        };
        const onDown = (e: PointerEvent) => {
            const ix = mergedRef.current.ix;
            if (e.pointerType === "mouse" && e.button !== 0) return;
            if (ix.drag !== false && e.isPrimary) {
                drag.active = true;
                drag.id = e.pointerId;
                drag.lx = e.clientX;
                drag.ly = e.clientY;
                drag.dx = drag.dy = drag.dist = 0;
                drag.moved = false;
                histN = 0;
                omega[0] = omega[1] = omega[2] = 0; // grabbing stops a coast
                try {
                    root.setPointerCapture(e.pointerId);
                } catch {}
                if (e.pointerType === "mouse") e.preventDefault();
                root.style.cursor = "grabbing";
                wake();
            }
        };
        // `click`, not pointerup: it never fires for a touch that turned into a scroll
        const onClick = () => {
            if (drag.moved) {
                drag.moved = false;
                return;
            }
            if (mergedRef.current.bloom.trigger !== "tap") return;
            tapPending = true;
            wake();
        };
        const onKey = (e: KeyboardEvent) => {
            if (mergedRef.current.bloom.trigger !== "tap" || (e.key !== "Enter" && e.key !== " ")) return;
            e.preventDefault();
            tapPending = true;
            wake();
        };
        const onUp = (e: PointerEvent) => {
            if (drag.active && e.pointerId === drag.id) endDrag();
        };
        const onLostCapture = () => endDrag();
        const noDefault = (e: Event) => {
            if (drag.active) e.preventDefault();
        };
        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerenter", onMove);
        root.addEventListener("pointerleave", onLeave);
        root.addEventListener("pointerdown", onDown);
        root.addEventListener("click", onClick);
        root.addEventListener("keydown", onKey);
        root.addEventListener("lostpointercapture", onLostCapture);
        root.addEventListener("dragstart", noDefault);
        root.addEventListener("selectstart", noDefault);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);

        const mq = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
        const thumb = false;
        let reduce = !!mq?.matches || thumb;
        const onMq = () => {
            reduce = !!mq?.matches || thumb;
            dirty = true;
            wake();
        };
        mq?.addEventListener?.("change", onMq);

        const onLost = (e: Event) => {
            e.preventDefault();
            lost = true;
            ok = false;
            stop();
        };
        const onRestored = () => {
            lost = false;
            init();
            dirty = true;
            wake();
        };
        canvas.addEventListener("webglcontextlost", onLost);
        canvas.addEventListener("webglcontextrestored", onRestored);

        // ── per-frame scratch (nothing allocated in the loop) ──
        const Q = new Float64Array([0, 0, 0, 1]);
        const QM = new Float64Array(9);
        const LM = new Float64Array(9);
        const TM = new Float64Array(9);
        const TMP = new Float64Array(9);
        const G = new Float64Array(9);
        const R = new Float64Array(9);
        const G32 = new Float32Array(9);
        const proj = new Float32Array(16);
        const omega = new Float64Array(3);
        const hist = new Float64Array(32 * 3);
        let histN = 0;
        let histI = 0;
        // per-shard bloom springs: position, velocity, open-until time
        let sx = new Float64Array(0);
        let sv2 = new Float64Array(0);
        let order: number[] = [];
        let depthKey = new Float64Array(0);

        // ── loop state ──
        let raf = 0;
        let running = false;
        let dirty = true;
        let clock = 0;
        let lastTick = -1;
        let lastDraw = -1;
        const gaps = new Float64Array(15);
        const gapSort = new Float64Array(15);
        let gapN = 0;
        let gapI = 0;
        let cadence = 1000 / 60;
        let divisor = 1;
        const lates = new Float64Array(9);
        const lateSort = new Float64Array(9);
        let lateN = 0;
        let lateI = 0;
        const gpus = new Float64Array(9);
        const gpuSort = new Float64Array(9);
        let gpuN = 0;
        let gpuI = 0;
        let level = 0;
        let levelSince = 0;
        let slowSince = -1;
        let goodSince = -1;
        let probe: { at: number; base: number; up: boolean } | null = null;
        const banUntil = LEVELS.map(() => 0);
        let noDownUntil = 0;
        let drawn = 0;
        let warm = 0;
        // bloom timeline
        let openUntil = -1; // clock time the current bloom starts closing
        let openAt = -1e9; // clock time the current bloom started
        let lastLoop = 0;
        let entranceDone = false;
        let entranceAt = -1;
        let fade = 1;
        let wobble = 0; // accumulated swirl angle of the current bloom
        let xMean = 0;

        const median = (src: Float64Array, tmp: Float64Array, n: number) => {
            for (let i = 0; i < n; i++) tmp[i] = src[i];
            const v = tmp.subarray(0, n);
            v.sort();
            return n ? v[n >> 1] : 0;
        };

        function wake() {
            if (running || lost || !ok) return;
            if (!onScreen || !pageVisible) return;
            running = true;
            lastTick = -1;
            lastDraw = -1;
            raf = requestAnimationFrame(tick);
        }
        function stop() {
            running = false;
            cancelAnimationFrame(raf);
        }
        wakeRef.current = () => {
            dirty = true;
            wake();
        };

        const springsBusy = () => {
            for (let i = 0; i < sx.length; i++) if (Math.abs(sx[i]) > 1e-4 || Math.abs(sv2[i]) > 1e-4) return true;
            return false;
        };
        const busyNow = () => {
            const m = mergedRef.current;
            const spd = clamp(num(m.props.speed, DEFAULTS.speed), 0, 10);
            return (
                !ready ||
                (!reduce && spd > 0) ||
                (!reduce && m.bloom.trigger === "loop") ||
                tapPending ||
                openUntil > clock ||
                springsBusy() ||
                fade < 1 ||
                drag.active ||
                drag.release ||
                omega[0] !== 0 ||
                omega[1] !== 0 ||
                Math.abs(ptr.tx * ptr.tover - ptr.x) > 1e-4 ||
                Math.abs(ptr.ty * ptr.tover - ptr.y) > 1e-4 ||
                Math.abs(ptr.vx) > 1e-4 ||
                Math.abs(ptr.vy) > 1e-4 ||
                ptr.moved ||
                (m.bloom.trigger === "hover" && Math.abs(ptr.tover - ptr.over) > 1e-3)
            );
        };

        function tick(now: number) {
            if (!running) return;
            if (!onScreen || !pageVisible || lost) {
                stop();
                return;
            }
            raf = requestAnimationFrame(tick);
            if (lastTick >= 0) {
                gaps[gapI] = clamp(now - lastTick, 4, 100);
                gapI = (gapI + 1) % gaps.length;
                gapN = Math.min(gapN + 1, gaps.length);
                cadence = median(gaps, gapSort, gapN);
            }
            lastTick = now;
            // vsync-locked 60 fps: draw every Nth refresh, N with hysteresis
            const x = 16.7 / cadence;
            if (x < divisor - 0.1 || x >= divisor + 1.1) divisor = Math.max(1, Math.floor(x + 0.1));
            const busy = busyNow();
            if (!busy && !dirty) {
                stop();
                return;
            }
            if (lastDraw >= 0 && now - lastDraw < (divisor - 0.5) * cadence) return;
            const dt = lastDraw < 0 ? 0 : Math.min((now - lastDraw) / 1000, 0.1);
            const target = divisor * cadence;
            if (lastDraw >= 0 && busy) {
                lates[lateI] = (now - lastDraw) / Math.min(target, 33.4);
                lateI = (lateI + 1) % lates.length;
                lateN = Math.min(lateN + 1, lates.length);
            }
            lastDraw = now;
            dirty = false;
            frame(now, dt);
            if (busy) ladder(now, target);
        }

        const setLevel = (l: number, now: number) => {
            level = l;
            levelSince = now;
            slowSince = -1;
            goodSince = -1;
            lateN = 0;
            gpuN = 0;
        };
        // Resolution ladder: GPU time when the timer query exists, else late frames; every
        // step is a probe, reverted (and rested 30 s) when it does not pay.
        function ladder(now: number, target: number) {
            if (++warm < 30) return;
            const late = lateN >= 5 ? median(lates, lateSort, lateN) : 1;
            const gpu = gpuN >= 5 ? median(gpus, gpuSort, gpuN) : -1;
            const tgt = Math.min(target, 33.4);
            const slow = gpu >= 0 ? gpu > 0.85 * tgt && late > 1.15 : late > 1.3;
            if (probe && now - probe.at > 1500) {
                if (probe.up && slow) {
                    banUntil[level] = now + 30000;
                    setLevel(level + 1, now);
                } else if (!probe.up && gpu < 0 && late > probe.base * 0.87) {
                    noDownUntil = now + 30000;
                    setLevel(level - 1, now);
                }
                probe = null;
                return;
            }
            if (probe) return;
            if (slow) {
                goodSince = -1;
                if (slowSince < 0) slowSince = now;
                if (now - slowSince > 500 && now - levelSince > 500 && level < LEVELS.length - 1 && now > noDownUntil) {
                    const base = late;
                    setLevel(level + 1, now);
                    probe = gpu < 0 ? { at: now, base, up: false } : null;
                }
            } else {
                slowSince = -1;
                const s = LEVELS[level];
                const up = level > 0 ? LEVELS[level - 1] : s;
                const fast = gpu >= 0 ? gpu * (up / s) * (up / s) < 0.7 * tgt : late < 1.08;
                if (fast && level > 0) {
                    if (goodSince < 0) goodSince = now;
                    if (now - goodSince > 4000 && now > banUntil[level - 1]) {
                        setLevel(level - 1, now);
                        probe = { at: now, base: late, up: true };
                    }
                } else goodSince = -1;
            }
        }

        function pollQueries() {
            if (!timerExt) return;
            while (pendingQ.length) {
                const e = pendingQ[0];
                if (!gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) break;
                pendingQ.shift();
                const disjoint = gl.getParameter(timerExt.GPU_DISJOINT_EXT);
                const ns = gl.getQueryParameter(e.q, gl.QUERY_RESULT) as number;
                e.busy = false;
                if (!disjoint && e.level === level) {
                    gpus[gpuI] = ns / 1e6;
                    gpuI = (gpuI + 1) % gpus.length;
                    gpuN = Math.min(gpuN + 1, gpus.length);
                }
            }
        }

        const pass = (pr: Prog, t: Target | null, w: number, h: number) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
            gl.viewport(0, 0, w, h);
            gl.useProgram(pr.p);
        };
        const bindTex = (unit: number, t: WebGLTexture | null) => {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, t);
        };

        function frame(now: number, dt: number) {
            if (!ok) return;
            if (!ready) {
                for (const q of pend) if (!linkDone(gl, par, q)) return;
                if (!finishInit()) {
                    ok = false;
                    return;
                }
                ready = true;
                // the first visible frame starts the clock (and the entrance) from here
                dt = 0;
            }
            const m = mergedRef.current;
            const { props: pr, crystal: cr, look, pl, ent, bloom, ix, adv } = m;
            const rad = Math.PI / 180;

            // geometry follows the controls that feed it
            const nCl = Math.round(clamp(num(cr.clusters, 14), 4, 32));
            const nSh = Math.round(clamp(num(cr.shards, 5), 1, 8));
            const peak = clamp(num(cr.peak, 6), 0, 10);
            const twist = clamp(num(cr.twist, 4), 0, 10);
            const seed = Math.round(clamp(num(adv.seed, 7), 1, 9999));
            const key = `${nCl}:${nSh}:${peak}:${twist}:${seed}`;
            if (key !== geoKey) {
                geoKey = key;
                const g = buildCrystal(nCl, nSh, peak, twist, seed);
                gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
                gl.bufferData(gl.ARRAY_BUFFER, g.verts, gl.STATIC_DRAW);
                const n = Math.max(1, g.shards.length);
                gl.bindTexture(gl.TEXTURE_2D, planeTex);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, MAXP * 2, n, 0, gl.RGBA, gl.FLOAT, g.planes);
                const keepX = sx;
                shards = g.shards;
                sx = new Float64Array(shards.length);
                sv2 = new Float64Array(shards.length);
                // a rebuilt ball keeps the bloom it was in
                if (keepX.length) {
                    let mx = 0;
                    for (let i = 0; i < keepX.length; i++) mx += keepX[i] / keepX.length;
                    sx.fill(mx);
                }
                poseData = new Float32Array(16 * n);
                gl.bindTexture(gl.TEXTURE_2D, poseTex);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, n, 0, gl.RGBA, gl.FLOAT, poseData);
                order = shards.map((_, i) => i);
                depthKey = new Float64Array(shards.length);
            }
            const n = shards.length;
            if (!n) return;

            // buffer: layout × dpr × shown (never below layout), capped, then the ladder
            if (rectDirty || ++drawn % 30 === 0) readRect();
            const dpr = Math.min(clamp(num(adv.maxPixelRatio, 2), 1, 3), window.devicePixelRatio || 1);
            let bs = dpr * clamp(shown, 1, 2);
            bs = Math.min(bs, Math.sqrt(MAX_PIXELS / (W * H)));
            bs = Math.max(bs, Math.min(1, dpr * clamp(shown, 1, 2)));
            const cw = Math.max(1, Math.round(W * bs));
            const ch = Math.max(1, Math.round(H * bs));
            if (canvas!.width !== cw || canvas!.height !== ch) {
                canvas!.width = cw;
                canvas!.height = ch;
            }
            // the scene renders at the ladder's share of the canvas and is upsampled
            const rw = Math.max(1, Math.round(cw * LEVELS[level]));
            const rh = Math.max(1, Math.round(ch * LEVELS[level]));
            if (tw !== rw || th !== rh || !msFb) allocTargets(rw, rh, level >= 2);

            // ── time and the bloom ──
            const d = reduce ? 0 : dt;
            clock += dt;
            const trig = bloom.trigger;
            const holdS = clamp(num(bloom.hold, 1.75), 0, 10);
            if (!entranceDone) {
                entranceDone = true;
                if (ent.animate !== false && !reduce && !thumb) {
                    // start open and invisible; the ball fades in and gathers itself
                    sx.fill(1);
                    fade = 0;
                    entranceAt = clock + clamp(num(ent.delay, 0), 0, 10);
                    openUntil = entranceAt + 0.25;
                    openAt = -1e9;
                }
            }
            if (entranceAt >= 0) {
                if (clock >= entranceAt) fade = Math.min(1, fade + dt / 0.45);
                if (fade >= 1) entranceAt = -1;
            }
            const startBloom = () => {
                openAt = clock;
                openUntil = clock + holdS;
                wobble = 0;
            };
            if (tapPending) {
                tapPending = false;
                if (entranceAt < 0) startBloom();
            }
            if (trig === "hover") {
                ptr.over += (ptr.tover - ptr.over) * (1 - Math.exp(-dt / 0.08));
                if (ptr.tover > 0.5 && entranceAt < 0) {
                    if (openUntil < clock + 0.05) {
                        if (openAt < 0 || clock - openUntil > 0.1) openAt = clock;
                        openUntil = clock + 0.15;
                    }
                }
            } else if (trig === "loop" && !reduce && entranceAt < 0) {
                const every = clamp(num(bloom.every, 6), 1.5, 60);
                if (clock - lastLoop >= every && openUntil < clock) {
                    lastLoop = clock;
                    startBloom();
                }
            }
            // springs: a critically damped rise (Open Time to ~95%), a lightly under-damped
            // close that locks with a small bounce; fixed 120 Hz substeps
            const wOpen = 4.74 / Math.max(0.15, num(adv.openMs, 1350) / 1000);
            const wClose = 4.74 / Math.max(0.15, num(adv.closeMs, 1300) / 1000);
            const zClose = 1 - 0.55 * clamp(num(adv.bounce, 30), 0, 100) / 100;
            const stag = clamp(num(adv.stagger, 160), 0, 1000) / 1000;
            let rem = reduce ? 0 : dt;
            if (reduce) {
                // reduced motion: no flight, the ball simply rests assembled
                sx.fill(0);
                sv2.fill(0);
                fade = 1;
            }
            while (rem > 1e-6) {
                const h = Math.min(rem, 1 / 120);
                rem -= h;
                const tNow = clock - rem;
                for (let i = 0; i < n; i++) {
                    const s = shards[i];
                    const dl = s.delay * stag;
                    const open = tNow >= openAt + dl * 0.6 && tNow < openUntil + dl;
                    const tgt = open ? 1 : 0;
                    const w = open ? wOpen : wClose;
                    const z = open ? 1 : zClose;
                    const a = -2 * z * w * sv2[i] - w * w * (sx[i] - tgt);
                    sv2[i] += a * h;
                    sx[i] += sv2[i] * h;
                    if (!open && Math.abs(sx[i]) < 1e-3 && Math.abs(sv2[i]) < 1e-2) sx[i] = sv2[i] = 0;
                }
            }
            let xm = 0;
            let vm = 0;
            for (let i = 0; i < n; i++) {
                xm += sx[i];
                vm += sv2[i];
            }
            xm /= n;
            vm /= n;
            xMean = xm;

            // ── ball orientation: tumble, bloom swirl, drag, lean, tilt ──
            const spd = clamp(num(pr.speed, DEFAULTS.speed), 0, 10);
            if (!reduce && spd > 0) {
                // idle tumble about a slowly wandering axis (≈ 0.55 rad/s at Speed 5)
                const w = spd * 0.11;
                const t = clock;
                const ax = Math.sin(t * 0.13 + 1.1) * 0.8 + 0.25;
                const ay = Math.cos(t * 0.11 + 0.3);
                const az = Math.sin(t * 0.07 + 2.0) * 0.45;
                const l = Math.hypot(ax, ay, az) || 1;
                turnQ(Q, (ax / l) * w * d, (ay / l) * w * d, (az / l) * w * d);
            }
            // the bloom swirls while it opens and closes
            const swirl = (clamp(num(adv.swirl, 40), 0, 100) / 100) * 1.6;
            if (swirl > 0 && d > 0) {
                const sw = Math.abs(vm) * swirl * d;
                wobble += sw;
                turnQ(Q, sw * 0.3, sw * 0.45, sw);
            }
            // drag: 1:1 while held, fling coast after
            const sens = clamp(num(ix.sensitivity, 5), 0, 10) / 5;
            if (drag.active && (drag.dx !== 0 || drag.dy !== 0)) {
                if (rectDirty) readRect();
                const kk = (sens * 1.2 * Math.PI) / Math.max(1, rectW);
                const vx = drag.dy * kk;
                const vy = drag.dx * kk;
                drag.dx = drag.dy = 0;
                turnQ(Q, vx, vy, 0);
                hist[histI * 3] = now;
                hist[histI * 3 + 1] = vx;
                hist[histI * 3 + 2] = vy;
                histI = (histI + 1) % 32;
                histN = Math.min(histN + 1, 32);
            }
            if (drag.release) {
                drag.release = false;
                let fx = 0;
                let fy = 0;
                for (let h = 0; h < histN; h++)
                    if (now - hist[h * 3] <= FLING_MS) {
                        fx += hist[h * 3 + 1];
                        fy += hist[h * 3 + 2];
                    }
                const sec = FLING_MS / 1000;
                const w = Math.hypot(fx, fy) / sec;
                const k = w > 4 * Math.PI ? (4 * Math.PI) / w : 1;
                omega[0] = (fx / sec) * k;
                omega[1] = (fy / sec) * k;
                omega[2] = 0;
                histN = 0;
            }
            if (!drag.active) {
                let r2 = d;
                while (r2 > 1e-6) {
                    const h = Math.min(r2, 1 / 120);
                    r2 -= h;
                    const w = Math.hypot(omega[0], omega[1], omega[2]);
                    if (w > 1e-3) {
                        turnQ(Q, omega[0] * h, omega[1] * h, omega[2] * h);
                        const nw = Math.max(0, w * Math.exp(-h / COAST_TAU) - COAST_TAIL * h);
                        for (let i = 0; i < 3; i++) omega[i] *= nw / w;
                    } else omega[0] = omega[1] = omega[2] = 0;
                }
            }
            quatMat(QM, Q);

            // pointer as a share of the frame, through Placement's offset and angle
            if (ptr.moved) {
                if (rectDirty) readRect();
                const uu = clamp((ptr.cx - rectL) / rectW, 0, 1);
                const vv = clamp((ptr.cy - rectT) / rectH, 0, 1);
                const ox = (uu - 0.5 - num(pl.x, 0) / 100) * W;
                const oy = (vv - 0.5 - num(pl.y, 0) / 100) * H;
                const an = num(pl.angle, 0) * rad;
                const S0 = Math.min(H, W / REF_ASPECT);
                ptr.tx = clamp((ox * Math.cos(an) + oy * Math.sin(an)) / (S0 * 0.75), -1, 1);
                ptr.ty = clamp((-ox * Math.sin(an) + oy * Math.cos(an)) / (S0 * 0.75), -1, 1);
                ptr.moved = false;
            }
            // lean: a critically damped follow settling in ~0.25 s
            const lw = 18;
            const gx = ptr.tx * ptr.tover;
            const gy = ptr.ty * ptr.tover;
            if (dt > 0) {
                let r3 = dt;
                while (r3 > 1e-6) {
                    const h = Math.min(r3, 1 / 120);
                    r3 -= h;
                    ptr.vx += (-2 * lw * ptr.vx - lw * lw * (ptr.x - gx)) * h;
                    ptr.vy += (-2 * lw * ptr.vy - lw * lw * (ptr.y - gy)) * h;
                    ptr.x += ptr.vx * h;
                    ptr.y += ptr.vy * h;
                }
                if (Math.abs(ptr.x - gx) < 1e-4 && Math.abs(ptr.vx) < 1e-3) {
                    ptr.x = gx;
                    ptr.vx = 0;
                }
                if (Math.abs(ptr.y - gy) < 1e-4 && Math.abs(ptr.vy) < 1e-3) {
                    ptr.y = gy;
                    ptr.vy = 0;
                }
            }
            const leanK = (clamp(num(ix.lean, 3), 0, 10) / 10) * 0.6;
            rotXY(LM, ptr.y * leanK, ptr.x * leanK);
            rotXY(TM, -num(pl.tilt, 0) * rad, 0);
            mul3(TMP, LM, QM);
            mul3(G, TM, TMP);

            // ── camera: Scale is a zoom, contained in the frame ──
            const S = Math.min(H, W / REF_ASPECT);
            const fov = clamp(num(adv.fov, 32), 10, 80) * rad;
            const tanH = Math.tan(fov / 2);
            const sc = clamp(num(pr.scale, DEFAULTS.scale), 20, 150) / 100;
            const camZ = 1 / (BALL_SHARE * tanH);
            const f = sc / (tanH * (H / S));
            const aspect = W / H;
            const near = 0.05;
            const far = camZ + 30;
            proj.fill(0);
            proj[0] = f / aspect;
            proj[5] = f;
            proj[10] = (far + near) / (near - far);
            proj[11] = -1;
            proj[14] = (2 * far * near) / (near - far);
            // the assembled ball sits a touch below centre; the bloom opens about the middle
            const ballS = 1 + 0.6 * Math.min(xm, 0);
            const yOff = -0.036 * (1 - clamp(xm, 0, 1)) / sc;

            // ── per-shard pose ──
            const spread = (clamp(num(bloom.spread, 5), 0, 10) / 5) * 0.85;
            const split = clamp(num(adv.clusterSplit, 65), 0, 100) / 100;
            const spinMax = clamp(num(adv.shardSpin, 22), 0, 180) * rad;
            for (let i = 0; i < n; i++) {
                const s = shards[i];
                const x = Math.max(0, sx[i]);
                const k = x * spread * s.reach;
                const ox = (s.lobe[0] * (1 - split * 0.5) + s.axis[0] * split) * k;
                const oy = (s.lobe[1] * (1 - split * 0.5) + s.axis[1] * split) * k;
                const oz = (s.lobe[2] * (1 - split * 0.5) + s.axis[2] * split) * k;
                axisAngle(R, s.spinAxis, x * s.spin * spinMax);
                const c = s.c;
                const o = i * 16;
                // t = c − R·c + offset (turn about the shard's own centre)
                const tx = c[0] - (R[0] * c[0] + R[1] * c[1] + R[2] * c[2]) + ox;
                const ty = c[1] - (R[3] * c[0] + R[4] * c[1] + R[5] * c[2]) + oy;
                const tz = c[2] - (R[6] * c[0] + R[7] * c[1] + R[8] * c[2]) + oz;
                poseData[o] = R[0];
                poseData[o + 1] = R[1];
                poseData[o + 2] = R[2];
                poseData[o + 3] = tx;
                poseData[o + 4] = R[3];
                poseData[o + 5] = R[4];
                poseData[o + 6] = R[5];
                poseData[o + 7] = ty;
                poseData[o + 8] = R[6];
                poseData[o + 9] = R[7];
                poseData[o + 10] = R[8];
                poseData[o + 11] = tz;
                poseData[o + 12] = c[0];
                poseData[o + 13] = c[1];
                poseData[o + 14] = c[2];
                // fraction = how far this shard has come away: 0 = flush (fused with its cluster),
                // then 0.02…0.9 tracking the bloom all the way open, so the glass can ease from
                // ball to loose shards instead of switching look a few percent into the bloom
                poseData[o + 15] = s.np + (sx[i] > 1e-3 ? 0.02 + 0.88 * Math.min(1, sx[i]) : 0);
                // view depth of the shard's centre, for front-to-back drawing
                const wx = c[0] + ox;
                const wy = c[1] + oy;
                const wz = c[2] + oz;
                depthKey[i] = -(G[6] * wx + G[7] * wy + G[8] * wz);
            }
            for (let i = 1; i < n; i++) {
                const v = order[i];
                const z = depthKey[v];
                let j = i - 1;
                while (j >= 0 && depthKey[order[j]] > z) {
                    order[j + 1] = order[j];
                    j--;
                }
                order[j + 1] = v;
            }
            // camera in the (unscaled) ball frame: Gᵀ(cam − T) / s
            const by = yOff;
            const ex = 0;
            const ey = -by;
            const ez = camZ;
            const cbx = (G[0] * ex + G[3] * ey + G[6] * ez) / ballS;
            const cby = (G[1] * ex + G[4] * ey + G[7] * ez) / ballS;
            const cbz = (G[2] * ex + G[5] * ey + G[8] * ez) / ballS;
            for (let i = 0; i < 9; i++) G32[i] = G[i];

            // ── draw ──
            pollQueries();
            let qe: { q: WebGLQuery; level: number; busy: boolean } | null = null;
            if (timerExt) {
                for (const e of queries) if (!e.busy) qe = e;
                if (qe) {
                    qe.busy = true;
                    qe.level = level;
                    gl.beginQuery(timerExt.TIME_ELAPSED_EXT, qe.q);
                }
            }
            gl.bindTexture(gl.TEXTURE_2D, poseTex);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, n, gl.RGBA, gl.FLOAT, poseData);

            gl.bindFramebuffer(gl.FRAMEBUFFER, msFb);
            gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
            gl.viewport(0, 0, rw, rh);
            gl.clearColor(0, 0, 0, 0);
            gl.clearDepth(1);
            gl.disable(gl.BLEND);
            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LESS);
            gl.depthMask(true);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.enable(gl.CULL_FACE);
            gl.cullFace(gl.BACK);
            const tp = useTier(level >= 2 ? 1 : 0);
            if (tp) {
                gl.useProgram(tp.p);
                bindTex(0, planeTex);
                bindTex(1, poseTex);
                gl.activeTexture(gl.TEXTURE2);
                gl.bindTexture(gl.TEXTURE_CUBE_MAP, envTex);
                gl.uniform1i(U(gl, tp, "uPlanes"), 0);
                gl.uniform1i(U(gl, tp, "uPose"), 1);
                gl.uniform1i(U(gl, tp, "uEnv"), 2);
                gl.uniformMatrix3fv(U(gl, tp, "uBall"), true, G32);
                gl.uniform1f(U(gl, tp, "uBallS"), ballS);
                gl.uniform3f(U(gl, tp, "uBallT"), 0, by, 0);
                gl.uniform3f(U(gl, tp, "uCamB"), cbx, cby, cbz);
                gl.uniformMatrix4fv(U(gl, tp, "uProj"), false, proj);
                gl.uniform1f(U(gl, tp, "uCamZ"), camZ);
                const an = num(pl.angle, 0) * rad;
                gl.uniform2f(U(gl, tp, "uRoll"), Math.cos(an), Math.sin(an));
                gl.uniform2f(U(gl, tp, "uShift"), (2 * num(pl.x, 0)) / 100, (-2 * num(pl.y, 0)) / 100);
                gl.uniform1f(U(gl, tp, "uIor"), clamp(num(adv.ior, 152), 100, 250) / 100);
                gl.uniform1f(U(gl, tp, "uDisp"), (clamp(num(look.dispersion, 55), 0, 100) / 100) * 0.05);
                gl.uniform1f(U(gl, tp, "uBevelPx"), Math.max(0, num(adv.bevelPx, 4)) * (S / REF_H));
                gl.uniform1f(U(gl, tp, "uBevel"), (clamp(num(adv.bevelBend, 60), 0, 100) / 100) * 1.2);
                gl.uniform1f(U(gl, tp, "uEdge"), clamp(num(adv.edgeGlow, 14), 0, 100) / 100);
                gl.uniform1f(U(gl, tp, "uCurve"), clamp(num(adv.facetCurve, 45), 0, 100) / 100);
                gl.uniform1f(U(gl, tp, "uMilk"), (clamp(num(adv.milk, 15), 0, 100) / 100) * 0.4);
                gl.uniform1f(U(gl, tp, "uHaze"), (clamp(num(adv.haze, 40), 0, 100) / 100) * 4.5);
                // the open bloom is thin glass; its shards already see the dark page through
                // themselves, so only a light exposure trim keeps open and closed equally bright
                gl.uniform1f(U(gl, tp, "uExpo"), (clamp(num(adv.exposure, 70), 10, 300) / 100) * (1 - 0.1 * clamp(xm, 0, 1)));
                gl.uniform1f(U(gl, tp, "uGlintT"), (clamp(num(adv.glintThreshold, 60), 10, 400) / 100) * 4);
                gl.uniform1f(U(gl, tp, "uDpr"), rw / W);
                const tint = parseColor(pr.tint ?? DEFAULTS.tint, [1, 1, 1]);
                const ab = (v: number) => -Math.log(Math.max(0.02, v)) * 1.4;
                gl.uniform3f(U(gl, tp, "uAbs"), ab(tint[0]), ab(tint[1]), ab(tint[2]));
                gl.bindVertexArray(vao);
                for (let s = 0; s < n; s++) {
                    const sh0 = shards[order[s]];
                    gl.drawArrays(gl.TRIANGLES, sh0.start, sh0.count);
                }
            }
            gl.disable(gl.DEPTH_TEST);
            gl.disable(gl.CULL_FACE);

            // resolve both attachments
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msFb);
            gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rsFb);
            gl.readBuffer(gl.COLOR_ATTACHMENT0);
            gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
            gl.blitFramebuffer(0, 0, rw, rh, 0, 0, rw, rh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
            gl.readBuffer(gl.COLOR_ATTACHMENT1);
            gl.drawBuffers([gl.NONE, gl.COLOR_ATTACHMENT1]);
            gl.blitFramebuffer(0, 0, rw, rh, 0, 0, rw, rh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
            gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);

            const sparkle = clamp(num(look.sparkle, 60), 0, 100) / 100;
            const glowK = clamp(num(look.glow, 35), 0, 100) / 100;
            gl.bindVertexArray(triVao);
            const hw = half!.w;
            const hh = half!.h;
            if (sparkle > 0 || glowK > 0) {
                // glint → half res
                pass(pDown!, half, hw, hh);
                bindTex(0, glintTex);
                gl.uniform1i(U(gl, pDown!, "uSrc"), 0);
                gl.uniform2f(U(gl, pDown!, "uTexel"), 1 / rw, 1 / rh);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                // star rays: three passes per axis, each 4× longer (taps ±3), so the ray reaches
                // ~63 steps; the step is sized from the frame so length follows the composition
                const len = (clamp(num(look.starLength, 50), 0, 100) / 100) * 0.5 * S * (rw / W);
                const stepPx = Math.max(0.5, len / 63);
                const streak = (dst: Target[], src: Target, horiz: boolean) => {
                    let s: Target = src;
                    for (let p = 0; p < 3; p++) {
                        const t = dst[p & 1];
                        pass(pStreak!, t, t.w, t.h);
                        bindTex(0, s.tex);
                        gl.uniform1i(U(gl, pStreak!, "uSrc"), 0);
                        const st = stepPx * Math.pow(4, p);
                        // step in uv of the source; source axis resolution differs per target
                        if (horiz) gl.uniform2f(U(gl, pStreak!, "uDir"), st / rw, 0);
                        else gl.uniform2f(U(gl, pStreak!, "uDir"), 0, st / rh);
                        gl.uniform2f(U(gl, pStreak!, "uInv"), 1 / t.w, 1 / t.h);
                        gl.uniform1f(U(gl, pStreak!, "uFall"), Math.pow(0.93, Math.pow(4, p)));
                        gl.uniform1f(U(gl, pStreak!, "uChroma"), p === 0 ? 0.45 : 0);
                        gl.drawArrays(gl.TRIANGLES, 0, 3);
                        s = t;
                    }
                };
                if (sparkle > 0) {
                    streak(sh, half!, true);
                    streak(sv, half!, false);
                }
                if (glowK > 0) {
                    const g0 = gq[0];
                    const g1 = gq[1];
                    pass(pBlur!, g0, g0.w, g0.h);
                    bindTex(0, half!.tex);
                    gl.uniform1i(U(gl, pBlur!, "uSrc"), 0);
                    gl.uniform2f(U(gl, pBlur!, "uDir"), (1.5 * (S / REF_H) * (rw / W)) / rw, 0);
                    gl.uniform2f(U(gl, pBlur!, "uInv"), 1 / g0.w, 1 / g0.h);
                    gl.drawArrays(gl.TRIANGLES, 0, 3);
                    pass(pBlur!, g1, g1.w, g1.h);
                    bindTex(0, g0.tex);
                    gl.uniform2f(U(gl, pBlur!, "uDir"), 0, (1.5 * (S / REF_H) * (rw / W)) / rh);
                    gl.uniform2f(U(gl, pBlur!, "uInv"), 1 / g1.w, 1 / g1.h);
                    gl.drawArrays(gl.TRIANGLES, 0, 3);
                }
            }
            // composite to the canvas
            pass(pComp!, null, cw, ch);
            bindTex(0, sceneTex);
            bindTex(1, sh[0].tex);
            bindTex(2, sv[0].tex);
            bindTex(3, gq[1].tex);
            gl.uniform1i(U(gl, pComp!, "uScene"), 0);
            gl.uniform1i(U(gl, pComp!, "uSH"), 1);
            gl.uniform1i(U(gl, pComp!, "uSV"), 2);
            gl.uniform1i(U(gl, pComp!, "uGlow"), 3);
            gl.uniform2f(U(gl, pComp!, "uInv"), 1 / cw, 1 / ch);
            gl.uniform1f(U(gl, pComp!, "uStar"), sparkle * 3.2);
            gl.uniform1f(U(gl, pComp!, "uGlowK"), glowK * 1.4);
            gl.uniform1f(U(gl, pComp!, "uFade"), fade * fade * (3 - 2 * fade));
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.bindVertexArray(null);
            if (qe && timerExt) {
                gl.endQuery(timerExt.TIME_ELAPSED_EXT);
                pendingQ.push(qe);
            }
        }

        dirty = true;
        wake();

        return () => {
            stop();
            wakeRef.current = () => {};
            ro.disconnect();
            io?.disconnect();
            document.removeEventListener("visibilitychange", onVis);
            window.removeEventListener("scroll", onScroll, { capture: true });
            root.removeEventListener("pointermove", onMove);
            root.removeEventListener("pointerenter", onMove);
            root.removeEventListener("pointerleave", onLeave);
            root.removeEventListener("pointerdown", onDown);
            root.removeEventListener("click", onClick);
            root.removeEventListener("keydown", onKey);
            root.removeEventListener("lostpointercapture", onLostCapture);
            root.removeEventListener("dragstart", noDefault);
            root.removeEventListener("selectstart", noDefault);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("pointercancel", onUp);
            mq?.removeEventListener?.("change", onMq);
            canvas.removeEventListener("webglcontextlost", onLost);
            canvas.removeEventListener("webglcontextrestored", onRestored);
            if (!gl.isContextLost()) {
                for (const e of queries) gl.deleteQuery(e.q);
                freeTargets();
                gl.deleteBuffer(vbo);
                gl.deleteVertexArray(vao);
                gl.deleteVertexArray(triVao);
                gl.deleteTexture(envTex);
                gl.deleteTexture(planeTex);
                gl.deleteTexture(poseTex);
                for (const t of new Set(tiers)) if (t) gl.deleteProgram(t.p);
                for (const t of [pDown, pStreak, pBlur, pComp]) if (t) gl.deleteProgram(t.p);
                for (const q of pend) gl.deleteProgram(q);
                if (lightPend) gl.deleteProgram(lightPend);
            }
        };
    }, []);

    const ix = merged.ix;
    const tap = merged.bloom.trigger === "tap";
    return (
        <div
            ref={rootRef}
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: "100%",
                aspectRatio: `${REF_W} / ${REF_H}`,
                overflow: "hidden",
                background,
                touchAction: "pan-y",
                cursor: ix.drag !== false ? "grab" : tap ? "pointer" : undefined,
                userSelect: "none",
                WebkitUserSelect: "none",
                outline: "none",
            }}
            role={tap ? "button" : undefined}
            tabIndex={tap ? 0 : undefined}
            aria-label={tap ? "Open the crystal bloom" : undefined}
        >
            <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
        </div>
    );
}
