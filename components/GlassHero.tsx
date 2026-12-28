"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Focus } from "./Focus";
import type { Touch } from "./scene/GlassScene";
import { Stage } from "./Stage";
import { asset } from "@/lib/store";

const GlassScene = lazy(() => import("./scene/GlassScene"));
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

const BIG = "absolute inset-x-3 bottom-[8.5rem] text-[35.5vw] leading-[.72] font-black tracking-[-.065em] [font-stretch:125%] sm:inset-x-6 sm:bottom-[6.6rem] md:text-[20.4vw] max-md:flex max-md:flex-col";
export function GlassHero({ onLog }: { onLog: () => void }) {
  const root = useRef<HTMLElement>(null), pane = useRef<HTMLDivElement>(null);
  const touch = useRef<Touch>({ x: 0.5, y: 0.5, on: false, used: -1, flood: 0 });
  const [ready, setReady] = useState(false), [used, setUsed] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const at = (e: React.PointerEvent) => { const r = pane.current!.getBoundingClientRect(); touch.current.x = (e.clientX - r.left) / r.width; touch.current.y = 1 - (e.clientY - r.top) / r.height; };
  useIso(() => {
    gsap.registerPlugin(ScrollTrigger);
    const c = gsap.context(() => {
      ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (s) => { touch.current.flood = Math.max(0, (s.progress - 0.18) / 0.62); } });
      gsap.fromTo("#hero-one", { opacity: 1 }, { opacity: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "+=55%", scrub: true } });
      gsap.fromTo("#hero-two", { opacity: 0, y: 60 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top -75%", end: "top -125%", scrub: true } });
    }, root);
    return () => c.revert();
  }, []);
  // Difference mode decides light or dark; the tint layer above it keeps every tone in the ice range.
  const word = (<h1 aria-label="FAI LAB" className={BIG}><span className="md:hidden"><Focus>FAI</Focus></span><span className="mt-[.1em] md:hidden"><Focus>LAB</Focus></span><span className="hidden whitespace-nowrap md:block"><Focus>FAI LAB</Focus></span></h1>);
  return (
    <section ref={root} id="top" data-tone="light" className="relative h-[260svh] bg-[#010405]">
      <span aria-hidden data-tone="dark" className="absolute inset-x-0 top-[92svh] bottom-0" />
      <div ref={pane} className="sticky top-0 h-svh touch-pan-y overflow-hidden bg-[radial-gradient(70%_70%_at_50%_40%,#f1f8f8,#c5d9dd_60%,#8fb0b8)] select-none"
        onPointerDown={(e) => { at(e); touch.current.on = true; setUsed(true); }}
        onPointerMove={(e) => { at(e); if (e.pointerType === "mouse") { touch.current.on = true; if (!used) setUsed(true); } }}
        onPointerUp={(e) => { if (e.pointerType !== "mouse") touch.current.on = false; }} onPointerCancel={() => { touch.current.on = false; }} onPointerLeave={() => { touch.current.on = false; }}>
        <Stage fallback={<img src={asset("plates/swan.jpg")} alt="" className="print absolute inset-0 h-full w-full object-cover invert" />}>{(active) => <GlassScene touch={touch} active={active} onReady={onReady} />}</Stage>
        {/* White type in difference mode: ink on frost, light on the cleared glass */}
        <div id="hero-one" className="pointer-events-none absolute inset-0 text-[#d9f7ff] mix-blend-difference">
          {word}
          <p className="absolute top-20 left-4 max-w-[15ch] text-[clamp(1.35rem,2.5vw,2.3rem)] leading-[1.03] font-semibold tracking-[-.025em] sm:left-8">Your first touch is your first data point.</p>
          <p className={`absolute top-20 right-4 text-right text-[15px] transition-opacity duration-700 sm:right-8 ${ready && !used ? "opacity-100" : "opacity-0"}`}>Clear the glass<br />with your hand</p>
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[#6d929b] opacity-80 mix-blend-color" />
        <div id="hero-two" className="pointer-events-none absolute inset-x-4 bottom-[8.5rem] text-synapse opacity-0 sm:inset-x-8">
          <p className="head max-w-[9ch] text-[clamp(3rem,12.4vw,13.6rem)]">We are all data.</p>
        </div>
        <div className="absolute inset-x-4 bottom-6 flex items-center justify-between gap-4 sm:inset-x-8">
          <button onClick={onLog} className="btn bg-ink text-white hover:bg-[#17414f]">Log a data point</button>
          <a href="#trial" className="btn bg-white/60 text-ink backdrop-blur-md hover:bg-white">Run a test</a>
        </div>
      </div>
    </section>
  );
}
