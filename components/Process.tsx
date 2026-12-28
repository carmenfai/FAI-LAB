"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { stages } from "@/content/process";
import { world } from "@/lib/world";

/** The research loop as a dial. Turn it by tapping, dragging or arrow keys; the specimen responds. */
export function Process({ base, className = "" }: { base: Partial<typeof world>; className?: string }) {
  const [i, setI] = useState(0);
  const [live, setLive] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const s = stages[i];
  useEffect(() => { const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: "-35% 0px -35% 0px" }); io.observe(box.current!); return () => io.disconnect(); }, []);
  useEffect(() => { if (live) Object.assign(world, { ghost: 0, rings: 0, cut: 2, marks: 0 }, base, s.pose); }, [live, i]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (n: number) => setI((n + 6) % 6);
  const R = 42;
  const pt = (n: number, r = R) => { const a = (n / 6) * Math.PI * 2 - Math.PI / 2; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; };
  const turn = useRef(false);
  const aim = (e: React.PointerEvent<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(); const a = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) + Math.PI / 2; setI(((Math.round((a / (Math.PI * 2)) * 6) % 6) + 6) % 6); };
  return (
    <div ref={box} className={`grid gap-6 md:grid-cols-[minmax(0,23rem)_minmax(0,24rem)] md:items-end md:justify-between ${className}`} onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); go(i + 1); } if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(i - 1); } }}>
      <div className="relative order-2 mx-auto aspect-square w-[min(76vw,23rem)] touch-none select-none md:order-1 md:mx-0"
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button")) return; turn.current = true; e.currentTarget.setPointerCapture(e.pointerId); aim(e); }} onPointerMove={(e) => { if (turn.current) aim(e); }} onPointerUp={() => { turn.current = false; }} onPointerCancel={() => { turn.current = false; }}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 overflow-visible" aria-hidden>
          <circle cx="50" cy="50" r={R} fill="none" stroke="white" strokeOpacity=".3" strokeWidth=".3" />
          {Array.from({ length: 72 }, (_, n) => { const [x, y] = pt(n / 12, R + 3), [u, v] = pt(n / 12, R + (n % 12 === 0 ? 6 : 4.3)); return <line key={n} x1={x} y1={y} x2={u} y2={v} stroke="white" strokeOpacity={n % 12 === 0 ? 0.9 : 0.35} strokeWidth=".3" />; })}
          <motion.circle cx="50" cy="50" r={R} fill="none" stroke="white" strokeWidth="1" pathLength={1} strokeDasharray="1" transform="rotate(-90 50 50)" initial={false} animate={{ strokeDashoffset: 1 - i / 6 }} transition={{ type: "spring", stiffness: 90, damping: 20 }} />
          <motion.g initial={false} animate={{ rotate: i * 60 }} transition={{ type: "spring", stiffness: 90, damping: 18 }} style={{ originX: "50px", originY: "50px", transformBox: "view-box" as never }}><line x1="50" y1="30" x2="50" y2="11" stroke="white" strokeWidth=".6" /></motion.g>
        </svg>
        {stages.map((x, n) => { const [l, t] = pt(n); return (
          <button key={x.name} onClick={() => setI(n)} aria-pressed={n === i} aria-label={`${n + 1}. ${x.name}`} className="absolute grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `${l}%`, top: `${t}%` }}>
            <span className={`grid h-9 w-9 place-items-center rounded-full border text-[15px] font-bold tabular-nums transition-colors duration-300 ${n === i ? "border-white bg-white text-black" : "border-white/45 bg-[#0a0d0f] text-white hover:border-white"}`}>{n + 1}</span>
          </button>); })}
        <span className="pointer-events-none absolute inset-0 grid place-items-center text-[clamp(4rem,17vw,6.6rem)] leading-none font-medium tracking-[-.06em] tabular-nums [font-stretch:125%]">0{i + 1}</span>
      </div>
      <div className="order-1 min-h-[12.5rem] max-md:-mx-4 max-md:bg-[#010101]/65 max-md:p-4 max-md:backdrop-blur-sm md:order-2" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
            <h3 className="head text-[clamp(1.9rem,4.4vw,3.7rem)]">{s.name}</h3>
            <p className="mt-3 text-xl font-semibold">{s.line}</p>
            <p className="mt-2 max-w-[42ch] text-synapse/80">{s.detail}</p>
          </motion.div>
        </AnimatePresence>
        <button onClick={() => go(i + 1)} className="mt-4 min-h-11 font-semibold"><span className="under pb-0.5">Next: {stages[(i + 1) % 6].name}</span></button>
      </div>
    </div>
  );
}
