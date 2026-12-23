/* eslint-disable */
// Foil Balloons — Originkit

"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";

/**
 * FoilBalloons: a clump of mirror-foil balloons in a one-colour studio. They press and crease where
 * they touch, drift and breathe, dent under the cursor, swell while held, pull out on a drag, and
 * recolour on a tap of the empty studio.
 *
 * Port of "Balloons" by Luis Bizarro (https://balloons.bizar.ro/, WebGPU/WGSL; the same shaders ship
 * in his desktop app). Names and constants keep their source (Settings-DqcwNUFf.js,
 * index-CNaD2Tcb.js); the WGSL is his except where marked `LanderStudio:`. Without WebGPU, or on a
 * software adapter, the Background shows and nothing throws.
 *
 * As a component: ResizeObserver sizing; the pointer read through the camera (Placement and CSS
 * scale stay under the cursor); containment on top of his portrait mode; no drawing off screen or
 * once still; the clump settles unseen (his 1.7 MB bake is not shipped) or inflates on view.
 *
 * For ordinary laptops: Light detail (64x64 cloth, idle motion and hover dent drawn), a half-res
 * studio and Auto quality (QUALITY_STEPS). Shaders are stored compactly.
 */

// ---- WebGPU surface used here. lib.dom has no types for it and one file cannot add
// @webgpu/types, so this is the whole API this component touches, and nothing wider.

type GpuDescriptor = Record<string, unknown>;

interface GpuBuffer {
    size: number;
    destroy(): void;
    mapAsync(mode: number): Promise<void>;
    getMappedRange(): ArrayBuffer;
    unmap(): void;
}
type GpuView = object;
interface GpuTexture {
    createView(): GpuView;
    destroy(): void;
}
type GpuBindGroup = object;
type GpuLayout = object;
type GpuSampler = object;
type GpuShaderModule = object;
interface GpuPipeline {
    getBindGroupLayout(index: number): GpuLayout;
}
interface GpuPass {
    setPipeline(pipeline: GpuPipeline): void;
    setBindGroup(index: number, group: GpuBindGroup): void;
    dispatchWorkgroups(count: number): void;
    dispatchWorkgroupsIndirect(buffer: GpuBuffer, offset: number): void;
    draw(vertices: number, instances?: number): void;
    setIndexBuffer(buffer: GpuBuffer, format: string): void;
    drawIndexed(indices: number, instances: number, firstIndex: number, baseVertex: number, firstInstance: number): void;
    end(): void;
}
interface GpuEncoder {
    beginComputePass(descriptor?: GpuDescriptor): GpuPass;
    beginRenderPass(descriptor: GpuDescriptor): GpuPass;
    copyBufferToBuffer(source: GpuBuffer, sourceOffset: number, target: GpuBuffer, targetOffset: number, size: number): void;
    finish(): object;
}
interface GpuQueue {
    writeBuffer(buffer: GpuBuffer, offset: number, data: ArrayBuffer | ArrayBufferView, dataOffset?: number, size?: number): void;
    submit(commands: object[]): void;
    onSubmittedWorkDone(): Promise<void>;
}
interface GpuDevice {
    queue: GpuQueue;
    lost: Promise<unknown>;
    createBuffer(descriptor: GpuDescriptor): GpuBuffer;
    createTexture(descriptor: GpuDescriptor): GpuTexture;
    createSampler(descriptor: GpuDescriptor): GpuSampler;
    createBindGroupLayout(descriptor: GpuDescriptor): GpuLayout;
    createBindGroup(descriptor: GpuDescriptor): GpuBindGroup;
    createPipelineLayout(descriptor: GpuDescriptor): GpuLayout;
    createShaderModule(descriptor: GpuDescriptor): GpuShaderModule;
    createComputePipelineAsync(descriptor: GpuDescriptor): Promise<GpuPipeline>;
    createRenderPipelineAsync(descriptor: GpuDescriptor): Promise<GpuPipeline>;
    createCommandEncoder(descriptor?: GpuDescriptor): GpuEncoder;
    destroy(): void;
}
interface GpuAdapter {
    features: { has(name: string): boolean };
    info?: { isFallbackAdapter?: boolean; vendor?: string; architecture?: string; description?: string };
    requestDevice(descriptor?: GpuDescriptor): Promise<GpuDevice>;
}
interface GpuEntry {
    requestAdapter(options?: GpuDescriptor): Promise<GpuAdapter | null>;
    getPreferredCanvasFormat(): string;
}
interface GpuCanvasContext {
    configure(configuration: GpuDescriptor): void;
    getCurrentTexture(): GpuTexture;
}

// The spec's fixed flag values (the GPUBufferUsage globals throw during SSR).
const BUFFER_MAP_READ = 0x1;
const BUFFER_COPY_SRC = 0x4;
const BUFFER_COPY_DST = 0x8;
const BUFFER_INDEX = 0x10;
const BUFFER_UNIFORM = 0x40;
const BUFFER_STORAGE = 0x80;
const BUFFER_INDIRECT = 0x100;
const TEXTURE_BINDING = 0x4;
const TEXTURE_RENDER_ATTACHMENT = 0x10;
const STAGE_VERTEX = 0x1;
const STAGE_FRAGMENT = 0x2;
const STAGE_COMPUTE = 0x4;
const MAP_READ = 0x1;

// ---- Settings.js

interface Palette {
    bounce: string;
    exposure: number;
    foils: string[];
    room: string;
    roomLight: string;
}

// Settings.js `a`, keyed by its `name`.
const PALETTES = {
    candy: { bounce: "#ff6fae", exposure: 1, foils: ["#d9dde4", "#e6b85c", "#e7428f", "#d7dce4", "#ff4f9a", "#f2c45a", "#ff3f8e", "#dfe1e5", "#3d6bff"], room: "#f2589c", roomLight: "#ffb3d2" },
    cobalt: { bounce: "#2f52ff", exposure: 0.62, foils: ["#d7dce4", "#e9c46a", "#3d6bff", "#d9dde4", "#7f9bff", "#e9c46a", "#3d6bff", "#dfe1e5", "#ff4f9a"], room: "#1a2fe0", roomLight: "#5f78ff" },
    lime: { bounce: "#b8f000", exposure: 0.85, foils: ["#dfe2e6", "#ff4f9a", "#4d6dff", "#dfe1e5", "#ff4f9a", "#f2c45a", "#4d6dff", "#dfe1e5", "#ff3f8e"], room: "#a6e000", roomLight: "#e2ff8a" },
    orange: { bounce: "#ff7a1a", exposure: 0.8, foils: ["#dfe1e5", "#f2c45a", "#ff3f8e", "#d9dde4", "#f2c45a", "#ff3f8e", "#e6b85c", "#dfe1e5", "#3d6bff"], room: "#ff6410", roomLight: "#ffc08a" },
} satisfies Record<string, Palette>;
type PaletteName = keyof typeof PALETTES;
const PALETTE_NAMES: PaletteName[] = ["candy", "cobalt", "lime", "orange"];

type Shape = "cloud" | "flower" | "heart" | "orb" | "star";
interface SceneBalloon {
    height: number;
    home: number[];
    iridescence: number;
    isFloating: boolean;
    roll: number;
    shape: Shape;
    yaw: number;
    foil?: number[];
}

// Settings.js `o`: nine balloons, front of the clump last.
const SCENE: { balloons: SceneBalloon[]; center: number[] } = {
    balloons: [
        { height: 1.92, home: [0, 1.2, -0.15], iridescence: 0.4, isFloating: true, roll: 0, shape: "heart", yaw: -0.12 },
        { height: 1.37, home: [-1.25, 0.9, 0.15], iridescence: 0.15, isFloating: true, roll: 0.1, shape: "star", yaw: 0.42 },
        { height: 1.3, home: [1.3, 0.85, 0.05], iridescence: 0.2, isFloating: true, roll: 0, shape: "orb", yaw: -0.4 },
        { height: 1.6, home: [-1.05, 1.8, -0.6], iridescence: 0.4, isFloating: true, roll: -0.1, shape: "flower", yaw: 0.25 },
        { height: 1.45, home: [1.1, 1.75, -0.6], iridescence: 0.1, isFloating: true, roll: 0.08, shape: "cloud", yaw: -0.3 },
        { height: 0.95, home: [0.7, 0.55, 0.55], iridescence: 0.25, isFloating: true, roll: 0, shape: "orb", yaw: -0.2 },
        { height: 0.92, home: [-0.65, 0.6, 0.55], iridescence: 0.3, isFloating: true, roll: 0.12, shape: "heart", yaw: 0.3 },
        { height: 1.15, home: [0.65, 2.4, -0.2], iridescence: 0.9, isFloating: true, roll: 0.35, shape: "star", yaw: -0.25 },
        { height: 0.9, home: [-0.5, 2.35, -0.15], iridescence: 0.4, isFloating: true, roll: -0.2, shape: "orb", yaw: 0.2 },
    ],
    center: [0, 1.2, -0.2],
};
// LanderStudio: up to 16 (WGSL arrays sized in withGrid); cloth buffers follow the count.
const MAXIMUM_BALLOONS = 16;
const SHAPES: Shape[] = ["heart", "star", "orb", "flower", "cloud"];

export interface FoilBalloonsBalloon {
    shape?: Shape;
    size?: number;
    color?: string;
}
const DEFAULT_BALLOONS: FoilBalloonsBalloon[] = SCENE.balloons.map(({ shape }) => ({ shape, size: 100, color: "rgba(0,0,0,0)" }));

// Rows past the original nine: spots on a ring behind the clump, golden-angle apart.
function extraBalloon(i: number): SceneBalloon {
    const a = i * 2.39996;
    const r = 1.75 + 0.1 * (i - 9);
    return { height: 1.05, home: [Math.cos(a) * r, Math.max(0.75, 1.45 + Math.sin(a) * r * 0.6), -0.95 + 0.25 * Math.sin(a * 1.7)], iridescence: 0.3, isFloating: true, roll: 0.1 * Math.sin(a * 3), shape: "orb", yaw: 0.3 * Math.cos(a * 2) };
}

// Row i takes the original's spot i; a number (the old control) is that many, an empty list nine.
function sceneOf(list: FoilBalloonsBalloon[] | number | undefined): SceneBalloon[] {
    const rows = typeof list === "number" ? DEFAULT_BALLOONS.slice(0, Math.max(1, Math.round(list))) : list && list.length > 0 ? list : DEFAULT_BALLOONS;
    return rows.slice(0, MAXIMUM_BALLOONS).map((row, i) => {
        const base = SCENE.balloons[i] ?? extraBalloon(i);
        const parsed = row?.color ? parseColor(row.color) : null;
        const shape = row?.shape && SHAPES.includes(row.shape) ? row.shape : base.shape;
        return { ...base, foil: parsed && parsed.alpha > 0.5 ? linearColor(toHex(parsed.rgb)) : undefined, height: (base.height * Math.min(Math.max(row?.size ?? 100, 40), 150)) / 100, shape };
    });
}

// The reference frame: the intrinsic size, 16:9 like the original's capture.
const REF_W = 1200;
const REF_H = 675;
const REF_ASPECT = REF_W / REF_H;

// ---- Controls' defaults

export interface FoilBalloonsFoil {
    crinkle?: number;
    iridescence?: number;
    shine?: number;
}

export interface FoilBalloonsPlacement {
    x?: number;
    y?: number;
    angle?: number;
    tilt?: number;
}

export interface FoilBalloonsPointer {
    hover?: number;
    pump?: number;
    drag?: boolean;
    sway?: number;
}

export interface FoilBalloonsColorCycle {
    onClick?: boolean;
    auto?: boolean;
    every?: number;
    fade?: number;
}

export interface FoilBalloonsAdvanced {
    detail?: "auto" | "fine" | "light";
    quality?: "auto" | "full";
    substeps?: number;
    iterations?: number;
    pressure?: number;
    bend?: number;
    thickness?: number;
    fov?: number;
    key?: number;
    exposure?: number;
    contrast?: number;
    saturation?: number;
    bloom?: number;
    inflate?: number;
    pumpMaximum?: number;
}

export interface FoilBalloonsProps {
    /** The studios a click (or Every) walks through, starting with the first. */
    palettes?: PaletteName[];
    /** The studio's colour; transparent keeps each palette's room. */
    background?: string;
    /** Gradient: the lit studio. Solid: a flat Solid Background. */
    backdrop?: "gradient" | "solid";
    /** The flat colour with Backdrop Solid; transparent follows the room. */
    solidBackground?: string;
    /** One row per balloon: shape, size (%) and colour (transparent follows the palette). */
    balloons?: FoilBalloonsBalloon[] | number;
    /** How hard the balloons are pulled together. */
    squeeze?: number;
    /** How big the clump draws in its frame, in %. */
    scale?: number;
    /** How full of gas the foil is. */
    inflation?: number;
    foil?: FoilBalloonsFoil;
    placement?: FoilBalloonsPlacement;
    /** The starting animation: Inflate, or Off ("ready", already settled). */
    entrance?: "ready" | "inflate";
    /** Seconds after coming into view before the entrance starts. */
    delay?: number;
    /** The ongoing motion; Off holds the clump still. */
    floating?: boolean;
    pointer?: FoilBalloonsPointer;
    /** How much the clump drifts, bobs and breathes on its own. */
    drift?: number;
    colorCycle?: FoilBalloonsColorCycle;
    advanced?: FoilBalloonsAdvanced;
    style?: CSSProperties;
}

const DEFAULT_PALETTES: PaletteName[] = ["candy", "cobalt", "lime", "orange"];
const DEFAULT_FOIL: Required<FoilBalloonsFoil> = { crinkle: 5, iridescence: 2, shine: 5 };
const DEFAULT_PLACEMENT: Required<FoilBalloonsPlacement> = { x: 0, y: 0, angle: 0, tilt: 0 };
const DEFAULT_POINTER: Required<FoilBalloonsPointer> = { hover: 5, pump: 5, drag: true, sway: 5 };
const DEFAULT_COLOR_CYCLE: Required<FoilBalloonsColorCycle> = { onClick: true, auto: true, every: 4, fade: 1.15 };

// Every number here is the one in Settings.js, so Advanced changes nothing out of the box.
const DEFAULT_ADVANCED: Required<FoilBalloonsAdvanced> = {
    detail: "auto", // ours: the cloth grid, see pickDetail
    quality: "auto", // ours: see QUALITY_STEPS
    substeps: 8, // cloth.substeps
    iterations: 3, // cloth.iterations
    pressure: 22, // cloth.pressure
    bend: 0.06, // cloth.bend
    thickness: 0.018, // cloth.thickness
    fov: 31, // camera.fov
    key: 1.7, // look.key
    exposure: 1, // grade.exposure
    contrast: 1.04, // grade.contrast
    saturation: 1.18, // grade.saturation
    bloom: 0.05, // grade.bloom
    inflate: 1.3, // motion.inflate
    pumpMaximum: 0.55, // hand.pumpMaximum
};

// Props as Settings.js's shape; 0–10 scales put the original at 5.
function resolveSettings(props: FoilBalloonsProps, isReduced: boolean) {
    const a = { ...DEFAULT_ADVANCED, ...props.advanced };
    const foil = { ...DEFAULT_FOIL, ...props.foil };
    const pointer = { ...DEFAULT_POINTER, ...props.pointer };
    const cycle = { ...DEFAULT_COLOR_CYCLE, ...props.colorCycle };
    // Floating off: no motion of its own. Reduced motion also stills the camera's lean.
    const drift = isReduced || props.floating === false ? 0 : (props.drift ?? 5) / 5;
    const sway = isReduced ? 0 : pointer.sway / 5;
    return {
        camera: { distance: 5.9, drift: 0.06 * drift, fov: a.fov, height: 0.6, portraitDistance: 1.1, sway, target: [0, 1.25, -0.15] },
        cloth: { bend: a.bend, collisions: 1, damping: 0.9, floorFriction: 0.6, gravity: 0, homePull: 4, homeSpring: 7, iterations: a.iterations, pressure: a.pressure, relaxation: 1.15, shear: 0.6, stretch: 1, substeps: a.substeps, tether: 1, thickness: a.thickness },
        cycle: { every: cycle.auto ? cycle.every : 0, isOnClick: cycle.onClick },
        grade: { aberration: 0, bloom: a.bloom, bloomRadius: 1, bloomThreshold: 2.2, contrast: a.contrast, exposure: a.exposure, grain: 0.012, saturation: a.saturation, sharpen: 0.12, vignette: 0.32 },
        hand: { dragThreshold: 8, grabRadius: 0.07, grabStiffness: pointer.drag ? 60 : 0, hoverRadius: 0.05, idle: 2.5, isDragOn: pointer.drag, patchRadius: 0.32, pumpMaximum: a.pumpMaximum, pumpRate: (0.5 * pointer.pump) / 5, releaseDip: 0.22, releaseRecovery: 1.2, touch: pointer.hover / 5 },
        look: { ambient: 0.32, crinkle: foil.crinkle / 5, gels: 1, iridescence: (0.4 * foil.iridescence) / 5, key: a.key, seam: 0.7, shadow: 0.75, softbox: (9 * foil.shine) / 5 },
        // colorRate: 1 - exp(-rate·t) reaches 95% at 3/rate seconds, which is Fade.
        motion: { bob: 0.05 * drift, breathing: 0.05 * drift, colorRate: 3 / Math.max(cycle.fade, 0.05), inflate: a.inflate, pull: (0.35 * (props.squeeze ?? 5)) / 5, wander: 0.09 * drift },
        render: { clamp: 1.2, maximum: 2, temporal: 0.88 },
        sleep: { delay: 0.6, enabled: 1, push: 0.04, rest: 0.01 },
        volume: { fill: 3.2 * Math.pow(2, ((props.inflation ?? 5) - 5) / 5), shapeFactor: 0.095 },
    };
}
type Settings = ReturnType<typeof resolveSettings>;

// ---- index.js: the outlines. Each is 720 points round the balloon's flat pattern.

const P = 720; // index.js P
const F = Math.PI * 2; // index.js F
const HEART_SMOOTHING = 400; // index.js he
const HEART_LOBE = 0.86; // index.js ge
const HEART_TIP = 2.3; // index.js _e
type Point = number[];

// index.js I: a polar outline.
function polar(radius: (angle: number) => number): Point[] {
    return Array.from({ length: P }, (_, i) => {
        const angle = (i / P) * F;
        return [Math.cos(angle) * radius(angle), Math.sin(angle) * radius(angle)];
    });
}

// index.js ye: the same closed outline resampled to `count` points evenly spaced along it.
function resample(points: Point[], count: number): Point[] {
    const lengths = [0];
    for (let i = 1; i <= points.length; i++) {
        const a = points[i - 1];
        const b = points[i % points.length];
        lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const total = lengths[points.length];
    const out: Point[] = [];
    let k = 0;
    for (let i = 0; i < count; i++) {
        const at = (i / count) * total;
        while (lengths[k + 1] < at) k++;
        const a = points[k];
        const b = points[(k + 1) % points.length];
        const span = lengths[k + 1] - lengths[k];
        const t = span > 0 ? (at - lengths[k]) / span : 0;
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return out;
}

// index.js be: (1, 2, 1) smoothing, `iterations` times.
function relax(points: Point[], iterations: number): Point[] {
    let current = points;
    for (let k = 0; k < iterations; k++) {
        current = current.map((p, i) => {
            const a = current[(i + current.length - 1) % current.length];
            const b = current[(i + 1) % current.length];
            return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
        });
    }
    return current;
}

// index.js ve: two unit circles for the lobes, tangent lines down to the tip, smoothed.
function heartOutline(): Point[] {
    const lobe = HEART_LOBE;
    const tip = HEART_TIP;
    const top = Math.sqrt(1 - lobe * lobe);
    const tangent = Math.atan2(-tip, -lobe) + Math.acos(1 / Math.hypot(lobe, tip));
    const inner = Math.atan2(top, -lobe);
    const arc = (cx: number, from: number, to: number): Point[] =>
        Array.from({ length: P }, (_, i) => {
            const angle = from + ((to - from) * i) / P;
            return [cx + Math.cos(angle), Math.sin(angle)];
        });
    const line = (a: Point, b: Point): Point[] =>
        Array.from({ length: P }, (_, i) => {
            const t = i / P;
            return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        });
    const right = [lobe + Math.cos(tangent), Math.sin(tangent)];
    const left = [-right[0], right[1]];
    const shape = [...arc(-lobe, Math.PI - inner, Math.PI - tangent), ...line(left, [0, -tip]), ...line([0, -tip], right), ...arc(lobe, tangent, inner)];
    return relax(
        resample(
            shape.map(([x, y]) => [x, y + 0.6499999999999999]),
            P,
        ),
        HEART_SMOOTHING,
    );
}

// index.js xe: a star with `points` arms.
function starOutline(points: number, inner: number, sharpness: number): Point[] {
    return polar((angle) => {
        const u = (angle * points) / F + 0.25;
        const ridge = (Math.abs(((u % 1) + 1) % 1 - 0.5) * 2) ** (1 + sharpness);
        return inner + (1 - inner) * (1 - ridge) ** 1.6;
    });
}

// index.js Se
function outlineOf(shape: Shape): Point[] {
    switch (shape) {
        case "cloud":
            return polar((a) => 0.78 + 0.22 * Math.abs(Math.cos(a * 2)) ** 0.55);
        case "flower":
            return polar((a) => 0.74 + 0.26 * Math.abs(Math.cos(a * 3 + Math.PI / 2)) ** 0.5);
        case "heart":
            return heartOutline();
        case "orb":
            return polar(() => 1);
        case "star":
            return starOutline(5, 0.5, 0.35);
    }
}

// index.js Ce: how far the outline reaches along `angle` from the origin.
function reachAlong(outline: Point[], angle: number) {
    const d = [Math.cos(angle), Math.sin(angle)];
    let best = 0;
    for (let i = 0; i < outline.length; i++) {
        const a = outline[i];
        const b = outline[(i + 1) % outline.length];
        const e = [b[0] - a[0], b[1] - a[1]];
        const det = d[0] * e[1] - d[1] * e[0];
        if (Math.abs(det) < 1e-12) continue;
        const t = (a[0] * e[1] - a[1] * e[0]) / det;
        const s = (a[0] * d[1] - a[1] * d[0]) / det;
        if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.max(best, t);
    }
    return best;
}

// index.js we: angles spaced between even in angle and even along the outline, by `blend`.
function spacedAngles(radii: Float32Array, blend: number, offset: number) {
    const n = radii.length;
    const along = new Float64Array(n + 1);
    const at = (k: number) => {
        const angle = ((offset + k) / n) * F;
        const r = radii[(offset + k) % n];
        return [Math.cos(angle) * r, Math.sin(angle) * r];
    };
    let total = 0;
    let previous = at(0);
    for (let k = 1; k <= n; k++) {
        const next = at(k);
        total += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
        along[k] = total;
        previous = next;
    }
    for (let k = 0; k <= n; k++) along[k] = (k / n) * (1 - blend) + (along[k] / total) * blend;
    const angles = new Float64Array(n + 1);
    let j = 0;
    for (let k = 0; k <= n; k++) {
        const t = k / n;
        while (j < n - 1 && along[j + 1] < t) j++;
        const a = along[j];
        const b = along[j + 1];
        const s = b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 0;
        angles[k] = ((offset + j + s) / n) * F;
    }
    const out = new Float64Array(n + 1);
    for (let k = 0; k <= n; k++) {
        const shifted = k - offset;
        out[k] = shifted < 0 ? angles[shifted + n] - F : angles[shifted];
    }
    return out;
}

// index.js Te
function areaOf(outline: Point[]) {
    let sum = 0;
    for (let i = 0; i < outline.length; i++) {
        const a = outline[i];
        const b = outline[(i + 1) % outline.length];
        sum += a[0] * b[1] - b[0] * a[1];
    }
    return Math.abs(sum) / 2;
}

// index.js Ee: the square grid onto the disc.
const squareToDisc = (x: number, y: number) => [x * Math.sqrt(1 - (y * y) / 2), y * Math.sqrt(1 - (x * x) / 2)];

// index.js Me, Ne
const SPACING_BLEND: Record<Shape, number> = { cloud: 0, flower: 0, heart: 0.6, orb: 0, star: 0 };
const VOLUME_FACTOR: Record<Shape, number> = { cloud: 0.9, flower: 0.85, heart: 1.55, orb: 1, star: 0.55 };

interface Sheet {
    area: number;
    rest: Float32Array;
}

// index.js ke: both flat sheets, [x, y, side, kind]; kind 2 seam (side 0), 0 unused, 1 foil.
// LanderStudio: outline work, once per shape.
const OUTLINES = new Map<Shape, { area: number; angles: Float64Array; high: number; low: number; radii: Float32Array }>();
function outlineData(shape: Shape) {
    let data = OUTLINES.get(shape);
    if (data) return data;
    const outline = outlineOf(shape);
    let low = Infinity;
    let high = -Infinity;
    for (const p of outline) {
        low = Math.min(low, p[1]);
        high = Math.max(high, p[1]);
    }
    const radii = new Float32Array(P);
    for (let i = 0; i < P; i++) radii[i] = reachAlong(outline, (i / P) * F);
    data = { angles: spacedAngles(radii, SPACING_BLEND[shape], P / 4), area: areaOf(outline), high, low, radii };
    OUTLINES.set(shape, data);
    return data;
}

function sheetOf(balloon: SceneBalloon, grid: number): Sheet {
    const last = grid - 1;
    const { angles, area, high, low, radii } = outlineData(balloon.shape);
    const scale = balloon.height / (high - low);
    const middle = (high + low) / 2;
    const rest = new Float32Array(2 * grid * grid * 4);
    for (let side = 0; side < 2; side++)
        for (let row = 0; row < grid; row++)
            for (let column = 0; column < grid; column++) {
                const [x, y] = squareToDisc((column / last) * 2 - 1, (row / last) * 2 - 1);
                const d = Math.hypot(x, y);
                const f = ((((Math.atan2(y, x) / F) * P) % P) + P) % P;
                const fi = Math.floor(f);
                const angle = angles[fi] * (1 - (f - fi)) + angles[fi + 1] * (f - fi);
                const g = ((((angle / F) * P) % P) + P) % P;
                const gi = Math.floor(g);
                const r = radii[gi] * (1 - (g - gi)) + radii[(gi + 1) % P] * (g - gi);
                const isSeam = column === 0 || row === 0 || column === last || row === last;
                rest.set([Math.cos(angle) * d * r * scale, (Math.sin(angle) * d * r - middle) * scale, side, isSeam ? (side === 0 ? 2 : 0) : 1], (side * grid * grid + row * grid + column) * 4);
            }
    return { area: area * scale * scale, rest };
}

// index.js Ae: the sheets placed at `home`, a little puffed, turned by yaw and roll.
function placeSheet(balloon: SceneBalloon, home: number[], rest: Float32Array, grow: number, grid: number) {
    const last = grid - 1;
    const side = grid * grid;
    const out = new Float32Array(rest.length);
    const cy = Math.cos(balloon.yaw);
    const sy = Math.sin(balloon.yaw);
    const cr = Math.cos(balloon.roll);
    const sr = Math.sin(balloon.roll);
    for (let i = 0; i < rest.length / 4; i++) {
        const x = rest[i * 4] * grow;
        const y = rest[i * 4 + 1] * grow;
        const sheet = rest[i * 4 + 2];
        const kind = rest[i * 4 + 3];
        const u = ((i % side) % grid) / last * 2 - 1;
        const v = (Math.floor((i % side) / grid) / last) * 2 - 1;
        const puff = kind === 2 ? 0 : (1 - Math.min(1, u * u + v * v)) * 0.03 * grow + 4e-3;
        const z = sheet === 0 ? puff : -puff;
        const rx = x * cr - y * sr;
        const ry = x * sr + y * cr;
        out.set([home[0] + rx * cy + z * sy, home[1] + ry, home[2] - rx * sy + z * cy, kind === 0 ? 0 : 1], i * 4);
    }
    return out;
}

// index.js je
const volumeOf = (area: number, factor: number) => factor * area ** 1.5;

// index.js O, k, A: inflation timing.
const GATHER_START = 2.4;
const START_SCALE = 0.02;
const INFLATE_STAGGER = 0.12;
const smooth01 = (x: number) => {
    const t = Math.min(Math.max(x, 0), 1);
    return t * t * (3 - 2 * t);
};
const easeOutCubic = (x: number) => 1 + (Math.min(Math.max(x, 0), 1) - 1) ** 3;

// index.js te: a balloon's growth since the start, with a little overfill that relaxes.
function growthAt(elapsed: number, index: number, inflate: number) {
    const t = Math.max(elapsed - index * INFLATE_STAGGER, 0);
    const scale = START_SCALE + 0.98 * easeOutCubic(t / (inflate * 0.95));
    return { fill: 1 + 0.7 * (1 - smooth01((t - inflate * 0.6) / (inflate * 1.6))), scale: Math.max(scale, START_SCALE) };
}

// index.js ne: how far the balloons have drawn together.
const gatherAt = (elapsed: number) => smooth01((elapsed - GATHER_START) / 3.6);

// index.js re: each balloon's slow wander about its home.
function wanderOf(time: number, index: number, wander: number, bob: number) {
    const phase = index * 2.39996;
    return [
        wander * (Math.sin(time * 0.23 + phase) + 0.4 * Math.sin(time * 0.51 + phase * 1.7)),
        bob * Math.sin(time * 0.62 + phase * 0.8),
        wander * 0.7 * (Math.cos(time * 0.19 + phase * 1.3) + 0.4 * Math.sin(time * 0.43 + phase)),
    ];
}

// index.js Fe
const GATHER_PULL = 0.4;

// index.js homeOf: where balloon `index` is pulled toward.
function homeOf(balloon: SceneBalloon, index: number, gather: number, spread: number, time: number, motion: Settings["motion"]) {
    const toward = 1.4 - (GATHER_PULL + motion.pull) * gather;
    const wander = wanderOf(time, index, motion.wander, balloon.isFloating ? motion.bob : 0);
    const home = balloon.home.map((value, axis) => SCENE.center[axis] + (value - SCENE.center[axis]) * toward + wander[axis]);
    return [home[0] * spread, home[1], home[2]];
}

// ---- WGSL. Copied from the bundle by the build script; see the header.

// LanderStudio: index.js LINKS as straight-line WGSL (an indexed const array spills on Intel D3D).
const LINKS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [1, 1, 1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [2, 0, 2], [-2, 0, 2], [0, 2, 2], [0, -2, 2], [4, 0, 3], [-4, 0, 3], [0, 4, 3], [0, -4, 3], [3, 3, 3], [-3, -3, 3], [3, -3, 3], [-3, 3, 3]];
const STRENGTH = ["stiffness.x", "stiffness.y", "select(seamBend, tether, distance > restLength)", "select(0.0, tether * 0.7, distance > restLength)"];
function solverLinks() {
    const block = ([dx, dy, kind]: number[], isTiled: boolean) => {
        const fetch = isTiled
            ? `let neighbourParticle = tilePoints[here + (${dy * 16 + dx})];\nlet neighbourRest = tileRest[here + (${dy * 16 + dx})];`
            : "let otherIndex = particleIndex(balloon, 1u, other.x, other.y);\nlet neighbourParticle = readParticle(otherIndex, isForward);\nlet neighbourRest = rest[otherIndex].xy;";
        return `{\nlet other = vec2i(column + (${dx}), row + (${dy}));\nif (other.x >= 0 && other.y >= 0 && other.x <= last && other.y <= last) {\n${fetch}\nlet restLength = length(neighbourRest - restPoint) * scale;\nlet difference = neighbourParticle.xyz - particle.xyz;\nlet distance = length(difference);\nlet strength = ${STRENGTH[kind]};\nlet share = particle.w / max(particle.w + neighbourParticle.w, 1e-6);\nweight += max(strength, 0.05);\nif (distance > 1e-7) {\ncorrection += difference / distance * (distance - restLength) * share * strength;\n}\n}\n}`;
    };
    return `// This sheet's links, from the tile.\n{\n${LINKS.map((l) => block(l, true)).join("\n")}\n}\n// The seam is stored once, on side 0, and is linked to both sheets: side 1 from storage.\nif (kind == SEAM) {\n${LINKS.map((l) => block(l, false)).join("\n")}\n}\n`;
}

// Preludes the modules share, stored once (see the build note in the header).
const GRID_WGSL = /* wgsl */ `const GRID: u32 = 128u;
const SIDE_PARTICLES: u32 = 16384u;
const BALLOON_PARTICLES: u32 = 32768u;
const MAXIMUM_BALLOONS: u32 = 9u;
const PARTICLES: u32 = 294912u;
const STATE_STRIDE: u32 = 8u;
const SUM_STRIDE: u32 = 16u;

struct Cell {
balloon: u32,
side: u32,
column: u32,
row: u32,
}

fn cellOf(index: u32) -> Cell {
let balloon = index / BALLOON_PARTICLES;
let local = index % BALLOON_PARTICLES;
let side = local / SIDE_PARTICLES;
let flat = local % SIDE_PARTICLES;

return Cell(balloon, side, flat % GRID, flat / GRID);
}

fn isSeamCell(column: i32, row: i32) -> bool {
let last = i32(GRID) - 1;

return column == 0 || row == 0 || column == last || row == last;
}

fn particleIndex(balloon: u32, side: u32, column: i32, row: i32) -> u32 {
let last = i32(GRID) - 1;
let clamped = clamp(vec2i(column, row), vec2i(0), vec2i(last));
let effectiveSide = select(side, 0u, isSeamCell(clamped.x, clamped.y));

return balloon * BALLOON_PARTICLES + effectiveSide * SIDE_PARTICLES + u32(clamped.y) * GRID + u32(clamped.x);
}

const RING_POINTS: i32 = 508;

fn ringCell(position: i32) -> vec2i {
let last = i32(GRID) - 1;
let step = (position % RING_POINTS + RING_POINTS) % RING_POINTS;

if (step < last) {
return vec2i(step, 0);
}

if (step < last * 2) {
return vec2i(last, step - last);
}

if (step < last * 3) {
return vec2i(last - (step - last * 2), last);
}

return vec2i(0, last - (step - last * 3));
}

fn ringIndexOf(cell: vec2i) -> i32 {
let last = i32(GRID) - 1;

if (cell.y == 0 && cell.x < last) {
return cell.x;
}

if (cell.x == last && cell.y < last) {
return last + cell.y;
}

if (cell.y == last && cell.x > 0) {
return last * 2 + (last - cell.x);
}

return last * 3 + (last - cell.y);
}

`;

const SCENE_WGSL = /* wgsl */ `const PI: f32 = 3.14159265359;
const TAU: f32 = 6.28318530718;

struct Frame {
viewProjection: mat4x4f,
inverseViewProjection: mat4x4f,
stableViewProjection: mat4x4f,
previousViewProjection: mat4x4f,
camera: vec4f,
resolution: vec4f,
room: vec4f,
roomLight: vec4f,
bounce: vec4f,
light: vec4f,
shading: vec4f,
studio: vec4f,
gels: vec4f,
foils: array<vec4f, 9>,
// LanderStudio: drawn idle motion and hover dent (see PROXY_PATCHES).
drift: array<vec4f, 12>,
}

struct Bodies {
hover: u32,
nearest: u32,
picked: u32,
frame: u32,
grab: vec4f,
grabState: vec4f,
held: vec4f,
touch: vec4f,
sums: array<i32, 144>,
state: array<vec4f, 72>,
running: array<u32, 9>,
awake: array<u32, 9>,
awakeCount: u32,
clump: vec4f,
}

@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> surface: array<vec4f>;
@group(0) @binding(2) var<storage, read> lastSurface: array<vec4f>;
@group(0) @binding(3) var<storage, read> surfaceNormals: array<vec4f>;
@group(0) @binding(4) var<storage, read> details: array<vec4f>;
@group(0) @binding(5) var<storage, read> bodies: Bodies;

// LanderStudio: bodies.state, bodies.clump and bodies.touch, copied here once a frame.
struct Proxies {
state: array<vec4f, 72>,
clump: vec4f,
touch: vec4f,
}

@group(0) @binding(6) var<uniform> proxies: Proxies;

fn luminance(color: vec3f) -> f32 {
return dot(color, vec3f(0.2126, 0.7152, 0.0722));
}

fn hash12(point: vec2f) -> f32 {
var value = fract(vec3f(point.xyx) * 0.1031);

value += dot(value, value.yzx + 33.33);

return fract((value.x + value.y) * value.z);
}

fn hash22(point: vec2f) -> vec2f {
var value = fract(vec3f(point.xyx) * vec3f(0.1031, 0.1030, 0.0973));

value += dot(value, value.yzx + 33.33);

return fract((value.xx + value.yz) * value.zy);
}

fn balloonCount() -> u32 {
return u32(frame.room.w);
}

fn proxyCenter(balloon: u32) -> vec3f {
let slot = balloon * STATE_STRIDE;

return (proxies.state[slot + 2u].xyz + proxies.state[slot + 3u].xyz) * 0.5 + frame.drift[0].xyz;
}

fn proxyRadii(balloon: u32) -> vec3f {
let slot = balloon * STATE_STRIDE;

return max((proxies.state[slot + 3u].xyz - proxies.state[slot + 2u].xyz) * 0.5 * frame.drift[2u + balloon].x, vec3f(0.01));
}

fn proxyHit(origin: vec3f, direction: vec3f, balloon: u32) -> vec2f {
let radii = proxyRadii(balloon) * vec3f(0.86, 0.9, 0.86);
let local = (origin - proxyCenter(balloon)) / radii;
let heading = direction / radii;
let a = dot(heading, heading);
let b = dot(local, heading);
let c = dot(local, local) - 1.0;
let discriminant = b * b - a * c;

if (discriminant < 0.0) {
return vec2f(-1.0, 0.0);
}

let root = sqrt(discriminant);
let near = (-b - root) / a;

return vec2f(near, saturate(discriminant / (a * 0.18)));
}

fn proxyOcclusion(point: vec3f, normal: vec3f, skip: u32) -> f32 {
var visibility = 1.0;

for (var balloon = 0u; balloon < balloonCount(); balloon++) {
if (balloon == skip) {
continue;
}

let radii = proxyRadii(balloon);
let radius = (radii.x + radii.y + radii.z) / 3.0 * 0.92;
let toCenter = proxyCenter(balloon) - point;
let distance = max(length(toCenter), radius * 0.6);
let facing = max(dot(toCenter / distance, normal), 0.0);
let occlusion = facing * (radius * radius) / (distance * distance);

visibility *= 1.0 - clamp(occlusion * 1.6, 0.0, 0.94);
}

return visibility;
}

fn proxyShadow(point: vec3f, direction: vec3f, skip: u32) -> f32 {
var visibility = 1.0;
let clump = vec4f(proxies.clump.xyz + frame.drift[0].xyz, proxies.clump.w);
let toClump = clump.xyz - point;
let clumpAlong = dot(toClump, direction);
let clumpMiss = length(toClump - direction * max(clumpAlong, 0.0));

if (clumpAlong < -clump.w || clumpMiss > clump.w * 1.4 + max(clumpAlong + clump.w, 0.0) * frame.studio.w) {
return visibility;
}

for (var balloon = 0u; balloon < balloonCount(); balloon++) {
if (balloon == skip) {
continue;
}

let radii = proxyRadii(balloon);
let radius = (radii.x + radii.y + radii.z) / 3.0 * 0.85;
let toCenter = proxyCenter(balloon) - point;
let along = dot(toCenter, direction);

if (along <= 0.0) {
continue;
}

let miss = length(toCenter - direction * along);
let penumbra = radius * 0.35 + along * frame.studio.w;

visibility *= mix(1.0 - frame.shading.z, 1.0, smoothstep(radius - penumbra, radius + penumbra, miss));
}

return visibility;
}

fn roundedPanel(local: vec2f, half: vec2f, softness: f32) -> f32 {
let corner = min(half.x, half.y) * 0.95;
let offset = abs(local) - half + corner;
let distance = length(max(offset, vec2f(0.0))) + min(max(offset.x, offset.y), 0.0) - corner;
let inner = min(half.x, half.y) * 0.3;

return 1.0 - smoothstep(-softness - inner, softness, distance);
}

fn panel(origin: vec3f, direction: vec3f, center: vec3f, normal: vec3f, up: vec3f, half: vec2f, softness: f32) -> vec2f {
let facing = dot(direction, normal);

if (facing >= -1e-4) {
return vec2f(0.0, 1e9);
}

let distance = dot(center - origin, normal) / facing;

if (distance <= 0.0) {
return vec2f(0.0, 1e9);
}

let hit = origin + direction * distance - center;
let side = normalize(cross(up, normal));
let local = vec2f(dot(hit, side), dot(hit, up));

return vec2f(roundedPanel(local, half, softness), distance);
}

// LanderStudio: skylight() and environment(), never called, cut.

fn spot(origin: vec3f, direction: vec3f, position: vec3f, softness: f32) -> vec3f {
let toLight = position - origin;
let distance = length(toLight);
let radius = 0.06 / distance;
let angle = acos(clamp(dot(direction, toLight / distance), -1.0, 1.0));
let edge = radius * (1.0 + softness * 6.0);

return vec3f(1.0, 0.97, 0.92) * frame.shading.w * 3.0 * (1.0 - smoothstep(radius * 0.5, edge, angle)) / (1.0 + softness * 20.0);
}

fn softboxes(origin: vec3f, direction: vec3f, softness: f32) -> vec3f {
let intensity = frame.shading.w;
let edge = softness + 0.02;
var light = vec3f(0.0);
let down = normalize(vec3f(0.0, -1.0, -0.12));
let stripFront = panel(origin, direction, vec3f(0.0, 3.5, 1.2), down, vec3f(0.0, 0.0, -1.0), vec2f(6.0, 0.3), edge);
let stripBack = panel(origin, direction, vec3f(0.0, 3.5, -0.6), down, vec3f(0.0, 0.0, -1.0), vec2f(6.0, 0.25), edge);
let stripFar = panel(origin, direction, vec3f(0.0, 3.3, -2.2), normalize(vec3f(0.0, -1.0, 0.3)), vec3f(0.0, 0.0, -1.0), vec2f(6.0, 0.2), edge);
let side = panel(origin, direction, vec3f(-4.2, 1.8, 0.9), normalize(vec3f(1.0, -0.05, -0.25)), vec3f(0.0, 1.0, 0.0), vec2f(0.45, 2.2), edge);
let rim = panel(origin, direction, vec3f(4.2, 1.9, -1.0), normalize(vec3f(-1.0, -0.05, 0.3)), vec3f(0.0, 1.0, 0.0), vec2f(0.38, 2.2), edge);
let front = panel(origin, direction, vec3f(0.4, 1.8, 6.5), normalize(vec3f(-0.05, -0.1, -1.0)), vec3f(0.0, 1.0, 0.0), vec2f(6.0, 2.4), 2.0);
let scrim = panel(origin, direction, vec3f(0.0, 3.75, 0.2), vec3f(0.0, -1.0, 0.0), vec3f(0.0, 0.0, -1.0), vec2f(7.0, 4.0), 1.4);
let low = panel(origin, direction, vec3f(-2.6, 0.5, 2.4), normalize(vec3f(0.6, 0.15, -1.0)), vec3f(0.0, 1.0, 0.0), vec2f(1.1, 0.35), edge + 0.15);
let card = panel(origin, direction, vec3f(3.4, 1.1, 2.2), normalize(vec3f(-0.9, 0.0, -0.7)), vec3f(0.0, 1.0, 0.0), vec2f(0.7, 1.1), edge + 0.3);
let gels = frame.gels.x;
let across = saturate(direction.x * 0.5 + 0.5);
let scrimColor = mix(frame.roomLight.rgb, vec3f(1.0), 0.4);
let scrimGradient = mix(vec3f(0.62, 0.72, 1.0), vec3f(1.0, 0.78, 0.55), across);
let frontGradient = mix(vec3f(0.85, 0.6, 1.0), vec3f(1.0, 0.72, 0.82), saturate(direction.y * 0.8 + 0.5));

light += vec3f(1.0, 0.98, 0.95) * stripFront.x * intensity;
light += mix(vec3f(1.0, 0.98, 0.95), vec3f(0.55, 0.9, 1.0), gels * 0.7) * stripBack.x * 0.8 * intensity;
light += mix(vec3f(1.0, 0.98, 0.95), vec3f(1.0, 0.72, 0.42), gels * 0.75) * stripFar.x * 0.6 * intensity;
light += mix(scrimColor, scrimColor * scrimGradient * 1.4, gels) * scrim.x * intensity * 0.05;
light += mix(vec3f(1.0, 0.99, 0.97), vec3f(0.78, 0.5, 1.0), gels * 0.65) * side.x * intensity * 0.8;
light += mix(vec3f(1.0, 0.98, 0.96), vec3f(0.35, 0.95, 0.9), gels * 0.6) * rim.x * intensity * 0.9;
light += mix(scrimColor, frontGradient, gels * 0.8) * front.x * intensity * 0.02;
light += vec3f(1.0, 0.85, 0.3) * low.x * intensity * 0.45 * gels;
light += vec3f(0.45, 0.7, 1.0) * card.x * intensity * 0.3 * gels;
light += spot(origin, direction, vec3f(-2.6, 3.3, 2.6), softness) + spot(origin, direction, vec3f(2.2, 3.4, 3.0), softness);
light += spot(origin, direction, vec3f(0.6, 3.5, -1.8), softness);

return light;
}

fn cycDistance(origin: vec3f, direction: vec3f, ceiling: f32) -> f32 {
let wall = frame.studio.x;
let radius = frame.studio.y;
var best = 1e9;

if (direction.y < -1e-4) {
let distance = -origin.y / direction.y;
let hit = origin + direction * distance;

if (hit.z >= wall + radius) {
best = min(best, distance);
}
}

if (direction.z < -1e-4) {
let distance = (wall - origin.z) / direction.z;
let hit = origin + direction * distance;

if (hit.y >= radius && hit.y < ceiling && distance > 0.0) {
best = min(best, distance);
}
}

let axis = vec2f(radius, wall + radius);
let local = vec2f(origin.y, origin.z) - axis;
let heading = vec2f(direction.y, direction.z);
let a = dot(heading, heading);

if (a > 1e-6) {
let b = dot(local, heading);
let c = dot(local, local) - radius * radius;
let discriminant = b * b - a * c;

if (discriminant >= 0.0) {
let far = (-b + sqrt(discriminant)) / a;
let hit = origin + direction * far;

if (far > 0.0 && hit.y <= radius && hit.z <= wall + radius) {
best = min(best, far);
}
}
}

return best;
}

fn cycNormal(point: vec3f) -> vec3f {
let wall = frame.studio.x;
let radius = frame.studio.y;

if (point.z >= wall + radius - 1e-3) {
return vec3f(0.0, 1.0, 0.0);
}

if (point.y >= radius - 1e-3) {
return vec3f(0.0, 0.0, 1.0);
}

return normalize(vec3f(0.0, radius, wall + radius) - vec3f(0.0, point.y, point.z));
}

fn studioColor(point: vec3f, normal: vec3f, skip: u32, isDirect: bool) -> vec3f {
let light = normalize(frame.light.xyz);
let room = frame.room.rgb;
let lift = frame.roomLight.rgb;
let height = smoothstep(0.0, 4.5, point.y);
let wallLight = mix(room, lift, height * 0.55);
let keyFacing = max(dot(normal, light), 0.0);
let lateral = exp(-pow(point.x / 7.5, 2.0)) * exp(-pow(max(point.z - 1.5, 0.0) / 9.0, 2.0));
let direct = mix(0.62, 1.0, keyFacing) * frame.light.w * proxyShadow(point, light, skip) * mix(0.7, 1.0, lateral);
let ambient = frame.shading.x * proxyOcclusion(point, normal, skip);
var color = wallLight * (ambient + direct);

if (isDirect) {
color *= mix(0.82, 1.0, lateral);
}

return color;
}

fn proxyColor(origin: vec3f, direction: vec3f, distance: f32, balloon: u32) -> vec3f {
let hit = origin + direction * distance;
let radii = proxyRadii(balloon) * vec3f(0.86, 0.9, 0.86);
let normal = normalize((hit - proxyCenter(balloon)) / (radii * radii));
let mirrored = reflect(direction, normal);
let foil = mix(frame.foils[balloon].rgb, vec3f(0.75, 0.8, 0.95), frame.foils[balloon].w * 0.3);
let room = mix(frame.room.rgb, frame.roomLight.rgb, saturate(mirrored.y * 0.5 + 0.5) * 0.6);
let floorTint = frame.room.rgb * select(1.0, 0.35, mirrored.y < 0.0);
let environment = mix(floorTint, room * frame.light.w * 0.25, smoothstep(-0.2, 0.3, mirrored.y)) + softboxes(hit, mirrored, 0.25) * 0.5;

return foil * environment;
}

fn surroundings(origin: vec3f, direction: vec3f, lights: vec3f, skip: u32) -> vec3f {
let cyc = cycDistance(origin, direction, 3.6);
var nearest = 1e9;
var nearestBalloon = 99u;
var coverage = 0.0;

for (var balloon = 0u; balloon < balloonCount(); balloon++) {
if (balloon == skip) {
continue;
}

let hit = proxyHit(origin, direction, balloon);

if (hit.x > 0.0 && hit.x < nearest) {
nearest = hit.x;
nearestBalloon = balloon;
coverage = smoothstep(0.0, 1.0, hit.y);
}
}

var color = vec3f(0.0);

if (cyc < 1e8) {
let point = origin + direction * cyc;

color = studioColor(point, cycNormal(point), 99u, false);
color *= mix(exp(-max(point.z - 0.6, 0.0) * 0.45), 1.0, 0.25) * mix(1.0, 0.7, step(0.5, cycNormal(point).y));
} else {
let toward = smoothstep(-0.3, 0.6, direction.z);

color = mix(frame.room.rgb, frame.roomLight.rgb, 0.3) * mix(0.24, 0.08, toward) * mix(1.0, 0.55, saturate(direction.y));
}

color += lights;

if (nearestBalloon != 99u && nearest < cyc) {
color = mix(color, proxyColor(origin, direction, nearest, nearestBalloon), coverage);
}

return color;
}

`;

const POST_WGSL = /* wgsl */ `struct Post {
grade: vec4f,
lens: vec4f,
bloom: vec4f,
resolution: vec4f,
}

@group(0) @binding(0) var<uniform> post: Post;
@group(0) @binding(1) var linearSampler: sampler;
@group(0) @binding(2) var source: texture_2d<f32>;

struct VertexOutput {
@builtin(position) position: vec4f,
@location(0) uv: vec2f,
}

@vertex
fn vs(@builtin(vertex_index) index: u32) -> VertexOutput {
let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
var out: VertexOutput;
out.position = vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
out.uv = vec2f(corner.x, 1.0 - corner.y);
return out;
}

fn luminance(color: vec3f) -> f32 {
return dot(color, vec3f(0.2126, 0.7152, 0.0722));
}

`;

const BALLOON_WGSL = GRID_WGSL + SCENE_WGSL + `const FILM_INDEX: f32 = 1.45;

struct VertexOutput {
@builtin(position) position: vec4f,
@location(0) world: vec3f,
@location(1) normal: vec3f,
@location(2) tangent: vec3f,
@location(3) bitangent: vec3f,
@location(4) current: vec4f,
@location(5) previous: vec4f,
@location(6) coordinate: vec2f,
@location(7) detail: vec4f,
@location(8) @interpolate(flat) balloon: u32,
@location(9) @interpolate(flat) side: u32,
}

struct FragmentOutput {
@location(0) color: vec4f,
@location(1) depth: vec4f,
@location(2) motion: vec4f,
}

// LanderStudio: simulation.wgsl's TOUCH_RADIUS, for the drawn dent.
const TOUCH_RADIUS: f32 = 0.17;

fn vertexAt(vertex: u32, balloon: u32) -> VertexOutput {
let side = vertex / SIDE_PARTICLES;
let local = vertex % SIDE_PARTICLES;
let scale = bodies.state[balloon * STATE_STRIDE + 3u].w;
var detail = 1.0;

if (scale < 0.5) {
detail = select(select(select(2.0, 4.0, scale < 0.3), 8.0, scale < 0.16), 16.0, scale < 0.08);
}

let last = f32(GRID - 1u);
let column = i32(min(round(f32(local % GRID) / detail) * detail, last));
let row = i32(min(round(f32(local / GRID) / detail) * detail, last));
let index = particleIndex(balloon, side, column, row);
let edge = f32(min(min(column, row), min(i32(GRID) - 1 - column, i32(GRID) - 1 - row)));
// LanderStudio: the drawn idle motion, about the balloon's centre (identity on Fine detail).
let pivot = (proxies.state[balloon * STATE_STRIDE + 2u].xyz + proxies.state[balloon * STATE_STRIDE + 3u].xyz) * 0.5;
let breath = frame.drift[2u + balloon];
// Light detail's drawn hover dent: a Gaussian of TOUCH_RADIUS along the ray.
let fromTouch = surface[index].xyz - proxies.touch.xyz;
let dent = frame.drift[11].w * proxies.touch.w * exp(-dot(fromTouch, fromTouch) / (TOUCH_RADIUS * TOUCH_RADIUS));
let pressed = frame.drift[11].xyz * dent;
let world = pivot + (surface[index].xyz + pressed - pivot) * breath.x + frame.drift[0].xyz;
let previousWorld = pivot + (lastSurface[index].xyz + pressed - pivot) * breath.y + frame.drift[1].xyz;
let along = surface[particleIndex(balloon, side, column + 4, row)].xyz - surface[particleIndex(balloon, side, column - 4, row)].xyz;
let across = surface[particleIndex(balloon, side, column, row + 4)].xyz - surface[particleIndex(balloon, side, column, row - 4)].xyz;
let shading = surfaceNormals[index];
var out: VertexOutput;

out.position = frame.viewProjection * vec4f(world, 1.0);
out.world = world;
// LanderStudio: tilted into the drawn dent (no change away from it, or on Fine detail).
out.normal = normalize(shading.xyz - (fromTouch - shading.xyz * dot(fromTouch, shading.xyz)) * dent * 2.0 / (TOUCH_RADIUS * TOUCH_RADIUS));
out.tangent = along;
out.bitangent = across;
out.current = frame.stableViewProjection * vec4f(world, 1.0);
out.previous = frame.previousViewProjection * vec4f(previousWorld, 1.0);
// LanderStudio: in the original's cells (CELL = 1 at its 128 grid).
out.coordinate = vec2f(f32(column), f32(row)) * CELL;
out.side = side;
out.detail = vec4f(details[index].xy, shading.w, edge * CELL);
out.balloon = balloon;

return out;
}

@vertex
fn vs(@builtin(vertex_index) vertex: u32, @builtin(instance_index) balloon: u32) -> VertexOutput {
return vertexAt(vertex, balloon);
}

fn valueNoise(point: vec2f) -> f32 {
let cell = floor(point);
let fraction = fract(point);
let blend = fraction * fraction * (3.0 - 2.0 * fraction);
let a = hash12(cell);
let b = hash12(cell + vec2f(1.0, 0.0));
let c = hash12(cell + vec2f(0.0, 1.0));
let d = hash12(cell + vec2f(1.0, 1.0));

return mix(mix(a, b, blend.x), mix(c, d, blend.x), blend.y);
}

fn crumple(point: vec2f) -> vec2f {
let cell = floor(point);
var best = 1e9;
var slope = vec2f(0.0);

for (var y = -1; y <= 1; y++) {
for (var x = -1; x <= 1; x++) {
let neighbour = cell + vec2f(f32(x), f32(y));
let seed = hash22(neighbour);
let center = neighbour + 0.15 + seed * 0.7;
let distance = length(point - center);

if (distance < best) {
best = distance;
slope = hash22(neighbour + 17.3) * 2.0 - 1.0;
}
}
}

return slope;
}

fn thinFilm(cosine: f32, thickness: f32) -> vec3f {
let refracted = sqrt(saturate(1.0 - (1.0 - cosine * cosine) / (FILM_INDEX * FILM_INDEX)));
let path = 2.0 * FILM_INDEX * thickness * refracted;
let interference = vec3f(0.5) + 0.5 * cos(TAU * path / vec3f(650.0, 540.0, 455.0));
let gray = luminance(interference);

return mix(vec3f(gray), interference, 0.9) / max(gray, 0.2);
}

fn shadeFoil(in: VertexOutput, eye: vec3f, isFront: bool) -> vec3f {
let view = normalize(eye - in.world);
var normal = normalize(in.normal);
let tangent = normalize(in.tangent - normal * dot(in.tangent, normal) + vec3f(1e-6, 0.0, 0.0));
let bitangent = normalize(cross(normal, tangent));
let coordinate = in.coordinate;
let seed = coordinate + vec2f(f32(in.side) * 131.0 + f32(in.balloon) * 57.0, 0.0);
let compression = saturate(in.detail.xy * 5.0 - 0.15);
let edge = in.detail.w;
let crinkle = frame.shading.y;
let cellFootprint = max(length(fwidth(coordinate)), 1e-4);
let detailFade = 1.0 - smoothstep(0.35, 0.9, cellFootprint);
let ripple = valueNoise(seed * 0.21) * 9.0;
let ridgeAlong = cos(coordinate.x * 1.3 + ripple) * compression.x * valueNoise(seed * 0.4 + 5.0);
let ridgeAcross = cos(coordinate.y * 1.3 + ripple * 0.8) * compression.y * valueNoise(seed * 0.4 + 9.0);
let facets = crumple(seed * 0.9) * 0.22 * max(compression.x, compression.y);
// LanderStudio: coordinate is in the original's cells.
let edgeX = min(coordinate.x, f32(GRID - 1u) * CELL - coordinate.x);
let edgeY = min(coordinate.y, f32(GRID - 1u) * CELL - coordinate.y);
let isSideSeam = edgeX < edgeY;
let seamCoordinate = select(seed.x, seed.y, isSideSeam);
let seamAlong = seamCoordinate * 2.3 + valueNoise(vec2f(seamCoordinate * 0.35, 7.0)) * 4.0;
let pleatDirection = select(vec2f(1.0, 0.0), vec2f(0.0, 1.0), isSideSeam);
let line = floor(seamAlong);
let lineLength = 0.8 + 3.2 * hash12(vec2f(line, 4.1)) * hash12(vec2f(line, 9.7));
let lineStrength = exp(-edge / lineLength) * hash12(vec2f(line, 1.3));
let crimp = sin(fract(seamAlong) * TAU) * lineStrength * detailFade;
var slope = (vec2f(ridgeAlong, ridgeAcross) * 0.05 + facets * 0.6) * crinkle * mix(0.5, 1.0, detailFade);

slope += pleatDirection * crimp * 0.12 * crinkle;

normal = normalize(normal + tangent * slope.x + bitangent * slope.y);

let footprint = length(fwidth(normal));

if (dot(normal, view) < 0.0 && isFront) {
normal = normalize(normal + view * (-dot(normal, view) + 0.05));
}

let foil = frame.foils[in.balloon].rgb;
let cosine = saturate(dot(normal, view));
let crease = max(compression.x, compression.y);
let filmSeed = coordinate + vec2f(f32(in.side) * 211.0 + f32(in.balloon) * 97.0, f32(in.balloon) * 41.0);
let patches = valueNoise(filmSeed * 0.028) * 0.65 + valueNoise(filmSeed * 0.083 + 3.0) * 0.35;
let strength = frame.foils[in.balloon].w;
let grazing = pow(1.0 - cosine, 1.5);
let coverage = smoothstep(0.48, 0.8, patches) * 1.2 + grazing * 0.3 + crease * 0.9 + exp(-edge / 6.0) * 0.3;
let iridescence = saturate(strength * strength * 0.3 + strength * coverage) * frame.gels.y;
let thickness = 360.0 + 520.0 * valueNoise(filmSeed * 0.045 + 11.0) + 180.0 * crease + 60.0 * sin(frame.camera.w * 0.35 + patches * 6.0);
let film = thinFilm(cosine, thickness);
let base = foil + (vec3f(1.0) - foil) * pow(1.0 - cosine, 5.0);
let fresnel = mix(base, film * max(luminance(base), 0.42) * mix(vec3f(1.0), base / max(luminance(base), 1e-3), 0.25), saturate(iridescence));
let mirrored = reflect(-view, normal);
let streak = normalize(select(bitangent, tangent, abs(slope.x) > abs(slope.y)));
let softness = 0.025 + min(footprint * 0.6, 0.35) + max(compression.x, compression.y) * 0.12 + exp(-edge / 2.0) * 0.06;
let origin = in.world + normal * 0.004;
let spread = streak * (0.02 + softness * 0.3);
let lights = softboxes(origin, mirrored, softness) * 0.5 + softboxes(origin, normalize(mirrored + spread), softness) * 0.25 +
softboxes(origin, normalize(mirrored - spread), softness) * 0.25;
let reflection = surroundings(origin, mirrored, lights, in.balloon);

let cavity = in.detail.z;
let occlusion = mix(1.0, 0.25, saturate(-cavity * 1.6)) * proxyOcclusion(in.world, normal, in.balloon);
let floorBounce = frame.bounce.rgb * saturate(-normal.y * 0.5 + 0.2) * 0.08;
let seamGlint = smoothstep(1.2, 0.0, edge) * frame.roomLight.w;
var color = reflection * fresnel * occlusion + floorBounce * foil;

color *= 1.0 + seamGlint * 0.6;

return color;
}

@fragment
fn fs(in: VertexOutput, @builtin(front_facing) isFront: bool) -> FragmentOutput {
let color = shadeFoil(in, frame.camera.xyz, isFront);
var out: FragmentOutput;

out.color = vec4f(color, 1.0);
out.depth = vec4f(in.position.z, 0.0, 0.0, 1.0);

let currentUv = in.current.xy / in.current.w * vec2f(0.5, -0.5);
let previousUv = in.previous.xy / in.previous.w * vec2f(0.5, -0.5);

out.motion = vec4f(currentUv - previousUv, 0.0, 1.0);

return out;
}
`;

const STUDIO_WGSL = GRID_WGSL + SCENE_WGSL + `struct VertexOutput {
@builtin(position) position: vec4f,
@location(0) uv: vec2f,
}

@vertex
fn vs(@builtin(vertex_index) index: u32) -> VertexOutput {
let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
var out: VertexOutput;
out.position = vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
out.uv = vec2f(corner.x, 1.0 - corner.y);
return out;
}

struct FragmentOutput {
@location(0) color: vec4f,
@location(1) depth: vec4f,
@location(2) motion: vec4f,
@builtin(frag_depth) fragmentDepth: f32,
}

@group(0) @binding(7) var studioLow: texture_2d<f32>;
@group(0) @binding(8) var studioSampler: sampler;

// LanderStudio: the studio's colour alone, at half resolution (see PATCHES).
@fragment
fn fsLow(in: VertexOutput) -> @location(0) vec4f {
let ndc = vec2f(in.uv.x * 2.0 - 1.0, 1.0 - in.uv.y * 2.0);
let farPoint = frame.inverseViewProjection * vec4f(ndc, 1.0, 1.0);
let nearPoint = frame.inverseViewProjection * vec4f(ndc, 0.0, 1.0);
let origin = frame.camera.xyz;
let direction = normalize(farPoint.xyz / farPoint.w - nearPoint.xyz / nearPoint.w);
let distance = cycDistance(origin, direction, 1e6);
var color = frame.room.rgb * 0.2;

if (distance < 1e8) {
let point = origin + direction * distance;

color = studioColor(point, cycNormal(point), 99u, true);
}

return vec4f(color, 1.0);
}

@fragment
fn fs(in: VertexOutput) -> FragmentOutput {
let ndc = vec2f(in.uv.x * 2.0 - 1.0, 1.0 - in.uv.y * 2.0);
let farPoint = frame.inverseViewProjection * vec4f(ndc, 1.0, 1.0);
let nearPoint = frame.inverseViewProjection * vec4f(ndc, 0.0, 1.0);
let origin = frame.camera.xyz;
let direction = normalize(farPoint.xyz / farPoint.w - nearPoint.xyz / nearPoint.w);
let distance = cycDistance(origin, direction, 1e6);
var out: FragmentOutput;
var point = origin + direction * 60.0;
var color = frame.room.rgb * 0.2;

if (distance < 1e8) {
point = origin + direction * distance;

let normal = cycNormal(point);

// LanderStudio: from fsLow, at half resolution; none with Solid.
color = select(textureSampleLevel(studioLow, studioSampler, in.uv, 0.0).rgb, vec3f(0.0), frame.studio.z > 0.5) + normal * 0.0;
}

let clip = frame.viewProjection * vec4f(point, 1.0);
let current = frame.stableViewProjection * vec4f(point, 1.0);
let previous = frame.previousViewProjection * vec4f(point, 1.0);
let currentUv = current.xy / current.w * vec2f(0.5, -0.5);
let previousUv = previous.xy / previous.w * vec2f(0.5, -0.5);

// LanderStudio: the Solid backdrop leaves the studio clear (see PATCHES).
out.color = select(vec4f(color, 1.0), vec4f(0.0), frame.studio.z > 0.5);
out.fragmentDepth = clamp(clip.z / clip.w, 0.0, 0.999999);
out.depth = vec4f(out.fragmentDepth, 0.0, 0.0, 1.0);
out.motion = vec4f(currentUv - previousUv, 0.0, 1.0);

return out;
}
`;

const TEMPORAL_WGSL = `@group(0) @binding(5) var bilinear: sampler;
struct VertexOutput {
@builtin(position) position: vec4f,
@location(0) uv: vec2f,
}

@vertex
fn vs(@builtin(vertex_index) index: u32) -> VertexOutput {
let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
var out: VertexOutput;
out.position = vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
out.uv = vec2f(corner.x, 1.0 - corner.y);
return out;
}

@group(0) @binding(0) var current: texture_2d<f32>;
@group(0) @binding(1) var history: texture_2d<f32>;
@group(0) @binding(2) var depth: texture_2d<f32>;
@group(0) @binding(3) var<uniform> blend: vec4f;
@group(0) @binding(4) var motion: texture_2d<f32>;

fn currentAt(coordinate: vec2i) -> vec3f {
let color = textureLoad(current, coordinate, 0).rgb;

return select(color, vec3f(0.0), color != color);
}

fn toYCoCg(color: vec3f) -> vec3f {
return vec3f(
dot(color, vec3f(0.25, 0.5, 0.25)),
dot(color, vec3f(0.5, 0.0, -0.5)),
dot(color, vec3f(-0.25, 0.5, -0.25)),
);
}

fn fromYCoCg(color: vec3f) -> vec3f {
return vec3f(color.x + color.y - color.z, color.x + color.z, color.x - color.y - color.z);
}

fn compress(color: vec3f) -> vec3f {
return min(color, vec3f(64.0));
}

fn expand(color: vec3f) -> vec3f {
return color;
}

fn catmullRom(uv: vec2f) -> vec3f {
let size = vec2f(textureDimensions(history));
let position = uv * size;
let center = floor(position - 0.5) + 0.5;
let fraction = position - center;
let weight0 = fraction * (-0.5 + fraction * (1.0 - 0.5 * fraction));
let weight1 = 1.0 + fraction * fraction * (-2.5 + 1.5 * fraction);
let weight2 = fraction * (0.5 + fraction * (2.0 - 1.5 * fraction));
let weight3 = fraction * fraction * (-0.5 + 0.5 * fraction);
let weight12 = weight1 + weight2;
let offset12 = weight2 / weight12;
let uv0 = (center - 1.0) / size;
let uv3 = (center + 2.0) / size;
let uv12 = (center + offset12) / size;
var color = textureSampleLevel(history, bilinear, vec2f(uv12.x, uv0.y), 0.0).rgb * weight12.x * weight0.y;

color += textureSampleLevel(history, bilinear, vec2f(uv0.x, uv12.y), 0.0).rgb * weight0.x * weight12.y;
color += textureSampleLevel(history, bilinear, uv12, 0.0).rgb * weight12.x * weight12.y;
color += textureSampleLevel(history, bilinear, vec2f(uv3.x, uv12.y), 0.0).rgb * weight3.x * weight12.y;
color += textureSampleLevel(history, bilinear, vec2f(uv12.x, uv3.y), 0.0).rgb * weight12.x * weight3.y;

let total = weight12.x * weight0.y + weight0.x * weight12.y + weight12.x * weight12.y + weight3.x * weight12.y +
weight12.x * weight3.y;

return max(color / total, vec3f(0.0));
}

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
let size = vec2i(textureDimensions(current));
let pixel = vec2i(in.position.xy);
var minimum = vec3f(1e5);
var maximum = vec3f(-1e5);
var mean = vec3f(0.0);
var meanSquared = vec3f(0.0);
var closest = 2.0;
var closestCoordinate = pixel;

for (var y = -1; y <= 1; y++) {
for (var x = -1; x <= 1; x++) {
let coordinate = clamp(pixel + vec2i(x, y), vec2i(0), size - 1);
let sample = toYCoCg(compress(currentAt(coordinate)));

minimum = min(minimum, sample);
maximum = max(maximum, sample);
mean += sample;
meanSquared += sample * sample;
let sampleDepth = textureLoad(depth, coordinate, 0).r;

if (sampleDepth < closest) {
closest = sampleDepth;
closestCoordinate = coordinate;
}
}
}

mean /= 9.0;

let deviation = sqrt(max(meanSquared / 9.0 - mean * mean, vec3f(0.0)));

minimum = max(minimum, mean - deviation * blend.z);
maximum = min(maximum, mean + deviation * blend.z);

let center = currentAt(pixel);
let previousUv = in.uv - textureLoad(motion, closestCoordinate, 0).xy;
let inside = all(previousUv > vec2f(0.0)) && all(previousUv < vec2f(1.0));
let past = toYCoCg(compress(catmullRom(previousUv)));
let clamped = clamp(past, minimum, maximum);
let weight = select(0.0, blend.x, inside && blend.y > 0.5);
let result = mix(toYCoCg(compress(center)), clamped, weight);

let resolved = expand(fromYCoCg(result));

// LanderStudio: coverage (alpha) resolved like colour, for the Solid backdrop (blend.w); 1 otherwise.
var alpha = 1.0;

if (blend.w > 0.5) {
var alphaLow = 1.0;
var alphaHigh = 0.0;

for (var y = -1; y <= 1; y++) {
for (var x = -1; x <= 1; x++) {
let a = textureLoad(current, clamp(pixel + vec2i(x, y), vec2i(0), size - 1), 0).a;

alphaLow = min(alphaLow, a);
alphaHigh = max(alphaHigh, a);
}
}

let alphaPast = clamp(textureSampleLevel(history, bilinear, previousUv, 0.0).a, alphaLow, alphaHigh);

alpha = mix(textureLoad(current, pixel, 0).a, alphaPast, weight);
}

return vec4f(select(resolved, center, resolved != resolved), alpha);
}
`;

const DOWNSAMPLE_WGSL = POST_WGSL + `fn tap(uv: vec2f, offset: vec2f, texel: vec2f) -> vec3f {
return textureSampleLevel(source, linearSampler, uv + texel * offset, 0.0).rgb;
}

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
let uv = in.uv;
let texel = 1.0 / vec2f(textureDimensions(source));
var color = tap(uv, vec2f(0.0), texel) * 0.125;

color += (tap(uv, vec2f(-2.0, -2.0), texel) + tap(uv, vec2f(2.0, -2.0), texel) + tap(uv, vec2f(-2.0, 2.0), texel) +
tap(uv, vec2f(2.0, 2.0), texel)) * 0.03125;
color += (tap(uv, vec2f(0.0, -2.0), texel) + tap(uv, vec2f(-2.0, 0.0), texel) + tap(uv, vec2f(2.0, 0.0), texel) +
tap(uv, vec2f(0.0, 2.0), texel)) * 0.0625;
color += (tap(uv, vec2f(-1.0, -1.0), texel) + tap(uv, vec2f(1.0, -1.0), texel) + tap(uv, vec2f(-1.0, 1.0), texel) +
tap(uv, vec2f(1.0, 1.0), texel)) * 0.125;

return vec4f(color, 1.0);
}
`;

const PREFILTER_WGSL = POST_WGSL + `fn tap(uv: vec2f, offset: vec2f, texel: vec2f) -> vec3f {
let color = min(textureSampleLevel(source, linearSampler, uv + offset * texel, 0.0).rgb, vec3f(64.0));

return color / (1.0 + luminance(color));
}

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
let texel = 1.0 / vec2f(textureDimensions(source));
var color = tap(in.uv, vec2f(-1.0, -1.0), texel) + tap(in.uv, vec2f(1.0, -1.0), texel) +
tap(in.uv, vec2f(-1.0, 1.0), texel) + tap(in.uv, vec2f(1.0, 1.0), texel);

color *= 0.25;
color /= max(1.0 - luminance(color), 0.0001);

let threshold = post.bloom.y;
let knee = smoothstep(threshold, threshold + 0.8, luminance(color));

return vec4f(color * knee, 1.0);
}
`;

const UPSAMPLE_WGSL = POST_WGSL + `@group(0) @binding(3) var previous: texture_2d<f32>;

fn tap(uv: vec2f, offset: vec2f) -> vec3f {
return textureSampleLevel(source, linearSampler, uv + offset, 0.0).rgb;
}

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
let offset = post.bloom.z / vec2f(textureDimensions(source));
let uv = in.uv;
var color = tap(uv, vec2f(0.0)) * 4.0;

color += (tap(uv, vec2f(-offset.x, 0.0)) + tap(uv, vec2f(offset.x, 0.0))) * 2.0;
color += (tap(uv, vec2f(0.0, -offset.y)) + tap(uv, vec2f(0.0, offset.y))) * 2.0;
color += tap(uv, -offset) + tap(uv, offset);
color += tap(uv, vec2f(-offset.x, offset.y)) + tap(uv, vec2f(offset.x, -offset.y));

return vec4f(textureSampleLevel(previous, linearSampler, uv, 0.0).rgb + color / 16.0, 1.0);
}
`;

const FINAL_WGSL = POST_WGSL + `@group(0) @binding(3) var bloomTexture: texture_2d<f32>;

const AGX_INPUT = mat3x3f(
0.842479062253094, 0.0423282422610123, 0.0423756549057051,
0.0784335999999992, 0.878468636469772, 0.0784336,
0.0792237451477643, 0.0791661274605434, 0.879142973793104,
);

const AGX_OUTPUT = mat3x3f(
1.19687900512017, -0.0528968517574562, -0.0529716355144438,
-0.0980208811401368, 1.15190312990417, -0.0980434501171241,
-0.0990297440797205, -0.0989611768448433, 1.15107367264116,
);

fn agxContrast(value: vec3f) -> vec3f {
let squared = value * value;
let fourth = squared * squared;

return 15.5 * fourth * squared - 40.14 * fourth * value + 31.96 * fourth - 6.868 * squared * value +
0.4298 * squared + 0.1191 * value - 0.00232;
}

fn agx(color: vec3f) -> vec3f {
let minimum = -12.47393;
let maximum = 4.026069;
var value = AGX_INPUT * max(color, vec3f(0.0));

value = clamp(log2(max(value, vec3f(1e-10))), vec3f(minimum), vec3f(maximum));
value = (value - minimum) / (maximum - minimum);
value = agxContrast(value);
value = AGX_OUTPUT * value;

return pow(max(value, vec3f(0.0)), vec3f(2.2));
}

fn toSrgb(color: vec3f) -> vec3f {
return select(color * 12.92, 1.055 * pow(color, vec3f(1.0 / 2.4)) - 0.055, color > vec3f(0.0031308));
}

fn hash(point: vec2f) -> f32 {
var value = fract(vec3f(point.xyx) * 0.1031);

value += dot(value, value.yzx + 33.33);

return fract((value.x + value.y) * value.z);
}

fn scene(uv: vec2f) -> vec3f {
return textureSampleLevel(source, linearSampler, uv, 0.0).rgb;
}

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
let size = post.resolution.xy;
let aspect = size.x / size.y;
let uv = in.uv;
let center = uv - 0.5;
let distance = length(center * vec2f(aspect, 1.0));
let split = center * distance * post.lens.x;
let texel = 1.0 / vec2f(textureDimensions(source));
let middle = scene(uv);
let neighbours = (scene(uv + vec2f(texel.x, 0.0)) + scene(uv - vec2f(texel.x, 0.0)) + scene(uv + vec2f(0.0, texel.y)) +
scene(uv - vec2f(0.0, texel.y))) * 0.25;
let sharpened = max(middle + (middle - neighbours) * post.resolution.w, vec3f(0.0));
// LanderStudio: Solid grades unpremultiplied colour and writes it premultiplied.
let coverage = textureSampleLevel(source, linearSampler, uv, 0.0).a;
var color = (vec3f(scene(uv + split).r, middle.g, scene(uv - split).b) + sharpened - middle) / max(coverage, 1e-3);

color += textureSampleLevel(bloomTexture, linearSampler, uv, 0.0).rgb * post.bloom.x;
color *= post.grade.x;
color *= 1.0 - smoothstep(0.35, 1.2, distance) * post.grade.w;

color = agx(color);

color = mix(vec3f(luminance(color)), color, post.grade.z);
color = saturate(color);
color = toSrgb(color);
color = (color - 0.5) * post.grade.y + 0.5;

let seed = floor(in.uv * size) + fract(post.lens.z) * vec2f(1931.0, 2713.0);
let grain = hash(seed) + hash(seed + 71.3) - 1.0;

color += grain * post.lens.y + (hash(seed + 13.1) - 0.5) / 255.0;

return vec4f(saturate(color) * coverage, coverage);
}
`;

const SCHEDULE_WGSL = GRID_WGSL + `const RUNNING_WORD: u32 = 20u + MAXIMUM_BALLOONS * SUM_STRIDE + MAXIMUM_BALLOONS * STATE_STRIDE * 4u;
const AWAKE_WORD: u32 = RUNNING_WORD + MAXIMUM_BALLOONS;
const COUNT_WORD: u32 = AWAKE_WORD + MAXIMUM_BALLOONS;
const GROUPS_PER_BALLOON: u32 = BALLOON_PARTICLES / 64u;

@group(0) @binding(0) var<storage, read_write> words: array<u32>;
@group(0) @binding(1) var<storage, read_write> dispatch: array<u32, 3>;

@compute @workgroup_size(1)
fn schedule() {
let count = words[COUNT_WORD];

for (var slot = 0u; slot < MAXIMUM_BALLOONS; slot++) {
words[RUNNING_WORD + slot] = select(0u, words[AWAKE_WORD + slot], slot < count);
}

dispatch[0] = count * GROUPS_PER_BALLOON;
dispatch[1] = 1u;
dispatch[2] = 1u;
}
`;

const SIMULATION_WGSL = GRID_WGSL + `const NONE: u32 = 0xffffffffu;
const MAXIMUM_SPEED: f32 = 9.0;
const HASH_SIZE: u32 = 524288u;
const PICK_INDEX: u32 = 0x7ffffu;
const PICK_RANGE: f32 = 32.0;
const CELL_SIZE: f32 = 0.04;
const CHAIN_LIMIT: i32 = 20;
const CONTACT_MARGIN: f32 = 0.06;
const VOLUME_SCALE: f32 = 1000000.0;
const POSITION_SCALE: f32 = 1000.0;
const EXTENT_SCALE: f32 = 10000.0;
const UNUSED: f32 = 0.0;
const SEAM: f32 = 2.0;
const TOUCH_RADIUS: f32 = 0.17;
const SEAM_BEND: f32 = 0.3;
const SEAM_FAIRING: f32 = 0.2;
const SEAM_CONTRACTION: f32 = 0.8;
const SEAM_BEND_REACH: f32 = 8.0;
const TOUCH_STRENGTH: f32 = 16.0;
const LINKS = array<vec3i, 20>(
vec3i(1, 0, 0), vec3i(-1, 0, 0), vec3i(0, 1, 0), vec3i(0, -1, 0),
vec3i(1, 1, 1), vec3i(-1, -1, 1), vec3i(1, -1, 1), vec3i(-1, 1, 1),
vec3i(2, 0, 2), vec3i(-2, 0, 2), vec3i(0, 2, 2), vec3i(0, -2, 2),
vec3i(4, 0, 3), vec3i(-4, 0, 3), vec3i(0, 4, 3), vec3i(0, -4, 3),
vec3i(3, 3, 3), vec3i(-3, -3, 3), vec3i(3, -3, 3), vec3i(-3, 3, 3),
);
const KINETIC_SCALE: f32 = 10000.0;
const SHADE_INTERVAL: u32 = 4u;
const WAKE_MARGIN: f32 = 0.05;
const HOME_DAMPING: f32 = 0.5;
const PULL_REACH: f32 = 0.7;

struct Balloon {
home: vec4f,
fill: vec4f,
kind: vec4f,
}

struct Simulation {
step: vec4f,
stiffness: vec4f,
forces: vec4f,
shape: vec4f,
rayOrigin: vec4f,
rayDirection: vec4f,
grab: vec4f,
forward: vec4f,
pump: vec4f,
sleep: vec4f,
balloons: array<Balloon, 9>,
// LanderStudio: x = Hover (1 = the original's TOUCH_STRENGTH), y = 1 when the dent is drawn instead.
response: vec4f,
}

struct Bodies {
hover: atomic<u32>,
nearest: atomic<u32>,
picked: u32,
frame: u32,
grab: vec4f,
grabState: vec4f,
held: vec4f,
touch: vec4f,
sums: array<atomic<i32>, 144>,
state: array<vec4f, 72>,
running: array<u32, 9>,
awake: array<u32, 9>,
awakeCount: u32,
clump: vec4f,
}

@group(0) @binding(0) var<uniform> simulation: Simulation;
@group(0) @binding(1) var<storage, read_write> positions: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> scratch: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> velocities: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> normals: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> details: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> rest: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> spatial: array<atomic<u32>>;
@group(0) @binding(8) var<storage, read_write> bodies: Bodies;

var<workgroup> sharedSums: array<vec4f, 128>;
var<workgroup> sharedKinetic: array<f32, 64>;
var<workgroup> sharedMinimum: array<vec3f, 64>;
var<workgroup> sharedMaximum: array<vec3f, 64>;

fn isActive(index: u32) -> bool {
return index < u32(simulation.step.w) * BALLOON_PARTICLES;
}

fn activeIndex(flat: u32) -> u32 {
return bodies.running[min(flat / BALLOON_PARTICLES, MAXIMUM_BALLOONS - 1u)] * BALLOON_PARTICLES + flat % BALLOON_PARTICLES;
}

fn isAwake(balloon: u32) -> bool {
return simulation.sleep.x < 0.5 || bodies.state[balloon * STATE_STRIDE + 4u].z < simulation.sleep.y;
}

fn isNearBounds(point: vec3f, balloon: u32, margin: f32) -> bool {
let slot = balloon * STATE_STRIDE;

return all(point > bodies.state[slot + 2u].xyz - margin) && all(point < bodies.state[slot + 3u].xyz + margin);
}

fn yawRoll(home: vec4f, roll: f32, local: vec3f) -> vec3f {
let rolled = vec3f(local.x * cos(roll) - local.y * sin(roll), local.x * sin(roll) + local.y * cos(roll), local.z);

return vec3f(rolled.x * cos(home.w) + rolled.z * sin(home.w), rolled.y, -rolled.x * sin(home.w) + rolled.z * cos(home.w));
}

fn sheetNormal(cell: Cell, side: u32) -> vec3f {
let column = i32(cell.column);
let row = i32(cell.row);
let balloon = cell.balloon;
let along = positions[particleIndex(balloon, side, column + 1, row)].xyz -
positions[particleIndex(balloon, side, column - 1, row)].xyz;
let across = positions[particleIndex(balloon, side, column, row + 1)].xyz -
positions[particleIndex(balloon, side, column, row - 1)].xyz;
let area = cross(along, across) * 0.25;

return select(-area, area, side == 0u);
}

fn outwardArea(index: u32) -> vec3f {
let cell = cellOf(index);

if (isSeamCell(i32(cell.column), i32(cell.row))) {
let front = sheetNormal(cell, 0u);
let back = sheetNormal(cell, 1u);
return (front + back) * 0.5;
}

return sheetNormal(cell, cell.side);
}

@compute @workgroup_size(64)
fn pick(@builtin(global_invocation_id) id: vec3u) {
let index = id.x;

if (!isActive(index) || rest[index].w == UNUSED) {
return;
}

let point = positions[index].xyz;
let relative = point - simulation.rayOrigin.xyz;
let along = dot(relative, simulation.rayDirection.xyz);
let distance = length(relative - simulation.rayDirection.xyz * along);

if (along > 0.0 && distance < simulation.rayOrigin.w) {
atomicMin(&bodies.hover, bitcast<u32>(along));
}

if (simulation.grab.x > 0.5 && along > 0.0 && distance < simulation.rayDirection.w) {
let depth = u32(clamp(along / PICK_RANGE, 0.0, 1.0) * 8191.0);

atomicMin(&bodies.nearest, (depth << 19u) | (index & PICK_INDEX));
}
}

@compute @workgroup_size(1)
fn resolve() {
let delta = max(simulation.step.z, 1e-4);
let origin = simulation.rayOrigin.xyz;
let direction = simulation.rayDirection.xyz;
var grabState = bodies.grabState;
var grab = bodies.grab;

if (simulation.grab.x > 0.5) {
let nearest = atomicLoad(&bodies.nearest);

bodies.picked = select(0u, 1u, nearest != NONE);

if (nearest != NONE) {
let index = nearest & PICK_INDEX;

grabState = vec4f(f32(index), dot(positions[index].xyz - origin, simulation.forward.xyz), f32(index / BALLOON_PARTICLES), 1.0);
grab = vec4f(positions[index].xyz, 1.0);
}
}

if (simulation.grab.y < 0.5) {
grab.w = 0.0;
}

if (grab.w > 0.5) {
let along = grabState.y / max(dot(direction, simulation.forward.xyz), 0.1);

grab = vec4f(origin + direction * along, 1.0);
grabState.w = simulation.grab.z;
}

for (var balloon = 0u; balloon < MAXIMUM_BALLOONS; balloon++) {
let slot = balloon * STATE_STRIDE;
var pump = bodies.state[slot + 4u];
let isPumping = grab.w > 0.5 && grabState.w < 1.5 && u32(grabState.z) == balloon;

if (isPumping) {
let stroke = max(sin(pump.y * 7.5), 0.0) * 2.2;

pump.x = min(pump.x + simulation.pump.x * stroke * delta * (1.0 - pump.x / simulation.pump.y * 0.5), simulation.pump.y);
pump.y += delta;
} else {
if (pump.y > 0.35) {
pump.x -= simulation.pump.z;
}

pump.y = 0.0;
pump.x *= exp(-simulation.pump.w * delta * select(1.0, 0.25, pump.x > 0.0));
}

if (simulation.balloons[balloon].fill.w <= 0.0) {
pump = vec4f(0.0, 0.0, pump.zw);
}

bodies.state[slot + 4u] = pump;
}

if (grab.w > 0.5) {
bodies.held = vec4f(positions[u32(grabState.x)].xyz, 1.0);
}

let hoverBits = atomicLoad(&bodies.hover);
let hasTouch = hoverBits != NONE && grab.w < 0.5;
var touch = bodies.touch;
let touchTarget = select(0.0, 1.0, hasTouch);

if (hasTouch) {
let point = origin + direction * bitcast<f32>(hoverBits);

touch = vec4f(select(mix(touch.xyz, point, 1.0 - exp(-14.0 * delta)), point, touch.w < 0.02), touch.w);
}

touch.w = mix(touch.w, touchTarget, 1.0 - exp(-select(3.0, 8.0, hasTouch) * delta));
bodies.touch = touch;

var isBusy: array<bool, MAXIMUM_BALLOONS>;
var isPushing: array<bool, MAXIMUM_BALLOONS>;

for (var balloon = 0u; balloon < MAXIMUM_BALLOONS; balloon++) {
let slot = balloon * STATE_STRIDE;
let kinetic = bodies.state[slot + 6u].w;
let isGrabbed = grab.w > 0.5 && u32(grabState.z) == balloon;
let isTouched = touch.w > 0.05 && isNearBounds(touch.xyz, balloon, TOUCH_RADIUS) && simulation.response.y < 0.5;
let isGrowing = simulation.balloons[balloon].fill.y < 0.999;

isPushing[balloon] = isGrabbed || kinetic > simulation.sleep.z;
isBusy[balloon] = isPushing[balloon] || isTouched || isGrowing || abs(bodies.state[slot + 4u].x) > 0.01 || kinetic > simulation.sleep.w;
}

for (var balloon = 0u; balloon < MAXIMUM_BALLOONS; balloon++) {
let slot = balloon * STATE_STRIDE;
var isWoken = isBusy[balloon];

for (var other = 0u; other < MAXIMUM_BALLOONS; other++) {
let otherSlot = other * STATE_STRIDE;
let isOverlapping = all(bodies.state[slot + 2u].xyz < bodies.state[otherSlot + 3u].xyz + WAKE_MARGIN) &&
all(bodies.state[otherSlot + 2u].xyz < bodies.state[slot + 3u].xyz + WAKE_MARGIN);

if (other != balloon && isPushing[other] && isOverlapping) {
isWoken = true;
}
}

var pump = bodies.state[slot + 4u];

pump.z = select(pump.z + delta, 0.0, isWoken);
bodies.state[slot + 4u] = pump;

let isShading = isAwake(balloon) || (bodies.frame + balloon) % SHADE_INTERVAL == 0u;

bodies.state[slot + 7u].w = select(0.0, 1.0, isShading);
}

var awakeCount = 0u;

for (var balloon = 0u; balloon < MAXIMUM_BALLOONS; balloon++) {
bodies.running[balloon] = balloon;

if (balloon < u32(simulation.step.w) && isAwake(balloon)) {
bodies.awake[awakeCount] = balloon;
awakeCount += 1u;
}
}

var clumpMinimum = vec3f(1e4);
var clumpMaximum = vec3f(-1e4);

for (var balloon = 0u; balloon < u32(simulation.step.w); balloon++) {
clumpMinimum = min(clumpMinimum, bodies.state[balloon * STATE_STRIDE + 2u].xyz);
clumpMaximum = max(clumpMaximum, bodies.state[balloon * STATE_STRIDE + 3u].xyz);
}

let clumpCenter = (clumpMinimum + clumpMaximum) * 0.5;
var clumpRadius = 0.0;

for (var balloon = 0u; balloon < u32(simulation.step.w); balloon++) {
let minimum = bodies.state[balloon * STATE_STRIDE + 2u].xyz;
let maximum = bodies.state[balloon * STATE_STRIDE + 3u].xyz;
let radii = max((maximum - minimum) * 0.5, vec3f(0.01));

clumpRadius = max(clumpRadius, length((minimum + maximum) * 0.5 - clumpCenter) + (radii.x + radii.y + radii.z) / 3.0);
}

bodies.awakeCount = awakeCount;
bodies.clump = vec4f(clumpCenter, clumpRadius);
bodies.frame += 1u;
bodies.grab = grab;
bodies.grabState = grabState;
atomicStore(&bodies.hover, NONE);
atomicStore(&bodies.nearest, NONE);
}

@compute @workgroup_size(64)
fn measure(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) lane: u32, @builtin(workgroup_id) group: vec3u) {
let index = activeIndex(id.x);
var volume = 0.0;
var sum = vec3f(0.0);
var velocity = vec3f(0.0);
var count = 0.0;
var minimum = vec3f(1e4);
var maximum = vec3f(-1e4);

var kinetic = 0.0;

if (rest[index].w != UNUSED) {
let balloon = index / BALLOON_PARTICLES;
let center = bodies.state[balloon * STATE_STRIDE].xyz;
let point = positions[index].xyz;

if (rest[index].w != SEAM) {
volume = dot(point - center, outwardArea(index)) / 3.0;
}

sum = point;
velocity = velocities[index].xyz;
kinetic = min(dot(velocity, velocity), 4.0);
count = 1.0;
minimum = point;
maximum = point;
}

sharedSums[lane] = vec4f(sum, volume);
sharedSums[64u + lane] = vec4f(velocity, count);
sharedKinetic[lane] = kinetic;
sharedMinimum[lane] = minimum;
sharedMaximum[lane] = maximum;
workgroupBarrier();

for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
if (lane < stride) {
sharedSums[lane] += sharedSums[lane + stride];
sharedSums[64u + lane] += sharedSums[64u + lane + stride];
sharedKinetic[lane] += sharedKinetic[lane + stride];
sharedMinimum[lane] = min(sharedMinimum[lane], sharedMinimum[lane + stride]);
sharedMaximum[lane] = max(sharedMaximum[lane], sharedMaximum[lane + stride]);
}

workgroupBarrier();
}

let first = activeIndex(group.x * 64u);

if (lane == 0u && sharedSums[64u].w > 0.0) {
let base = (first / BALLOON_PARTICLES) * SUM_STRIDE;
let totals = sharedSums[0];
let motion = sharedSums[64];

atomicAdd(&bodies.sums[base], i32(round(totals.w * VOLUME_SCALE)));
atomicAdd(&bodies.sums[base + 1u], i32(round(totals.x * POSITION_SCALE)));
atomicAdd(&bodies.sums[base + 2u], i32(round(totals.y * POSITION_SCALE)));
atomicAdd(&bodies.sums[base + 3u], i32(round(totals.z * POSITION_SCALE)));
atomicAdd(&bodies.sums[base + 4u], i32(round(motion.x * POSITION_SCALE)));
atomicAdd(&bodies.sums[base + 5u], i32(round(motion.y * POSITION_SCALE)));
atomicAdd(&bodies.sums[base + 6u], i32(round(motion.z * POSITION_SCALE)));
atomicAdd(&bodies.sums[base + 7u], i32(motion.w));
atomicAdd(&bodies.sums[base + 14u], i32(round(sharedKinetic[0] * KINETIC_SCALE)));
atomicMin(&bodies.sums[base + 8u], i32(round(sharedMinimum[0].x * EXTENT_SCALE)));
atomicMin(&bodies.sums[base + 9u], i32(round(sharedMinimum[0].y * EXTENT_SCALE)));
atomicMin(&bodies.sums[base + 10u], i32(round(sharedMinimum[0].z * EXTENT_SCALE)));
atomicMax(&bodies.sums[base + 11u], i32(round(sharedMaximum[0].x * EXTENT_SCALE)));
atomicMax(&bodies.sums[base + 12u], i32(round(sharedMaximum[0].y * EXTENT_SCALE)));
atomicMax(&bodies.sums[base + 13u], i32(round(sharedMaximum[0].z * EXTENT_SCALE)));
}
}

@compute @workgroup_size(16)
fn settle(@builtin(local_invocation_index) balloon: u32) {
if (balloon >= MAXIMUM_BALLOONS) {
return;
}

let base = balloon * SUM_STRIDE;
let slot = balloon * STATE_STRIDE;
let count = f32(atomicLoad(&bodies.sums[base + 7u]));
let parameters = simulation.balloons[balloon];

if (count > 0.5) {
let volume = f32(atomicLoad(&bodies.sums[base])) / VOLUME_SCALE;
let center = vec3f(
f32(atomicLoad(&bodies.sums[base + 1u])),
f32(atomicLoad(&bodies.sums[base + 2u])),
f32(atomicLoad(&bodies.sums[base + 3u])),
) / (POSITION_SCALE * count);
let velocity = vec3f(
f32(atomicLoad(&bodies.sums[base + 4u])),
f32(atomicLoad(&bodies.sums[base + 5u])),
f32(atomicLoad(&bodies.sums[base + 6u])),
) / (POSITION_SCALE * count);
let minimum = vec3f(
f32(atomicLoad(&bodies.sums[base + 8u])),
f32(atomicLoad(&bodies.sums[base + 9u])),
f32(atomicLoad(&bodies.sums[base + 10u])),
) / EXTENT_SCALE;
let maximum = vec3f(
f32(atomicLoad(&bodies.sums[base + 11u])),
f32(atomicLoad(&bodies.sums[base + 12u])),
f32(atomicLoad(&bodies.sums[base + 13u])),
) / EXTENT_SCALE;
let pump = bodies.state[slot + 4u].x;
let goalVolume = max(parameters.fill.x * (1.0 + pump), 1e-5);
let ratio = goalVolume / max(volume, goalVolume * 0.2);
let pressure = clamp(ratio - 1.0, -0.6, 3.0);

bodies.state[slot] = vec4f(center, volume);
bodies.state[slot + 1u] = vec4f(velocity, pressure);
bodies.state[slot + 2u] = vec4f(minimum, goalVolume);
bodies.state[slot + 3u] = vec4f(maximum, parameters.fill.y);

let middle = i32(GRID / 2u);
let last = i32(GRID) - 1;
let left = positions[particleIndex(balloon, 0u, 0, middle)].xyz;
let right = positions[particleIndex(balloon, 0u, last, middle)].xyz;
let bottom = positions[particleIndex(balloon, 0u, middle, 0)].xyz;
let top = positions[particleIndex(balloon, 0u, middle, last)].xyz;
let axisX = normalize(right - left + vec3f(1e-6, 0.0, 0.0));
let rawY = top - bottom;
let axisY = normalize(rawY - axisX * dot(rawY, axisX) + vec3f(0.0, 1e-6, 0.0));

let kinetic = f32(atomicLoad(&bodies.sums[base + 14u])) / (KINETIC_SCALE * count);

bodies.state[slot + 5u] = vec4f(axisX, 0.0);
bodies.state[slot + 6u] = vec4f(axisY, kinetic);
bodies.state[slot + 7u] = vec4f(cross(axisX, axisY), bodies.state[slot + 7u].w);
}

for (var entry = 0u; entry < 8u; entry++) {
atomicStore(&bodies.sums[base + entry], 0);
}

atomicStore(&bodies.sums[base + 14u], 0);

for (var entry = 8u; entry < 11u; entry++) {
atomicStore(&bodies.sums[base + entry], 2147483647);
}

for (var entry = 11u; entry < 14u; entry++) {
atomicStore(&bodies.sums[base + entry], -2147483647);
}
}

@compute @workgroup_size(64)
fn integrate(@builtin(global_invocation_id) id: vec3u) {
let index = activeIndex(id.x);

if (!isActive(index)) {
return;
}

let particle = positions[index];
let kind = rest[index].w;
var velocity = velocities[index].xyz;

velocities[index] = vec4f(particle.xyz, 0.0);

if (kind == UNUSED) {
return;
}

let delta = simulation.step.x;
let balloon = index / BALLOON_PARTICLES;
let slot = balloon * STATE_STRIDE;
let parameters = simulation.balloons[balloon];
let center = bodies.state[slot].xyz;
let centerVelocity = bodies.state[slot + 1u].xyz;
let pressure = bodies.state[slot + 1u].w;
let forces = simulation.forces;
let shape = simulation.shape;
let areaVector = sheetNormal(cellOf(index), cellOf(index).side);
let scale = parameters.fill.y;
let isFloating = parameters.kind.x > 0.5;
var acceleration = vec3f(0.0, -forces.x * smoothstep(0.3, 0.9, scale), 0.0);

if (kind != SEAM) {
let facing = yawRoll(parameters.home, parameters.fill.z, vec3f(0.0, 0.0, select(-1.0, 1.0, cellOf(index).side == 0u)));
let growth = 1.0 - smoothstep(0.5, 0.95, scale);

acceleration += areaVector * (pressure * forces.z / max(parameters.fill.w * scale * scale, 1e-7));
acceleration += facing * growth * forces.z * 0.5;
}

let grounded = center.y - bodies.state[slot + 2u].y + 0.03;
let standing = mix(parameters.home.y * scale, grounded, smoothstep(0.75, 1.0, scale));
let homeHeight = select(standing, parameters.home.y, isFloating);
let home = vec3f(parameters.home.x, homeHeight, parameters.home.z);

let toHome = home - center;
let pull = toHome * min(1.0, PULL_REACH / max(length(toHome), 1e-5));

acceleration += pull * shape.z - centerVelocity * sqrt(shape.z) * HOME_DAMPING;

if (scale > 0.95) {
let axisX = bodies.state[slot + 5u].xyz;
let axisY = bodies.state[slot + 6u].xyz;
let axisZ = bodies.state[slot + 7u].xyz;
let offset = particle.xyz - center;
let local = vec3f(dot(axisX, offset), dot(axisY, offset), dot(axisZ, offset));
let aligned = center + yawRoll(parameters.home, parameters.fill.z, local);

acceleration += (aligned - particle.xyz) * shape.y;
}

let touch = bodies.touch;

if (touch.w > 0.01 && kind != SEAM) {
let fromTouch = particle.xyz - touch.xyz;
let falloff = exp(-dot(fromTouch, fromTouch) / (TOUCH_RADIUS * TOUCH_RADIUS));

acceleration += simulation.rayDirection.xyz * falloff * touch.w * TOUCH_STRENGTH * simulation.response.x;
}

let grab = bodies.grab;

if (grab.w > 0.5 && bodies.grabState.w > 1.5 && u32(bodies.grabState.z) == balloon) {
let held = bodies.held.xyz;
let reach = simulation.grab.w;
let fromHeld = particle.xyz - held;
let weight = exp(-dot(fromHeld, fromHeld) / (reach * reach));
let pull = grab.xyz - held;

acceleration += (pull * shape.w - velocity * sqrt(shape.w) * 0.8) * weight;
}

velocity = (velocity + acceleration * delta) * exp(-forces.y * delta);

let speed = length(velocity);

if (speed > MAXIMUM_SPEED) {
velocity *= MAXIMUM_SPEED / speed;
}

positions[index] = vec4f(particle.xyz + velocity * delta, particle.w);
}

fn readParticle(index: u32, isForward: bool) -> vec4f {
if (isForward) {
return positions[index];
}

return scratch[index];
}

fn writeParticle(index: u32, isForward: bool, value: vec4f) {
if (isForward) {
scratch[index] = value;
} else {
positions[index] = value;
}
}

// LanderStudio: solve(), solveForward() and solveBackward() are solveTile() below.

fn spatialCell(point: vec3f) -> vec3i {
return vec3i(floor(point / CELL_SIZE));
}

fn hashCell(cell: vec3i) -> u32 {
let mixed = (cell.x * 73856093) ^ (cell.y * 19349663) ^ (cell.z * 83492791);

return u32(mixed) % HASH_SIZE;
}

fn isNearOther(point: vec3f, balloon: u32) -> bool {
for (var other = 0u; other < u32(simulation.step.w); other++) {
if (other == balloon || simulation.balloons[other].fill.y < 0.98) {
continue;
}

let slot = other * STATE_STRIDE;

if (all(point > bodies.state[slot + 2u].xyz - CONTACT_MARGIN) && all(point < bodies.state[slot + 3u].xyz + CONTACT_MARGIN)) {
return true;
}
}

return false;
}

@compute @workgroup_size(64)
fn clearSpatial(@builtin(global_invocation_id) id: vec3u) {
if (id.x < HASH_SIZE) {
atomicStore(&spatial[id.x], NONE);
}
}

@compute @workgroup_size(64)
fn fillSpatial(@builtin(global_invocation_id) id: vec3u) {
let index = id.x;

if (!isActive(index) || rest[index].w == UNUSED) {
return;
}

let balloon = index / BALLOON_PARTICLES;
let point = positions[index].xyz;

if (simulation.balloons[balloon].fill.y < 0.98 || !isNearOther(point, balloon)) {
return;
}

let slot = hashCell(spatialCell(point));
let head = atomicExchange(&spatial[slot], index);

atomicStore(&spatial[HASH_SIZE + index], head);
}

@compute @workgroup_size(64)
fn collide(@builtin(global_invocation_id) id: vec3u) {
let index = activeIndex(id.x);

if (!isActive(index) || rest[index].w == UNUSED) {
return;
}

let particle = positions[index];

if (simulation.balloons[index / BALLOON_PARTICLES].fill.y < 0.98 || !isNearOther(particle.xyz, index / BALLOON_PARTICLES)) {
return;
}

let cell = cellOf(index);
let coordinate = vec2i(i32(cell.column), i32(cell.row));
let thickness = simulation.forward.w;
let home = spatialCell(particle.xyz);
let toward = select(vec3i(-1), vec3i(1), fract(particle.xyz / CELL_SIZE) >= vec3f(0.5));
var correction = vec3f(0.0);
var contacts = 0.0;

for (var offset = 0; offset < 8; offset++) {
let neighbourCell = home + vec3i(offset & 1, (offset >> 1) & 1, (offset >> 2) & 1) * toward;
var other = atomicLoad(&spatial[hashCell(neighbourCell)]);
var steps = 0;

while (other != NONE && steps < CHAIN_LIMIT) {
steps++;

let next = atomicLoad(&spatial[HASH_SIZE + other]);
let otherCell = cellOf(other);
let gridDistance = abs(vec2i(i32(otherCell.column), i32(otherCell.row)) - coordinate);
let isGrowing = min(simulation.balloons[cell.balloon].fill.y, simulation.balloons[otherCell.balloon].fill.y) < 0.98;
let isNear = otherCell.balloon == cell.balloon || isGrowing || gridDistance.x < 0;

if (other != index && !isNear) {
let difference = particle.xyz - positions[other].xyz;
let distance = length(difference);

if (distance < thickness && distance > 1e-6) {
correction += difference / distance * (thickness - distance) * 0.5;
contacts += 1.0;
}
}

other = next;
}
}

if (contacts > 0.0) {
positions[index] = vec4f(particle.xyz + correction / sqrt(contacts), particle.w);
}
}

@compute @workgroup_size(64)
fn finalize(@builtin(global_invocation_id) id: vec3u) {
let index = activeIndex(id.x);

if (!isActive(index)) {
return;
}

let delta = simulation.step.x;
let particle = positions[index];
let start = velocities[index].xyz;
var position = particle.xyz;

if (rest[index].w == UNUSED) {
velocities[index] = vec4f(0.0);

return;
}

let floor = simulation.forward.w * 0.5;

if (position.y < floor) {
position.y = floor;

let slide = position.xz - start.xz;

position = vec3f(start.x + slide.x * (1.0 - simulation.forces.w), floor, start.z + slide.y * (1.0 - simulation.forces.w));
}

var velocity = (position - start) / delta;
let speed = length(velocity);

if (speed > MAXIMUM_SPEED) {
velocity *= MAXIMUM_SPEED / speed;
}

velocities[index] = vec4f(velocity, 0.0);
positions[index] = vec4f(position, particle.w);
}

fn pointAt(balloon: u32, side: u32, column: i32, row: i32) -> vec3f {
return positions[particleIndex(balloon, side, column, row)].xyz;
}

fn restAt(balloon: u32, side: u32, column: i32, row: i32) -> vec2f {
return rest[particleIndex(balloon, side, column, row)].xy;
}

fn chord(balloon: u32, side: u32, column: i32, row: i32, offset: vec2i, scale: f32) -> f32 {
let ahead = pointAt(balloon, side, column + offset.x, row + offset.y);
let behind = pointAt(balloon, side, column - offset.x, row - offset.y);
let restAhead = restAt(balloon, side, column + offset.x, row + offset.y);
let restBehind = restAt(balloon, side, column - offset.x, row - offset.y);

return length(ahead - behind) / max(length(restAhead - restBehind) * scale, 1e-5);
}

fn smoothNormal(balloon: u32, side: u32, column: i32, row: i32) -> vec3f {
let last = i32(GRID) - 1;
let edge = f32(min(min(column, row), min(last - column, last - row)));
// LanderStudio: reach and spread in the original's cells.
let spread = 40.0 + 140.0 * exp(-edge * CELL / 16.0);
var along = vec3f(0.0);
var across = vec3f(0.0);

for (var reach = 1; reach <= i32(round(14.0 / CELL)); reach++) {
let weight = exp(-f32(reach * reach) * CELL * CELL / spread) / f32(reach);

along += (pointAt(balloon, side, column + reach, row) - pointAt(balloon, side, column - reach, row)) * weight;
across += (pointAt(balloon, side, column, row + reach) - pointAt(balloon, side, column, row - reach)) * weight;
}

let normal = normalize(cross(along, across) + vec3f(0.0, 0.0, 1e-9));

return select(-normal, normal, side == 0u);
}

@compute @workgroup_size(64)
fn shade(@builtin(global_invocation_id) id: vec3u) {
let index = id.x;

if (!isActive(index) || bodies.state[(index / BALLOON_PARTICLES) * STATE_STRIDE + 7u].w < 0.5) {
return;
}

let kind = rest[index].w;

if (kind == UNUSED) {
return;
}

let cell = cellOf(index);
let balloon = cell.balloon;
let column = i32(cell.column);
let row = i32(cell.row);
let scale = max(simulation.balloons[balloon].fill.y, 1e-3);
let center = positions[index].xyz;
var normal = smoothNormal(balloon, cell.side, column, row);

if (kind == SEAM) {
let middle = i32(GRID / 2u);
let inward = vec2i(sign(middle - column), sign(middle - row));
let interior = (pointAt(balloon, 0u, column + inward.x, row + inward.y) +
pointAt(balloon, 1u, column + inward.x, row + inward.y)) * 0.5;
let outward = normalize(center - interior + vec3f(0.0, 1e-7, 0.0));
let front = smoothNormal(balloon, 0u, clamp(column, 1, i32(GRID) - 2), clamp(row, 1, i32(GRID) - 2));
let back = smoothNormal(balloon, 1u, clamp(column, 1, i32(GRID) - 2), clamp(row, 1, i32(GRID) - 2));

normal = normalize(outward * 1.5 + front + back);
}

var cavity = 0.0;

for (var ring = 1; ring <= 3; ring++) {
let reach = i32(round(f32(ring * 4 + 2) / CELL));
let average = (pointAt(balloon, cell.side, column + reach, row) + pointAt(balloon, cell.side, column - reach, row) +
pointAt(balloon, cell.side, column, row + reach) + pointAt(balloon, cell.side, column, row - reach)) * 0.25;
let spacing = length(restAt(balloon, cell.side, column + reach, row) - restAt(balloon, cell.side, column - reach, row)) * 0.5 * scale;

cavity += dot(average - center, normal) / max(spacing, 1e-4);
}

let along = chord(balloon, cell.side, column, row, vec2i(i32(round(4.0 / CELL)), 0), scale);
let across = chord(balloon, cell.side, column, row, vec2i(0, i32(round(4.0 / CELL))), scale);
let alongFine = chord(balloon, cell.side, column, row, vec2i(1, 0), scale);
let acrossFine = chord(balloon, cell.side, column, row, vec2i(0, 1), scale);

normals[index] = vec4f(normal, cavity / 3.0);
details[index] = vec4f(1.0 - min(along, 1.0), 1.0 - min(across, 1.0), max(alongFine, acrossFine), 0.0);
}

// LanderStudio: solve() on 8×8 workgroup tiles with a 4-cell halo; same links and arithmetic.
const TILE: u32 = 8u;
const HALO: i32 = 4;
const SPAN: i32 = 16;

var<workgroup> tilePoints: array<vec4f, 256>;
var<workgroup> tileRest: array<vec2f, 256>;

fn solveTile(group: u32, lane: u32, isForward: bool) {
let perBalloon = BALLOON_PARTICLES / 64u;
let balloon = bodies.running[min(group / perBalloon, MAXIMUM_BALLOONS - 1u)];
let local = group % perBalloon;
let tilesPerRow = GRID / TILE;
let tilesPerSide = tilesPerRow * tilesPerRow;
let tileSide = local / tilesPerSide;
let tile = local % tilesPerSide;
let origin = vec2i(i32((tile % tilesPerRow) * TILE), i32((tile / tilesPerRow) * TILE));

for (var k = 0u; k < 4u; k++) {
let slot = i32(lane + k * 64u);
let cell = origin - vec2i(HALO) + vec2i(slot % SPAN, slot / SPAN);
let source = particleIndex(balloon, tileSide, cell.x, cell.y);

tilePoints[slot] = readParticle(source, isForward);
tileRest[slot] = rest[source].xy;
}

workgroupBarrier();

let column = origin.x + i32(lane % TILE);
let row = origin.y + i32(lane / TILE);
let index = balloon * BALLOON_PARTICLES + tileSide * SIDE_PARTICLES + u32(row) * GRID + u32(column);

if (!isActive(index)) {
return;
}

let kind = rest[index].w;

if (kind == UNUSED) {
writeParticle(index, isForward, readParticle(index, isForward));

return;
}

let here = (row - origin.y + HALO) * SPAN + (column - origin.x + HALO);
let particle = tilePoints[here];

if (particle.w == 0.0) {
writeParticle(index, isForward, particle);

return;
}

let scale = simulation.balloons[balloon].fill.y;
let stiffness = simulation.stiffness;
let tether = simulation.shape.x;
let restPoint = tileRest[here];
let last = i32(GRID) - 1;
let seamDistance = f32(min(min(column, row), min(last - column, last - row)));
let seamBend = stiffness.z + SEAM_BEND * exp(-seamDistance * CELL / SEAM_BEND_REACH);
var correction = vec3f(0.0);
var weight = 0.0;

` + solverLinks() + `var moved = particle.xyz + correction * stiffness.w / max(weight, 1e-6);

if (kind == SEAM && scale > 0.5) {
let ring = ringIndexOf(vec2i(column, row));
let slot = balloon * STATE_STRIDE;
let axisX = bodies.state[slot + 5u].xyz;
let axisY = bodies.state[slot + 6u].xyz;
var fairing = vec3f(0.0);

for (var reach = 1; reach <= 2; reach++) {
let beforeIndex = particleIndex(balloon, 0u, ringCell(ring - reach).x, ringCell(ring - reach).y);
let afterIndex = particleIndex(balloon, 0u, ringCell(ring + reach).x, ringCell(ring + reach).y);
let laplacian = (readParticle(beforeIndex, isForward).xyz + readParticle(afterIndex, isForward).xyz) * 0.5 - particle.xyz;
let restLaplacian = ((rest[beforeIndex].xy + rest[afterIndex].xy) * 0.5 - restPoint) * scale * SEAM_CONTRACTION;
let expected = axisX * restLaplacian.x + axisY * restLaplacian.y;

fairing += (laplacian - expected) / f32(reach);
}

moved += fairing * SEAM_FAIRING;
}

writeParticle(index, isForward, vec4f(moved, particle.w));
}

@compute @workgroup_size(64)
fn solveForwardTiled(@builtin(local_invocation_index) lane: u32, @builtin(workgroup_id) group: vec3u) {
solveTile(group.x, lane, true);
}

@compute @workgroup_size(64)
fn solveBackwardTiled(@builtin(local_invocation_index) lane: u32, @builtin(workgroup_id) group: vec3u) {
solveTile(group.x, lane, false);
}
`;

const SURFACE_WGSL = GRID_WGSL + `const STATE_START: u32 = 5u + MAXIMUM_BALLOONS * SUM_STRIDE / 4u;

struct Surface {
step: vec4f,
}

@group(0) @binding(0) var<uniform> parameters: Surface;
@group(0) @binding(1) var<storage, read> positions: array<vec4f>;
@group(0) @binding(2) var<storage, read> normals: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> surface: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> surfaceNormals: array<vec4f>;
@group(0) @binding(5) var<storage, read> state: array<vec4f>;

@compute @workgroup_size(64)
fn smoothSurface(@builtin(global_invocation_id) id: vec3u) {
let index = id.x;

if (index >= u32(parameters.step.w) * BALLOON_PARTICLES) {
return;
}

let cell = cellOf(index);

if (state[STATE_START + cell.balloon * STATE_STRIDE + 7u].w < 0.5) {
return;
}

let column = i32(cell.column);
let row = i32(cell.row);

if (cell.side == 1u && isSeamCell(column, row)) {
return;
}

let balloon = cell.balloon;
let side = cell.side;
let edge = f32(min(min(column, row), min(i32(GRID) - 1 - column, i32(GRID) - 1 - row)));
let isSeamVertex = edge < 0.5;
let isSideSeam = column == 0 || column == i32(GRID) - 1;
// LanderStudio: reaches in the original's cells (identity at 128).
let smoothing = select(exp(-(edge - 1.0) * CELL / 14.0) * 0.9, 0.9, isSeamVertex);
var average = vec3f(0.0);
var total = 0.0;

for (var reach = 1; reach <= i32(round(6.0 / CELL)); reach++) {
for (var direction = 0; direction < 4; direction++) {
let isAlongSeam = (direction >= 2) == isSideSeam;
let weight = select(1.0, select(0.0, 1.0, isAlongSeam), isSeamVertex) / f32(reach);
let step = select(select(vec2i(0, reach), vec2i(0, -reach), direction == 3), select(vec2i(reach, 0), vec2i(-reach, 0), direction == 1), direction < 2);

average += positions[particleIndex(balloon, side, column + step.x, row + step.y)].xyz * weight;
total += weight;
}
}

var smoothNormal = normals[index].xyz;

for (var reach = 1; reach <= i32(round(12.0 / CELL)); reach += 1) {
let weight = exp(-f32(reach * reach) * CELL * CELL / 60.0);

smoothNormal += (normals[particleIndex(balloon, side, column + reach, row)].xyz + normals[particleIndex(balloon, side, column - reach, row)].xyz +
normals[particleIndex(balloon, side, column, row + reach)].xyz + normals[particleIndex(balloon, side, column, row - reach)].xyz) * weight;
}

let normalBlend = mix(0.6, 1.0, exp(-edge * CELL / 24.0));

surface[index] = vec4f(mix(positions[index].xyz, average / max(total, 1e-4), smoothing), 1.0);
surfaceNormals[index] = vec4f(normalize(mix(normals[index].xyz, normalize(smoothNormal), normalBlend)), normals[index].w);
}
`;

// LanderStudio: the grid per device (pickDetail); CELL = original cells per one of ours.
function withGrid(code: string, grid: number) {
    const lines: [string, string][] = [
        ["const GRID: u32 = 128u;", `const GRID: u32 = ${grid}u;\n// LanderStudio: one of our cells, in the original's 128-grid cells.\nconst CELL: f32 = ${(127 / (grid - 1)).toFixed(8)};`],
        ["const SIDE_PARTICLES: u32 = 16384u;", `const SIDE_PARTICLES: u32 = ${grid * grid}u;`],
        ["const BALLOON_PARTICLES: u32 = 32768u;", `const BALLOON_PARTICLES: u32 = ${2 * grid * grid}u;`],
        ["const PARTICLES: u32 = 294912u;", `const PARTICLES: u32 = ${MAXIMUM_BALLOONS * 2 * grid * grid}u;`],
        ["const RING_POINTS: i32 = 508;", `const RING_POINTS: i32 = ${4 * (grid - 1)};`],
    ];
    let out = code;
    for (const [from, to] of lines) {
        if (!out.includes(from)) continue;
        out = out.replace(from, to);
    }
    const n = MAXIMUM_BALLOONS;
    const sizes: Record<string, number> = { 9: n, 12: n + 3, 72: 8 * n, 144: 16 * n };
    return out.replace(/, (9|12|72|144)>/g, (_, k: string) => `, ${sizes[k]}>`).replace("BALLOONS: u32 = 9u", `BALLOONS: u32 = ${n}u`).replace(/drift\[11\]/g, `drift[${n + 2}]`);
}

// ---- index.js: buffer layout of struct Bodies and struct Simulation

// Written for MAXIMUM_BALLOONS; at 9 these are the original's numbers.
const RESPONSE_AT = 40 + 12 * MAXIMUM_BALLOONS; // our `response` row after balloons
const SIMULATION_FLOATS = RESPONSE_AT + 4; // index.js L
const SUMS_OFFSET = 80; // index.js R
const STATE_BYTES = 128 * MAXIMUM_BALLOONS;
const STATE_OFFSET = SUMS_OFFSET + 64 * MAXIMUM_BALLOONS; // index.js z
const RUNNING_OFFSET = STATE_OFFSET + STATE_BYTES; // index.js Pe
const AWAKE_COUNT_OFFSET = RUNNING_OFFSET + 8 * MAXIMUM_BALLOONS;
const BODIES_BYTES = Math.ceil((AWAKE_COUNT_OFFSET + 4) / 16) * 16 + 16; // index.js B
const CLUMP_OFFSET = BODIES_BYTES - 16;
const PROXY_BYTES = STATE_BYTES + 32; // struct Proxies: state, clump, touch
const TOUCH_OFFSET = 64; // bodies.touch
const GROUP = 64; // index.js V
const HASH_SIZE = 524288; // index.js H
const NONE = 0xffffffff; // index.js U
const DRIFT_AT = 100 + 4 * MAXIMUM_BALLOONS; // index.js K, then drift: clump now/before, a breath per balloon, the ray
const FRAME_FLOATS = DRIFT_AT + 4 * (MAXIMUM_BALLOONS + 3);
// Light detail's drawn hover dent depth at Hover 5 (m), as the original's cloth settles to.
const DENT_DEPTH = 0.045;
// LanderStudio: Auto quality steps: 1 lighter foil, 2 a pixel budget, 3 no bloom, 4 a smaller budget.
const QUALITY_STEPS = 4;
const STEP_PIXELS = [1.2e6, 0.8e6];
const LIGHTER_FOIL: [string, string][] = [
    ["let lights = softboxes(origin, mirrored, softness) * 0.5 + softboxes(origin, normalize(mirrored + spread), softness) * 0.25 + softboxes(origin, normalize(mirrored - spread), softness) * 0.25;", "let lights = softboxes(origin, mirrored, softness);"],
    ["let hit = proxyHit(origin, direction, balloon);", "let hit = vec2f(-1.0, 0.0);"],
    ["color = studioColor(point, cycNormal(point), 99u, false);", "color = mix(frame.room.rgb, frame.roomLight.rgb, smoothstep(0.0, 4.5, point.y) * 0.55) * (frame.shading.x + frame.light.w);"],
];
// Matched with any whitespace, since the stored shaders are compacted.
const lighterFoil = (code: string) => LIGHTER_FOIL.reduce((out, [from, to]) => out.replace(new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*")), to), code);

// A cap for very large frames (a 4K screen at 2x).
const PIXEL_CAP = 4.2e6;
const MOTION_FORMAT = "rg16float"; // index.js q
const COLOR_FORMAT = "rgba16float"; // index.js M
const NEAR = 0.1; // index.js Be
const FAR = 80;
const JITTER_PERIOD = 16; // index.js Re
const MAX_STEP = 1 / 30; // index.js ze
const STEP = 1 / 60; // index.js G
// index.js prewarms 540 steps (or a bake); here unseen on a double-speed clock, then at the live rate.
const SETTLE_FAST = 180;
const SETTLE_MORE = 360;
const SPREAD_PORTRAIT = 0.72; // index.js Y
const CLICK_TIME = 0.4; // index.js He
const BLOOM_LEVELS = 6; // index.js le
// Camera sway: 3% a frame at 60 Hz in index.js updateCamera, as a rate.
const SWAY_RATE = -Math.log(1 - 0.03) * 60;
// The safe area for containment: the clump's reach at the reference frame.
const CONTAIN_LIMIT = 0.97;

// index.js We: 0 at 16:9 and wider, 1 at about 0.55 and narrower.
const portraitOf = (aspect: number) => Math.min(Math.max((1.5 - aspect) / 0.95, 0), 1);

// index.js qe: the Halton sequence for the jitter.
function halton(index: number, base: number) {
    let f = 1;
    let r = 0;
    let i = index;
    while (i > 0) {
        f /= base;
        r += (i % base) * f;
        i = Math.floor(i / base);
    }
    return r;
}

function linearColor(hex: string): number[] {
    let h = hex.trim();
    if (h.startsWith("#")) h = h.slice(1);
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = Number.parseInt(h.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
}

// A CSS colour as sRGB 0–255 and alpha, read once per change through a canvas.
function parseColor(css: string): { rgb: number[]; alpha: number } | null {
    if (typeof document === "undefined") return null;
    const probe = document.createElement("canvas").getContext("2d");
    if (!probe) return null;
    probe.fillStyle = "#000000";
    probe.fillStyle = css;
    const value = String(probe.fillStyle);
    if (value.startsWith("#")) {
        const n = Number.parseInt(value.slice(1), 16);
        return { alpha: 1, rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255] };
    }
    const m = value.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const parts = m[1].split(",").map((s) => Number.parseFloat(s));
    return { alpha: parts[3] ?? 1, rgb: parts.slice(0, 3) };
}
const toHex = (rgb: number[]) => "#" + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

// A palette with its room painted by Background; roomLight and bounce follow as in the palettes.
function paletteWith(name: PaletteName, background: string | undefined): Palette {
    const palette = PALETTES[name] ?? PALETTES.candy;
    const parsed = background ? parseColor(background) : null;
    if (!parsed || parsed.alpha < 0.5) return palette;
    const [r, g, b] = parsed.rgb;
    const lift = (k: number) => toHex([r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k]);
    return { ...palette, bounce: lift(0.12), room: toHex(parsed.rgb), roomLight: lift(0.5) };
}

interface Colors {
    bounce: number[];
    exposure: number;
    foils: number[][];
    light: number[];
    room: number[];
}

// index.js Ue
const colorsOf = (p: Palette): Colors => ({ bounce: linearColor(p.bounce), exposure: p.exposure, foils: p.foils.map(linearColor), light: linearColor(p.roomLight), room: linearColor(p.room) });

// ---- matrices (index.js b, x, S, C), column-major like WGSL

function perspective(fov: number, aspect: number, near: number, far: number, out: Float32Array) {
    const f = 1 / Math.tan(fov / 2);
    const range = 1 / (near - far);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = far * range;
    out[11] = -1;
    out[14] = far * near * range;
}

function lookAt(eye: number[], target: number[], up: number[], out: Float32Array) {
    const z = normalize3([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
    const x = normalize3(cross3(up, z));
    const y = cross3(z, x);
    out[0] = x[0];
    out[1] = y[0];
    out[2] = z[0];
    out[3] = 0;
    out[4] = x[1];
    out[5] = y[1];
    out[6] = z[1];
    out[7] = 0;
    out[8] = x[2];
    out[9] = y[2];
    out[10] = z[2];
    out[11] = 0;
    out[12] = -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]);
    out[13] = -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]);
    out[14] = -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]);
    out[15] = 1;
}

function multiply(a: Float32Array, b: Float32Array, out: Float32Array) {
    for (let column = 0; column < 4; column++)
        for (let row = 0; row < 4; row++) {
            let sum = 0;
            for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[column * 4 + k];
            out[column * 4 + row] = sum;
        }
}

function invert(m: Float32Array, out: Float32Array) {
    const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;
    const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    const d = det === 0 ? 0 : 1 / det;
    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d;
    out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d;
    out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d;
    out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d;
    out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d;
    out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d;
    out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d;
    out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d;
    out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d;
    out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d;
    out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
}

function cross3(a: number[], b: number[]) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function normalize3(a: number[]) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
}

// ---- the cloth: index.js Ie

interface ClothPipelines {
    clearSpatial: GpuPipeline;
    collide: GpuPipeline;
    fillSpatial: GpuPipeline;
    finalize: GpuPipeline;
    integrate: GpuPipeline;
    measure: GpuPipeline;
    pick: GpuPipeline;
    resolve: GpuPipeline;
    schedule: GpuPipeline;
    settle: GpuPipeline;
    shade: GpuPipeline;
    smoothSurface: GpuPipeline;
    solveBackward: GpuPipeline;
    solveForward: GpuPipeline;
}

interface FrameInput {
    delta: number;
    forward: number[];
    gather: number;
    grab: { isDown: boolean; isRequested: boolean; mode: number };
    isHovering: boolean;
    rayDirection: number[];
    rayOrigin: number[];
    spread: number;
    time: number;
}

class Cloth {
    bindGroup: GpuBindGroup;
    buffers: Record<string, GpuBuffer>;
    count = 0;
    data = new Float32Array(SIMULATION_FLOATS);
    device: GpuDevice;
    grid: number;
    pipelines: ClothPipelines;
    scheduleGroup: GpuBindGroup;
    sheets: Sheet[] = [];
    substeps = 1;
    surfaceGroup: GpuBindGroup;
    uniform: GpuBuffer;
    scene: SceneBalloon[];

    constructor(device: GpuDevice, grid: number, pipelines: ClothPipelines, layouts: { simulation: GpuLayout; surface: GpuLayout; schedule: GpuLayout }, scene: SceneBalloon[]) {
        this.device = device;
        this.grid = grid;
        this.pipelines = pipelines;
        this.scene = scene;
        const particles = scene.length * 2 * grid * grid;
        const storage = (label: string) => device.createBuffer({ label, size: particles * 16, usage: BUFFER_STORAGE | BUFFER_COPY_DST | BUFFER_COPY_SRC });
        this.buffers = {
            bodies: device.createBuffer({ label: "bodies", size: BODIES_BYTES, usage: BUFFER_STORAGE | BUFFER_COPY_DST | BUFFER_COPY_SRC }),
            details: storage("details"),
            dispatch: device.createBuffer({ label: "dispatch", size: 16, usage: BUFFER_STORAGE | BUFFER_INDIRECT | BUFFER_COPY_DST }),
            lastSurface: storage("last surface"),
            normals: storage("normals"),
            positions: storage("positions"),
            rest: storage("rest"),
            scratch: storage("scratch"),
            spatial: device.createBuffer({ label: "spatial hash", size: (HASH_SIZE + particles) * 4, usage: BUFFER_STORAGE }),
            surface: storage("surface"),
            surfaceNormals: storage("surface normals"),
            velocities: storage("velocities"),
        };
        this.uniform = device.createBuffer({ label: "simulation", size: SIMULATION_FLOATS * 4, usage: BUFFER_UNIFORM | BUFFER_COPY_DST });
        const b = this.buffers;
        this.bindGroup = device.createBindGroup({
            entries: [{ binding: 0, resource: { buffer: this.uniform } }, ...[b.positions, b.scratch, b.velocities, b.normals, b.details, b.rest, b.spatial, b.bodies].map((buffer, i) => ({ binding: i + 1, resource: { buffer } }))],
            label: "simulation",
            layout: layouts.simulation,
        });
        this.surfaceGroup = device.createBindGroup({
            entries: [{ binding: 0, resource: { buffer: this.uniform } }, ...[b.positions, b.normals, b.surface, b.surfaceNormals, b.bodies].map((buffer, i) => ({ binding: i + 1, resource: { buffer } }))],
            label: "surface",
            layout: layouts.surface,
        });
        this.scheduleGroup = device.createBindGroup({
            entries: [
                { binding: 0, resource: { buffer: b.bodies } },
                { binding: 1, resource: { buffer: b.dispatch, size: 12 } },
            ],
            label: "schedule",
            layout: layouts.schedule,
        });
    }

    get balloonParticles() {
        return 2 * this.grid * this.grid;
    }

    sheetFor(index: number) {
        const balloon = this.scene[index];
        if (!this.sheets[index] && balloon) {
            // Balloons of the same shape and size share one pattern.
            const twin = this.scene.findIndex((b, i) => this.sheets[i] && b.shape === balloon.shape && b.height === balloon.height);
            this.sheets[index] = twin >= 0 ? this.sheets[twin] : sheetOf(balloon, this.grid);
        }
        return this.sheets[index];
    }

    // index.js load: flat sheets at the spread-out homes, at `grow` of full size.
    load(grow: number, spread: number, motion: Settings["motion"]) {
        const { device } = this;
        const per = this.balloonParticles;
        const count = this.scene.length;
        const particles = count * per;
        this.count = count;
        const rest = new Float32Array(particles * 4);
        const placed = new Float32Array(particles * 4);
        for (let i = 0; i < count; i++) {
            const balloon = this.scene[i];
            const sheet = this.sheetFor(i);
            rest.set(sheet.rest, i * per * 4);
            placed.set(placeSheet(balloon, homeOf(balloon, i, 0, spread, 0, motion), sheet.rest, grow, this.grid), i * per * 4);
        }
        const zeros = new Float32Array(particles * 4);
        const b = this.buffers;
        device.queue.writeBuffer(b.rest, 0, rest);
        for (const target of [b.positions, b.surface, b.lastSurface, b.scratch]) device.queue.writeBuffer(target, 0, placed);
        for (const target of [b.velocities, b.normals, b.details]) device.queue.writeBuffer(target, 0, zeros);
        const bodies = new ArrayBuffer(BODIES_BYTES);
        const words = new Uint32Array(bodies);
        const ints = new Int32Array(bodies);
        const floats = new Float32Array(bodies);
        words[0] = NONE;
        words[1] = NONE;
        for (let i = 0; i < MAXIMUM_BALLOONS; i++) {
            const sums = SUMS_OFFSET / 4 + i * 16;
            for (let k = 8; k < 11; k++) ints[sums + k] = 2147483647;
            for (let k = 11; k < 14; k++) ints[sums + k] = -2147483647;
            const balloon = this.scene[i];
            const state = STATE_OFFSET / 4 + i * 32;
            if (i < count && balloon) {
                const home = homeOf(balloon, i, 0, spread, 0, motion);
                floats.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], state + 20);
                floats.set([...home, 0], state);
                floats.set([...home, 0], state + 8);
                floats.set([...home, 0], state + 12);
            }
        }
        device.queue.writeBuffer(b.bodies, 0, bodies);
    }

    // Substeps per 1/60 s: half on Light; set while settling unseen.
    rate = 1;

    perFrame(settings: Settings) {
        return Math.max(1, Math.round(settings.cloth.substeps * (this.grid < FINE_GRID ? 0.5 : 1) * this.rate));
    }

    // index.js write
    write(input: FrameInput, growths: { fill: number; scale: number }[], settings: Settings) {
        const { cloth, hand, sleep, volume, motion } = settings;
        const data = this.data;
        const perFrame = this.perFrame(settings);
        const delta = Math.max(input.delta, 1 / 240);
        // LanderStudio: late frames catch up to 1/30 s (the original plays them slow).
        const substeps = Math.min(Math.max(1, Math.round(delta * 60 * perFrame)), perFrame * 2);
        this.substeps = substeps;
        data.set([Math.min(delta / substeps, 1 / (60 * perFrame)), input.time, delta, this.count], 0);
        data.set([cloth.stretch, cloth.shear, cloth.bend, cloth.relaxation], 4);
        data.set([cloth.gravity, cloth.damping, cloth.pressure, cloth.floorFriction], 8);
        data.set([cloth.tether, cloth.homePull, cloth.homeSpring, hand.grabStiffness], 12);
        data.set([...input.rayOrigin, input.isHovering ? hand.hoverRadius : 0], 16);
        data.set([...input.rayDirection, hand.grabRadius], 20);
        data.set([input.grab.isRequested ? 1 : 0, input.grab.isDown ? 1 : 0, input.grab.mode, hand.patchRadius], 24);
        data.set([...input.forward, cloth.thickness], 28);
        data.set([hand.pumpRate, hand.pumpMaximum, hand.releaseDip, hand.releaseRecovery], 32);
        data.set([sleep.enabled, sleep.delay, sleep.push, sleep.rest], 36);
        for (let i = 0; i < MAXIMUM_BALLOONS; i++) {
            const at = 40 + i * 12;
            const balloon = this.scene[i];
            const sheet = i < this.count ? this.sheetFor(i) : null;
            const growth = growths[i] ?? { fill: 0, scale: 0 };
            if (!balloon || !sheet) {
                data.fill(0, at, at + 12);
                continue;
            }
            const goal = volumeOf(sheet.area, volume.shapeFactor) * volume.fill * VOLUME_FACTOR[balloon.shape] * growth.fill * growth.scale ** 3;
            data.set([...homeOf(balloon, i, input.gather, input.spread, input.time, motion), balloon.yaw], at);
            data.set([goal, growth.scale, balloon.roll, sheet.area / (this.grid - 1) ** 2], at + 4);
            data.set([balloon.isFloating ? 1 : 0, 0, 0, 0], at + 8);
        }
        data.set([this.grid < FINE_GRID ? 0 : hand.touch, this.grid < FINE_GRID ? 1 : 0, 0, 0], RESPONSE_AT);
        this.device.queue.writeBuffer(this.uniform, 0, data);
    }

    // index.js encode; `isHidden` skips the passes that only feed the picture.
    encode(encoder: GpuEncoder, settings: Settings, isHidden = false) {
        const p = this.pipelines;
        const groups = Math.ceil((this.count * this.balloonParticles) / GROUP);
        const substeps = this.substeps;
        // Light detail: two passes, not three (looked identical side by side).
        const iterations = Math.max(1, Math.round(settings.cloth.iterations * (this.grid < FINE_GRID ? 2 / 3 : 1)));
        const b = this.buffers;
        if (!isHidden) encoder.copyBufferToBuffer(b.surface, 0, b.lastSurface, 0, this.count * this.balloonParticles * 16);
        const pass = encoder.beginComputePass({ label: "simulation" });
        const run = (pipeline: GpuPipeline, count = groups) => {
            pass.setPipeline(pipeline);
            pass.dispatchWorkgroups(count);
        };
        // The first substep runs every balloon; `schedule` narrows the rest to the awake ones.
        const awake = (pipeline: GpuPipeline, isFirst: boolean) => {
            if (isFirst) run(pipeline);
            else {
                pass.setPipeline(pipeline);
                pass.dispatchWorkgroupsIndirect(b.dispatch, 0);
            }
        };
        pass.setBindGroup(0, this.bindGroup);
        if (groups > 0) run(p.pick);
        run(p.resolve, 1);
        if (groups > 0) {
            run(p.clearSpatial, Math.ceil(HASH_SIZE / GROUP));
            run(p.fillSpatial);
            for (let step = 0; step < substeps; step++) {
                const isFirst = step === 0;
                awake(p.measure, isFirst);
                run(p.settle, 1);
                awake(p.integrate, isFirst);
                for (let k = 0; k < iterations; k++) {
                    awake(p.solveForward, isFirst);
                    awake(p.solveBackward, isFirst);
                }
                if (step % 2 === 0 && settings.cloth.collisions > 0) awake(p.collide, isFirst);
                awake(p.finalize, isFirst);
                if (isFirst) {
                    pass.setBindGroup(0, this.scheduleGroup);
                    run(p.schedule, 1);
                    pass.setBindGroup(0, this.bindGroup);
                }
            }
            if (!isHidden) {
                run(p.shade);
                pass.setBindGroup(0, this.surfaceGroup);
                run(p.smoothSurface);
            }
        }
        pass.end();
    }

    // Light detail, asleep: only pick what is under the cursor, for the drawn dent.
    encodeLook(encoder: GpuEncoder) {
        const groups = Math.ceil((this.count * this.balloonParticles) / GROUP);
        const pass = encoder.beginComputePass({ label: "look" });
        pass.setBindGroup(0, this.bindGroup);
        if (groups > 0) {
            pass.setPipeline(this.pipelines.pick);
            pass.dispatchWorkgroups(groups);
        }
        pass.setPipeline(this.pipelines.resolve);
        pass.dispatchWorkgroups(1);
        pass.end();
    }

    // index.js readPick: did the last press land on foil?
    async readPick() {
        const read = this.device.createBuffer({ size: 16, usage: BUFFER_COPY_DST | BUFFER_MAP_READ });
        const encoder = this.device.createCommandEncoder();
        encoder.copyBufferToBuffer(this.buffers.bodies, 0, read, 0, 16);
        this.device.queue.submit([encoder.finish()]);
        try {
            await read.mapAsync(MAP_READ);
            return new Uint32Array(read.getMappedRange())[2] === 1;
        } finally {
            read.destroy();
        }
    }

    destroy() {
        for (const buffer of Object.values(this.buffers)) buffer.destroy();
        this.uniform.destroy();
    }
}

// ---- index.js Ke: two sheets of quads, the same for every balloon (instance = balloon).
function sheetIndices(grid: number) {
    const last = grid - 1;
    const out = new Uint32Array(2 * last * last * 6);
    let at = 0;
    for (let side = 0; side < 2; side++)
        for (let row = 0; row < last; row++)
            for (let column = 0; column < last; column++) {
                const a = side * grid * grid + row * grid + column;
                out.set([a, a + 1, a + grid, a + 1, a + grid + 1, a + grid], at);
                at += 6;
            }
    return out;
}

// ---- Cloth Detail: 128×128 sheets run at 5 fps on an iGPU; 64×64 looks the same.
const FINE_GRID = 128;
const LIGHT_GRID = 64;

function pickDetail(detail: FoilBalloonsAdvanced["detail"], adapter: GpuAdapter) {
    if (detail === "fine") return FINE_GRID;
    if (detail === "light") return LIGHT_GRID;
    const info = adapter.info ?? {};
    const name = `${info.vendor ?? ""} ${info.architecture ?? ""} ${info.description ?? ""}`.toLowerCase();
    const isPhone = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    // Discrete desktop GPUs and Apple's own: the original's grid.
    const isStrong = !isPhone && (/nvidia|amd|ati\b|radeon/.test(name) || /apple/.test(name) || /\barc\b/.test(name));
    return isStrong ? FINE_GRID : LIGHT_GRID;
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 675
 */
export default function FoilBalloons({
    palettes = ["candy","cobalt","lime","orange"],
    background = "rgba(0,0,0,0)",
    backdrop = "solid",
    solidBackground = "#000000",
    balloons = [{"size":100,"color":"rgba(0,0,0,0)","shape":"heart"},{"size":100,"color":"rgba(0,0,0,0)","shape":"star"},{"size":100,"color":"rgba(0,0,0,0)","shape":"orb"},{"size":100,"color":"rgba(0,0,0,0)","shape":"flower"},{"size":100,"color":"rgba(0,0,0,0)","shape":"cloud"},{"size":100,"color":"rgba(0,0,0,0)","shape":"orb"},{"size":100,"color":"rgba(0,0,0,0)","shape":"heart"},{"size":100,"color":"rgba(0,0,0,0)","shape":"star"},{"size":100,"color":"rgba(0,0,0,0)","shape":"orb"}],
    squeeze = 5,
    scale = 100,
    inflation = 5,
    foil = {"shine":5,"crinkle":5,"iridescence":2},
    placement = {"x":0,"y":0,"tilt":0,"angle":0},
    entrance = "inflate",
    delay = 0,
    floating = true,
    pointer = {"drag":true,"pump":5,"sway":5,"hover":5},
    drift = 5,
    colorCycle = {"auto":true,"fade":1.15,"every":4,"onClick":true},
    advanced = {"fov":31,"key":1.7,"bend":0.06,"bloom":0.05,"detail":"auto","inflate":1.3,"quality":"auto","contrast":1.04,"exposure":1,"pressure":22,"substeps":8,"thickness":0.018,"iterations":3,"saturation":1.18,"pumpMaximum":0.55},
    style,
}: FoilBalloonsProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const props: FoilBalloonsProps = { palettes, background, backdrop, solidBackground, floating, balloons, squeeze, scale, inflation, foil, placement, entrance, delay, pointer, drift, colorCycle, advanced };
    const latest = useRef({ props, key: "" });
    const onChange = useRef<() => void>(() => {});
    const key = JSON.stringify(props);
    if (key !== latest.current.key) {
        latest.current = { props, key };
        onChange.current();
    }
    const order = (palettes ?? DEFAULT_PALETTES).filter((name) => name in PALETTES);
    const ground = backdrop === "solid" ? solidBackground : paletteWith(order[0] ?? "candy", background).room;

    useEffect(() => {
        const root = rootRef.current;
        const canvas = canvasRef.current;
        const gpu = (navigator as Navigator & { gpu?: GpuEntry }).gpu;
        if (!root || !canvas || !gpu) return;
        const context = (canvas.getContext as unknown as (id: string) => GpuCanvasContext | null)("webgpu");
        if (!context) return;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let settings = resolveSettings(latest.current.props, reducedMotion.matches);

        let alive = true;
        let raf = 0;
        let visible = true;
        let booted = false;
        let revealed = false;
        let revealTimer = 0;
        let rebuildTimer = 0;
        let lastLoss = -Infinity;

        // ---- GPU objects: everything here is rebuilt from nothing after a lost device
        let device: GpuDevice | null = null;
        let adapterRef: GpuAdapter | null = null;
        let cloth: Cloth | null = null;
        let grid = LIGHT_GRID;
        let studioPipeline: GpuPipeline;
        let studioLowPipeline: GpuPipeline;
        let frameGroupLow: GpuBindGroup;
        let blank: GpuView;
        let balloonPipeline: GpuPipeline;
        let lighterPipeline: GpuPipeline | null = null;
        let makeLighter: (() => Promise<GpuPipeline>) | null = null;
        // Auto quality: the step reached, and the window of frames it is judged on.
        let quality = 0;
        let judged = 0;
        let slow = 0;
        let calmUntil = 0;
        let strikes = 0;
        let spent = 0;
        let windowStart = 0;
        let temporalPipeline: GpuPipeline;
        let prefilterPipeline: GpuPipeline;
        let downsamplePipeline: GpuPipeline;
        let upsamplePipeline: GpuPipeline;
        let finalPipeline: GpuPipeline;
        let frameBuffer: GpuBuffer;
        let temporalBuffer: GpuBuffer;
        let proxyBuffer: GpuBuffer;
        let postBuffer: GpuBuffer;
        let indexBuffer: GpuBuffer;
        let indexCount = 0;
        let frameGroup: GpuBindGroup;
        let linearSampler: GpuSampler;
        let targets: GpuTexture[] = [];
        let views: Record<string, GpuView> = {};
        let bloomDown: GpuView[] = [];
        let bloomUp: GpuView[] = [];
        let postGroups: { temporal: GpuBindGroup[]; prefilter: GpuBindGroup[]; down: GpuBindGroup[]; up: GpuBindGroup[]; final: GpuBindGroup[] } | null = null;
        let awakeRead: GpuBuffer | null = null;
        let isAwakeBusy = false;

        // ---- size
        let W = 0;
        let H = 0;
        let shown = 1;
        let wantResize = true;
        const size = { height: 0, width: 0 };

        // ---- index.js Je state
        let palette: PaletteName = order0();
        let colors: Colors = colorsOf(paletteWith(palette, latest.current.props.background));
        let time = 0;
        let elapsed = 0;
        let frameIndex = 0;
        let hasHistory = false;
        let historyIndex = 0;
        let portrait = 0;
        let spread = 1;
        const sway = [0, 0];
        const eye = [0, 1, 5];
        const forward = [0, 0, -1];
        const projection = new Float32Array(16);
        const stableProjection = new Float32Array(16);
        const view = new Float32Array(16);
        const viewProjection = new Float32Array(16);
        const inverseViewProjection = new Float32Array(16);
        const stableViewProjection = new Float32Array(16);
        const previousViewProjection = new Float32Array(16);
        const scratchMatrix = new Float32Array(16);
        const frameData = new Float32Array(FRAME_FLOATS);
        const postData = new Float32Array(16);
        const temporalData = new Float32Array(4);
        const growths = Array.from({ length: MAXIMUM_BALLOONS }, () => ({ fill: 0, scale: 0 }));
        const input = { clientX: 0, clientY: 0, isDirty: false };
        const pointer = { down: [0, 0], downTime: 0, hit: Promise.resolve(false), resolveHit: (_: boolean) => {}, isDown: false, isDragging: false, isInside: false, isRequested: false, lastMove: -Infinity, target: [0, 0] };
        let cycleClock = 0;
        let still = 0; // frames drawn since everything came to rest
        let isAsleep = false;

        // ---- loop pacing (see DiceAvalanche: frames lock to whole vsyncs at about 60 fps)
        let pending = 0;
        let lastTick = -1;
        let lastDraw = -1;
        let tick = 0;
        let period = 16.7;
        let vsyncs = 1;
        const gaps = new Float64Array(15);
        const sortedGaps = new Float64Array(15);
        let gapCount = 0;
        let gapAt = 0;

        function order0(): PaletteName {
            const list = (latest.current.props.palettes ?? DEFAULT_PALETTES).filter((name) => name in PALETTES);
            return list[0] ?? "candy";
        }
        const paletteOrder = () => {
            const list = (latest.current.props.palettes ?? DEFAULT_PALETTES).filter((name) => name in PALETTES);
            return list.length > 0 ? list : (["candy"] as PaletteName[]);
        };
        const entranceOf = () => latest.current.props.entrance ?? "ready";
        // The Balloons list, re-read when it changes.
        let sceneFrom: FoilBalloonsProps["balloons"] | null = null;
        let scene: SceneBalloon[] = [];
        const sceneNow = () => {
            const list = latest.current.props.balloons;
            if (list !== sceneFrom) {
                sceneFrom = list;
                scene = sceneOf(list);
            }
            return scene;
        };
        const countOf = () => sceneNow().length;

        // ---- index.js nextPalette / updateColors
        const nextPalette = () => {
            const list = paletteOrder();
            const at = list.indexOf(palette);
            palette = list[(at + 1) % list.length];
            cycleClock = 0;
            wake();
        };

        const updateColors = (dt: number) => {
            const target = colorsOf(paletteWith(palette, latest.current.props.background));
            const k = dt > 0 ? 1 - Math.exp(-settings.motion.colorRate * dt) : 0;
            const mix3 = (a: number[], b: number[]) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
            let delta = 0;
            const track = (a: number[], b: number[]) => {
                delta = Math.max(delta, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
                return mix3(a, b);
            };
            colors = {
                bounce: track(colors.bounce, target.bounce),
                exposure: colors.exposure + (target.exposure - colors.exposure) * k,
                foils: target.foils.map((f, i) => track(colors.foils[i] ?? f, f)),
                light: track(colors.light, target.light),
                room: track(colors.room, target.room),
            };
            delta = Math.max(delta, Math.abs(colors.exposure - target.exposure));
            return delta > 1e-3;
        };

        // Solid: the backdrop is the root's CSS colour (Solid Background, or the palette's room).
        const isSolid = () => latest.current.props.backdrop === "solid";
        let painted = "";
        const paintBackdrop = () => {
            if (!isSolid()) {
                if (painted) root.style.background = paletteWith(paletteOrder()[0], latest.current.props.background).room;
                painted = "";
                return;
            }
            const solid = latest.current.props.solidBackground ?? "#000000";
            const chosen = parseColor(solid);
            const toSrgb = (c: number) => 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
            const next = chosen && chosen.alpha >= 0.5 ? solid : toHex(colors.room.map(toSrgb));
            if (next !== painted) root.style.background = painted = next;
        };

        // ---- framing: the clump's reach on screen (spheres of 0.62 × height and their shadows)
        const reachOf = (aspect: number, f: number, viewMatrix: Float32Array, spreadNow: number, gather: number, list = sceneNow()) => {
            let reach = 0;
            for (let i = 0; i < list.length; i++) {
                const balloon = list[i];
                const home = homeOf(balloon, i, gather, spreadNow, 0, { ...settings.motion, bob: 0, wander: 0 });
                const radius = balloon.height * 0.62;
                for (const [x, y, z, r, isShadow] of [
                    [home[0], home[1], home[2], radius, 0],
                    [home[0], 0, home[2], radius * 0.7, 1],
                ]) {
                    const vx = viewMatrix[0] * x + viewMatrix[4] * y + viewMatrix[8] * z + viewMatrix[12];
                    const vy = viewMatrix[1] * x + viewMatrix[5] * y + viewMatrix[9] * z + viewMatrix[13];
                    const vz = viewMatrix[2] * x + viewMatrix[6] * y + viewMatrix[10] * z + viewMatrix[14];
                    const depth = Math.max(-vz, 0.1);
                    reach = Math.max(reach, ((Math.abs(vx) + r) * f) / aspect / depth);
                    reach = Math.max(reach, ((Math.abs(vy) + (isShadow ? 0 : r)) * f) / depth);
                }
            }
            return reach;
        };

        // ---- index.js updateCamera, with Placement, containment and Scale
        const cameraAt = (aspect: number, out: { eye: number[]; target: number[]; fov: number; distance: number; portrait: number }, isNeutral = false) => {
            const lens = settings.camera;
            const place = { ...DEFAULT_PLACEMENT, ...latest.current.props.placement };
            const p = portraitOf(aspect);
            const distance = lens.distance * (1 + (lens.portraitDistance - 1) * p);
            const azimuth = isNeutral ? 0 : Math.sin(time * 0.21) * lens.drift + sway[0] * 0.035 * lens.sway;
            const height = lens.height + (isNeutral ? 0 : sway[1] * 0.06 * lens.sway) + p * 0.2;
            const target = [lens.target[0], lens.target[1] + p * 0.15, lens.target[2]];
            let ex = lens.target[0] + Math.sin(azimuth) * distance - target[0];
            let ey = height - target[1];
            let ez = lens.target[2] + Math.cos(azimuth) * distance - target[2];
            // Tilt: the camera orbits over the clump's centre, so its top leans away and it stays put.
            const tilt = (place.tilt * Math.PI) / 180;
            if (tilt !== 0) {
                const right = normalize3(cross3([0, 1, 0], [ex, ey, ez]));
                const c = Math.cos(tilt);
                const s = Math.sin(tilt);
                const k = right[0] * ex + right[1] * ey + right[2] * ez;
                const cx = right[1] * ez - right[2] * ey;
                const cy = right[2] * ex - right[0] * ez;
                const cz = right[0] * ey - right[1] * ex;
                // Rodrigues, turning up and over (toward +y).
                const nx = ex * c - cx * s + right[0] * k * (1 - c);
                const ny = ey * c - cy * s + right[1] * k * (1 - c);
                const nz = ez * c - cz * s + right[2] * k * (1 - c);
                ex = nx;
                ey = ny;
                ez = nz;
            }
            out.eye = [target[0] + ex, target[1] + ey, target[2] + ez];
            out.target = target;
            out.fov = ((lens.fov + p * 12) * Math.PI) / 180;
            out.distance = distance;
            out.portrait = p;
        };
        const shot = { eye: [0, 0, 0], target: [0, 0, 0], fov: 1, distance: 1, portrait: 0 };
        const refShot = { eye: [0, 0, 0], target: [0, 0, 0], fov: 1, distance: 1, portrait: 0 };
        const refView = new Float32Array(16);
        const fitView = new Float32Array(16);
        const rollMatrix = new Float32Array(16);
        const fit = { key: "", zoom: 1 };

        // Containment and Scale as one zoom: 1 at the reference shape, gathered, Scale 100.
        const zoomFor = (aspect: number, shotNow: typeof shot) => {
            const gather = gatherAt(elapsed);
            const key = `${aspect.toFixed(4)}|${gather >= 1 ? "gathered" : gather.toFixed(4)}|${latest.current.key}|${shotNow.fov}`;
            if (key === fit.key) return fit.zoom;
            const neutral = { eye: [0, 0, 0], target: [0, 0, 0], fov: 1, distance: 1, portrait: 0 };
            cameraAt(aspect, neutral, true);
            lookAt(neutral.eye, neutral.target, [0, 1, 0], fitView);
            const reach = reachOf(aspect, 1 / Math.tan(neutral.fov / 2), fitView, 1 + (SPREAD_PORTRAIT - 1) * neutral.portrait, gather);
            cameraAt(REF_ASPECT, refShot, true);
            lookAt(refShot.eye, refShot.target, [0, 1, 0], refView);
            // The original nine's reach bounds it too, so a bigger clump draws smaller.
            const refReach = Math.min(reachOf(REF_ASPECT, 1 / Math.tan(refShot.fov / 2), refView, 1, 1), reachOf(REF_ASPECT, 1 / Math.tan(refShot.fov / 2), refView, 1, 1, SCENE.balloons));
            const contain = Math.min(1, refReach / Math.max(reach, 1e-3));
            const largest = Math.max(1, CONTAIN_LIMIT / Math.max(refReach, 1e-3));
            fit.key = key;
            fit.zoom = contain * Math.min((latest.current.props.scale ?? 100) / 100, largest);
            return fit.zoom;
        };

        const updateCamera = (dt: number) => {
            const width = Math.max(1, size.width || W);
            const height = Math.max(1, size.height || H);
            const aspect = width / height;
            const place = { ...DEFAULT_PLACEMENT, ...latest.current.props.placement };
            const [tx, ty] = pointer.isInside && !pointer.isDown ? pointer.target : [0, 0];
            const k = 1 - Math.exp(-SWAY_RATE * dt);
            sway[0] += (tx - sway[0]) * k;
            sway[1] += (ty - sway[1]) * k;
            cameraAt(aspect, shot);
            portrait = shot.portrait;
            spread = 1 + (SPREAD_PORTRAIT - 1) * portrait;
            lookAt(shot.eye, shot.target, [0, 1, 0], scratchMatrix);
            // Angle: the camera rolls about its view axis, so the content turns clockwise.
            const roll = (place.angle * Math.PI) / 180;
            rollMatrix.fill(0);
            rollMatrix[0] = Math.cos(roll);
            rollMatrix[1] = Math.sin(roll);
            rollMatrix[4] = -Math.sin(roll);
            rollMatrix[5] = Math.cos(roll);
            rollMatrix[10] = 1;
            rollMatrix[15] = 1;
            multiply(rollMatrix, scratchMatrix, view);
            const zoom = zoomFor(aspect, shot);
            perspective(shot.fov, aspect, NEAR, FAR, stableProjection);
            stableProjection[0] *= zoom;
            stableProjection[5] *= zoom;
            // X/Y Offset: a lens shift, so nothing swings.
            const shiftX = (place.x / 100) * 2;
            const shiftY = (-place.y / 100) * 2;
            stableProjection[8] = -shiftX;
            stableProjection[9] = -shiftY;
            projection.set(stableProjection);
            const jitter = (frameIndex % JITTER_PERIOD) + 1;
            projection[8] = ((halton(jitter, 2) - 0.5) * 2) / width - shiftX;
            projection[9] = ((halton(jitter, 3) - 0.5) * 2) / height - shiftY;
            multiply(stableProjection, view, scratchMatrix);
            previousViewProjection.set(hasHistory ? stableViewProjection : scratchMatrix);
            stableViewProjection.set(scratchMatrix);
            multiply(projection, view, viewProjection);
            invert(viewProjection, inverseViewProjection);
            eye[0] = shot.eye[0];
            eye[1] = shot.eye[1];
            eye[2] = shot.eye[2];
            const d = normalize3([shot.target[0] - eye[0], shot.target[1] - eye[1], shot.target[2] - eye[2]]);
            forward[0] = d[0];
            forward[1] = d[1];
            forward[2] = d[2];
        };

        // index.js pointerRay
        const pointerRay = () => {
            const [x, y] = pointer.target;
            const m = inverseViewProjection;
            const at = (z: number) => {
                const px = m[0] * x + m[4] * y + m[8] * z + m[12];
                const py = m[1] * x + m[5] * y + m[9] * z + m[13];
                const pz = m[2] * x + m[6] * y + m[10] * z + m[14];
                const pw = m[3] * x + m[7] * y + m[11] * z + m[15];
                return [px / pw, py / pw, pz / pw];
            };
            const a = at(0);
            const b = at(1);
            return normalize3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
        };

        // Light detail draws the idle drift and breathing, so the cloth can sleep.
        const isLight = () => grid < FINE_GRID;
        const simSettings = () => (isLight() ? { ...settings, motion: { ...settings.motion, bob: 0, breathing: 0, wander: 0 } } : settings);
        const driftNow = [0, 0, 0];
        const driftBefore = [0, 0, 0];
        const breaths = new Float32Array(MAXIMUM_BALLOONS);
        const breathsBefore = new Float32Array(MAXIMUM_BALLOONS);
        const driftAt = () => {
            driftBefore[0] = driftNow[0];
            driftBefore[1] = driftNow[1];
            driftBefore[2] = driftNow[2];
            breathsBefore.set(breaths);
            const { bob, breathing, wander } = settings.motion;
            const on = isLight() ? 1 : 0;
            const w = wanderOf(time, 0, wander * 0.6, bob);
            driftNow[0] = w[0] * on;
            driftNow[1] = w[1] * on;
            driftNow[2] = w[2] * on;
            for (let i = 0; i < MAXIMUM_BALLOONS; i++) breaths[i] = on ? Math.cbrt(1 + breathing * Math.sin(time * 0.85 + i * 2.1)) : 1;
        };

        // index.js growths
        const updateGrowths = () => {
            const { breathing, inflate } = simSettings().motion;
            for (let i = 0; i < MAXIMUM_BALLOONS; i++) {
                const g = growthAt(elapsed, i, inflate);
                growths[i].scale = g.scale;
                growths[i].fill = g.fill * (1 + breathing * Math.sin(time * 0.85 + i * 2.1));
            }
        };

        // index.js writeSimulation
        let ray = [0, 0, -1];
        const writeSimulation = (dt: number) => {
            const sim = cloth as Cloth;
            ray = pointerRay();
            const isRequested = pointer.isRequested && revealed;
            updateGrowths();
            sim.write(
                {
                    delta: dt,
                    forward,
                    gather: gatherAt(elapsed),
                    grab: { isDown: pointer.isDown, isRequested, mode: pointer.isDragging && settings.hand.isDragOn ? 2 : 1 },
                    isHovering: pointer.isInside && revealed && time - pointer.lastMove < settings.hand.idle,
                    rayDirection: ray,
                    // The cloth sits where it is drawn, less the drawn drift.
                    rayOrigin: [eye[0] - driftNow[0], eye[1] - driftNow[1], eye[2] - driftNow[2]],
                    spread,
                    time,
                },
                growths,
                simSettings(),
            );
            if (isRequested) pointer.isRequested = false;
        };

        const put = (offset: number, a: number, b: number, c: number, d: number) => {
            frameData[offset] = a;
            frameData[offset + 1] = b;
            frameData[offset + 2] = c;
            frameData[offset + 3] = d;
        };

        // index.js updateFrame
        const KEY = normalize3([-0.32, 1, 0.42]);
        const updateFrame = () => {
            const gpuDevice = device as GpuDevice;
            const { look, render } = settings;
            frameData.set(viewProjection, 0);
            frameData.set(inverseViewProjection, 16);
            frameData.set(stableViewProjection, 32);
            frameData.set(previousViewProjection, 48);
            put(64, eye[0], eye[1], eye[2], time);
            put(68, size.width, size.height, 1 / size.width, 1 / size.height);
            put(72, colors.room[0], colors.room[1], colors.room[2], (cloth as Cloth).count);
            put(76, colors.light[0], colors.light[1], colors.light[2], look.seam);
            put(80, colors.bounce[0], colors.bounce[1], colors.bounce[2], 0);
            put(84, KEY[0], KEY[1], KEY[2], look.key);
            put(88, look.ambient, look.crinkle, look.shadow, look.softbox);
            put(92, -4.2, 1.6, isSolid() ? 1 : 0, 0.12);
            put(96, look.gels, look.iridescence, 0, 0);
            put(DRIFT_AT, driftNow[0], driftNow[1], driftNow[2], 0);
            put(DRIFT_AT + 4, driftBefore[0], driftBefore[1], driftBefore[2], 0);
            for (let i = 0; i < MAXIMUM_BALLOONS; i++) put(DRIFT_AT + 8 + i * 4, breaths[i], breathsBefore[i] || breaths[i], 0, 0);
            put(DRIFT_AT + 8 + 4 * MAXIMUM_BALLOONS, ray[0], ray[1], ray[2], isLight() ? DENT_DEPTH * settings.hand.touch : 0);
            const list = sceneNow();
            for (let i = 0; i < MAXIMUM_BALLOONS; i++) {
                const balloon = (cloth as Cloth).scene[i];
                const foil = list[i]?.foil ?? colors.foils[i % colors.foils.length];
                if (balloon && foil) put(100 + i * 4, foil[0], foil[1], foil[2], balloon.iridescence);
                else put(100 + i * 4, 0, 0, 0, 0);
            }
            gpuDevice.queue.writeBuffer(frameBuffer, 0, frameData);
            temporalData[0] = render.temporal;
            temporalData[1] = hasHistory ? 1 : 0;
            temporalData[2] = render.clamp;
            temporalData[3] = isSolid() ? 1 : 0;
            gpuDevice.queue.writeBuffer(temporalBuffer, 0, temporalData);
            const { grade } = settings;
            postData.set([grade.exposure * colors.exposure, grade.contrast, grade.saturation, grade.vignette], 0);
            postData.set([grade.aberration, grade.grain, time, 0], 4);
            postData.set([quality >= 3 ? 0 : grade.bloom, grade.bloomThreshold, grade.bloomRadius, 0], 8);
            postData.set([size.width, size.height, 1 / size.height, grade.sharpen], 12);
            gpuDevice.queue.writeBuffer(postBuffer, 0, postData);
        };

        // index.js drawOrder: nearest first, so the depth test drops what is behind.
        const drawOrder = () =>
            (cloth as Cloth).scene
                .map(({ home }, balloon) => ({ balloon, distance: Math.hypot(home[0] - eye[0], home[1] - eye[1], home[2] - eye[2]) }))
                .sort((a, b) => a.distance - b.distance)
                .map(({ balloon }) => balloon);

        // The frame's bind groups; remade with the cloth and with the targets.
        const makeFrameGroups = () => {
            const sim = cloth;
            if (!device || !sim || !views.studioLow) return;
            const group = (studio: GpuView) =>
                (device as GpuDevice).createBindGroup({
                    entries: [
                        { binding: 0, resource: { buffer: frameBuffer } },
                        ...[sim.buffers.surface, sim.buffers.lastSurface, sim.buffers.surfaceNormals, sim.buffers.details, sim.buffers.bodies].map((buffer, i) => ({ binding: i + 1, resource: { buffer } })),
                        { binding: 6, resource: { buffer: proxyBuffer } },
                        { binding: 7, resource: studio },
                        { binding: 8, resource: linearSampler },
                    ],
                    label: "frame",
                    layout: frameLayout as GpuLayout,
                });
            frameGroup = group(views.studioLow);
            frameGroupLow = group(blank);
        };

        const resizeTargets = (width: number, height: number) => {
            const gpuDevice = device as GpuDevice;
            for (const texture of targets) texture.destroy();
            targets = [];
            const target = (label: string, format: string, w: number, h: number) => {
                const texture = gpuDevice.createTexture({ format, label, size: [Math.max(1, w), Math.max(1, h)], usage: TEXTURE_RENDER_ATTACHMENT | TEXTURE_BINDING });
                targets.push(texture);
                return texture.createView();
            };
            views = {
                color: target("scene color", COLOR_FORMAT, width, height),
                depth: target("scene depth", "r32float", width, height),
                motion: target("scene motion", MOTION_FORMAT, width, height),
                depthBuffer: target("depth buffer", "depth32float", width, height),
                studioLow: target("studio, half resolution", COLOR_FORMAT, Math.ceil(width / 2), Math.ceil(height / 2)),
                history0: target("history 0", COLOR_FORMAT, width, height),
                history1: target("history 1", COLOR_FORMAT, width, height),
            };
            bloomDown = [];
            bloomUp = [];
            let w = width;
            let h = height;
            for (let i = 0; i < BLOOM_LEVELS; i++) {
                w = Math.max(Math.floor(w / 2), 1);
                h = Math.max(Math.floor(h / 2), 1);
                bloomDown.push(target(`bloom down ${i}`, COLOR_FORMAT, w, h));
                bloomUp.push(target(`bloom up ${i}`, COLOR_FORMAT, w, h));
            }
            hasHistory = false;
            historyIndex = 0;
            // index.js de.render and Je.resolveTemporal; bind groups once per size.
            const group = (pipeline: GpuPipeline, entries: { binding: number; resource: unknown }[]) => gpuDevice.createBindGroup({ entries, layout: pipeline.getBindGroupLayout(0) });
            const uniform = { binding: 0, resource: { buffer: postBuffer } };
            const sampler = { binding: 1, resource: linearSampler };
            const histories = [views.history0, views.history1];
            const ups: GpuBindGroup[] = [];
            let below = bloomDown[BLOOM_LEVELS - 1];
            for (let i = BLOOM_LEVELS - 2; i >= 0; i--) {
                ups[i] = group(upsamplePipeline, [uniform, sampler, { binding: 2, resource: below }, { binding: 3, resource: bloomDown[i] }]);
                below = bloomUp[i];
            }
            postGroups = {
                // Indexed by the history the temporal pass reads from.
                temporal: histories.map((previous) =>
                    group(temporalPipeline, [
                        { binding: 0, resource: views.color },
                        { binding: 1, resource: previous },
                        { binding: 2, resource: views.depth },
                        { binding: 3, resource: { buffer: temporalBuffer } },
                        { binding: 4, resource: views.motion },
                        { binding: 5, resource: linearSampler },
                    ]),
                ),
                // Indexed by the history it just wrote.
                prefilter: histories.map((h) => group(prefilterPipeline, [uniform, sampler, { binding: 2, resource: h }])),
                down: bloomDown.slice(0, -1).map((source) => group(downsamplePipeline, [sampler, { binding: 2, resource: source }])),
                up: ups,
                final: histories.map((h) => group(finalPipeline, [uniform, sampler, { binding: 2, resource: h }, { binding: 3, resource: bloomUp[0] }])),
            };
            makeFrameGroups();
        };

        // Only ever called right before a draw, so a wiped buffer is never presented.
        const applySize = () => {
            wantResize = false;
            const sharp = Math.min(settings.render.maximum, (window.devicePixelRatio || 1) * Math.min(2, Math.max(1, shown)));
            const ratio = Math.min(sharp, Math.sqrt((quality >= 4 ? STEP_PIXELS[1] : quality >= 2 ? STEP_PIXELS[0] : PIXEL_CAP) / Math.max(1, W * H)));
            const width = Math.max(1, Math.round(W * ratio));
            const height = Math.max(1, Math.round(H * ratio));
            if (width !== size.width || height !== size.height) {
                size.width = canvas.width = width;
                size.height = canvas.height = height;
                resizeTargets(width, height);
            }
        };

        const fullscreen = (encoder: GpuEncoder, pipeline: GpuPipeline, group: GpuBindGroup, target: GpuView) => {
            const pass = encoder.beginRenderPass({ colorAttachments: [{ clearValue: [0, 0, 0, 1], loadOp: "clear", storeOp: "store", view: target }] });
            pass.setPipeline(pipeline);
            pass.setBindGroup(0, group);
            pass.draw(3);
            pass.end();
        };

        // index.js onLoopFrame
        const renderFrame = (dt: number) => {
            const gpuDevice = device as GpuDevice;
            const sim = cloth as Cloth;
            const step = revealed ? Math.min(dt, MAX_STEP) : 0;
            time += step;
            elapsed += step;
            frameIndex++;
            const isFading = updateColors(step);
            driftAt();
            paintBackdrop();
            updateCamera(step);
            if (input.isDirty) {
                input.isDirty = false;
                const rect = root.getBoundingClientRect();
                pointer.target = [((input.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, 1 - ((input.clientY - rect.top) / Math.max(1, rect.height)) * 2];
            }
            updateFrame();
            const encoder = gpuDevice.createCommandEncoder({ label: "frame" });
            const isPicking = step > 0 && pointer.isRequested && revealed;
            // Light detail: a sleeping clump only looks under the cursor (the dent is drawn).
            const isGrowing = elapsed < (countOf() - 1) * INFLATE_STAGGER + settings.motion.inflate * 2.6 || gatherAt(elapsed) < 0.999;
            const isIdle = isLight() && isAsleep && !pointer.isDown && !pointer.isRequested && !isGrowing;
            if (step > 0) {
                writeSimulation(step);
                if (isIdle) sim.encodeLook(encoder);
                else sim.encode(encoder, simSettings());
            }
            // The proxies the shading loops read, from where the cloth just left them.
            encoder.copyBufferToBuffer(sim.buffers.bodies, STATE_OFFSET, proxyBuffer, 0, STATE_BYTES);
            encoder.copyBufferToBuffer(sim.buffers.bodies, CLUMP_OFFSET, proxyBuffer, STATE_BYTES, 16);
            encoder.copyBufferToBuffer(sim.buffers.bodies, TOUCH_OFFSET, proxyBuffer, STATE_BYTES + 16, 16);
            // The studio at half resolution (fsLow); none on Solid.
            if (!isSolid()) {
                const low = encoder.beginRenderPass({ colorAttachments: [{ clearValue: [0, 0, 0, 1], loadOp: "clear", storeOp: "store", view: views.studioLow }], label: "studio, half resolution" });
                low.setPipeline(studioLowPipeline);
                low.setBindGroup(0, frameGroupLow);
                low.draw(3);
                low.end();
            }
            // index.js renderScene
            const scene = encoder.beginRenderPass({
                colorAttachments: [
                    { clearValue: [0, 0, 0, 1], loadOp: "clear", storeOp: "store", view: views.color },
                    { clearValue: [1, 0, 0, 1], loadOp: "clear", storeOp: "store", view: views.depth },
                    { clearValue: [0, 0, 0, 0], loadOp: "clear", storeOp: "store", view: views.motion },
                ],
                depthStencilAttachment: { depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "discard", view: views.depthBuffer },
                label: "scene",
            });
            scene.setBindGroup(0, frameGroup);
            scene.setPipeline(studioPipeline);
            scene.draw(3);
            if (sim.count > 0) {
                scene.setPipeline(quality >= 1 && lighterPipeline ? lighterPipeline : balloonPipeline);
                scene.setIndexBuffer(indexBuffer, "uint32");
                for (const balloon of drawOrder()) scene.drawIndexed(indexCount, 1, 0, 0, balloon);
            }
            scene.end();
            // index.js resolveTemporal: read history[i], write history[1 - i].
            const groups = postGroups as NonNullable<typeof postGroups>;
            const written = 1 - historyIndex;
            fullscreen(encoder, temporalPipeline, groups.temporal[historyIndex], written === 0 ? views.history0 : views.history1);
            historyIndex = written;
            hasHistory = true;
            // index.js de.render
            if (quality < 3) {
                fullscreen(encoder, prefilterPipeline, groups.prefilter[written], bloomDown[0]);
                for (let i = 1; i < BLOOM_LEVELS; i++) fullscreen(encoder, downsamplePipeline, groups.down[i - 1], bloomDown[i]);
                for (let i = BLOOM_LEVELS - 2; i >= 0; i--) fullscreen(encoder, upsamplePipeline, groups.up[i], bloomUp[i]);
            }
            fullscreen(encoder, finalPipeline, groups.final[written], context.getCurrentTexture().createView());
            const isChecking = step > 0 && awakeRead && !isAwakeBusy && frameIndex % 15 === 0;
            if (isChecking) encoder.copyBufferToBuffer(sim.buffers.bodies, AWAKE_COUNT_OFFSET, awakeRead as GpuBuffer, 0, 4);
            gpuDevice.queue.submit([encoder.finish()]);
            pending++;
            gpuDevice.queue.onSubmittedWorkDone().then(() => {
                pending--;
            });
            if (isPicking) sim.readPick().then(pointer.resolveHit, () => pointer.resolveHit(true));
            if (isChecking && awakeRead) {
                const read = awakeRead;
                isAwakeBusy = true;
                read.mapAsync(MAP_READ)
                    .then(() => {
                        isAsleep = new Uint32Array(read.getMappedRange())[0] === 0;
                        read.unmap();
                        isAwakeBusy = false;
                    })
                    .catch(() => {
                        isAwakeBusy = false;
                    });
            }
            return isFading;
        };

        // ---- the loop: about 60 fps on whole vsyncs, and nothing while still or unseen
        const park = () => {
            lastTick = -1;
            lastDraw = -1;
        };

        const isRestless = (isFading: boolean) => {
            const s = settings;
            const isDrifting = s.motion.wander > 0 || s.motion.bob > 0 || s.motion.breathing > 0 || s.camera.drift > 0;
            const isSwaying = Math.abs(sway[0] - (pointer.isInside && !pointer.isDown ? pointer.target[0] : 0)) > 1e-3 || Math.abs(sway[1] - (pointer.isInside && !pointer.isDown ? pointer.target[1] : 0)) > 1e-3;
            const isGrowing = elapsed < (countOf() - 1) * INFLATE_STAGGER + s.motion.inflate * 2.6 || gatherAt(elapsed) < 0.999;
            const isCycling = s.cycle.every > 0 && paletteOrder().length > 1;
            // A resting cursor keeps its dent for hand.idle seconds, then lets the clump rest.
            const isHovering = pointer.isInside && time - pointer.lastMove < s.hand.idle + 1;
            return isDrifting || isSwaying || isGrowing || isFading || isCycling || pointer.isDown || isHovering || !isAsleep;
        };

        const frame = (now: number) => {
            raf = 0;
            if (!alive || !visible || !cloth || !device) return;
            // Two callbacks in one vsync carry the same timestamp; that is not a 0 ms display.
            if (lastTick >= 0 && now - lastTick > 0.5) {
                gaps[gapAt] = now - lastTick;
                gapAt = (gapAt + 1) % gaps.length;
                gapCount = Math.min(gapCount + 1, gaps.length);
                if (gapCount === gaps.length) {
                    sortedGaps.set(gaps);
                    sortedGaps.sort();
                    period = Math.max(1, sortedGaps[3]);
                    const x = 16.7 / period;
                    if (x < vsyncs - 0.3 || x >= vsyncs + 0.85) vsyncs = Math.max(1, Math.floor(x + 0.3));
                }
            }
            lastTick = now;
            if (++tick < vsyncs || pending >= 2) {
                schedule();
                return;
            }
            tick = 0;
            const dt = lastDraw < 0 ? STEP : Math.min(0.1, (now - lastDraw) / 1000);
            if (lastDraw >= 0) judge(now - lastDraw, now);
            lastDraw = now;
            if (wantResize) applySize();
            // Every: walk the palettes on a clock.
            if (revealed && settings.cycle.every > 0 && paletteOrder().length > 1) {
                cycleClock += dt;
                if (cycleClock >= settings.cycle.every) nextPalette();
            }
            const isFading = renderFrame(dt);
            still = isRestless(isFading) ? 0 : still + 1;
            // The temporal AA needs a few frames to settle a still picture.
            if (still < 30) schedule();
            else park();
        };

        // Auto quality: step down (never up) when most resting frames miss their slot by a third.
        const judge = (gap: number, now: number) => {
            const auto = ({ ...DEFAULT_ADVANCED, ...latest.current.props.advanced }).quality !== "full";
            if (!auto || !revealed || quality >= QUALITY_STEPS || now < calmUntil || pointer.isDown || (!isAsleep && isLight())) {
                judged = slow = 0;
                windowStart = now;
                return;
            }
            const slot = vsyncs * period;
            judged++;
            spent += gap;
            if (gap > slot * 1.35) slow++;
            if (now - windowStart < 750 || judged < 8) return;
            // Two slow windows in a row; frames past twice their slot step twice.
            strikes = slow > judged * 0.5 ? strikes + 1 : 0;
            if (strikes >= 2) {
                strikes = 0;
                const before = quality;
                quality = Math.min(QUALITY_STEPS, quality + (spent / judged > slot * 2 ? 2 : 1));
                calmUntil = now + 1000;
                if (before < 1 && makeLighter) makeLighter().then((pipeline) => (lighterPipeline = pipeline), () => {});
                if ((before < 2 && quality >= 2) || quality >= 4) wantResize = true;
            }
            judged = slow = spent = 0;
            windowStart = now;
        };

        // One callback per vsync: a second one queued from inside a frame reads as a zero period.
        function schedule() {
            if (raf === 0) raf = requestAnimationFrame(frame);
        }

        function wake() {
            still = 0;
            if (alive && visible && cloth) schedule();
        }

        const reveal = () => {
            if (revealed || revealTimer) return;
            revealTimer = window.setTimeout(
                () => {
                    revealed = true;
                    // Warm-up frames are slow; judge after them.
                    calmUntil = performance.now() + 2500;
                    canvas.style.transition = `opacity ${reducedMotion.matches ? 0.4 : 1.6}s`;
                    canvas.style.opacity = "1";
                    wake();
                },
                (latest.current.props.delay ?? 0) * 1000,
            );
        };

        // How many balloons are awake, read back from the cloth (only while settling unseen).
        const awakeNow = async () => {
            const gpuDevice = device as GpuDevice;
            // Its own buffer: a rebuild mid-settle may still be mapping the per-frame one.
            const read = gpuDevice.createBuffer({ size: 4, usage: BUFFER_MAP_READ | BUFFER_COPY_DST });
            const encoder = gpuDevice.createCommandEncoder();
            encoder.copyBufferToBuffer((cloth as Cloth).buffers.bodies, AWAKE_COUNT_OFFSET, read, 0, 4);
            gpuDevice.queue.submit([encoder.finish()]);
            await read.mapAsync(MAP_READ);
            const count = new Uint32Array(read.getMappedRange())[0];
            read.destroy();
            return count;
        };

        // index.js prewarm: steps of 1/60 s, unseen, before the first frame is shown.
        const prewarm = (steps: number, pace: number, isLast: boolean) => {
            const gpuDevice = device as GpuDevice;
            const sim = cloth as Cloth;
            for (let i = 0; i < steps; i++) {
                time += STEP;
                elapsed += STEP * pace;
                updateCamera(STEP);
                const encoder = gpuDevice.createCommandEncoder({ label: "prewarm" });
                writeSimulation(STEP);
                sim.encode(encoder, settings, !isLast);
                gpuDevice.queue.submit([encoder.finish()]);
            }
        };

        const createCloth = async () => {
            const gpuDevice = device as GpuDevice;
            const previous = cloth;
            cloth = null;
            previous?.destroy();
            time = 0;
            elapsed = 0;
            hasHistory = false;
            isAsleep = false;
            updateCamera(0);
            const sim = new Cloth(gpuDevice, grid, clothPipelines as ClothPipelines, clothLayouts as { simulation: GpuLayout; surface: GpuLayout; schedule: GpuLayout }, sceneNow());
            sim.load(START_SCALE, spread, settings.motion);
            cloth = sim;
            makeFrameGroups();
            indexBuffer?.destroy();
            const indices = sheetIndices(grid);
            indexCount = indices.length;
            indexBuffer = gpuDevice.createBuffer({ label: "balloon indices", size: indices.byteLength, usage: BUFFER_INDEX | BUFFER_COPY_DST });
            gpuDevice.queue.writeBuffer(indexBuffer, 0, indices);
            if (entranceOf() === "ready") {
                // In chunks, so the page stays responsive; two cloth steps a step.
                sim.rate = 2 / sim.perFrame(settings);
                for (let done = 0; done < SETTLE_FAST && alive && cloth === sim; done += 30) {
                    prewarm(Math.min(30, SETTLE_FAST - done), 2, false);
                    await gpuDevice.queue.onSubmittedWorkDone();
                }
                // Then at the live rate until it sleeps.
                sim.rate = 1;
                for (let done = 0; done < SETTLE_MORE && alive && cloth === sim; done += 30) {
                    prewarm(30, 1, false);
                    isAsleep = (await awakeNow()) === 0;
                    if (isAsleep) break;
                }
                // Four drawn steps: SHADE_INTERVAL refreshes each sleeping balloon once.
                prewarm(4, 1, true);
            }
            if (!alive || cloth !== sim) return;
            wantResize = true;
            wake();
            reveal();
        };

        let clothPipelines: ClothPipelines | null = null;
        let clothLayouts: { simulation: GpuLayout; surface: GpuLayout; schedule: GpuLayout } | null = null;
        let frameLayout: GpuLayout | null = null;

        const buildPipelines = async (gpuDevice: GpuDevice, format: string) => {
            const storage = { type: "storage" };
            const readOnly = { type: "read-only-storage" };
            const simulationLayout = gpuDevice.createBindGroupLayout({
                entries: [{ binding: 0, buffer: {}, visibility: STAGE_COMPUTE }, ...[1, 2, 3, 4, 5, 6, 7, 8].map((binding) => ({ binding, buffer: storage, visibility: STAGE_COMPUTE }))],
                label: "simulation",
            });
            const surfaceLayout = gpuDevice.createBindGroupLayout({
                entries: [
                    { binding: 0, buffer: {}, visibility: STAGE_COMPUTE },
                    { binding: 1, buffer: readOnly, visibility: STAGE_COMPUTE },
                    { binding: 2, buffer: readOnly, visibility: STAGE_COMPUTE },
                    { binding: 3, buffer: storage, visibility: STAGE_COMPUTE },
                    { binding: 4, buffer: storage, visibility: STAGE_COMPUTE },
                    { binding: 5, buffer: readOnly, visibility: STAGE_COMPUTE },
                ],
                label: "surface",
            });
            const scheduleLayout = gpuDevice.createBindGroupLayout({ entries: [0, 1].map((binding) => ({ binding, buffer: storage, visibility: STAGE_COMPUTE })), label: "schedule" });
            const both = STAGE_VERTEX | STAGE_FRAGMENT;
            const sceneLayout = gpuDevice.createBindGroupLayout({
                entries: [{ binding: 0, buffer: {}, visibility: both }, ...[1, 2, 3, 4, 5].map((binding) => ({ binding, buffer: readOnly, visibility: both })), { binding: 6, buffer: {}, visibility: both }, { binding: 7, texture: { sampleType: "float" }, visibility: STAGE_FRAGMENT }, { binding: 8, sampler: { type: "filtering" }, visibility: STAGE_FRAGMENT }],
                label: "frame",
            });
            const simulationModule = gpuDevice.createShaderModule({ code: withGrid(SIMULATION_WGSL, grid), label: "simulation" });
            const simulationPipelineLayout = gpuDevice.createPipelineLayout({ bindGroupLayouts: [simulationLayout] });
            const compute = (entryPoint: string, module = simulationModule, layout = simulationPipelineLayout) => gpuDevice.createComputePipelineAsync({ compute: { entryPoint, module }, label: entryPoint, layout });
            const sceneModule = (code: string, label: string) => gpuDevice.createShaderModule({ code: withGrid(code, grid), label });
            const studioModule = sceneModule(STUDIO_WGSL, "studio");
            const balloonModule = sceneModule(BALLOON_WGSL, "balloon");
            makeLighter = () => {
                const module = sceneModule(lighterFoil(BALLOON_WGSL), "balloon, lighter");
                return gpuDevice.createRenderPipelineAsync({
                    depthStencil: { depthCompare: "less", depthWriteEnabled: true, format: "depth32float" },
                    fragment: { entryPoint: "fs", module, targets: sceneTargets },
                    label: "balloon, lighter",
                    layout: scenePipelineLayout,
                    primitive: { cullMode: "none", topology: "triangle-list" },
                    vertex: { entryPoint: "vs", module },
                });
            };
            lighterPipeline = null;
            const temporalModule = gpuDevice.createShaderModule({ code: TEMPORAL_WGSL, label: "temporal" });
            const scenePipelineLayout = gpuDevice.createPipelineLayout({ bindGroupLayouts: [sceneLayout] });
            const sceneTargets = [{ format: COLOR_FORMAT }, { format: "r32float" }, { format: MOTION_FORMAT }];
            const post = (code: string, label: string, targetFormat: string) => {
                const module = gpuDevice.createShaderModule({ code, label });
                return gpuDevice.createRenderPipelineAsync({ fragment: { entryPoint: "fs", module, targets: [{ format: targetFormat }] }, label, layout: "auto", primitive: { topology: "triangle-list" }, vertex: { entryPoint: "vs", module } });
            };
            const [clear, collide, fill, finalize, integrate, measure, pick, resolve, settle, shade, solveForward, solveBackward, schedule, smoothSurface, studio, balloonsPipe, temporal, prefilter, downsample, upsample, finalPost, studioLow] = await Promise.all([
                compute("clearSpatial"),
                compute("collide"),
                compute("fillSpatial"),
                compute("finalize"),
                compute("integrate"),
                compute("measure"),
                compute("pick"),
                compute("resolve"),
                compute("settle"),
                compute("shade"),
                compute("solveForwardTiled"),
                compute("solveBackwardTiled"),
                compute("schedule", gpuDevice.createShaderModule({ code: withGrid(SCHEDULE_WGSL, grid), label: "schedule" }), gpuDevice.createPipelineLayout({ bindGroupLayouts: [scheduleLayout] })),
                compute("smoothSurface", gpuDevice.createShaderModule({ code: withGrid(SURFACE_WGSL, grid), label: "surface" }), gpuDevice.createPipelineLayout({ bindGroupLayouts: [surfaceLayout] })),
                gpuDevice.createRenderPipelineAsync({
                    depthStencil: { depthCompare: "less", depthWriteEnabled: true, format: "depth32float" },
                    fragment: { entryPoint: "fs", module: studioModule, targets: sceneTargets },
                    label: "studio",
                    layout: scenePipelineLayout,
                    primitive: { topology: "triangle-list" },
                    vertex: { entryPoint: "vs", module: studioModule },
                }),
                gpuDevice.createRenderPipelineAsync({
                    depthStencil: { depthCompare: "less", depthWriteEnabled: true, format: "depth32float" },
                    fragment: { entryPoint: "fs", module: balloonModule, targets: sceneTargets },
                    label: "balloon",
                    layout: scenePipelineLayout,
                    primitive: { cullMode: "none", topology: "triangle-list" },
                    vertex: { entryPoint: "vs", module: balloonModule },
                }),
                gpuDevice.createRenderPipelineAsync({ fragment: { entryPoint: "fs", module: temporalModule, targets: [{ format: COLOR_FORMAT }] }, label: "temporal", layout: "auto", primitive: { topology: "triangle-list" }, vertex: { entryPoint: "vs", module: temporalModule } }),
                post(PREFILTER_WGSL, "bloom prefilter", COLOR_FORMAT),
                post(DOWNSAMPLE_WGSL, "bloom downsample", COLOR_FORMAT),
                post(UPSAMPLE_WGSL, "bloom upsample", COLOR_FORMAT),
                post(FINAL_WGSL, "final", format),
                gpuDevice.createRenderPipelineAsync({ fragment: { entryPoint: "fsLow", module: studioModule, targets: [{ format: COLOR_FORMAT }] }, label: "studio, half resolution", layout: scenePipelineLayout, primitive: { topology: "triangle-list" }, vertex: { entryPoint: "vs", module: studioModule } }),
            ]);
            clothPipelines = { clearSpatial: clear, collide, fillSpatial: fill, finalize, integrate, measure, pick, resolve, schedule, settle, shade, smoothSurface, solveBackward, solveForward };
            clothLayouts = { schedule: scheduleLayout, simulation: simulationLayout, surface: surfaceLayout };
            frameLayout = sceneLayout;
            studioPipeline = studio;
            studioLowPipeline = studioLow;
            blank = gpuDevice.createTexture({ format: COLOR_FORMAT, label: "blank", size: [1, 1], usage: TEXTURE_BINDING }).createView();
            balloonPipeline = balloonsPipe;
            temporalPipeline = temporal;
            prefilterPipeline = prefilter;
            downsamplePipeline = downsample;
            upsamplePipeline = upsample;
            finalPipeline = finalPost;
        };

        const boot = async () => {
            booted = true;
            const adapter = await gpu.requestAdapter({ powerPreference: "high-performance" });
            // A software adapter runs this at under 1 fps; the Background is better.
            if (!adapter || adapter.info?.isFallbackAdapter || !alive) return;
            adapterRef = adapter;
            const gpuDevice = await adapter.requestDevice({ label: "balloons" });
            if (!alive) {
                gpuDevice.destroy();
                return;
            }
            device = gpuDevice;
            grid = pickDetail({ ...DEFAULT_ADVANCED, ...latest.current.props.advanced }.detail, adapter);
            awakeRead = gpuDevice.createBuffer({ label: "awake read", size: 4, usage: BUFFER_MAP_READ | BUFFER_COPY_DST });
            const format = gpu.getPreferredCanvasFormat();
            // Premultiplied for the Solid backdrop (studio left clear).
            context.configure({ alphaMode: "premultiplied", device: gpuDevice, format });

            // Rebuild once; a second loss within a minute leaves the Background.
            gpuDevice.lost.then(() => {
                if (!alive) return;
                const now = performance.now();
                const isRepeat = now - lastLoss < 60000;
                lastLoss = now;
                cancelAnimationFrame(raf);
                raf = 0;
                device = null;
                cloth = null;
                pending = 0;
                targets = [];
                size.width = size.height = 0;
                canvas.style.transition = "none";
                canvas.style.opacity = "0";
                revealed = false;
                window.clearTimeout(revealTimer);
                revealTimer = 0;
                if (isRepeat) return;
                window.setTimeout(() => {
                    if (alive) boot().catch(() => {});
                }, 2000);
            });

            frameBuffer = gpuDevice.createBuffer({ label: "frame", size: FRAME_FLOATS * 4, usage: BUFFER_UNIFORM | BUFFER_COPY_DST });
            temporalBuffer = gpuDevice.createBuffer({ label: "temporal", size: 16, usage: BUFFER_UNIFORM | BUFFER_COPY_DST });
            proxyBuffer = gpuDevice.createBuffer({ label: "proxies", size: PROXY_BYTES, usage: BUFFER_UNIFORM | BUFFER_COPY_DST });
            postBuffer = gpuDevice.createBuffer({ label: "post", size: 64, usage: BUFFER_UNIFORM | BUFFER_COPY_DST });
            linearSampler = gpuDevice.createSampler({ addressModeU: "clamp-to-edge", addressModeV: "clamp-to-edge", magFilter: "linear", minFilter: "linear" });
            await buildPipelines(gpuDevice, format);
            if (!alive || device !== gpuDevice) return;
            size.width = size.height = 0;
            applySize();
            await createCloth();
        };

        // A change that needs new cloth rebuilds it once the slider rests.
        let clothKey = "";
        let palettesKey = paletteOrder().join(",");
        const keyOfCloth = () => JSON.stringify([sceneNow().map((b) => b.shape + b.height), latest.current.props.advanced?.detail ?? "auto", latest.current.props.entrance ?? "ready"]);
        const scheduleRebuild = () => {
            window.clearTimeout(rebuildTimer);
            rebuildTimer = window.setTimeout(async () => {
                if (!alive || !device || !adapterRef) return;
                const nextGrid = pickDetail({ ...DEFAULT_ADVANCED, ...latest.current.props.advanced }.detail, adapterRef);
                if (nextGrid !== grid) {
                    grid = nextGrid;
                    await buildPipelines(device, gpu.getPreferredCanvasFormat());
                }
                await createCloth();
            }, 200);
        };

        onChange.current = () => {
            settings = resolveSettings(latest.current.props, reducedMotion.matches);
            // A sleeping cloth would not see a new Inflation or Squeeze: wake it.
            isAsleep = false;
            // Editing the list starts over at its first studio, as a fresh instance would.
            const nextPalettes = paletteOrder().join(",");
            if (nextPalettes !== palettesKey) {
                palettesKey = nextPalettes;
                palette = paletteOrder()[0];
                cycleClock = 0;
            }
            const nextKey = keyOfCloth();
            if (nextKey !== clothKey) {
                const isFirst = clothKey === "";
                clothKey = nextKey;
                if (!isFirst && device) scheduleRebuild();
            }
            wake();
        };
        clothKey = keyOfCloth();

        // ---- input: index.js addEventListeners, on the frame rather than the window

        const toTarget = (e: PointerEvent) => {
            input.clientX = e.clientX;
            input.clientY = e.clientY;
            input.isDirty = true;
        };

        const onPointerMove = (e: PointerEvent) => {
            if (e.clientX === input.clientX && e.clientY === input.clientY && pointer.isInside) return;
            toTarget(e);
            pointer.isInside = true;
            pointer.lastMove = time;
            if (pointer.isDown && !pointer.isDragging && Math.hypot(e.clientX - pointer.down[0], e.clientY - pointer.down[1]) > settings.hand.dragThreshold) pointer.isDragging = true;
            wake();
        };

        const onPointerDown = (e: PointerEvent) => {
            if (e.button !== 0) return;
            toTarget(e);
            // The ray for this press is read on the next frame, so take the rect now.
            const rect = root.getBoundingClientRect();
            pointer.target = [((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, 1 - ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2];
            input.isDirty = false;
            pointer.down = [e.clientX, e.clientY];
            pointer.downTime = time;
            pointer.hit = new Promise<boolean>((resolve) => {
                pointer.resolveHit = resolve;
            });
            pointer.isDown = true;
            pointer.isDragging = false;
            pointer.isInside = true;
            pointer.isRequested = true;
            if (e.pointerType === "mouse") root.setPointerCapture?.(e.pointerId);
            wake();
        };

        const onPointerUp = (e: PointerEvent) => {
            // index.js onPointerUp: a short tap on the empty studio changes the colours.
            if (pointer.isDown && !pointer.isDragging && time - pointer.downTime < CLICK_TIME && e.type === "pointerup" && settings.cycle.isOnClick)
                pointer.hit.then((isHit) => {
                    if (!isHit) nextPalette();
                });
            pointer.isDown = false;
            pointer.isDragging = false;
            if (e.pointerType !== "mouse") pointer.isInside = false;
            wake();
        };

        const onPointerLeave = () => {
            pointer.isInside = false;
            wake();
        };

        const onScroll = () => {
            if (pointer.isInside) input.isDirty = true;
        };

        const onVisibility = () => {
            visible = !document.hidden && isOnScreen;
            if (visible) wake();
        };

        const onReducedMotion = () => onChange.current();

        let isOnScreen = true;
        const io = new IntersectionObserver((entries) => {
            isOnScreen = entries[entries.length - 1].isIntersecting;
            visible = !document.hidden && isOnScreen;
            if (visible) wake();
        });
        io.observe(root);

        const ro = new ResizeObserver((entries) => {
            const { width, height } = entries[entries.length - 1].contentRect;
            if (width <= 0 || height <= 0) return;
            W = width;
            H = height;
            const measured = root.getBoundingClientRect().width / W;
            if (Math.abs(measured - shown) > shown * 0.05) shown = measured;
            input.isDirty = pointer.isInside;
            if (!booted) boot().catch(() => {});
            wantResize = true;
            wake();
        });
        ro.observe(root);

        root.addEventListener("pointermove", onPointerMove);
        root.addEventListener("pointerdown", onPointerDown);
        root.addEventListener("pointerup", onPointerUp);
        root.addEventListener("pointercancel", onPointerUp);
        root.addEventListener("pointerleave", onPointerLeave);
        window.addEventListener("scroll", onScroll, { capture: true, passive: true });
        document.addEventListener("visibilitychange", onVisibility);
        reducedMotion.addEventListener?.("change", onReducedMotion);

        return () => {
            alive = false;
            onChange.current = () => {};
            cancelAnimationFrame(raf);
            window.clearTimeout(revealTimer);
            window.clearTimeout(rebuildTimer);
            ro.disconnect();
            io.disconnect();
            root.removeEventListener("pointermove", onPointerMove);
            root.removeEventListener("pointerdown", onPointerDown);
            root.removeEventListener("pointerup", onPointerUp);
            root.removeEventListener("pointercancel", onPointerUp);
            root.removeEventListener("pointerleave", onPointerLeave);
            window.removeEventListener("scroll", onScroll, { capture: true });
            document.removeEventListener("visibilitychange", onVisibility);
            reducedMotion.removeEventListener?.("change", onReducedMotion);
            cloth?.destroy();
            device?.destroy();
        };
    }, []);

    return (
        <div
            ref={rootRef}
            style={{
                ...style,
                aspectRatio: `${REF_W} / ${REF_H}`,
                background: ground,
                height: "100%",
                overflow: "hidden",
                position: "relative",
                touchAction: "pan-y",
                userSelect: "none",
                WebkitUserSelect: "none",
                width: "100%",
            }}
        >
            <canvas ref={canvasRef} aria-label="A clump of mirror-foil balloons floating in a single-colour studio" role="img" style={{ display: "block", height: "100%", inset: 0, opacity: 0, position: "absolute", width: "100%" }} />
        </div>
    );
}
