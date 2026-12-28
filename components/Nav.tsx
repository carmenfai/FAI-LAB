"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, usePath } from "@/lib/nav";
import { toggleMotion, useStill } from "@/lib/motion";
import { onSound, soundOn, toggleSound } from "@/lib/sound";

export const links = [["Experiments", "/experiments", "Films on the light table"], ["Research", "/research", "Five divisions, five instruments"], ["Subject File", "/subject-files", "Your longitudinal record"], ["Lab Rats", "/community", "The research collective"], ["About", "/about", "What we hold to be true"]];

export function Nav() {
  const path = usePath();
  const [open, setOpen] = useState(false), [tone, setTone] = useState("light");
  // Sections carry data-tone. The last one crossing the bar decides whether the menu is ink or light.
  useEffect(() => {
    let raf = 0;
    const read = () => { raf = 0; let t = "dark"; document.querySelectorAll<HTMLElement>("[data-tone]").forEach((e) => { const r = e.getBoundingClientRect(); if (r.top <= 34 && r.bottom > 34) t = e.dataset.tone!; }); setTone(t); };
    const ask = () => { if (!raf) raf = requestAnimationFrame(read); };
    read(); const late = setTimeout(read, 400); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
    return () => { clearTimeout(late); cancelAnimationFrame(raf); removeEventListener("scroll", ask); removeEventListener("resize", ask); };
  }, [path]);
  const still = useStill();
  const sound = useSyncExternalStore(onSound, () => soundOn, () => false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.documentElement.classList.toggle("noscroll", open);
    const main = document.getElementById("main"); if (main) main.inert = open;
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", k);
    return () => { removeEventListener("keydown", k); document.documentElement.classList.remove("noscroll"); };
  }, [open]);
  const on = (h: string) => path === h || path.startsWith(h + "/");
  return (
    <header>
      {/* Keeps the menu readable while a page scrolls beneath it */}
      {!open && (tone === "light" ? path !== "/" : true) && <div aria-hidden className={`bar pointer-events-none fixed inset-x-0 top-0 z-30 h-20 bg-gradient-to-b to-transparent ${tone === "light" ? "from-paper from-60%" : "from-[#010203]/90 from-35%"}`} />}
      <div className={`bar fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-6 px-4 sm:px-8 ${open || tone === "dark" ? "text-synapse" : "text-ink"} pr-[7.6rem] sm:pr-[9rem]`}>
        <Link href="/" className="mr-auto shrink-0 text-lg font-black tracking-tight [font-stretch:125%]">FAI LAB</Link>
        <nav aria-label="Main" className="hidden gap-6 lg:flex">
          {links.map(([t, h]) => <Link key={h} href={h} aria-current={on(h) ? "page" : undefined} className="py-3 text-[15px] font-medium"><span className={`under pb-0.5 ${on(h) ? "[background-size:100%_1px]" : ""}`}>{t}</span></Link>)}
        </nav>
        <button onClick={toggleSound} aria-pressed={sound} className="hidden min-h-11 text-[15px] font-medium lg:block">Sound {sound ? "on" : "off"}</button>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu" className="-mr-2 min-h-11 px-2 font-semibold lg:hidden">{open ? "Close" : "Menu"}</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div id="menu" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.55, ease: [0.7, 0, 0.2, 1] }}
            className="fixed inset-0 z-[39] flex flex-col justify-between overflow-y-auto bg-[linear-gradient(196deg,#3d616d,#0a161b_45%,#010101)] px-4 pt-20 pb-6 text-synapse lg:hidden">
            <nav aria-label="Menu"><ul>{links.map(([t, h, s]) => <li key={h} className="border-t border-white/15"><Link href={h} onClick={() => setOpen(false)} className="flex min-h-[4.4rem] flex-col justify-center py-2.5"><span className="head text-[clamp(1.6rem,8.4vw,3.4rem)]">{t}</span><span className="mt-1 text-mist">{s}</span></Link></li>)}</ul></nav>
            <button onClick={toggleSound} aria-pressed={sound} className="mt-4 min-h-11 self-start text-mist">Sound {sound ? "on" : "off"}</button>
            <button onClick={toggleMotion} aria-pressed={!still} className="min-h-11 self-start text-mist">Motion {still ? "off" : "on"}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
