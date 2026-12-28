"use client";
import { useSyncExternalStore } from "react";
/** Ambient movement (drifting, turning, breathing). Visitors can stop it at any time; the device's reduced-motion setting stops it from the start. */
let still = false;
const subs = new Set<() => void>();
if (typeof window !== "undefined") { const m = matchMedia("(prefers-reduced-motion: reduce)"); still = m.matches; m.addEventListener("change", () => { still = m.matches; subs.forEach((f) => f()); }); }
export const isStill = () => still;
export const toggleMotion = () => { still = !still; subs.forEach((f) => f()); };
export const useStill = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => still, () => false);

/** Phones and tablets get smaller drawing buffers. */
export const small = typeof window !== "undefined" && matchMedia("(max-width: 900px), (pointer: coarse)").matches;
