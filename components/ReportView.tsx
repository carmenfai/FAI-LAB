"use client";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Missing } from "./ExperimentView";
import { PdfButton } from "./PdfButton";
import { Scale } from "./Scale";
import { departmentName } from "@/content/departments";
import { code } from "@/content/experiments";
import { dayWords, measures, readDays, sectionsFor, type Day, type Field } from "@/content/report";
import { Link, useGo } from "@/lib/nav";
import { asset, lab, num, showDate, useCatalog, useLab, useReports } from "@/lib/store";

const input = "w-full rounded-[3px] bg-white/75 px-3 shadow-[inset_0_0_0_1px_rgba(6,22,29,.22)] placeholder:text-ink/50 focus:bg-white";

function Long({ id, value, onChange, label }: { id: string; value: string; onChange: (v: string) => void; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = ref.current!; t.style.height = "auto"; t.style.height = `${t.scrollHeight + 2}px`; }, [value]);
  return (
    <div><label htmlFor={id} className="font-medium">{label}</label>
      <textarea ref={ref} id={id} rows={2} maxLength={4000} value={value} onChange={(e) => onChange(e.target.value)} className={`${input} mt-2 min-h-[4.6rem] resize-none py-2.5`} /></div>
  );
}

function Timer({ onStop }: { onStop: (min: number) => void }) {
  const [from, setFrom] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => { if (from === null) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, [from]);
  const s = from === null ? 0 : Math.max(0, Math.floor((now - from) / 1000));
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <button type="button" className="btn btn-dark" onClick={() => { if (from === null) { setNow(Date.now()); setFrom(Date.now()); } else { onStop(Math.max(0.1, Math.round(((Date.now() - from) / 60000) * 10) / 10)); setFrom(null); } }}>{from === null ? "Start session timer" : "Stop and record"}</button>
      <span className="text-3xl font-black tabular-nums [font-stretch:120%]" role="timer">{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</span>
      <span className="text-sm">Stopping fills in Duration.</span>
    </div>
  );
}

/** Seven days, one mark and one line each. */
function Daily({ days, locked, onChange }: { days: Day[]; locked: boolean; onChange: (d: Day[]) => void }) {
  const put = (i: number, d: Partial<Day>) => onChange(days.map((x, n) => (n === i ? { ...x, ...d } : x)));
  if (locked && !days.some((d) => d.k || d.n)) return null;
  return (
    <ol className="col-span-full border-t border-ink/25">
      {days.map((d, i) => (
        <li key={i} className="grid gap-x-5 gap-y-2 border-b border-ink/25 py-3 sm:grid-cols-[4rem_auto_minmax(0,1fr)] sm:items-center">
          <span className="font-bold">Day {i + 1}</span>
          {locked ? <span className="font-semibold">{d.k ? dayWords[d.k] : "Not logged"}</span> : (
            <span className="flex gap-1" role="group" aria-label={`Day ${i + 1}`}>{(Object.keys(dayWords) as (keyof typeof dayWords)[]).map((k) => <button key={k} type="button" aria-pressed={d.k === k} onClick={() => put(i, { k: d.k === k ? "" : k })} className={`min-h-11 rounded-[3px] px-3 text-[15px] font-semibold transition-colors ${d.k === k ? "bg-ink text-white" : "bg-white/60 hover:bg-white"}`}>{dayWords[k]}</button>)}</span>)}
          {locked ? <span className="break-words">{d.n}</span> : <input aria-label={`Day ${i + 1} note`} id={`day-${i}`} maxLength={240} value={d.n} onChange={(e) => put(i, { n: e.target.value })} placeholder="One line" className={`${input} h-11`} />}
        </li>
      ))}
    </ol>
  );
}

/** Day 1 against day 7, read straight from the measurements. */
function Compare({ v }: { v: Record<string, string> }) {
  const rows = measures.flatMap((m) => { const a = num(v[`b_${m.key}`]), b = num(v[`r_${m.key}`]); return a === null || b === null ? [] : [{ ...m, a, b, d: Math.round((b - a) * 10) / 10 }]; });
  if (!rows.length) return <p className="col-span-full">Your comparison appears here once you have a day 1 and a day 7 measurement.</p>;
  return (
    <ul className="col-span-full space-y-5">{rows.map((r) => { const top = Math.max(r.a, r.b, 1), better = r.lower ? r.d < 0 : r.d > 0; return (
      <li key={r.key}>
        <span className="flex flex-wrap justify-between gap-x-4 font-medium"><span>{r.label}</span><span className="tabular-nums">{r.d === 0 ? "No change" : `${r.d > 0 ? "+" : "\u2212"}${Math.abs(r.d)} ${r.unit}${better ? ", improved" : ""}`}</span></span>
        {([["Day 1", r.a], ["Day 7", r.b]] as const).map(([t, n], i) => <span key={t} className="mt-1 grid grid-cols-[3.2rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-sm"><span>{t}</span><span className="h-2.5"><span className={`block h-full rounded-r-[3px] ${i ? "bg-ink" : "shadow-[inset_0_0_0_1.5px_rgba(6,22,29,.6)]"}`} style={{ width: `${Math.max(1, (n / top) * 100)}%` }} /></span><span className="text-right font-bold tabular-nums">{n}</span></span>)}
      </li>); })}</ul>
  );
}

export function ReportView({ id }: { id: string }) {
  const { reports, loaded, sync, account } = useLab();
  const all = useCatalog();
  const { filed } = useReports();
  const go = useGo();
  const [at, setAt] = useState("subject");
  const [justFiled, setJustFiled] = useState(false);
  const r = reports[id];
  const x = all.find((e) => e.slug === r?.slug);
  const ready = !!(r && x);

  useEffect(() => {
    if (!ready) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAt(e.target.id.slice(4))), { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll("[data-sec]").forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [ready]);

  if (!r || r.deleted || !x) return loaded && sync !== "syncing" ? <Missing title="Report not found">Reports are kept in the browser where you wrote them, unless you sign in from your Subject File.</Missing> : <div className="min-h-svh bg-lightbox" />;
  const sections = sectionsFor(x);
  const v = r.values, locked = r.status === "filed";
  const set = (k: string) => (val: string) => lab.set(id, k, val);
  const done = (sid: string) => sections.find((s) => s.id === sid)!.fields.some((f) => (f.type === "compare" ? measures.some((m) => v[`b_${m.key}`] && v[`r_${m.key}`]) : f.type === "daily" ? readDays(v.daily).some((d) => d.k || d.n) : !!v[f.key]?.trim() && !(f.key === "movements" && v[f.key] === x.movement)));
  const count = sections.filter((s) => done(s.id)).length;
  const last = filed.filter((f) => f.slug === r.slug && f.id !== id && (f.filedAt ?? 0) < (r.filedAt ?? Infinity)).at(-1);
  const subject = account?.subjectNo ? `Subject ${code(account.subjectNo)}` : "";
  const pdf = async () => (await import("@/lib/pdf")).reportPdf(x, r, subject);
  const label = (f: Field) => (f.key === "application" ? x.application : f.label);
  const status = sync === "error" ? "Saved here, not yet synced" : sync === "syncing" ? "Syncing" : account ? "Saved to your account" : "Saved in this browser";

  const control = (f: Field) => {
    const val = v[f.key] ?? "", fid = `f-${f.key}`, before = last?.values[f.key];
    if (f.type === "compare") return <Compare key={f.key} v={v} />;
    if (f.type === "daily") return <Daily key={f.key} days={readDays(val)} locked={locked} onChange={(d) => set("daily")(JSON.stringify(d))} />;
    if (locked) {
      if (!val.trim()) return null;
      return f.type === "number" || f.type === "scale"
        ? <div key={f.key}><p className="text-sm">{f.label}</p><p className="text-5xl leading-tight font-black tabular-nums [font-stretch:120%]">{val}{f.unit && <span className="ml-1.5 text-xl">{f.unit}</span>}</p></div>
        : <div key={f.key} className="sm:col-span-full"><p className="font-medium text-ink/75">{label(f)}</p><p className="mt-1 max-w-[62ch] text-lg break-words whitespace-pre-wrap">{f.type === "date" ? showDate(val) : val}</p></div>;
    }
    switch (f.type) {
      case "long": return <div key={f.key} className="sm:col-span-full"><Long id={fid} label={label(f)} value={val} onChange={set(f.key)} /></div>;
      case "scale": return (
        <div key={f.key} className="sm:col-span-full">
          <Scale id={fid} label={f.label} value={num(val) ?? 5} unset={!val} onChange={(n) => set(f.key)(String(n))} low={f.low} high={f.high} />
          {f.key === "exertion" && num(val) !== null && num(v.predicted) !== null && <p className="mt-1 font-medium" aria-live="polite">You predicted {v.predicted}. {num(val)! < num(v.predicted)! ? "The difficulty was overestimated." : num(val)! > num(v.predicted)! ? "The difficulty was underestimated. That is worth knowing before the next trial." : "Prediction and result agree."}</p>}
        </div>);
      case "choice": return (
        <fieldset key={f.key} className="sm:col-span-full"><legend className="font-medium">{f.label}</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">{f.options!.map((o) => <button type="button" key={o} aria-pressed={val === o} onClick={() => set(f.key)(val === o ? "" : o)} className={`min-h-11 rounded-[3px] px-4 font-semibold transition-colors ${val === o ? "bg-ink text-white" : "bg-white/60 hover:bg-white"}`}>{o}</button>)}</div>
        </fieldset>);
      default: return (
        <div key={f.key}><label htmlFor={fid} className="font-medium">{f.label}{f.unit && <span className="font-normal"> ({f.unit})</span>}</label>
          <input id={fid} type={f.type === "short" ? "text" : f.type} inputMode={f.type === "number" ? "decimal" : undefined} min={0} step="any" maxLength={f.key === "initials" ? 4 : undefined} value={val}
            onChange={(e) => set(f.key)(f.key === "initials" ? e.target.value.toUpperCase() : e.target.value)} className={`${input} mt-2 h-12 [color-scheme:light]`} />
          {f.base && num(v[f.base]) !== null && <p className="mt-1 text-sm">Day 1: {v[f.base]} {f.unit}</p>}
          {f.type === "number" && !f.base && before && <p className="mt-1 text-sm">Last trial: {before}{f.unit ? ` ${f.unit}` : ""}</p>}
        </div>);
    }
  };

  return (
    <article data-tone="light" className="relative min-h-svh overflow-x-clip bg-lightbox text-ink">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(#0d425418_1px,transparent_1px),linear-gradient(90deg,#0d425418_1px,transparent_1px)] bg-[size:36px_36px]" />
      <div className="relative mx-auto grid max-w-[1240px] gap-8 px-3 pt-[4.6rem] pb-24 sm:px-8 sm:pt-24 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-12">
        <aside className="z-20 max-lg:sticky max-lg:top-14 max-lg:-mx-3 max-lg:bg-lightbox max-lg:px-3 max-lg:py-2 sm:max-lg:-mx-8 sm:max-lg:px-8">
          <nav aria-label="Report sections" className="lg:sticky lg:top-24">
            {/* Ten segments, one per section, turning from film to steel as they fill */}
            <ol className="flex gap-1 lg:flex-col lg:gap-1.5">
              {sections.map((s) => {
                const on = done(s.id);
                return (
                  <li key={s.id} className="max-lg:flex-1">
                    <button type="button" onClick={() => document.getElementById(`sec-${s.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })} aria-current={at === s.id ? "true" : undefined} aria-label={`${s.title}${on ? ", started" : ""}`} className="group flex w-full items-center gap-3 text-left max-lg:py-1.5">
                      <span className={`grid h-8 w-full place-items-center rounded-[5px] text-sm font-bold transition-all duration-500 lg:h-7 lg:w-11 lg:shrink-0 ${on ? "bg-[linear-gradient(170deg,#f6fcfd,#8ba2a9_38%,#dbe8ea_54%,#58707a_82%,#a9bfc5)] shadow-[0_1px_3px_rgba(6,22,29,.45)]" : "shadow-[inset_0_0_0_1.5px_rgba(6,22,29,.38)]"} ${at === s.id ? "ring-2 ring-ink ring-offset-2 ring-offset-lightbox" : ""}`}>{s.letter}</span>
                      <span className={`text-[15px] leading-tight max-lg:sr-only ${at === s.id ? "font-bold" : "group-hover:underline"}`}>{s.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="mt-5 text-sm max-lg:sr-only" role="status">{locked ? "Filed" : `${count} of ${sections.length} sections started`}<br />{status}</p>
          </nav>
        </aside>

        <motion.div initial={{ y: 60, rotate: -2.2 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 170, damping: 24 }} className="overflow-clip rounded-[4px] bg-white/50 shadow-[0_24px_60px_-20px_rgba(6,40,54,.55),inset_0_0_0_1px_rgba(255,255,255,.65)]">
          <header className="grid border-b-2 border-ink sm:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
            <div className="p-4 sm:p-8">
              <p className="font-semibold">Laboratory report</p>
              <h1 className="display mt-3 text-[clamp(1.9rem,4.3vw,3.9rem)] leading-[.92]">{x.title}</h1>
              <dl className="mt-6 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                {[["Experiment", code(x.no)], ["Division", departmentName(x.department)], ["Movement", x.movement], ...(subject ? [["Subject", subject.slice(8)]] : [])].map(([k, val]) => <div key={k}><dt className="text-sm text-ink/70">{k}</dt><dd className="font-semibold">{val}</dd></div>)}
              </dl>
            </div>
            <Link href={`/experiments/${x.slug}`} className="film relative block min-h-44 overflow-hidden bg-ink" aria-label={`Back to ${x.title}`}>
              <img src={asset(`plates/${x.plate}.jpg`)} alt="" className="absolute inset-0 h-full w-full object-cover" /><img src={asset(`plates/${x.plate}.jpg`)} alt="" className="print absolute inset-0 h-full w-full object-cover" />
              <span className="absolute bottom-3 left-3 rounded-[2px] bg-[#010101]/80 px-2.5 py-1 font-semibold text-synapse">{x.youtubeId ? "Watch the film" : "See the method"}</span>
            </Link>
          </header>

          {justFiled && locked && (
            <div className="border-b-2 border-ink bg-ink p-4 text-synapse sm:p-8" role="status">
              <p className="text-[clamp(1.4rem,2.6vw,2.2rem)] leading-tight font-bold">Filed. That makes {filed.length} documented {filed.length === 1 ? "experiment" : "experiments"}.</p>
              <div className="mt-4 flex flex-wrap gap-2"><Link href="/subject-files" className="btn btn-light">See your Subject File</Link><PdfButton make={pdf}>Download PDF</PdfButton></div>
            </div>
          )}

          <form onSubmit={(e) => e.preventDefault()}>
            {sections.map((s) => {
              const body = s.fields.map(control);
              if (locked && !body.some(Boolean) && s.id !== "objective") return null;
              return (
                <section key={s.id} id={`sec-${s.id}`} data-sec className="scroll-mt-28 border-b border-ink/25 p-4 sm:p-8 lg:scroll-mt-14">
                  <h2 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight [font-stretch:118%]"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-[3px] bg-ink text-lg text-white">{s.letter}</span>{s.title}</h2>
                  {s.note && !locked && <p className="mt-3 max-w-[60ch]">{s.note}</p>}
                  {s.id === "objective" && <p className="mt-3 max-w-[60ch] text-lg">{x.objective}</p>}
                  {s.id === "procedure" && x.protocol && <ol className="mt-3 max-w-[60ch] list-decimal space-y-1.5 pl-5 text-lg">{x.method.map((m) => <li key={m}>{m}</li>)}</ol>}
                  {s.id === "procedure" && !x.protocol && !locked && <div className="mt-5"><Timer onStop={(m) => set("duration")(String(m))} /></div>}
                  <div className={`mt-5 grid gap-x-6 gap-y-6 ${s.id === "initial" || s.id === "measurements" ? "measures grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>{body}</div>
                </section>
              );
            })}
          </form>

          <footer className="p-4 sm:p-8">
            {locked ? (
              <div className="flex flex-wrap gap-2">
                <PdfButton className="btn btn-dark" make={pdf}>Download PDF</PdfButton>
                <button className="btn bg-white/70 hover:bg-white" onClick={() => { lab.reopen(id); setJustFiled(false); }}>Edit this report</button>
                <button className="btn bg-white/70 hover:bg-white" onClick={() => go(`/reports/${lab.begin(x)}`)}>Start another trial</button>
              </div>
            ) : (<>
              <p className="max-w-[56ch]">Nothing here is required. One accurate sentence is worth more than a page of impressive ones.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn btn-dark" onClick={() => { lab.file(id); setJustFiled(true); scrollTo({ top: 0 }); }}>File this report</button>
                <PdfButton className="btn bg-white/70 hover:bg-white" make={pdf}>Download as it stands</PdfButton>
                <Link href="/subject-files" className="btn bg-white/70 hover:bg-white">Finish later</Link>
              </div>
            </>)}
          </footer>
        </motion.div>
      </div>
    </article>
  );
}
