"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lazy, useEffect, useRef } from "react";
import { Stage } from "./Stage";
const RoomScene = lazy(() => import("./scene/RoomScene"));

export function Room() {
  const ref = useRef<HTMLElement>(null), at = useRef(0);
  useEffect(() => { gsap.registerPlugin(ScrollTrigger); const s = ScrollTrigger.create({ trigger: ref.current, start: "top 40%", end: "bottom bottom", onUpdate: (t) => { at.current = t.progress; } }); return () => s.kill(); }, []);
  return (
    <section ref={ref} aria-label="Identity is not declared. It is demonstrated." data-tone="light" className="relative z-10 h-[260svh] bg-[#9fb0b4]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <Stage fallback={<div className="plate grid h-full place-items-center p-6 text-ink"><p className="display pressed text-[9vw]">Identity is not declared. It is demonstrated.</p></div>}>{(active) => <RoomScene at={at} active={active} />}</Stage>
        <h2 className="sr-only">Identity is not declared. It is demonstrated.</h2>
      </div>
    </section>
  );
}
