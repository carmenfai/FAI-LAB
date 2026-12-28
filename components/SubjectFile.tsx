"use client";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Account } from "./Account";
import { Calendar, Paired, Trend } from "./Charts";
import { LightTable } from "./LightTable";
import { PdfButton } from "./PdfButton";
import { openLog } from "./QuickLog";
import { code } from "@/content/experiments";
import { Link, useGo } from "@/lib/nav";
import { sampleRecord } from "@/lib/sample";
import { findings, metrics, midnight, series, summary, type Metric } from "@/lib/stats";
import { lab, num, showDate, stamp, useCatalog, useLab, useLogs, useReports, type Report } from "@/lib/store";

const KitScene = lazy(() => import("./scene/KitScene"));
const pad = (n: number) => String(n).padStart(3, "0");
const title = "text-[clamp(1.5rem,2.8vw,2.5rem)] leading-tight font-extrabold tracking-tight [font-stretch:118%]";

export function SubjectFile() {
  const { loaded, account, initials } = useLab();
  const real = useReports();
  const all = useCatalog();
  const go = useGo();
  const [demo, setDemo] = useState(false);
  const filed = useMemo(() => (demo ? sampleRecord() : real.filed), [demo, real.filed]);
  const s = useMemo(() => summary(filed, all), [filed, all]);
  const facts = useMemo(() => findings(filed), [filed]);
  const words = filed.filter((r) => r.values.learned || r.values.evidence || r.values.revealed).slice(-4).reverse();
  const days = useMemo(() => { const m = new Map<number, number>(); filed.forEach((r) => { const d = midnight(stamp(r)); m.set(d, (m.get(d) ?? 0) + 1); }); return m; }, [filed]);
  const top = Math.max(1, ...s.byDepartment.map((d) => d.count));

  const tracks = useMemo(() => [...new Set(filed.map((r) => r.slug))].map((slug) => ({ slug, title: filed.find((r) => r.slug === slug)!.title, keys: metrics.filter((m) => series(filed, slug, m.key).length > 1) })).filter((t) => t.keys.length).sort((a, b) => filed.filter((r) => r.slug === b.slug).length - filed.filter((r) => r.slug === a.slug).length), [filed]);
  const [slug, setSlug] = useState(""), [metric, setMetric] = useState<Metric>("reps");
  const track = tracks.find((t) => t.slug === slug) ?? tracks[0];
  const m = track && (track.keys.find((k) => k.key === metric) ?? track.keys[0]);

  const logs = useLogs();
  const [logLimit, setLogLimit] = useState(10);
  const evidence = useMemo(() => [...filed.map((r) => ({ id: r.id, plate: all.find((x) => x.slug === r.slug)?.plate ?? "roll-down", code: showDate(r.values.date).replace(/, \d+$/, ""), title: r.title.replace(/^The /, ""), note: r.values.learned || r.values.notice || "", t: stamp(r) })), ...(demo ? [] : logs).map((l) => ({ id: l.id, code: showDate(l.values.date).replace(/, \d+$/, ""), title: l.values.what, note: [l.values.amount && `${l.values.amount} ${l.values.unit ?? ""}`, l.values.note].filter(Boolean).join(". "), t: stamp(l) }))].sort((a, b) => b.t - a.t).slice(0, 14), [filed, logs, all, demo]);
  const [limit, setLimit] = useState(12);
  const [ask, setAsk] = useState("");
  const spin = useRef(0), last = useRef<number | null>(null), box = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false), [active, setActive] = useState(true);
  useEffect(() => { setMounted(true); const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting)); io.observe(box.current!); return () => io.disconnect(); }, []);

  const subject = demo ? "Subject 001" : account?.subjectNo ? `Subject ${code(account.subjectNo)}` : initials ? `Subject ${initials}` : "";
  const history = demo ? [...filed].reverse() : [...real.drafts, ...[...real.filed].reverse()];
  const chooser = "h-12 rounded-[3px] bg-white/80 px-3 font-semibold text-ink shadow-[inset_0_0_0_1px_rgba(6,22,29,.25)] [color-scheme:light]";

  return (
    <div className="bg-[#010101] pt-14">
      {demo && <div className="sticky top-14 z-30 flex flex-wrap items-center justify-center gap-x-5 bg-synapse px-4 py-1.5 text-center font-medium text-black"><span>Demonstration profile. These numbers are invented to show how a file fills up.</span><button className="min-h-10 font-bold underline underline-offset-4" onClick={() => { setDemo(false); setLimit(12); }}>Back to my file</button></div>}
      <header className="grid items-center gap-x-8 px-4 pt-8 sm:px-8 lg:min-h-[calc(100svh-3.5rem)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:pt-0">
        <div className="lg:py-12">
          <h1 className="head -ml-[.04em] pb-[.06em] text-[clamp(2.8rem,13.6vw,10rem)] lg:text-[clamp(4.4rem,8.2vw,10rem)]">Subject<br />Files</h1>
          <p className="mt-4 text-lg text-mist">{demo ? "Personal development archive" : "Your personal development archive"}</p>
          <dl className="mt-8 grid grid-cols-3 gap-4 sm:gap-10">
            {[[pad(s.count), "Experiments completed"], [pad(s.weeks), "Weeks documented"], [pad(s.kept), "Completed as planned"]].map(([n, l]) => (
              <div key={l} className="flex flex-col-reverse justify-end gap-1.5"><dt className="leading-snug text-mist max-sm:text-sm">{l}</dt><dd className="text-[clamp(2.2rem,6.4vw,6rem)] leading-[.85] font-black tabular-nums [font-stretch:125%]">{n}</dd></div>
            ))}
          </dl>
          {!demo && (
            <div className="mt-9 flex flex-wrap items-end gap-3">
              <label className="block"><span className="block text-mist">Initials (optional)</span><input value={initials} maxLength={4} onChange={(e) => lab.setInitials(e.target.value.toUpperCase())} className="mt-1.5 h-[52px] w-28 rounded-[3px] bg-signal px-4 text-xl font-bold tracking-wide focus:bg-[#1e323b]" /></label>
              {real.filed.length + logs.length > 0 && <PdfButton make={async () => (await import("@/lib/pdf")).archivePdf(real.filed, all, subject, logs)}>Download my archive</PdfButton>}
              <button className="btn btn-line" onClick={() => setDemo(true)}>View a demonstration profile</button>
            </div>
          )}
        </div>
        <div ref={box} className="relative h-[115vw] max-h-[78svh] cursor-grab active:cursor-grabbing lg:h-[78svh]"
          onPointerDown={(e) => { last.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (last.current !== null) { spin.current += (e.clientX - last.current) * 0.012; last.current = e.clientX; } }}
          onPointerUp={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }}>
          {mounted && <Suspense fallback={null}><KitScene spin={spin} active={active} badge={{ name: subject || "Subject", line: s.count ? `${s.count} documented` : "File opened" }} /></Suspense>}
        </div>
      </header>

      {evidence.length > 0 && (
        <section aria-label="Your evidence"><LightTable sheets={evidence} onOpen={(id) => { if (!demo && filed.some((r) => r.id === id)) go(`/reports/${id}`); }} className="h-[88svh] min-h-[560px]"><h2 className="head pointer-events-none absolute top-16 left-4 text-[clamp(1.9rem,5vw,5rem)] sm:left-8">Your evidence</h2></LightTable></section>
      )}
      {!demo && (
        <section className="bg-[#010101] px-4 py-20 sm:px-8 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4"><h2 className={title}>Data log</h2><div className="flex flex-wrap gap-2"><button className="btn btn-light" onClick={openLog}>Log a data point</button>{logs.length > 0 && <PdfButton make={async () => (await import("@/lib/pdf")).logPdf(logs, subject)}>Download the log</PdfButton>}</div></div>
          {logs.length === 0 ? <p className="mt-4 max-w-[50ch] text-lg text-mist">Training, commitments, measurements, observations. Entries appear here and on your light table.</p> : (
            <ul className="mt-6 border-t border-slate/60">{logs.slice(0, logLimit).map((l) => (
              <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-5 gap-y-1 border-b border-slate/60 py-3.5 md:grid-cols-[8rem_9rem_minmax(0,1fr)_auto_auto]"><span className="text-mist max-md:order-3">{showDate(l.values.date)}</span><span className="text-mist max-md:hidden">{l.values.type}</span><span className="min-w-0 text-lg font-semibold break-words max-md:order-1">{l.values.what}{l.values.note && <span className="block text-base font-normal text-mist">{l.values.note}</span>}</span><span className="text-xl font-black tabular-nums [font-stretch:115%] max-md:order-2">{l.values.amount} {l.values.amount && l.values.unit}</span>
                <span className="max-md:order-4 max-md:justify-self-end">{ask === l.id ? <span className="flex"><button className="min-h-11 px-2 font-bold underline" onClick={() => { lab.remove(l.id); setAsk(""); }}>Delete</button><button className="min-h-11 px-2 underline" onClick={() => setAsk("")}>Keep</button></span> : <button className="min-h-11 px-2 text-mist underline underline-offset-4" onClick={() => setAsk(l.id)}>Delete</button>}</span></li>))}</ul>)}
          {logs.length > logLimit && <button className="btn btn-line mt-6" onClick={() => setLogLimit(logLimit + 30)}>Show more</button>}
        </section>
      )}
      {loaded && filed.length === 0 ? (
        <section data-tone="light" className="bg-lightbox px-4 py-20 text-ink sm:px-8 sm:py-28">
          <h2 className={title}>Your file is open. It contains no experiments yet.</h2>
          <p className="mt-4 max-w-[54ch] text-lg">Each report adds to a longitudinal record: your consistency, your performance, and the conclusions you drew at the time.</p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link href="/experiments" className="btn btn-dark">Choose an experiment</Link>
            {real.drafts[0] && <Link href={`/reports/${real.drafts[0].id}`} className="btn bg-white/70 hover:bg-white">Resume {real.drafts[0].title}</Link>}
          </div>
        </section>
      ) : filed.length > 0 && (
        <section data-tone="light" className="bg-lightbox px-4 py-16 text-ink sm:px-8 sm:py-24">
          {!demo && real.drafts.length > 0 && (
            <div className="mb-16"><h2 className={title}>Active experiments</h2>
              <ul className="mt-4 border-t border-ink/30">{real.drafts.map((r) => <li key={r.id} className="border-b border-ink/30"><Link href={`/reports/${r.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 py-3 text-lg font-semibold hover:bg-white/40"><span>{r.title}</span><span className="font-normal">Opened {showDate(r.values.date)}. Resume</span></Link></li>)}</ul></div>
          )}
          <div className="grid grid-cols-1 gap-x-16 gap-y-16 lg:grid-cols-2">
            <div><h2 className={title}>Consistency</h2><p className="mt-1 mb-5">Each day an experiment was filed, across six months.</p><Calendar days={days} /></div>
            <div><h2 className={title}>Predicted and actual difficulty</h2>
              <p className="mt-1 mb-5">{s.paired ? `${s.easier} of ${s.paired} were easier than predicted.` : "Record both numbers in a report to see them here."}</p>
              <Paired rows={filed.slice(-24).map((r) => ({ p: num(r.values.predicted), a: num(r.values.exertion), t: r.title }))} slots={24} className="h-44" label={`Last ${Math.min(24, filed.length)} experiments, predicted against actual difficulty`} /></div>
            <div className="lg:col-span-2">
              <div className="flex flex-wrap items-end justify-between gap-4"><h2 className={title}>Performance over time</h2>
                {track && m && <div className="flex flex-wrap gap-2">
                  <label><span className="sr-only">Experiment</span><select value={track.slug} onChange={(e) => setSlug(e.target.value)} className={chooser}>{tracks.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}</select></label>
                  <label><span className="sr-only">Measurement</span><select value={m.key} onChange={(e) => setMetric(e.target.value as Metric)} className={chooser}>{track.keys.map((k) => <option key={k.key} value={k.key}>{k.name}</option>)}</select></label>
                </div>}</div>
              {track && m ? <div className="mt-6"><Trend pts={series(filed, track.slug, m.key)} unit={m.unit} name={`${track.title}, ${m.name}`} onPick={demo ? undefined : (id) => go(`/reports/${id}`)} /></div>
                : <p className="mt-3 max-w-[56ch] text-lg">Repeat an experiment and record the same measurement twice. The line starts there.</p>}
            </div>
            <div><h2 className={title}>By division</h2>
              <ul className="mt-5 space-y-3">{s.byDepartment.map((d) => (
                <li key={d.id}><span className="flex justify-between font-medium"><span>{d.name}</span><span className="tabular-nums">{d.count}</span></span><span className="mt-1 block h-2.5 bg-ink/12"><span className="block h-full rounded-r-[3px] bg-ink transition-[width] duration-700" style={{ width: `${(d.count / top) * 100}%` }} /></span></li>
              ))}</ul></div>
            <div><h2 className={title}>Recent findings</h2>
              {facts.length + words.length === 0 ? <p className="mt-3 text-lg">Findings are drawn from your conclusions and from any measurement you record more than once.</p> : (<>
                {facts.length > 0 && <ul className="mt-5 space-y-2 text-lg">{facts.slice(0, 5).map((f) => <li key={f} className="flex gap-3"><span className="mt-[.75em] h-[3px] w-4 shrink-0 bg-ink" />{f}</li>)}</ul>}
                {words.map((r) => <blockquote key={r.id} className="mt-5 text-lg"><p className="line-clamp-4 font-semibold break-words">{r.values.learned || r.values.evidence || r.values.revealed}</p><footer className="text-ink/75">{r.title}, {showDate(r.values.date)}</footer></blockquote>)}
              </>)}</div>
          </div>
        </section>
      )}

      {filed.length > 0 && (
        <section data-tone="light" className="plate px-4 py-20 text-ink sm:px-8 sm:py-28">
          <p className="display pressed max-w-[16ch] text-[clamp(1.6rem,6.6vw,7.4rem)] leading-[.94]">{filed.length} {filed.length === 1 ? "experiment" : "experiments"}. {filed.length} {filed.length === 1 ? "demonstration" : "demonstrations"}.</p>
          <p className="mt-8 max-w-[44ch] text-xl font-medium text-ink">The evidence is accumulating. It describes what you have done and what you are able to build. It makes no claim about your worth, which was never in question.</p>
        </section>
      )}

      {history.length > 0 && (
        <section className="px-4 py-20 sm:px-8 sm:py-24">
          <h2 className={title}>Evidence log</h2>
          <ul className="mt-6 border-t border-slate/60">
            {history.slice(0, limit).map((r: Report) => {
              const x = all.find((e) => e.slug === r.slug);
              const sum = r.status === "draft" ? "In progress" : [r.values.reps && `${r.values.reps} reps`, r.values.duration && `${r.values.duration} min`, r.values.predicted && r.values.exertion && `predicted ${r.values.predicted}, actual ${r.values.exertion}`].filter(Boolean).join(", ") || "Filed";
              return (
                <li key={r.id} className="grid gap-x-6 gap-y-1 border-b border-slate/60 py-4 md:grid-cols-[8rem_minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center">
                  <span className="text-mist tabular-nums">{showDate(r.values.date)}</span>
                  <span className="text-xl font-bold [font-stretch:110%]">{r.title}</span>
                  <span className="text-mist">{sum}</span>
                  {!demo && <span className="-ml-3 flex flex-wrap md:ml-0">
                    {ask === r.id ? (<>
                      <span className="self-center px-3">Delete this report?</span>
                      <button className="min-h-11 px-3 font-bold underline underline-offset-4" onClick={() => { lab.remove(r.id); setAsk(""); }}>Delete</button>
                      <button className="min-h-11 px-3 underline underline-offset-4" onClick={() => setAsk("")}>Keep</button>
                    </>) : (<>
                      <Link href={`/reports/${r.id}`} className="inline-flex min-h-11 items-center px-3 font-semibold underline underline-offset-4">{r.status === "draft" ? "Resume" : "Open"}</Link>
                      {x && <PdfButton className="min-h-11 px-3 underline underline-offset-4" make={async () => (await import("@/lib/pdf")).reportPdf(x, r, subject)}>PDF</PdfButton>}
                      <button className="min-h-11 px-3 underline underline-offset-4" onClick={() => setAsk(r.id)}>Delete</button>
                    </>)}
                  </span>}
                </li>
              );
            })}
          </ul>
          {history.length > limit && <button className="btn btn-line mt-6" onClick={() => setLimit(limit + 24)}>Show more</button>}
        </section>
      )}
      {!demo && <Account />}
    </div>
  );
}
