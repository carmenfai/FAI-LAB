"use client";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { EvidencePanel } from "./EvidencePanel";
import { Scale } from "./Scale";
import { experiments } from "@/content/experiments";
import { Link } from "@/lib/nav";
import { asset, lab, stage } from "@/lib/store";

const LabScene = lazy(() => import("./scene/LabScene"));
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** If WebGL is missing, the story still reads: a still X-ray takes the spine's place. */
class Fallback extends Component<{ children: ReactNode; onFail: () => void }, { dead: boolean }> {
  state = { dead: false };
  static getDerivedStateFromError() { return { dead: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() {
    return this.state.dead
      ? <img src={asset("plates/roll-down.jpg")} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60 mix-blend-screen" />
      : this.props.children;
  }
}

export function Story() {
  const root = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [predicted, setPredicted] = useState(8);
  const [actual, setActual] = useState(5);
  const [apply, setApply] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    setMounted(true);
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  useIso(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);
    mm.add({ wide: "(min-width: 900px)", narrow: "(max-width: 899px)" }, (ctx) => {
      const wide = !!ctx.conditions?.wide;
      const P = Math.PI;
      Object.assign(stage, { yaw: P * 0.86, spin: 1, roll: 0, x: wide ? -0.4 : 0, y: wide ? -2.55 : -1.75, z: 0, camZ: wide ? 15 : 19.5, light: 0, letters: 1, xray: 1, sway: 0, evidence: 0 });

      // Each chapter scrubs the shared stage from the previous pose to its own.
      const pose = (el: string, to: Partial<typeof stage>, start = "top bottom", end = "top 15%") =>
        gsap.to(stage, { ...to, ease: "none", immediateRender: false, overwrite: false, scrollTrigger: { trigger: el, start, end, scrub: true } });

      pose("#method", { letters: 0, spin: 0, yaw: P * 0.5, x: wide ? 2.1 : 0.2, y: wide ? -2.6 : -1.5, camZ: wide ? 14 : 19 });
      pose("#step-move", { roll: 1, x: wide ? 1.0 : -1.55, y: wide ? -1.7 : -0.7, camZ: wide ? 14.5 : 24 }, "top 80%", "bottom 95%");
      pose("#step-record", { roll: 0.12, yaw: P * 0.8, x: wide ? 1.25 : 0.5, y: -3.2, camZ: wide ? 5.6 : 7.6, xray: 0.55 }, "top bottom", "top 10%");
      pose("#step-compare", { roll: 0, yaw: P * 1.12, x: wide ? 2.4 : 0.2, y: wide ? -2.3 : -1.5, camZ: wide ? 14.5 : 19, xray: 1 }, "top bottom", "top 20%");
      pose("#step-apply", { yaw: P * 1.5, roll: 0.3, x: wide ? 2.0 : 0.6, y: wide ? -2.5 : -1.3 }, "top bottom", "top 20%");
      pose("#evidence", { light: 1, roll: 0, yaw: P * 0.92, x: wide ? 0 : 1.05, y: wide ? -2.35 : -0.7, camZ: wide ? 14.6 : 27 }, "top 85%", "top 5%");
      ScrollTrigger.create({ trigger: "#evidence", start: "top 60%", end: "bottom top", onToggle: (s) => { stage.evidence = s.isActive || s.progress === 1 ? 1 : 0; } });

      gsap.to("#bg-hero", { opacity: 0, ease: "none", scrollTrigger: { trigger: "#method", start: "top 90%", end: "top 20%", scrub: true } });
      gsap.fromTo("#bg-light", { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: "#evidence", start: "top 75%", end: "top 15%", scrub: true } });

      // Archivo has a width axis: each word is pulled from condensed to extended as it arrives.
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        gsap.utils.toArray<HTMLElement>("[data-stretch]").forEach((el) => {
          gsap.fromTo(el, { fontStretch: "62%" }, { fontStretch: "125%", ease: "none", scrollTrigger: { trigger: el, start: "top 100%", end: "top 45%", scrub: true } });
        });
    });
    return () => mm.revert();
  }, []);

  // Drag anywhere in the story to turn the spine.
  const drag = useRef<{ x: number } | null>(null);
  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || (e.target as HTMLElement).closest("a,button,input,textarea,p,h1,h2,label")) return;
    drag.current = { x: e.clientX };
  };
  useEffect(() => {
    const move = (e: PointerEvent) => { if (drag.current) { stage.drag += (e.clientX - drag.current.x) * 0.008; drag.current.x = e.clientX; } };
    const up = () => { drag.current = null; };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
  }, []);

  const gap = predicted - actual;
  const roll = experiments.find((x) => x.slug === "attention")!;
  const save = () => setSaved(lab.fileNew(roll, { predicted: String(predicted), exertion: String(actual), application: apply.trim(), testing: "Whether I can roll down one vertebra at a time." }));

  return (
    <div ref={root} id="trial" className="relative select-none" onPointerDown={down}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_70%_40%,#1d3038_0%,#0a1216_48%,#010101_100%)]" />
        <div id="bg-hero" className="grain absolute inset-0 bg-[linear-gradient(196deg,#dbeae5_0%,#a9c3c8_16%,#5c828e_38%,#24424d_62%,#0a161b_84%,#010101_100%)]" />
        <div id="bg-light" className="absolute inset-0 bg-[radial-gradient(80%_80%_at_50%_42%,#dff3fa_0%,#b4dbe9_52%,#7fb3c6_100%)] opacity-0">
          <div className="absolute inset-0 bg-[linear-gradient(#0d425414_1px,transparent_1px),linear-gradient(90deg,#0d425414_1px,transparent_1px)] bg-[size:36px_36px]" />
        </div>
        {mounted && (
          <Fallback onFail={() => setReady(false)}>
            <Suspense fallback={null}><LabScene active={active} onReady={onReady} /></Suspense>
          </Fallback>
        )}
      </div>

      <div className="relative z-10 -mt-[100svh]">
        {/* Opening */}
        <section data-tone="light" className="relative flex h-svh flex-col justify-end px-4 pb-7 sm:px-8 sm:pb-10">
          <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[56%] bg-[linear-gradient(0deg,#010101_38%,rgba(1,1,1,.8)_62%,transparent)] md:hidden" />
          <h2 className={ready ? "sr-only" : "display steel absolute inset-x-4 top-[24%] text-center text-[19vw] sm:inset-x-8 sm:text-[17vw]"}>FAI LAB</h2>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p className="max-w-[11ch] text-[clamp(2rem,4vw,3.6rem)] leading-[1.02] font-bold tracking-tight [font-stretch:112%]">Build the evidence.</p>
            <div className="max-w-[23rem]">
              <p className="text-synapse/90">Identity is not declared. It is demonstrated. FAI LAB is where you test, record and study the person you are becoming.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/experiments" className="btn btn-light">Enter the archive</Link>
                <Link href="/#method" className="btn btn-line">Run a test</Link>
              </div>
            </div>
          </div>
        </section>

        {/* The method, as one small experiment the visitor runs */}
        <div id="method" className="scroll-mt-0">
          <Step id="step-predict" word="Predict">
            <p>Doubt is a prediction, so write it down as one. Think about rolling your spine down one bone at a time, then set a number.</p>
            <div className="mt-6"><Scale id="predict" label="How hard will it be?" value={predicted} onChange={(n) => { setPredicted(n); setSaved(null); }} /></div>
          </Step>
          <Step id="step-move" word="Move" tall>
            <p>Stand up and follow the spine as you scroll. Your head goes first, then each vertebra waits for the one above it. There are twenty-four.</p>
            <p className="mt-4">The body is the laboratory. Movement is the method.</p>
          </Step>
          <Step id="step-record" word="Record">
            <p>Write down what happened while your body still remembers. A number and one honest line will do.</p>
            <div className="mt-6"><Scale id="actual" label="How hard was it?" value={actual} onChange={(n) => { setActual(n); setSaved(null); }} /></div>
          </Step>
          <Step id="step-compare" word="Analyze">
            <div className="flex items-end gap-5 font-black tabular-nums [font-stretch:125%]">
              <span className="text-7xl leading-[.8] opacity-40">{predicted}</span>
              <span className="mb-1.5 h-1 w-14 bg-current opacity-60" />
              <motion.span key={actual} initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="text-7xl leading-[.8]">{actual}</motion.span>
            </div>
            <p className="mt-6" aria-live="polite">
              {gap > 0 ? `You overestimated it by ${gap} ${gap === 1 ? "point" : "points"}. That gap is what doubt added.`
                : gap === 0 ? "You called it exactly. You know your body better than you think."
                : `It was ${-gap} ${gap === -1 ? "point" : "points"} harder than you expected, and you did it anyway.`}
            </p>
            <p className="mt-4">One repetition is one data point. It says more than any promise about it.</p>
          </Step>
          <Step id="step-apply" word="Apply">
            <label htmlFor="apply">{roll.application}</label>
            <textarea id="apply" rows={2} value={apply} onChange={(e) => { setApply(e.target.value); setSaved(null); }} placeholder="One place to try it" className="mt-3 w-full rounded-[3px] bg-synapse/12 p-3 placeholder:text-synapse/55" />
            {saved ? (
              <p className="mt-4" role="status">Filed as your first piece of evidence. <Link href={`/reports/${saved}`} className="font-semibold underline underline-offset-4">Open the report</Link></p>
            ) : (
              <button onClick={save} className="btn btn-light mt-4">File this experiment</button>
            )}
          </Step>
        </div>

        <EvidencePanel />
      </div>
    </div>
  );
}

function Step({ id, word, tall, children }: { id: string; word: string; tall?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={tall ? "h-[230svh]" : "h-[150svh]"}>
      <div className="sticky top-0 flex h-svh flex-col justify-between px-4 pt-20 pb-8 sm:px-8 sm:pb-12">
        <h2 data-stretch className="display steel -ml-[.04em] w-max pb-[.06em] text-[clamp(3rem,13.6vw,16rem)]">{word}</h2>
        <div className="max-w-[25rem] rounded-md max-md:bg-black/55 max-md:p-5 max-md:backdrop-blur-md md:text-lg">{children}</div>
      </div>
    </section>
  );
}
