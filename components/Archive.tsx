"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { departments } from "@/content/departments";
import { code, type Experiment } from "@/content/experiments";
import { LightTable } from "./LightTable";
import { Link, useGo } from "@/lib/nav";
import { asset, useCatalog, useReports } from "@/lib/store";

export function Film({ x, large }: { x: Experiment; large?: boolean }) {
  const { filed, drafts } = useReports();
  const n = filed.filter((r) => r.slug === x.slug).length, draft = drafts.some((r) => r.slug === x.slug);
  const src = asset(`plates/${x.plate}.jpg`);
  return (
    <Link href={`/experiments/${x.slug}`} className="film block">
      <span className="relative block aspect-[5/4] overflow-hidden rounded-[3px] bg-signal">
        <img src={src} alt={`X-ray view of the ${x.movement} position`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        <img src={src} alt="" loading="lazy" className="print absolute inset-0 h-full w-full object-cover" />
        <span className="absolute top-3 left-3 rounded-[2px] bg-[#010101]/80 px-2 py-0.5 font-bold tabular-nums">{code(x.no)}</span>
        {(n > 0 || draft) && <span className="absolute top-3 right-3 rounded-[2px] bg-synapse px-2.5 py-0.5 text-[15px] font-bold text-black">{draft ? "Report open" : `Filed ${n === 1 ? "once" : `${n} times`}`}</span>}
      </span>
      <span className={`mt-3 block font-bold tracking-tight [font-stretch:112%] ${large ? "text-3xl" : "text-xl"}`}>{x.title}</span>
      <span className="mt-1 flex justify-between gap-4 text-mist"><span>{x.movement}</span><span className="shrink-0 tabular-nums">{x.minutes} min</span></span>
    </Link>
  );
}

export function Archive({ id, page }: { id?: string; page?: boolean }) {
  const all = useCatalog();
  const [dept, setDept] = useState("all");
  const [principle, setPrinciple] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({ [departments[0].id]: true });
  const words = q.trim().toLowerCase();
  const list = useMemo(() => all.filter((x) => (dept === "all" || x.department === dept) && (!principle || x.principle === principle)
    && (!words || `${code(x.no)} ${x.title} ${x.movement} ${x.principle} ${x.objective} ${x.question} ${departments.find((d) => d.id === x.department)?.name}`.toLowerCase().includes(words))), [all, dept, principle, words]);
  const narrowed = dept !== "all" || !!principle || !!words;
  const shown = departments.filter((d) => (dept === "all" || d.id === dept) && (!narrowed || list.some((x) => x.department === d.id)));
  const principles = [...new Set(all.map((x) => x.principle))];
  const H = "h2" as const;
  const go = useGo();
  const sheets = useMemo(() => all.map((x) => ({ id: x.slug, plate: x.plate, code: code(x.no), title: x.title.replace(/^The /, ""), note: x.movement, dim: !list.includes(x) })), [all, list]);
  const pills = ([{ id: "all", name: "All" }, ...departments]);

  return (
    <>
    {page && (
      <section className="relative z-10">
        <LightTable sheets={sheets} onOpen={(slug) => go(`/experiments/${slug}`)} className="h-[92svh] min-h-[600px]">
          <h1 className="head pointer-events-none absolute top-16 left-4 text-[clamp(2.2rem,6.6vw,7rem)] sm:left-8">Experiments</h1>
          <div className="absolute inset-x-0 bottom-4 flex gap-1 overflow-x-auto px-4 sm:px-8" role="group" aria-label="Filter films by division">{pills.map((d) => <button key={d.id} aria-pressed={dept === d.id} onClick={() => setDept(d.id)} className={`min-h-11 shrink-0 rounded-[3px] px-4 font-semibold backdrop-blur-md transition-colors ${dept === d.id ? "bg-ink text-white" : "bg-white/60 hover:bg-white"}`}>{d.name}</button>)}</div>
        </LightTable>
      </section>
    )}
    <section id={id} data-solid className={`relative z-10 min-h-svh bg-[#010101] pb-28 ${page ? "pt-24 sm:pt-28" : "pt-20 sm:pt-28"}`}>
      <div className="px-4 sm:px-8">
        <H className="head -ml-[.05em] pb-[.06em] text-[clamp(2.5rem,10.2vw,12rem)]">The archive</H>
        <div className="mt-7 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-end">
          <p className="max-w-[44ch] text-lg text-synapse/85">Each experiment uses one movement to examine one human quality. Study the film, conduct the trial, then file your findings.</p>
          <label className="block"><span className="sr-only">Search experiments</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search experiments" className="h-12 w-full rounded-[3px] bg-signal px-4 shadow-[inset_0_0_0_1px_rgba(141,169,173,.6)] placeholder:text-mist focus:bg-[#1e323b]" /></label>
        </div>
        <div className="mt-9 flex gap-1 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:[&>*]:shrink-0 sm:flex-wrap" role="group" aria-label="Filter by division">
          {[{ id: "all", name: "All divisions" }, ...departments].map((d) => (
            <button key={d.id} aria-pressed={dept === d.id} onClick={() => setDept(d.id)} className={`relative min-h-11 px-4 text-[16px] font-semibold transition-colors ${dept === d.id ? "text-black" : "text-mist hover:text-white"}`}>
              {dept === d.id && <motion.span layoutId="dept" className="absolute inset-0 rounded-[3px] bg-synapse" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span className="relative">{d.name}</span>
            </button>
          ))}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-1 pl-4 text-mist" role="group" aria-label="Filter by Pilates principle">
          <span className="mr-2">Principle</span>
          {principles.map((p) => <button key={p} aria-pressed={principle === p} onClick={() => setPrinciple(principle === p ? "" : p)} className={`min-h-11 px-2.5 underline-offset-[6px] transition-colors hover:text-white ${principle === p ? "font-semibold text-white underline decoration-2" : ""}`}>{p}</button>)}
        </div>
      </div>

      <div className="mt-10 border-b border-slate/60">
        {shown.map((d) => {
          const items = list.filter((x) => x.department === d.id), on = narrowed || !!open[d.id];
          return (
            <div key={d.id} className="border-t border-slate/60">
              <h3>
                <button aria-expanded={on} disabled={narrowed} onClick={() => setOpen({ ...open, [d.id]: !on })} className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 px-4 py-6 text-left sm:px-8 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto]">
                  <span className={`text-[clamp(1.5rem,4.2vw,4rem)] leading-[.98] font-black tracking-[-.03em] transition-[font-stretch,color] duration-500 ${on ? "text-synapse [font-stretch:125%]" : "text-mist [font-stretch:88%] group-hover:text-synapse group-hover:[font-stretch:105%]"}`}>{d.name}</span>
                  <span className="text-mist max-md:col-start-1">{d.scope}</span>
                  <span className="text-2xl font-bold tabular-nums max-md:col-start-2 max-md:row-span-2 max-md:row-start-1">{items.length}</span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
                    <ul className="grid gap-x-3 gap-y-9 px-4 pt-1 pb-12 sm:grid-cols-2 sm:px-8 lg:grid-cols-3">
                      {items.map((x) => <motion.li layout key={x.slug} initial={{ opacity: 0 }} animate={{ opacity: 1 }}><Film x={x} /></motion.li>)}
                      {items.length === 0 && <li className="text-mist">No experiments here yet.</li>}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
      {narrowed && (
        <div className="px-4 pt-8 sm:px-8">
          {list.length === 0 && <p className="mb-4 text-lg">No experiments match those filters.</p>}
          <button className="btn btn-line" onClick={() => { setQ(""); setDept("all"); setPrinciple(""); }}>Show the full archive</button>
        </div>
      )}
    </section>
    </>
  );
}
