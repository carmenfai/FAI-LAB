"use client";
/** Shared state for the research chamber. Pages write poses; the render loop eases toward them. */
export const rest = {
  yaw: 0.45, spin: 1, camX: 0, camY: 0.1, camZ: 5, look: -0.13,
  contour: 0.12, scan: 1, cut: 2, ghost: 0, rings: 0, glass: 1, letters: 1, hall: 1, dim: 1, marks: 0,
};
export type Pose = typeof rest;
export const world: Pose = { ...rest };
export const live: Pose = { ...rest };
export const input = { drag: 0, velocity: 0, x: 0, y: 0 };

/** Which marker is being read, and where each one sits on screen (px). */
export const marks = [
  { id: "head", at: [0.0, 0.66, 0.03], name: "Head", note: "Attention is recorded first. Where you look decides what you notice." },
  { id: "shoulder", at: [0.165, 0.42, -0.05], name: "Shoulder", note: "The most mobile joint in the body. It trades stability for range." },
  { id: "breath", at: [-0.05, 0.22, 0.03], name: "Diaphragm", note: "The main muscle of the inhale. In Pilates, it sets the count." },
  { id: "spine", at: [0.0, 0.1, -0.03], name: "Lumbar spine", note: "Five vertebrae, the largest in the column. They carry the most load." },
  { id: "hip", at: [-0.13, -0.09, 0.02], name: "Hip", note: "A deep ball and socket. Strength here steadies everything above it." },
  { id: "knee", at: [0.093, -0.487, 0.07], name: "Knee", note: "It follows orders from the hip and the foot. Watch both." },
  { id: "foot", at: [-0.1, -0.93, 0.05], name: "Foot", note: "Twenty-six bones. Every standing experiment starts here." },
] as const;
export const markEls: Record<string, HTMLElement | null> = {};
export const status = { progress: 0, ready: false, failed: false };
const subs = new Set<() => void>();
export const onStatus = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const setStatus = (s: Partial<typeof status>) => { Object.assign(status, s); subs.forEach((f) => f()); };
