"use client";
import { useState } from "react";
import { Film } from "./Archive";
import { PdfButton } from "./PdfButton";
import { departmentName } from "@/content/departments";
import { code } from "@/content/experiments";
import { Link, useGo } from "@/lib/nav";
import { asset, isPreview, lab, num, showDate, useCatalog, useLab, useReports } from "@/lib/store";

export function Missing({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid min-h-svh content-center bg-[#010101] px-4 sm:px-8">
      <h1 className="text-[clamp(2rem,5vw,4rem)] leading-none font-black tracking-tight [font-stretch:125%]">{title}</h1>
      <p className="mt-5 max-w-[48ch] text-lg text-mist">{children}</p>
      <p className="mt-7"><Link href="/experiments" className="btn btn-light">Go to the archive</Link></p>
    </section>
  );
}

export function ExperimentView({ slug }: { slug: string }) {
  const all = useCatalog();
  const { loaded } = useLab();
  const { filed, drafts } = useReports();
  const go = useGo();
  const [play, setPlay] = useState(false);
  const x = all.find((e) => e.slug === slug);
  if (!x) return loaded ? <Missing title="Experiment not found">It may have been renamed or removed from the archive.</Missing> : <div className="min-h-svh bg-[#010101]" />;
  const past = filed.filter((r) => r.slug === slug).reverse(), draft = drafts.find((r) => r.slug === slug);
  const related = [...all.filter((e) => e.slug !== slug && e.department === x.department), ...all.filter((e) => e.slug !== slug && e.department !== x.department && e.principle === x.principle), ...all.filter((e) => e.slug !== slug)].filter((e, i, a) => a.indexOf(e) === i).slice(0, 3);
  const begin = () => go(`/reports/${lab.begin(x)}`);
  const start = draft ? "Resume your report" : past.length ? "Start another trial" : "Begin the report";
  const h = "text-xl font-bold [font-stretch:112%]";

  return (
    <article className="bg-[#010101] pt-20 pb-24 sm:pt-24">
      <header className="px-4 sm:px-8">
        <p className="text-lg font-semibold tabular-nums">Experiment {code(x.no)}</p>
        <h1 className="head -ml-[.04em] mt-2 pb-[.06em] text-[clamp(2.3rem,8.6vw,9.4rem)]">{x.title}</h1>
      </header>
      <div className="mt-8 sm:px-8">
        <div className="relative aspect-video overflow-hidden bg-signal sm:rounded-[3px]">
          {x.youtubeId && !isPreview && play ? (
            <iframe className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${x.youtubeId}?autoplay=1`} title={`${x.title}: ${x.movement}`} allow="accelerometer; encrypted-media; fullscreen; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
          ) : (<>
            <img src={asset(`plates/${x.plate}.jpg`)} alt={`X-ray view of the ${x.movement} position`} className="absolute inset-0 h-full w-full object-cover" />
            {x.youtubeId && !isPreview && <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-[#010101]/45 p-4 text-center"><button className="btn btn-light" onClick={() => setPlay(true)}>Play the film</button><p className="max-w-[40ch] rounded-[3px] bg-[#010101]/80 px-3 py-2">Playing loads the video from YouTube, which may then store cookies. <Link href="/cookies" className="underline underline-offset-4">Cookie notice</Link></p></div>}
            <p className={`absolute bottom-3 left-3 rounded-[3px] bg-[#010101]/80 px-3 py-2 sm:bottom-5 sm:left-5 ${x.youtubeId && !isPreview ? "hidden" : ""}`}>{x.youtubeId ? "The film plays here on the live site" : "Film coming soon. You can run this experiment from the method below."}</p>
          </>)}
        </div>
        {x.youtubeId && <a href={`https://www.youtube.com/watch?v=${x.youtubeId}`} target="_blank" rel="noopener" className="ml-4 inline-flex min-h-11 items-center underline underline-offset-4 sm:ml-0">Watch on YouTube</a>}
      </div>

      <div className="mt-10 grid gap-12 px-4 sm:px-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <p className="max-w-[30ch] text-[clamp(1.5rem,2.7vw,2.5rem)] leading-[1.14] font-bold tracking-tight">{x.question}</p>
          <h2 className={`mt-10 ${h}`}>Objective</h2>
          <p className="mt-2 max-w-[60ch] text-lg text-synapse/85">{x.objective}</p>
          <h2 className={`mt-9 ${h}`}>Method</h2>
          <ol className="mt-2 max-w-[60ch] list-decimal space-y-2 pl-6 text-lg marker:font-bold">{x.method.map((m) => <li key={m} className="pl-1">{m}</li>)}</ol>
          <h2 className={`mt-9 ${h}`}>Watch for</h2>
          <p className="mt-2 max-w-[60ch] text-lg text-synapse/85">{x.watch}</p>
        </div>
        <aside className="self-start lg:sticky lg:top-20">
          <dl className="divide-y divide-slate/60 border-y border-slate/60">
            {[["Division", departmentName(x.department)], ["Movement", x.movement], ["Principle", x.principle], ["Duration", x.protocol ? `Seven days, ${x.minutes} minutes or more a day` : `${x.minutes} minutes`], ["Equipment", x.equipment.join(", ") || "None"], ["Preparation", x.preparation]].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4 py-3"><dt className="text-mist">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          <button onClick={begin} className="btn btn-light mt-6 w-full">{start}</button>
          <PdfButton className="btn btn-line mt-2 w-full" make={async () => (await import("@/lib/pdf")).reportPdf(x, null)}>Download a blank report</PdfButton>
          <p className="mt-4 text-mist"><strong className="font-semibold text-synapse">Before you begin.</strong> This is general movement education, and it is not medical advice. Check with a doctor first if you are pregnant, injured, unwell or returning after a break. Stop if you feel pain, dizziness or shortness of breath. <Link href="/terms" className="underline underline-offset-4">Terms</Link></p>
          {past.length > 0 && (
            <div className="mt-8">
              <h2 className={h}>Your trials</h2>
              <ul className="mt-2 divide-y divide-slate/60">{past.slice(0, 6).map((r) => (
                <li key={r.id}><Link href={`/reports/${r.id}`} className="flex min-h-11 items-center justify-between gap-4 py-2 hover:text-white">
                  <span className="underline underline-offset-4">{showDate(r.values.date)}</span>
                  <span className="text-mist">{num(r.values.predicted) !== null && num(r.values.exertion) !== null ? `Predicted ${r.values.predicted}, actual ${r.values.exertion}` : r.values.outcome || "Filed"}</span>
                </Link></li>
              ))}</ul>
            </div>
          )}
        </aside>
      </div>
      <section className="mt-24 px-4 sm:px-8">
        <h2 className="text-[clamp(1.6rem,3.2vw,3rem)] font-black tracking-tight [font-stretch:120%]">Related experiments</h2>
        <ul className="mt-6 grid gap-x-3 gap-y-9 sm:grid-cols-3">{related.map((r) => <li key={r.slug}><Film x={r} /></li>)}</ul>
      </section>
    </article>
  );
}
