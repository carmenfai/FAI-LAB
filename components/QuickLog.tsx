"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Focus } from "./Focus";
import { PdfButton } from "./PdfButton";
import { Link } from "@/lib/nav";
import { tick } from "@/lib/sound";
import { day, lab, useLab, useLogs, useReports } from "@/lib/store";

export const kinds = [
  { name: "Movement", ask: "What did you perform?", eg: "Rolled down ten times before work", units: ["min", "reps", "sets", "lb", "miles"] },
  { name: "Commitment", ask: "Which commitment did you keep?", eg: "Trained at the hour I committed to", units: ["days", "times"] },
  { name: "Measurement", ask: "What did you measure?", eg: "Plank hold", units: ["sec", "min", "in", "lb", "hours"] },
  { name: "Observation", ask: "What did you notice?", eg: "I accelerate through the part I find difficult", units: [] },
  { name: "Recovery", ask: "How did you recover?", eg: "Slept through the night", units: ["hours", "min"] },
];
export const openLog = () => dispatchEvent(new Event("fai:log"));
const clock = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

export type Draft = Record<string, string>;
export function LogForm({ id, onSaved, onChange, onLeave }: { id: string; onSaved: (v: Draft) => void; onChange?: (v: Draft) => void; onLeave?: () => void }) {
  const [k, setK] = useState(0), [v, setV] = useState<Draft>({}), [more, setMore] = useState(false), [err, setErr] = useState("");
  const { account } = useLab();
  const kind = kinds[k];
  const put = (n: Draft) => { const x = { ...v, ...n }; setV(x); setErr(""); onChange?.({ ...x, type: kinds[k].name }); };
  const pick = (i: number) => { setK(i); const x = { ...v, unit: "" }; setV(x); onChange?.({ ...x, type: kinds[i].name }); tick(); };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const what = v.what?.trim(); if (!what) return setErr("Describe the data point first. A few words are enough.");
    const out: Draft = { type: kind.name, what, time: clock(), date: v.date || day() };
    if (v.amount?.trim()) { out.amount = v.amount.trim(); out.unit = v.unit || kind.units[0] || ""; }
    if (more) { if (v.predicted) out.predicted = v.predicted; if (v.exertion) out.exertion = v.exertion; if (v.note?.trim()) out.note = v.note.trim(); }
    lab.log(out); tick(true); setV({}); setMore(false); onChange?.({ type: kind.name }); onSaved(out);
  };
  const field = "w-full bg-transparent border-b-2 border-ink/60 focus:border-ink transition-colors placeholder:text-ink/70";
  const dial = (key: "predicted" | "exertion", label: string) => (
    <div><span className="font-medium">{label}</span><div className="mt-2 flex" role="group" aria-label={label}>{Array.from({ length: 10 }, (_, i) => { const n = String(i + 1), on = v[key] === n, under = v[key] && i < +v[key]; return <button type="button" key={n} aria-pressed={on} onClick={() => put({ [key]: on ? "" : n })} className={`min-h-11 flex-1 border-r border-white/60 text-[15px] font-semibold transition-colors last:border-0 ${on ? "bg-ink text-white" : under ? "bg-ink/30" : "bg-ink/10 hover:bg-ink/20"}`}>{n}</button>; })}</div></div>
  );
  return (
    <form onSubmit={save} noValidate className="text-ink">
      <div className="-mx-1 flex flex-wrap" role="group" aria-label="Kind of data point">{kinds.map((x, i) => <button type="button" key={x.name} aria-pressed={i === k} onClick={() => pick(i)} className="relative min-h-11 px-3 text-[16px] font-semibold">{i === k && <motion.span layoutId={`${id}-k`} className="absolute inset-0 rounded-[3px] bg-ink" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}<span className={`relative ${i === k ? "text-white" : ""}`}>{x.name}</span></button>)}</div>
      <label htmlFor={`${id}-what`} className="mt-6 block font-medium">{kind.ask}</label>
      <input id={`${id}-what`} value={v.what ?? ""} maxLength={140} onChange={(e) => put({ what: e.target.value })} placeholder={kind.eg} className={`${field} mt-1 h-14 text-[clamp(1.25rem,2.3vw,1.8rem)] font-semibold tracking-[-.02em]`} />
      {kind.units.length > 0 && (
        <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-3"><div className="w-28"><label htmlFor={`${id}-n`} className="font-medium">Amount</label><input id={`${id}-n`} inputMode="decimal" value={v.amount ?? ""} maxLength={8} onChange={(e) => put({ amount: e.target.value.replace(/[^\d.]/g, "") })} className={`${field} h-12 text-3xl font-black tabular-nums [font-stretch:120%]`} /></div>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Unit">{kind.units.map((u) => { const on = (v.unit || kind.units[0]) === u; return <button type="button" key={u} aria-pressed={on} onClick={() => put({ unit: u })} className={`min-h-11 rounded-[3px] px-3.5 font-semibold ${on ? "bg-ink/25" : "hover:bg-ink/10"}`}>{u}</button>; })}</div></div>
      )}
      <AnimatePresence initial={false}>{more && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="space-y-5 pt-6">{dial("predicted", "Predicted difficulty")}{dial("exertion", "Actual difficulty")}
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]"><div><label htmlFor={`${id}-note`} className="font-medium">Anything else for the record</label><input id={`${id}-note`} value={v.note ?? ""} maxLength={400} onChange={(e) => put({ note: e.target.value })} className={`${field} h-12`} /></div><div><label htmlFor={`${id}-date`} className="font-medium">Date</label><input id={`${id}-date`} type="date" max={day()} value={v.date ?? day()} onChange={(e) => put({ date: e.target.value })} className={`${field} h-12 [color-scheme:light]`} /></div></div></div></motion.div>
      )}</AnimatePresence>
      <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2"><button className="btn btn-dark px-9">Log it</button><button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="min-h-11 font-semibold"><span className="under pb-0.5">{more ? "Fewer details" : "Add prediction, result or note"}</span></button><Link href="/experiments" onClick={onLeave} className="inline-flex min-h-11 items-center font-semibold"><span className="under pb-0.5">Browse the experiments</span></Link></div>
      <p role="alert" className="mt-2 min-h-6 font-medium">{err}</p>
      <p className="text-[15px] text-ink/80">{account ? "Saved to your account, where only you can read it." : "Saved only in this browser. FAI LAB cannot see it."} <Link href="/privacy" className="font-semibold underline underline-offset-4">How your data is handled</Link></p>
    </form>
  );
}

/** The log button that follows you through the site, and the sheet it opens. */
export function QuickLog() {
  const [open, setOpen] = useState(false), [done, setDone] = useState(false);
  const logs = useLogs(), { filed } = useReports(), { initials } = useLab(), box = useRef<HTMLDivElement>(null);
  const n = logs.length + filed.length;
  useEffect(() => { const f = () => { setDone(false); setOpen(true); }; addEventListener("fai:log", f); return () => removeEventListener("fai:log", f); }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("noscroll", open); if (!open) return;
    const back = document.activeElement as HTMLElement; box.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); if (e.key !== "Tab" || !box.current) return; const f = [...box.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input")], a = f[0], z = f.at(-1)!; if (e.shiftKey && (document.activeElement === a || document.activeElement === box.current)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } };
    addEventListener("keydown", key); return () => { removeEventListener("keydown", key); document.documentElement.classList.remove("noscroll"); back?.focus?.({ preventScroll: true }); };
  }, [open]);
  return (<>
    <button onClick={() => { setDone(false); setOpen(true); }} className="log-key fixed top-1.5 right-3 z-[41] flex h-11 items-center gap-2.5 rounded-[3px] bg-[linear-gradient(165deg,#fdffff,#a9bcc1_38%,#eef6f6_54%,#7f979d_82%,#c6d5d8)] pr-1.5 pl-4 font-bold text-ink shadow-[0_4px_16px_-4px_rgba(0,0,0,.5),inset_0_1px_0_#fff] transition-transform hover:scale-[1.03] active:scale-[.98] sm:right-7">Log<span className="grid h-8 min-w-8 place-items-center rounded-[2px] bg-ink px-2 text-white tabular-nums">{n}</span></button>
    <AnimatePresence>{open && (
      <motion.div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto overscroll-contain bg-[#0b1d24]/35 backdrop-blur-xl sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
        <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Log a data point" initial={{ y: 120, rotate: -2 }} animate={{ y: 0, rotate: 0 }} exit={{ y: 120, rotate: 2 }} transition={{ type: "spring", stiffness: 220, damping: 26 }} className="max-h-[94svh] w-full max-w-3xl overflow-y-auto bg-[radial-gradient(90%_70%_at_30%_0%,#f4fbfc,#cfe7ef_70%,#aacfdc)] p-5 text-ink shadow-[0_40px_120px_-20px_rgba(0,20,30,.8)] outline-none sm:p-9">
          <div className="mb-5 flex items-center justify-between gap-4"><h2 className="text-2xl font-black tracking-tight [font-stretch:122%]">{done ? "On the record" : "Log a data point"}</h2><button onClick={() => setOpen(false)} className="-mr-2 min-h-11 px-3 font-semibold">Close</button></div>
          {done ? (
            <motion.div initial={{ filter: "blur(24px) brightness(1.7)", opacity: 0 }} animate={{ filter: "blur(0px) brightness(1)", opacity: 1 }} transition={{ duration: 1.1, ease: "easeOut" }}>
              <p className="text-[clamp(7rem,30vw,17rem)] leading-[.78] font-black tracking-[-.07em] tabular-nums [font-stretch:120%]"><Focus wide={40}>{String(n).padStart(3, "0")}</Focus></p>
              <p className="mt-6 text-lg font-medium">{n === 1 ? "First entry recorded. One data point proves little, which is the reason to collect a second." : `${n} entries on record. ${n < 10 ? "Early data. Continue collecting." : "Enough to begin looking for a pattern."}`}</p>
              <div className="mt-6 flex flex-wrap gap-2"><button className="btn btn-dark" onClick={() => setDone(false)}>Log another</button><Link href="/subject-files" onClick={() => setOpen(false)} className="btn bg-white/70 hover:bg-white">See my record</Link><Link href="/experiments" onClick={() => setOpen(false)} className="btn bg-white/70 hover:bg-white">Browse the experiments</Link><PdfButton className="btn bg-white/70 hover:bg-white" make={async () => (await import("@/lib/pdf")).logPdf(logs, initials ? `Subject ${initials}` : "")}>Download the log</PdfButton></div>
            </motion.div>
          ) : <LogForm id="q" onSaved={() => setDone(true)} onLeave={() => setOpen(false)} />}
        </motion.div>
      </motion.div>
    )}</AnimatePresence>
  </>);
}
