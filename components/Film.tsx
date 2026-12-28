"use client";
import { lazy, useEffect, useRef, useState } from "react";
import { Stage } from "./Stage";
import type { Reel } from "./scene/FilmScene";
import { toggleMotion, useStill } from "@/lib/motion";
import { asset } from "@/lib/store";

const FilmScene = lazy(() => import("./scene/FilmScene"));
const END = 3.4;
/** Remembered only while this page stays open. Nothing about the film is written to the device. */
let watched = false;

/** The opening: three and a half seconds, rendered live. It ends on a figure visitors can take apart by hand. */
export function Film({ onLog }: { onLog: () => void }) {
  const root = useRef<HTMLElement>(null), pane = useRef<HTMLDivElement>(null);
  const reel = useRef<Reel>({ t: 0, end: false, x: 0, y: 0, push: 0, out: 0, freeze: null });
  const still = useStill();
  const [over, setOver] = useState(false), [go, setGo] = useState<"" | "small" | "full">("");
  const replay = () => { if (still) toggleMotion(); Object.assign(reel.current, { t: 0, end: false }); setOver(false); };

  useEffect(() => {
    const r = reel.current, f = new URLSearchParams(location.search).get("film"); if (f) r.freeze = parseFloat(f);
    if (!f && (watched || matchMedia("(prefers-reduced-motion: reduce)").matches || scrollY > innerHeight * 0.4 || location.hash.length > 2)) r.t = END;
    setGo(matchMedia("(max-width: 900px), (pointer: coarse)").matches ? "small" : "full");
    let raf = 0, done = false;
    const tick = () => { const o = r.t >= END - 0.35; if (o !== done) { done = o; setOver(o); if (o) watched = true; } raf = requestAnimationFrame(tick); };
    tick();
    // If a device cannot start the film, the page never waits for it.
    const late = setTimeout(() => { if (r.t < 0.05 && r.freeze === null) r.t = END; }, 6000);
    const scroll = () => { const b = root.current?.getBoundingClientRect(); if (!b) return; r.out = Math.max(0, Math.min(1, -b.top / Math.max(1, b.height - innerHeight))); if (r.out > 0.1 && !r.end) r.t = END; };
    addEventListener("scroll", scroll, { passive: true }); scroll();
    return () => { clearTimeout(late); cancelAnimationFrame(raf); removeEventListener("scroll", scroll); };
  }, []);
  // The site's menu waits until the film has finished.
  useEffect(() => { document.documentElement.classList.toggle("film-on", !over); return () => document.documentElement.classList.remove("film-on"); }, [over]);

  const at = (e: React.PointerEvent) => { const b = pane.current!.getBoundingClientRect(), r = reel.current, x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2; r.push = Math.min(1.25, r.push + (e.type === "pointerdown" ? 0.7 : Math.hypot(x - r.x, y - r.y) * 1.6)); r.x = x; r.y = y; };
  const quiet = "min-h-12 px-3 text-[15px] font-medium text-ink hover:underline underline-offset-4 rounded-[2px] bg-[#dfe9ec]/85";
  return (
    <section ref={root} id="top" data-tone="light" className="relative h-[150svh] bg-[#dbeae5]">
      <div ref={pane} className={`sticky top-0 h-svh touch-pan-y overflow-hidden transition-colors duration-500 select-none ${over ? "bg-[#dfe9ec]" : "bg-[#010203]"}`} onPointerDown={at} onPointerMove={at}>
        <Stage fallback={<div className="absolute inset-0 grid place-items-center bg-[#dfe9ec]"><p aria-hidden className="display text-center text-[20vw] text-ink">FAI LAB</p></div>}>{(active) => go && <FilmScene reel={reel} active={active} small={go === "small"} />}</Stage>
        <span aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 h-[7svh] bg-gradient-to-t from-[#f0f9fa] to-transparent transition-opacity duration-700 ${over ? "opacity-100" : "opacity-0"}`} />
        <span aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#e6eef1] from-45% to-transparent transition-opacity duration-500 ${over ? "opacity-100" : "opacity-0"}`} />
        <h1 className="sr-only">FAI LAB</h1>
        <p className="sr-only">A silent opening film of three and a half seconds. The camera races along the arm of a woman whose body is covered in lines of recorded data. She leaps, opens into level plates of light and closes again, in front of the words We are data. She lands between two chrome rings beside the name FAI LAB.</p>
        <div className={`absolute inset-x-4 bottom-5 flex flex-col gap-4 transition-opacity duration-500 sm:inset-x-8 sm:bottom-8 md:flex-row md:items-end md:justify-between ${over ? "opacity-100" : "pointer-events-none opacity-0"}`} inert={!over}>
          <p className="max-w-[22ch] text-[clamp(1.25rem,2.2vw,2.1rem)] leading-[1.08] font-semibold tracking-[-.02em] text-ink max-md:hidden">Identity is not declared.<br />It is demonstrated.</p>
          <div className="flex flex-wrap items-center gap-2.5"><a href="#trial" className="btn btn-dark">Enter the lab</a><button onClick={onLog} className="btn bg-[#dfe9ec] text-ink shadow-[inset_0_0_0_1px_rgba(6,22,29,.6)] max-md:hidden">Log a data point</button><button onClick={replay} className={quiet}>Replay<span className="max-md:sr-only"> film</span></button><button onClick={toggleMotion} aria-pressed={still} className={quiet}>{still ? "Resume" : "Pause"}<span className="max-md:sr-only"> motion</span></button></div>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full z-10 h-[42svh] bg-gradient-to-b from-[#f0f9fa] via-[#f0f9fa]/45 via-40% to-transparent" />
    </section>
  );
}
