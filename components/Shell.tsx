"use client";
import { MotionConfig } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import { Nav } from "./Nav";
import { startCloud } from "@/lib/cloud";
import { useLab } from "@/lib/store";

/** Wraps every page: navigation, the pressed-metal filter, pointer light and account sync. */
export function Shell({ children }: { children: ReactNode }) {
  const { storage, loaded } = useLab();
  useEffect(() => {
    void startCloud();
    const move = (e: PointerEvent) => document.documentElement.style.setProperty("--mx", String(e.clientX / innerWidth));
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="press" x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB">
          <feComponentTransfer in="SourceAlpha" result="s"><feFuncA type="linear" slope="5" /></feComponentTransfer>
          <feOffset in="s" dx="1" dy="2.5" result="lo" />
          <feGaussianBlur in="lo" stdDeviation="1.1" result="lob" />
          <feComposite in="lob" in2="s" operator="out" result="rimLight" />
          <feFlood floodColor="#f7ffff" floodOpacity=".95" />
          <feComposite in2="rimLight" operator="in" result="hi" />
          <feOffset in="s" dx="2" dy="5" result="in1" />
          <feGaussianBlur in="in1" stdDeviation="3" result="in2" />
          <feComposite in="s" in2="in2" operator="out" result="innerShade" />
          <feFlood floodColor="#0b1a20" floodOpacity=".92" />
          <feComposite in2="innerShade" operator="in" result="lo2" />
          <feMerge><feMergeNode in="hi" /><feMergeNode in="SourceGraphic" /><feMergeNode in="lo2" /></feMerge>
        </filter>
      </svg>
      <Nav />
      <main>{children}</main>
      {loaded && !storage && <p role="alert" className="fixed inset-x-0 bottom-0 z-50 bg-synapse px-4 py-3 text-center font-medium text-black">This browser is blocking storage, so reports will be lost when you leave. Download a PDF to keep one.</p>}
    </MotionConfig>
  );
}
