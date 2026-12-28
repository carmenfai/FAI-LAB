"use client";
import { useMemo } from "react";
import { Closing } from "./Closing";
import { Footer } from "./Footer";
import { Film } from "./Film";
import { LightTable } from "./LightTable";
import { LogDesk } from "./LogDesk";
import { openLog } from "./QuickLog";
import { Literature } from "./Literature";
import { Room } from "./Room";
import { Story } from "./Story";
import { code } from "@/content/experiments";
import { Link, useGo } from "@/lib/nav";
import { useCatalog } from "@/lib/store";

export default function Home() {
  const all = useCatalog(), go = useGo();
  const sheets = useMemo(() => all.map((x) => ({ id: x.slug, plate: x.plate, code: code(x.no), title: x.title.replace(/^The /, ""), note: x.movement })), [all]);
  return (<>
    <Film onLog={openLog} />
    <Story />
    <Room />
    <section className="relative z-10">
      <LightTable sheets={sheets} onOpen={(id) => go(`/experiments/${id}`)} className="h-svh min-h-[640px]">
        <div className="pointer-events-none absolute inset-x-4 top-16 flex flex-wrap items-end justify-between gap-3 sm:inset-x-8"><h2 className="head text-[clamp(1.9rem,5vw,5.2rem)]">Select an experiment</h2><p className="max-w-[26ch] font-medium">Each film pairs a movement with the quality it tests. Drag one, overlay two, or tap to open.</p></div>
        <Link href="/experiments" className="btn btn-dark absolute bottom-5 left-4 sm:bottom-6 sm:left-8">See the full list</Link>
      </LightTable>
    </section>
    <LogDesk />
    <Literature />
    <Closing />
    <Footer />
  </>);
}
