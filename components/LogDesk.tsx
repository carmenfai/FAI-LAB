"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { PdfButton } from "./PdfButton";
import { LogForm, type Draft } from "./QuickLog";
import { day, showDate, useLab, useLogs } from "@/lib/store";

/** The log and its printed page, side by side. What you write appears on paper as you write it. */
export function LogDesk() {
  // The date is filled in on the visitor's device, so a page built yesterday never disagrees with today
  const [today, setToday] = useState(""); useEffect(() => setToday(showDate(day())), []);
  const logs = useLogs(), { initials } = useLab();
  const [d, setD] = useState<Draft>({ type: "Movement" }), [n, setN] = useState(0), [tilt, setTilt] = useState({ x: 0, y: 0 });
  const rows = logs.slice(0, 6);
  return (
    <section id="log" data-tone="light" className="relative z-10 overflow-hidden bg-[radial-gradient(80%_60%_at_75%_30%,#fbfefe,#dcebee_55%,#a9c6ce)] text-ink">
      <div className="grid gap-x-16 gap-y-14 px-4 py-20 sm:px-8 sm:py-32 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <h2 className="head text-[clamp(2.5rem,6.3vw,7rem)]">Log everything</h2>
          <p className="mt-5 mb-9 max-w-[44ch] text-lg">Training, commitments, measurements, sleep, a thought worth keeping. Each entry stays in your Subject File, where it can be compared, questioned and exported as a PDF.</p>
          <LogForm id="d" onSaved={() => setN(n + 1)} onChange={setD} />
        </div>
        <div className="[perspective:1400px]" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }); }} onPointerLeave={() => setTilt({ x: 0, y: 0 })}>
          <motion.div animate={{ rotateY: tilt.x * 18 - 5, rotateX: -tilt.y * 14 + 3, rotateZ: 1.6 }} transition={{ type: "spring", stiffness: 120, damping: 16 }} className="relative mx-auto w-full max-w-[32rem] [transform-style:preserve-3d]">
            <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-4 -rotate-3 bg-[#79b0c2]/45 shadow-xl" />
            <div className="relative aspect-[8.5/11] overflow-hidden bg-white p-[7%] shadow-[0_40px_80px_-30px_rgba(5,40,55,.7)]">
              <div className="flex items-end justify-between border-b-2 border-ink pb-2"><span className="text-[clamp(1.2rem,3.4vw,2rem)] leading-none font-black [font-stretch:125%]">DATA LOG</span><span className="text-sm">{initials ? `Subject ${initials}` : today}</span></div>
              <motion.div key={n} initial={n ? { backgroundColor: "#06161d", color: "#fff" } : false} animate={{ backgroundColor: "rgba(180,219,233,.42)", color: "#06161d" }} transition={{ duration: 0.9 }} className="mt-4 min-h-24 p-3"><div className="flex justify-between gap-3 text-sm"><span>{d.type ?? "Movement"}</span><span>Now</span></div><div className="mt-1 flex justify-between gap-3"><span className="min-w-0 text-lg leading-tight font-bold break-words">{d.what || <span className="opacity-70">Your next data point</span>}</span>{d.amount && <span className="shrink-0 text-lg font-black tabular-nums">{d.amount} {d.unit}</span>}</div>{d.note && <p className="mt-1 text-sm break-words">{d.note}</p>}{d.predicted && d.exertion && <p className="mt-1 text-sm">Predicted {d.predicted}, actual {d.exertion}</p>}</motion.div>
              <ul className="mt-2">{rows.map((l) => <li key={l.id} className="grid grid-cols-[5.2rem_minmax(0,1fr)_auto] gap-3 border-b border-ink/20 py-2 text-[15px]"><span className="text-ink/75">{showDate(l.values.date).replace(/, \d+$/, "")}</span><span className="truncate font-semibold">{l.values.what}</span><span className="font-bold tabular-nums">{l.values.amount} {l.values.amount && l.values.unit}</span></li>)}{Array.from({ length: Math.max(0, 6 - rows.length) }, (_, i) => <li key={i} aria-hidden className="h-[2.4rem] border-b border-ink/20" />)}</ul>
              <p className="absolute inset-x-[7%] bottom-[5%] flex justify-between border-t border-ink pt-1.5 text-xs"><b>Build the evidence.</b><span>{logs.length} data {logs.length === 1 ? "point" : "points"}</span></p>
            </div>
          </motion.div>
          <div className="mt-10 text-center"><PdfButton className="btn btn-dark" make={async () => (await import("@/lib/pdf")).logPdf(logs, initials ? `Subject ${initials}` : "")}>{logs.length ? "Download this log as a PDF" : "Download a blank log"}</PdfButton></div>
        </div>
      </div>
    </section>
  );
}
