"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Divisions } from "./Divisions";
import { Footer } from "./Footer";
import { Process } from "./Process";
import { Clear } from "./World";
import { code } from "@/content/experiments";
import { measures } from "@/content/report";
import { Link, useGo } from "@/lib/nav";
import { asset, lab, useCatalog, useReports } from "@/lib/store";
import { summary } from "@/lib/stats";
import { rest, world, type Pose } from "@/lib/world";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const pad = (n: number) => String(n).padStart(3, "0");

/** A number that runs up to its value when it comes into view. */
export function Count({ to, digits = 0 }: { to: number; digits?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!, show = (n: number) => { el.textContent = Math.round(n).toLocaleString("en-US").padStart(digits, "0"); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return show(to);
    show(0);
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); const o = { n: 0 }; gsap.to(o, { n: to, duration: 1.4, ease: "power3.out", onUpdate: () => show(o.n) }); }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [to, digits]);
  return <span ref={ref} className="tabular-nums">{String(to).padStart(digits, "0")}</span>;
}

export default function Home() {
  const root = useRef<HTMLDivElement>(null);
  const { filed } = useReports();
  const all = useCatalog();
  const s = summary(filed, all);
  const go = useGo();
  const foundation = all.find((x) => x.slug === "foundation");
  const [plank, setPlank] = useState("");

  useIso(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);
    mm.add({ wide: "(min-width: 900px)", narrow: "(max-width: 899px)" }, (c) => {
      const w = !!c.conditions?.wide;
      const hero: Partial<Pose> = { ...rest, camZ: w ? 5 : 6.1, camY: 0.1, look: w ? -0.13 : 0.28, marks: w ? 1 : 0, yaw: 0.45 };
      Object.assign(world, rest, hero);
      const to = (el: string, p: Partial<Pose>, start = "top bottom", end = "top 10%") => gsap.to(world, { ...p, ease: "none", immediateRender: false, scrollTrigger: { trigger: el, start, end, scrub: true } });
      to("#premise", { camZ: w ? 1.75 : 2.7, look: w ? 0.3 : 0.24, camY: 0.36, camX: w ? -0.24 : 0, contour: 1, scan: 1.5, letters: 0, glass: 0, spin: 0.35, marks: 0.35, hall: 0.5 });
      to("#premise-b", { camZ: w ? 1.2 : 1.9, look: 0.02, camY: 0.05, camX: w ? -0.3 : 0, cut: 0.34, marks: 1 }, "top bottom", "top 30%");
      to("#loop", { camZ: w ? 4.5 : 5.6, look: w ? -0.1 : -0.5, camY: 0.05, camX: 0, glass: 1, hall: 1, contour: 0.4, cut: 2, marks: 0, spin: 0.7, scan: 1 });
      to("#final", { ...rest, camZ: w ? 5.5 : 6.4, look: w ? 0.12 : 0.1, camY: -0.35, letters: 0, marks: 0, spin: 0.8, contour: 0.3 }, "top bottom", "top 20%");
      // Coming back up to the opening restores it exactly.
      ScrollTrigger.create({ trigger: "#premise", start: "top bottom", onLeaveBack: () => Object.assign(world, rest, hero) });
      gsap.fromTo("#hero-copy", { opacity: 1, y: 0 }, { opacity: 0, y: -60, ease: "none", scrollTrigger: { trigger: "#premise", start: "top 95%", end: "top 45%", scrub: true } });
      gsap.utils.toArray<HTMLElement>("[data-stretch]").forEach((el) => gsap.fromTo(el, { fontStretch: "62%" }, { fontStretch: "125%", ease: "none", scrollTrigger: { trigger: el, start: "top 100%", end: "top 42%", scrub: true } }));
      gsap.fromTo("#evidence-line circle", { opacity: 0.12 }, { opacity: 1, stagger: 0.03, ease: "none", scrollTrigger: { trigger: "#evidence-line", start: "top 85%", end: "top 30%", scrub: true } });
      gsap.fromTo("#evidence-line path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: "#evidence-line", start: "top 85%", end: "top 25%", scrub: true } });
    });
    return () => mm.revert();
  }, []);

  const start = () => { if (!foundation) return; const id = lab.begin(foundation); if (plank) lab.set(id, "b_plank", plank); go(`/reports/${id}`); };

  return (
    <div ref={root} id="top">
      {/* 3D hero */}
      <Clear className="h-svh" as="header">
        <div id="hero-copy" className="flex h-full flex-col justify-end px-4 pb-6 sm:px-8 sm:pb-9">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-[linear-gradient(0deg,#040506_8%,transparent)]" />
          <h1 className="sr-only">FAI LAB. The Human Experiment.</h1>
          <div className="grid items-end gap-x-8 gap-y-5 md:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <p aria-hidden className="text-[clamp(1.7rem,3.3vw,3.1rem)] leading-[.96] font-semibold tracking-[-.035em] [font-stretch:118%]">The Human<br />Experiment.</p>
              <p className="mt-4 max-w-[34ch] text-synapse/85">A research platform for the deliberate construction of human potential.</p>
              <Link href="/lab" className="btn btn-light mt-6">Enter the lab</Link>
            </div>
            <dl className="hidden text-[15px] md:block">
              {[["Subject no.", "001"], ["Research division", "Human Performance"], ["Status", "Experiment active"], ["Classification", "Open access"]].map(([k, v]) => <div key={k} className="grid grid-cols-[9.5rem_auto] border-t border-white/20 py-1.5"><dt className="text-mist">{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </div>
        </div>
      </Clear>

      {/* 01 The premise */}
      <Clear id="premise" className="h-[150svh]">
        <div className="sticky top-0 flex h-svh flex-col justify-between px-4 pt-20 pb-10 sm:px-8 md:pt-24">
          <h2 data-stretch className="head max-w-[9ch] text-[clamp(3rem,12.4vw,14rem)]">We are all data.</h2>
          <p className="max-w-[31ch] text-[clamp(1.15rem,1.7vw,1.6rem)] leading-snug font-medium max-md:bg-[#040506]/60 max-md:p-4 max-md:backdrop-blur-sm">Every action produces evidence. Every repetition leaves a record. Every decision contributes to the person you are becoming.</p>
        </div>
      </Clear>
      <Clear id="premise-b" className="h-[130svh]">
        <div className="sticky top-0 grid h-svh content-end px-4 pb-10 sm:px-8 md:grid-cols-2 md:content-center">
          <dl className="grid grid-cols-3 gap-5 max-md:-mx-4 max-md:bg-[#040506]/70 max-md:p-4 max-md:backdrop-blur-sm md:col-start-1 md:max-w-[34rem] md:grid-cols-1 md:gap-0">
            {[[206, "bones in an adult skeleton, most of them reshaping under load your whole life"], [24, "vertebrae above the sacrum, each one able to move on its own"], [1, "subject you will ever have complete access to"]].map(([n, t]) => (
              <div key={n} className="flex flex-col-reverse justify-end border-t border-white/30 pt-2 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-end md:gap-6 md:py-5"><dt className="mt-2 leading-snug text-synapse/80 max-md:text-sm md:order-2 md:mt-0">{t}</dt><dd className="text-[clamp(2.7rem,9vw,8.6rem)] leading-[.8] font-medium tracking-[-.06em] [font-stretch:122%]"><Count to={n as number} /></dd></div>
            ))}
          </dl>
        </div>
      </Clear>

      {/* 02 The philosophy: the opening page of the file */}
      <section className="relative z-10 bg-[#e9eff1] text-ink">
        <div className="px-4 pt-20 pb-24 sm:px-8 sm:pt-32 sm:pb-40">
          <h2 className="head text-[clamp(2.1rem,8.6vw,10rem)]"><span className="block text-ink/35">Identity is not declared.</span><span className="block md:text-right">It is demonstrated.</span></h2>
          <div className="mt-16 grid gap-12 md:mt-28 md:grid-cols-12 md:gap-8">
            <figure className="md:col-span-5">
              <img src={asset("plates/teaser.jpg")} alt="X-ray view of a body holding the teaser position" loading="lazy" className="plate-img aspect-[4/5] w-full object-cover object-[62%_50%]" />
              <figcaption className="mt-3 text-[15px]">Teaser, held for one full breath. Control is visible from the outside. The decision to stay is not.</figcaption>
            </figure>
            <div className="md:col-span-6 md:col-start-7">
              <p className="text-[clamp(1.4rem,2.5vw,2.3rem)] leading-[1.22] font-medium">You do not become disciplined by declaring yourself disciplined. You become disciplined by accumulating evidence of it.</p>
              <div className="mt-8 max-w-[56ch] space-y-5 text-lg">
                <p>Strength works the same way. So does trust. Imagining it is a hypothesis, and a hypothesis asks to be tested.</p>
                <p>FAI LAB treats the body as the laboratory, the individual as the experiment and behavior as the evidence. Each decision, repetition, setback and adjustment goes into the record. Over time the record says something about you that no affirmation can.</p>
                <p>It never says what you are worth. That was not in question.</p>
              </div>
              <svg id="evidence-line" viewBox="0 0 560 190" className="mt-12 w-full overflow-visible" role="img" aria-label="Diagram: a single action is a scattered point. Many actions form a line.">
                <path d="M4 168 C150 160 190 96 300 84 S470 40 556 14" fill="none" stroke="currentColor" strokeWidth="2" pathLength={1} strokeDasharray="1" />
                {Array.from({ length: 42 }, (_, i) => { const u = i / 41, x = 4 + u * 552, y = 168 - Math.pow(u, 0.92) * 150 + Math.sin(i * 7.3) * 26 * (1 - u * 0.72); return <circle key={i} cx={x} cy={Math.min(182, y)} r="3.6" fill="currentColor" />; })}
              </svg>
              <div className="mt-3 flex justify-between gap-6"><span>One action is a point.</span><span className="text-right">Repeated, it becomes a direction.</span></div>
              <Link href="/about" className="mt-10 inline-block min-h-11 text-lg font-semibold"><span className="under pb-0.5">Read what we stand against</span></Link>
            </div>
          </div>
        </div>
      </section>

      {/* 03 The experiment */}
      <Clear id="loop" className="min-h-svh">
        <div className="flex min-h-svh flex-col justify-between gap-10 px-4 pt-24 pb-10 sm:px-8">
          <h2 className="max-w-[17ch] text-[clamp(1.9rem,4.7vw,5rem)] leading-[.98] font-semibold tracking-[-.035em] [font-stretch:115%]">You are both the experiment and the evidence.</h2>
          <Process base={{}} />
        </div>
      </Clear>

      {/* 04 Research divisions */}
      <Clear id="divisions">
        <div className="grid min-h-svh content-center px-4 py-24 sm:px-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="max-md:bg-[#040506]/55">
            <h2 className="mb-8 text-[clamp(1.9rem,4.7vw,5rem)] leading-[.98] font-semibold tracking-[-.035em] [font-stretch:115%]">Research divisions</h2>
            <Divisions side={2.6} />
          </div>
        </div>
      </Clear>

      {/* 05 The lab reports */}
      <section className="relative z-10 bg-lightbox text-ink">
        <div className="px-4 py-20 sm:px-8 sm:py-32">
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2 md:items-end">
            <h2 className="head text-[clamp(2.4rem,7.4vw,8rem)]">The lab reports</h2>
            <p className="max-w-[46ch] text-lg md:justify-self-end">A digital laboratory journal. Fill it in on your phone, stop halfway, come back tomorrow, and compare day one with day seven. Or print it and use a pen.</p>
          </div>
          {foundation && (
            <article className="mt-14 grid bg-[#f3f7f8] shadow-[0_30px_80px_-30px_rgba(10,30,40,.5)] md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="flex flex-col justify-between gap-12 p-5 sm:p-10">
                <div>
                  <p className="font-semibold tabular-nums">Experiment {code(foundation.no)}</p>
                  <h3 className="head mt-4 text-[clamp(1.9rem,5vw,5rem)]">{foundation.title}</h3>
                  <p className="mt-6 max-w-[44ch] text-lg">{foundation.objective}</p>
                </div>
                <form onSubmit={(e) => { e.preventDefault(); start(); }} className="border-t border-ink pt-5">
                  <label htmlFor="baseline" className="text-xl font-semibold">How long can you hold a plank today?</label>
                  <p className="mt-1">Your first data point. It opens the report with day one already started.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <div className="relative"><input id="baseline" type="number" inputMode="numeric" min={0} max={3600} value={plank} onChange={(e) => setPlank(e.target.value)} className="h-[52px] w-40 rounded-[3px] bg-white px-4 text-xl font-bold shadow-[inset_0_0_0_1px_rgba(10,16,19,.4)] [color-scheme:light]" /><span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2">{measures[0].unit}</span></div>
                    <button className="btn btn-dark">{plank ? "Record it and begin" : "Open the report"}</button>
                  </div>
                </form>
              </div>
              <Link href="/experiments/foundation" className="film relative block min-h-[70vw] overflow-hidden bg-[#0a0d0f] md:min-h-0" aria-label="About The Foundation Protocol">
                <img src={asset("plates/roll-down.jpg")} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /><img src={asset("plates/roll-down.jpg")} alt="" loading="lazy" className="print absolute inset-0 h-full w-full object-cover" />
                <span className="absolute right-4 bottom-4 left-4 flex justify-between text-white mix-blend-difference"><span>Seven days</span><span>Four measurements</span></span>
              </Link>
            </article>
          )}
          <Link href="/experiments" className="mt-10 inline-block min-h-11 text-lg font-semibold"><span className="under pb-0.5">Browse all {all.length} experiments</span></Link>
        </div>
      </section>

      {/* 06 The subject files */}
      <section className="relative z-10 bg-[#0b0e10]">
        <div className="px-4 py-20 sm:px-8 sm:py-32">
          <div className="flex flex-wrap items-end justify-between gap-6"><h2 className="head text-[clamp(2.4rem,7.4vw,8rem)]">The subject<br />files</h2><p className="max-w-[40ch] text-lg text-mist">{filed.length ? "This is your record so far, read from the reports you filed on this device or account." : "Your record starts empty. File one report and these readouts begin to move."}</p></div>
          <dl className="mt-14 grid border-t border-white/25 md:grid-cols-4">
            {[[s.count, "Experiments completed"], [s.weeks, "Weeks documented"], [s.kept, "Completed as planned"], [s.easier, "Easier than predicted"]].map(([n, t], i) => (
              <div key={t} className={`flex items-end justify-between gap-4 border-b border-white/25 py-5 md:flex-col-reverse md:items-start md:border-b-0 md:py-6 ${i ? "md:border-l md:border-white/25 md:pl-6" : ""}`}><dt className="text-mist">{t}</dt><dd className="text-[clamp(3rem,7.4vw,7.6rem)] leading-[.8] font-medium tracking-[-.06em] [font-stretch:118%]"><Count to={n as number} digits={3} /></dd></div>
            ))}
          </dl>
          <div className="mt-10"><Link href="/subject-files" className="btn btn-light">Open your Subject File</Link></div>
        </div>
      </section>

      {/* 07 The Lab Rats */}
      <section className="plate relative z-10 text-ink">
        <div className="flex min-h-svh flex-col justify-between gap-16 px-4 py-20 sm:px-8 sm:py-28">
          <h2 className="display pressed text-[clamp(2.5rem,10.6vw,12.6rem)] leading-[.92]">Welcome to the experiment</h2>
          <div className="grid gap-8 md:grid-cols-2 md:items-end">
            <p className="max-w-[24ch] text-[clamp(1.4rem,2.6vw,2.4rem)] leading-[1.15] font-semibold text-white">You are not here to watch someone else transform. You are here to participate in your own development.</p>
            <div className="max-w-[30rem] text-lg text-white md:justify-self-end"><p>We call ourselves the Lab Rats: a collective of people developing themselves through experimentation, movement and measurable action.</p><Link href="/community" className="btn btn-dark mt-6">Join the Lab Rats</Link></div>
          </div>
        </div>
      </section>

      {/* 08 Back to the specimen */}
      <Clear id="final" className="min-h-[120svh]">
        <div className="sticky top-0 flex h-svh flex-col justify-between px-4 pt-24 pb-10 text-center sm:px-8">
          <h2 className="head text-[clamp(1.75rem,6vw,7rem)]">Stop declaring.<br />Start demonstrating.</h2>
          <div><p className="text-[clamp(1.3rem,2.2vw,2rem)] font-semibold [font-stretch:115%]">Build the evidence.</p><Link href="/lab" className="btn btn-light mt-5">Enter FAI LAB</Link></div>
        </div>
      </Clear>
      <Footer />
    </div>
  );
}
