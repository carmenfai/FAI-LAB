"use client";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { isStill } from "@/lib/motion";
/** Holds a scene's clock while motion is off. Anything a visitor drags or scrolls keeps working. */
export function Calm() {
  const at = useRef<number | null>(null);
  useFrame(({ clock }) => { if (!isStill()) { at.current = null; return; } at.current ??= clock.elapsedTime; clock.elapsedTime = at.current; }, -50);
  return null;
}
