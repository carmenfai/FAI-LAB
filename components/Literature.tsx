"use client";
import { useState } from "react";

/** Published findings the method rests on. Each links to its source; keep the wording close to what the study can support. */
const findings = [
  { finding: "Roughly half of our intentions become action.", source: "Sheeran & Webb, 2016", journal: "Social and Personality Psychology Compass", href: "https://doi.org/10.1111/spc3.12265", take: "Resolve explains part of an outcome. The remainder has to be designed, which is the purpose of a protocol." },
  { finding: "Monitoring progress makes a goal more likely to be reached.", source: "Harkin et al., 2016", journal: "Psychological Bulletin, 138 studies, 19,951 participants", href: "https://doi.org/10.1037/bul0000025", take: "The effect was larger when progress was physically recorded. Every experiment here ends in a report." },
  { finding: "Self-belief is built most dependably by performance.", source: "Bandura, 1977", journal: "Psychological Review", href: "https://doi.org/10.1037/0033-295X.84.2.191", take: "Persuasion helps less than accomplishment. Confidence is a conclusion, and it needs something to conclude from." },
  { finding: "A habit was estimated to take between 18 and 254 days to form.", source: "Lally et al., 2010", journal: "European Journal of Social Psychology", href: "https://doi.org/10.1002/ejsp.674", take: "Missing one opportunity did no material harm. An interruption is entered as an anomaly, and the study continues." },
];

export function Literature() {
  const [on, setOn] = useState(0);
  return (
    <section id="literature" data-tone="light" className="relative z-10 bg-paper px-4 py-24 text-ink sm:px-8 sm:py-36">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end">
        <h2 className="head text-[clamp(2.3rem,7vw,7.8rem)]">The premise, examined</h2>
        <p className="max-w-[44ch] text-lg">A laboratory should be able to defend its method. These are published findings we work from, and what we take from each.</p>
      </div>
      <ol className="mt-14 border-b border-ink/40 sm:mt-20">
        {findings.map((f, i) => (
          <li key={f.source} className="border-t border-ink/40" onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }}>
            <div className="grid gap-x-16 gap-y-4 py-7 sm:py-9 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <p className={`max-w-[24ch] text-[clamp(1.6rem,3.5vw,3.6rem)] leading-[1.03] font-semibold tracking-[-.03em] transition-[font-stretch,opacity] duration-500 ${on === i ? "lg:[font-stretch:112%]" : "lg:opacity-75 lg:[font-stretch:92%]"}`}>{f.finding}</p>
              <div className="self-end"><p className="max-w-[42ch] text-lg">{f.take}</p><p className="mt-3 text-[15px] text-ink/75"><a href={f.href} target="_blank" rel="noopener" onFocus={() => setOn(i)} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4">{f.source}</a><span className="block">{f.journal}</span></p></div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-10 max-w-[58ch] text-lg font-medium sm:ml-auto lg:mr-[8vw]">These studies describe averages across groups. They cannot tell you what is true of you. That is the function of your own record. The researchers cited have no connection with FAI LAB and have not reviewed or endorsed it.</p>
    </section>
  );
}
