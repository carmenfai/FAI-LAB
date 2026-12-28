"use client";
import { lazy, useCallback, useEffect, useRef, useState } from "react";
import { Stage } from "./Stage";
import { CUT, type Reel } from "./scene/FilmScene";
import { toggleMotion, useStill } from "@/lib/motion";
import { asset } from "@/lib/store";

const FilmScene = lazy(() => import("./scene/FilmScene"));
const lines = [
  { from: CUT.a + 1.7, to: CUT.b - 0.35, text: "Intention leaves no record." },
  { from: CUT.b + 0.8, to: CUT.c - 0.35, text: "Movement does." },
  { from: CUT.c + 0.6, to: CUT.d - 0.3, text: "Repeated, the record becomes evidence." },
];
/** Remembered only while this page stays open. Nothing about the film is written to the device. */
let watched = false;
const joints = ["Shoulder", "Elbow", "Hip", "Knee"];

/** The opening film, rendered live. It ends on a screen you can work: a bar that measures whatever it passes over. */
export function Film({ onLog }: { onLog: () => void }) {
  const root = useRef<HTMLElement>(null), pane = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), marks = useRef<(HTMLDivElement | null)[]>([]);
  const reel = useRef<Reel>({ t: 0, end: false, x: 0, y: 0, held: -99, scan: 0, out: 0, freeze: null, marks: [] });
  const still = useStill();
  const [line, setLine] = useState(-1), [over, setOver] = useState(false), [go, setGo] = useState(false);
  const skip = useCallback(() => { const r = reel.current; if (!r.end) { r.t = CUT.done; } }, []);
  const replay = () => { if (still) toggleMotion(); Object.assign(reel.current, { t: 0, end: false }); setOver(false); };

  useEffect(() => {
    const r = reel.current; const seen = watched;
    const f = new URLSearchParams(location.search).get("film"); if (f) r.freeze = parseFloat(f);
    if (!f && (seen || matchMedia("(prefers-reduced-motion: reduce)").matches || scrollY > innerHeight * 0.4 || location.hash.length > 2)) r.t = CUT.done;
    setGo(true);
    let raf = 0, was = -2, done = false;
    const tick = () => {
      const i = r.t >= CUT.d ? -1 : lines.findIndex((l) => r.t >= l.from && r.t < l.to); if (i !== was) { was = i; setLine(i); }
      const o = r.t >= CUT.done - 1.1; if (o !== done) { done = o; setOver(o); if (o) watched = true; }
      const live = r.t > CUT.d + 0.9 && r.out < 0.35; if (bar.current) { bar.current.style.opacity = live ? "1" : "0"; bar.current.style.transform = `translateX(${r.scan * (pane.current?.clientWidth ?? 0)}px)`; }
      marks.current.forEach((el, n) => { const m = r.marks[n]; if (!el || !m) return; const on = o && live && m.x < r.scan - 0.012 && (n % 2 ? true : m.x * pane.current!.clientWidth > 128); el.style.opacity = on ? "1" : "0"; el.style.transform = `translate(${m.x * pane.current!.clientWidth}px, ${m.y * pane.current!.clientHeight}px)`; el.querySelector("b")!.textContent = `${Math.round(m.v)}°`; });
      raf = requestAnimationFrame(tick);
    };
    tick();
    const scroll = () => { const b = root.current?.getBoundingClientRect(); if (!b) return; const p = Math.max(0, Math.min(1, -b.top / Math.max(1, b.height - innerHeight))); r.out = p; if (p > 0.12) skip(); };
    addEventListener("scroll", scroll, { passive: true }); scroll();
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", scroll); };
  }, [skip]);
  // The site's menu waits in the dark until the film has finished.
  useEffect(() => { document.documentElement.classList.toggle("film-on", !over); return () => document.documentElement.classList.remove("film-on"); }, [over]);

  const at = (e: React.PointerEvent) => { const b = pane.current!.getBoundingClientRect(), r = reel.current; r.x = ((e.clientX - b.left) / b.width) * 2 - 1; r.y = 1 - ((e.clientY - b.top) / b.height) * 2; r.held = performance.now() / 1000; };
  return (
    <section ref={root} id="top" data-tone="dark" className="relative h-[175svh] bg-black">
      <div ref={pane} className="sticky top-0 h-svh touch-pan-y overflow-hidden bg-[#010203] select-none" onPointerDown={at} onPointerMove={at}>
        <Stage fallback={<div className="absolute inset-0 grid place-items-center bg-[radial-gradient(50%_60%_at_50%_45%,#cfe3e9,#4d6a74_60%,#010203)]"><img src={asset("plates/swan.jpg")} alt="" className="w-full max-w-3xl opacity-70 mix-blend-multiply" /></div>}>{(active) => go && <FilmScene reel={reel} active={active} />}</Stage>
        <div aria-hidden className="grain pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(1,2,3,.86),rgba(1,2,3,.45)_8%,transparent_17%),radial-gradient(110%_90%_at_50%_46%,transparent_52%,rgba(1,2,3,.72))]" />
        <div ref={bar} aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-0 opacity-0 transition-opacity duration-500"><span className="absolute inset-y-0 -left-px w-[2px] bg-[linear-gradient(180deg,transparent,#fff_12%,#fff_88%,transparent)] shadow-[0_0_16px_3px_rgba(190,236,250,.6),0_0_60px_12px_rgba(120,200,225,.2)]" /></div>
        {joints.map((j, n) => <div key={j} ref={(e) => { marks.current[n] = e; }} aria-hidden className={`pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity duration-300 ${n % 2 ? "" : ""}`}><span className="absolute -top-1 -left-1 h-2 w-2 rounded-full border border-white bg-black" /><span className={`absolute top-0 h-px w-9 bg-white/70 ${n % 2 ? "left-1" : "right-1"}`} /><span className={`absolute -top-3 text-[13px] leading-tight whitespace-nowrap text-synapse ${n % 2 ? "left-12" : "right-12 text-right"}`}>{j} <b className="tabular-nums">000°</b></span></div>)}

        {/* Letterbox */}
        <span aria-hidden className={`absolute inset-x-0 top-0 bg-black transition-[height] duration-[1400ms] ease-[cubic-bezier(.7,0,.2,1)] ${over ? "h-0" : "h-[9svh]"}`} /><span aria-hidden className={`absolute inset-x-0 bottom-0 bg-black transition-[height] duration-[1400ms] ease-[cubic-bezier(.7,0,.2,1)] ${over ? "h-0" : "h-[13svh]"}`} />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[4.6svh] px-4 text-center">{lines.map((l, i) => <p key={l.text} className={`absolute inset-x-4 bottom-0 text-[clamp(1.05rem,1.7vw,1.6rem)] font-medium tracking-[-.01em] text-white transition-opacity duration-700 ${line === i ? "opacity-100" : "opacity-0"}`}>{l.text}</p>)}</div>
        {!over && go && <div className="absolute top-0 right-2 z-10 flex sm:right-5"><button onClick={toggleMotion} className="min-h-12 px-3 text-[15px] font-medium text-white/85 hover:text-white">{still ? "Play film" : "Pause film"}</button><button onClick={skip} className="min-h-12 px-3 text-[15px] font-medium text-white/85 hover:text-white">Skip film</button></div>}

        <h1 className="sr-only">FAI LAB</h1>
        <p className="sr-only">A silent opening film. A woman in silhouette stands in a doorway of light, presses up into a Pilates swan, then appears six times along a curved screen in six moments of one standing roll-up. A bar of light turns her silhouette into measured contour lines and reveals the name FAI LAB. Its captions read: {lines.map((l) => l.text).join(" ")}</p>
        <div className={`absolute inset-x-4 bottom-5 flex flex-col gap-4 transition-opacity delay-300 duration-1000 sm:inset-x-8 sm:bottom-8 md:flex-row md:items-end md:justify-between ${over ? "opacity-100" : "pointer-events-none opacity-0"}`} inert={!over}>
          <p className="max-w-[22ch] text-[clamp(1.25rem,2.2vw,2.1rem)] leading-[1.08] font-semibold tracking-[-.02em] text-white max-md:hidden">Identity is not declared.<br />It is demonstrated.</p>
          <div className="flex flex-wrap items-center gap-2.5"><a href="#trial" className="btn btn-light">Enter the lab</a><button onClick={onLog} className="btn btn-line max-md:hidden">Log a data point</button><button onClick={replay} className="min-h-12 px-3 text-[15px] font-medium text-white/85 hover:text-white">Replay<span className="max-md:sr-only"> film</span></button><button onClick={toggleMotion} aria-pressed={still} className="min-h-12 px-3 text-[15px] font-medium text-white/85 hover:text-white">{still ? "Resume" : "Pause"}<span className="max-md:sr-only"> motion</span></button></div>
        </div>
      </div>
    </section>
  );
}
