"use client";
import { Canvas } from "@react-three/fiber";
import { Calm } from "./Calm";
import { small } from "@/lib/motion";
import { Suspense } from "react";
import { Letters, Spine } from "./Spine";
import { Studio } from "./Studio";

export default function LabScene({ active, onReady }: { active: boolean; onReady: () => void }) {
  return (
    <Canvas
      aria-hidden
      dpr={small ? [1, 1.3] : [1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 28, position: [0, 0, 15], near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      eventSource={typeof document === "undefined" ? undefined : document.body}
      eventPrefix="client"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <Suspense fallback={null}><Calm />
        <Studio />
        <Spine />
        <Letters onReady={onReady} />
        <directionalLight position={[-4, 6, 6]} intensity={1.6} color="#eaf8ff" />
        <pointLight position={[3, -2, 4]} intensity={14} color="#5fb4cd" />
      </Suspense>
    </Canvas>
  );
}
