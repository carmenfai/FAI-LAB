"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { isStill } from "@/lib/motion";
/** Shared housekeeping for every scene: holds the clock while motion is off, and lowers the drawing resolution on a device that is struggling. */
export function Calm() {
  const at = useRef<number | null>(null), slow = useRef({ n: 0, ms: 0, cuts: 0 }), setDpr = useThree((s) => s.setDpr);
  useFrame(({ clock, viewport }, dt) => {
    const s = slow.current;
    if (dt < 0.25 && s.cuts < 3) { s.n++; s.ms += dt; if (s.n >= 40) { if (s.ms / s.n > 0.03 && viewport.dpr > 0.8) { s.cuts++; setDpr(Math.max(0.75, viewport.dpr * 0.78)); } s.n = 0; s.ms = 0; } }
    if (!isStill()) { at.current = null; return; }
    at.current ??= clock.elapsedTime; clock.elapsedTime = at.current;
  }, -50);
  return null;
}
