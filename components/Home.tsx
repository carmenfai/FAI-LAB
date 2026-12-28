"use client";
import { useMemo } from "react";
import { Closing } from "./Closing";
import { Footer } from "./Footer";
import { GlassHero } from "./GlassHero";
import { LightTable } from "./LightTable";
import { LogDesk } from "./LogDesk";
import { openLog } from "./QuickLog";
import { Refusals } from "./Refusals";
import { Room } from "./Room";
import { Story } from "./Story";
import { code } from "@/content/experiments";
import { Link, useGo } from "@/lib/nav";
import { useCatalog } from "@/lib/store";

export default function Home() {
  const all = useCatalog(), go = useGo();
  const sheets = useMemo(() => all.map((x) => ({ id: x.slug, plate: x.plate, code: code(x.no), title: x.title.replace(/^The /, ""), note: x.movement })), [all]);
  return (<>
    <GlassHero onLog={openLog} />
    <Story />
    <Room />
    <section className="relative z-10">
      <LightTable sheets={sheets} onOpen={(id) => go(`/experiments/${id}`)} className="h-svh min-h-[640px]">
        <div className="pointer-events-none absolute inset-x-4 top-16 flex flex-wrap items-end justify-between gap-3 sm:inset-x-8"><h2 className="head text-[clamp(1.9rem,5vw,5.2rem)]">Pick up an experiment</h2><p className="max-w-[26ch] font-medium">Drag a film. Throw it. Stack two together. Tap one to open it.</p></div>
        <Link href="/experiments" className="btn btn-dark absolute bottom-5 left-4 sm:bottom-6 sm:left-8">See the full list</Link>
      </LightTable>
    </section>
    <LogDesk />
    <Refusals />
    <Closing />
    <Footer />
  </>);
}
