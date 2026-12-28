"use client";
import { AnimatePresence, motion } from "framer-motion";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { PdfButton } from "./PdfButton";
import { experiments } from "@/content/experiments";
import { Link } from "@/lib/nav";

const KitScene = lazy(() => import("./scene/KitScene"));
const kit = [
  { id: "film", name: "The film", line: "One movement, taught as a test. Each film isolates a single principle, so your attention has somewhere specific to go.", points: ["Searchable by division and principle", "Equipment and preparation listed first", "Linked to related experiments"] },
  { id: "report", name: "The report", line: "Ten sections, from hypothesis to next trial. The structure is scientific. The subject is you.", points: ["Completed on any screen, saved as you write", "Resume an open report at any time", "Print a blank copy or download your own"] },
  { id: "file", name: "The Subject File", line: "Every report joins one archive. In six months you will be able to cite what changed, and when.", points: ["Trends in repetitions, duration and load", "Your conclusions, as you wrote them at the time", "The whole archive as one PDF"] },
] as const;

export function Kit() {
  const [i, setI] = useState(0);
  const p = kit[i];
  const box = useRef<HTMLDivElement>(null), spin = useRef(0), last = useRef<number | null>(null);
  const [near, setNear] = useState(false), [active, setActive] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { setActive(e.isIntersecting); if (e.isIntersecting) setNear(true); }, { rootMargin: "300px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  return (
    <section id="kit" data-tone="light" className="grain relative z-10 overflow-hidden bg-[linear-gradient(200deg,#cfdfe2_0%,#8fabb3_60%,#5d7f8b_100%)] text-ink">
      <div className="relative z-10 px-4 pt-24 pb-16 sm:px-8 sm:pt-32 sm:pb-24">
        <h2 className="display text-[clamp(2.3rem,8.2vw,9rem)]">What a session leaves behind</h2>
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-end">
          <div ref={box} className="relative h-[92vw] max-h-[720px] cursor-grab active:cursor-grabbing lg:h-[42vw]"
            onPointerDown={(e) => { last.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { if (last.current !== null) { spin.current += (e.clientX - last.current) * 0.012; last.current = e.clientX; } }}
            onPointerUp={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }}>
            {near && <Suspense fallback={null}><KitScene id={p.id} spin={spin} active={active} /></Suspense>}
            <p className="pointer-events-none absolute bottom-0 left-0 text-sm font-medium">Drag to turn</p>
          </div>
          <div>
            <div role="tablist" aria-label="What a session leaves behind" className="border-t-2 border-ink">
              {kit.map((x, n) => (
                <button key={x.id} id={`kit-${x.id}`} role="tab" tabIndex={n === i ? 0 : -1} aria-controls="kit-panel" onKeyDown={(e) => { const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const m = (n + d + kit.length) % kit.length; spin.current = 0; setI(m); document.getElementById(`kit-${kit[m].id}`)?.focus(); }} aria-selected={n === i} onClick={() => { spin.current = 0; setI(n); }} className={`block w-full border-b-2 border-ink py-3.5 text-left text-2xl font-extrabold tracking-tight transition-[opacity,font-stretch] duration-300 sm:text-3xl ${n === i ? "[font-stretch:122%]" : "opacity-80 [font-stretch:100%] hover:opacity-100"}`}>{x.name}</button>
              ))}
            </div>
            <div className="min-h-[18rem] pt-5 sm:min-h-[16rem]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={p.id} id="kit-panel" role="tabpanel" aria-labelledby={`kit-${p.id}`} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
                  <p className="text-lg font-medium">{p.line}</p>
                  <ul className="mt-4 space-y-1.5">{p.points.map((t) => <li key={t} className="flex gap-3"><span className="mt-[.7em] h-[3px] w-4 shrink-0 bg-ink" />{t}</li>)}</ul>
                </motion.div>
              </AnimatePresence>
            </div>
            {p.id === "film" && <Link href="/experiments" className="btn btn-dark w-full">Browse the experiments</Link>}
            {p.id === "report" && <PdfButton className="btn btn-dark w-full" make={async () => (await import("@/lib/pdf")).reportPdf(experiments[0], null)}>Download a blank report</PdfButton>}
            {p.id === "file" && <Link href="/subject-files" className="btn btn-dark w-full">Open your Subject File</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}
