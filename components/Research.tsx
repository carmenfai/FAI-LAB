"use client";
import { Film } from "./Archive";
import { Divisions } from "./Divisions";
import { Missing } from "./ExperimentView";
import { Footer } from "./Footer";
import { instruments } from "./Instruments";
import { Clear, usePose } from "./World";
import { departments } from "@/content/departments";
import { Link } from "@/lib/nav";
import { useCatalog } from "@/lib/store";

export function ResearchIndex() {
  usePose({ letters: 0, camZ: 4.2, spin: 0.6 });
  return (<>
    <Clear className="min-h-svh">
      <div className="grid min-h-svh content-end gap-12 px-4 pt-28 pb-14 sm:px-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="max-md:bg-paper/55"><h1 className="head text-[clamp(2.6rem,9.4vw,10.5rem)]">Research</h1><p className="mt-5 mb-12 max-w-[42ch] text-lg text-synapse/85">Five divisions study one subject from different directions. Each has a working instrument and its own experiments.</p><Divisions side={2.6} /></div>
      </div>
    </Clear>
    <Footer />
  </>);
}

export function Division({ id }: { id: string }) {
  const all = useCatalog();
  const i = departments.findIndex((d) => d.id === id), d = departments[i];
  if (!d) return <Missing title="Division not found">It may have been renamed. The research index lists every division.</Missing>;
  const list = all.filter((x) => x.department === id), tool = instruments[id], next = departments[(i + 1) % departments.length];
  return (<>
    <Clear className="min-h-svh">
      <div className="flex min-h-svh flex-col justify-between gap-10 px-4 pt-24 pb-10 sm:px-8 md:pt-28">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[22rem] bg-[linear-gradient(180deg,rgba(233,241,242,.9)_30%,transparent)] md:hidden" />
        <div className="relative"><h1 className="head max-w-[12ch] text-[clamp(2rem,6.6vw,7.4rem)]">{d.name}</h1><p className="mt-5 max-w-[34ch] text-lg text-synapse/85">{d.scope}</p></div>
        {tool && <div className="mt-[34svh] max-w-[31rem] md:mt-0 max-md:-mx-4 max-md:bg-paper/75 max-md:p-4 max-md:backdrop-blur-md"><h2 className="mb-4 border-b border-white/30 pb-2 text-mist">{tool.title}</h2><tool.El /></div>}
      </div>
    </Clear>
    <section data-tone="light" className="relative z-10 bg-[#e9eff1] px-4 py-20 text-ink sm:px-8 sm:py-32">
      <p className="max-w-[24ch] text-[clamp(1.7rem,4.4vw,4.4rem)] leading-[1.04] font-semibold tracking-[-.03em] [font-stretch:108%]">{d.question}</p>
      <h2 className="mt-20 border-t border-ink pt-3 text-xl font-semibold">Experiments in this division</h2>
      <ul className="mt-6 grid gap-x-3 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 [&_.text-mist]:text-ink/70">{list.map((x) => <li key={x.slug}><Film x={x} /></li>)}{!list.length && <li>No experiments here yet.</li>}</ul>
    </section>
    <Link href={`/research/${next.id}`} className="group relative z-10 block bg-black px-4 py-14 sm:px-8 sm:py-20"><span className="text-mist">Next division</span><span className="mt-2 block text-[clamp(1.7rem,5.4vw,5.6rem)] leading-none font-semibold tracking-[-.03em] transition-[font-stretch] duration-500 [font-stretch:92%] group-hover:[font-stretch:122%]">{next.name}</span></Link>
    <Footer />
  </>);
}
