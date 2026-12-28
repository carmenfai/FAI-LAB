"use client";
import { MotionConfig, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Nav } from "./Nav";
import { QuickLog } from "./QuickLog";
import { World } from "./World";
import { startCloud } from "@/lib/cloud";
import { usePath } from "@/lib/nav";
import { tick } from "@/lib/sound";
import { useLab } from "@/lib/store";

/** A measuring ring that follows the pointer and opens over anything interactive. */
function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => { if (matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) setOn(true); }, []);
  useEffect(() => {
    if (!on) return;
    document.documentElement.classList.add("cursor-on");
    let x = -100, y = -100, cx = x, cy = y, raf = 0;
    const loop = () => { cx += (x - cx) * 0.28; cy += (y - cy) * 0.28; if (ref.current) ref.current.style.transform = `translate(${cx}px,${cy}px)`; raf = requestAnimationFrame(loop); };
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; const el = e.target as HTMLElement; ref.current!.dataset.over = el.closest("input,textarea,select") ? "field" : el.closest("a,button,[role=tab]") ? "yes" : ""; };
    const over = (e: PointerEvent) => { const t = (e.target as HTMLElement).closest?.("a,button"); if (t && !t.contains(e.relatedTarget as Node)) tick(); };
    const down = () => { ref.current!.dataset.down = "1"; tick(true); }, up = () => { ref.current!.dataset.down = ""; };
    addEventListener("pointermove", move); addEventListener("pointerover", over); addEventListener("pointerdown", down); addEventListener("pointerup", up); loop();
    return () => { cancelAnimationFrame(raf); document.documentElement.classList.remove("cursor-on"); removeEventListener("pointermove", move); removeEventListener("pointerover", over); removeEventListener("pointerdown", down); removeEventListener("pointerup", up); };
  }, [on]);
  return on ? (
    <div ref={ref} aria-hidden style={{ transform: "translate(-100px,-100px)" }} className="group pointer-events-none fixed top-0 left-0 z-[60] mix-blend-difference data-[over=field]:opacity-0">
      <span className="absolute -top-[3px] -left-[3px] h-1.5 w-1.5 rounded-full bg-white" />
      <span className="absolute -top-4 -left-4 h-8 w-8 rounded-full border border-white transition-transform duration-300 group-data-[down=1]:scale-75 group-data-[over=yes]:scale-[1.7]" />
    </div>
  ) : null;
}

export function Shell({ children }: { children: ReactNode }) {
  const { storage, loaded } = useLab();
  const path = usePath();
  const first = useRef(path);
  const moved = first.current !== path;
  useEffect(() => { if (moved) first.current = ""; }, [moved]);
  useEffect(() => {
    void startCloud();
    const move = (e: PointerEvent) => document.documentElement.style.setProperty("--mx", String(e.clientX / innerWidth));
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  // Eased scrolling for mouse wheels. Touch keeps the phone's own scrolling.
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let off = () => {};
    let dead = false;
    void import("lenis").then(({ default: Lenis }) => {
      if (dead) return;
      const l = new Lenis({ lerp: 0.11, anchors: true });
      l.on("scroll", ScrollTrigger.update);
      const f = (t: number) => l.raf(t * 1000);
      gsap.ticker.add(f); gsap.ticker.lagSmoothing(0);
      off = () => { gsap.ticker.remove(f); l.destroy(); };
    });
    return () => { dead = true; off(); };
  }, [path]);
  return (
    <MotionConfig reducedMotion="user">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="press" x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB">
          <feComponentTransfer in="SourceAlpha" result="s"><feFuncA type="linear" slope="5" /></feComponentTransfer>
          <feOffset in="s" dx="1" dy="2.5" result="lo" /><feGaussianBlur in="lo" stdDeviation="1.1" result="lob" /><feComposite in="lob" in2="s" operator="out" result="rimLight" />
          <feFlood floodColor="#f7ffff" floodOpacity=".95" /><feComposite in2="rimLight" operator="in" result="hi" />
          <feOffset in="s" dx="2" dy="5" result="in1" /><feGaussianBlur in="in1" stdDeviation="3" result="in2" /><feComposite in="s" in2="in2" operator="out" result="innerShade" />
          <feFlood floodColor="#0b1215" floodOpacity=".92" /><feComposite in2="innerShade" operator="in" result="lo2" />
          <feMerge><feMergeNode in="hi" /><feMergeNode in="SourceGraphic" /><feMergeNode in="lo2" /></feMerge>
        </filter>
      </svg>
      <a href="#main" className="sr-only z-[70] bg-white p-3 text-black focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <World />
      <Nav />
      <QuickLog />
      <main id="main" className="relative z-20">{children}</main>
      {/* Between pages, the shutter lifts */}
      {(moved || first.current === "") && <motion.div key={path} aria-hidden initial={{ clipPath: "inset(0 0 0% 0)" }} animate={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.75, ease: [0.75, 0, 0.18, 1] }} className="pointer-events-none fixed inset-0 z-30 border-b-2 border-white bg-[linear-gradient(180deg,#eef7f8,#a8c9d2)]" />}
      <Cursor />
      {loaded && !storage && <p role="alert" className="fixed inset-x-0 bottom-0 z-50 bg-synapse px-4 py-3 text-center font-medium text-black">This browser is blocking storage, so reports will be lost when you leave. Download a PDF to keep one.</p>}
    </MotionConfig>
  );
}
