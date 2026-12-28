"use client";
import { useEffect, useState } from "react";
import { Paired } from "./Charts";
import { Link } from "@/lib/nav";
import { num, stage, useReports } from "@/lib/store";

/** Sample sessions, shown only while someone drags the preview slider past their own entries. */
const sample = [[8, 6], [7, 6], [9, 7], [7, 7], [8, 5], [6, 5], [8, 6], [7, 4], [6, 6], [7, 5], [9, 6], [6, 4], [7, 5], [5, 5], [8, 5], [6, 4], [7, 4], [5, 3], [6, 4], [7, 5], [5, 4], [6, 3], [5, 3], [6, 3]];
export function EvidencePanel() {
  const { filed } = useReports();
  // After twenty-four, the next spine begins.
  const own = filed.length ? ((filed.length - 1) % 24) + 1 : 0;
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? own;
  useEffect(() => setPreview(null), [filed.length]);
  useEffect(() => { stage.filled = shown; }, [shown]);

  const recent = own ? filed.slice(-own) : [];
  const rows = Array.from({ length: shown }, (_, i) => i < recent.length
    ? { p: num(recent[i].values.predicted), a: num(recent[i].values.exertion), t: recent[i].title }
    : { p: sample[i][0], a: sample[i][1], t: "Sample session" });
  const paired = rows.filter((r) => r.p !== null && r.a !== null);
  const easier = paired.filter((r) => r.a! < r.p!).length;
  const t = shown / 24;

  return (
    <section id="evidence" data-tone="light" className="relative min-h-[170svh] text-ink">
      <div className="sticky top-0 grid min-h-svh grid-rows-[auto_1fr_auto] gap-6 px-4 pt-20 pb-3 sm:px-8 sm:pb-10">
        {/* As entries build up, the doubt loses focus and the evidence sharpens. */}
        <h2 className="display grid text-[clamp(2.3rem,6vw,7.4rem)] leading-[.88] md:grid-cols-2 md:gap-x-[14vw]">
          <span style={{ filter: `blur(${t * 15}px)`, opacity: 1 - t * 0.72, transition: "filter .5s, opacity .5s" }}>I can&rsquo;t do this</span>
          <span className="md:text-right" style={{ filter: `blur(${(1 - Math.min(1, t * 1.6)) * 15}px)`, opacity: 0.2 + Math.min(1, t * 1.6) * 0.8, transition: "filter .5s, opacity .5s" }}>I already have</span>
        </h2>
        <span aria-hidden />
        <div className="grid items-end gap-2.5 md:gap-8 md:grid-cols-[minmax(0,23rem)_minmax(0,23rem)] md:justify-between">
          <div className="max-md:rounded-md max-md:bg-white/55 max-md:p-4 max-md:backdrop-blur-md">
            <p className="md:text-lg"><span className="max-md:hidden">Your spine has twenty-four vertebrae above the sacrum. </span>Each experiment you file turns one<span className="md:hidden"> vertebra</span> to steel<span className="max-md:hidden">, until arguing with yourself means arguing with the record</span>.</p>
            <label htmlFor="fill" className="mt-2 flex items-end justify-between md:mt-5 gap-4 font-medium">
              <span>{preview === null ? filed.length > 24 ? `Your evidence, spine ${Math.ceil(filed.length / 24)}` : "Your evidence" : "Preview your spine"}</span>
              <output htmlFor="fill" className="text-5xl leading-none font-black tabular-nums [font-stretch:125%]">{shown}</output>
            </label>
            <input id="fill" type="range" min={0} max={24} value={shown} onChange={(e) => setPreview(+e.target.value)} className="range" style={{ "--fill": `${t * 100}%` } as React.CSSProperties} />
          </div>
          <div className="max-md:rounded-md max-md:bg-white/55 max-md:p-4 max-md:backdrop-blur-md">
            <Paired rows={rows} slots={24} className="h-16 md:h-36" label={`${shown} sessions. ${easier} were easier than predicted.`} />
            <p className="mt-3 font-medium" aria-live="polite">
              {shown === 0 ? "Nothing filed yet. Drag the slider to see a full spine, or file your first experiment."
                : paired.length ? `${easier} of ${paired.length} ${paired.length === 1 ? "session was" : "sessions were"} easier than predicted.${shown > own ? " Preview uses sample sessions." : ""}`
                : "Record a prediction and a result to compare them here."}
            </p>
            <Link href="/subject-files" className="mt-1 inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4">Open your Subject File</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
