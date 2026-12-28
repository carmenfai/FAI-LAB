"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, usePath } from "@/lib/nav";
import { onSound, soundOn, toggleSound } from "@/lib/sound";
import { useReports } from "@/lib/store";

export const links = [["The Lab", "/lab", "Run a two-minute trial"], ["Research", "/research", "Five divisions of study"], ["Experiments", "/experiments", "The full archive"], ["Subject Files", "/subject-files", "Your record over time"], ["Community", "/community", "The Lab Rats"], ["About", "/about", "What we believe"]];

export function Nav() {
  const { filed } = useReports();
  const path = usePath();
  const [open, setOpen] = useState(false);
  const sound = useSyncExternalStore(onSound, () => soundOn, () => false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.documentElement.classList.toggle("noscroll", open);
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", k);
    return () => { removeEventListener("keydown", k); document.documentElement.classList.remove("noscroll"); };
  }, [open]);
  const on = (h: string) => path === h || path.startsWith(h + "/");
  return (
    <header className="fixed inset-x-0 top-0 z-40 text-white">
      <div className="relative z-10 flex h-14 items-center gap-5 bg-[linear-gradient(180deg,rgba(4,5,6,.94),rgba(4,5,6,.78))] px-4 backdrop-blur-md sm:px-8">
        <Link href="/" className="mr-auto shrink-0 text-lg font-black tracking-tight [font-stretch:125%]">FAI LAB</Link>
        <nav aria-label="Main" className="hidden gap-6 lg:flex">
          {links.map(([t, h]) => <Link key={h} href={h} aria-current={on(h) ? "page" : undefined} className={`py-3 text-[15px] ${on(h) ? "text-white" : "text-mist transition-colors hover:text-white"}`}><span className={`under pb-0.5 ${on(h) ? "[background-size:100%_1px]" : ""}`}>{t}</span></Link>)}
        </nav>
        <button onClick={toggleSound} aria-pressed={sound} className="hidden min-h-11 text-[15px] text-mist hover:text-white lg:block">Sound {sound ? "on" : "off"}</button>
        <Link href="/subject-files" aria-label={`${filed.length} filed ${filed.length === 1 ? "experiment" : "experiments"}`} className="grid h-7 min-w-9 place-items-center bg-synapse px-1.5 text-[14px] font-bold text-black tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}><motion.span key={filed.length} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}>{String(filed.length).padStart(2, "0")}</motion.span></AnimatePresence>
        </Link>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu" className="-mr-2 min-h-11 px-2 font-semibold lg:hidden">{open ? "Close" : "Menu"}</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div id="menu" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.55, ease: [0.7, 0, 0.2, 1] }}
            className="fixed inset-0 flex flex-col justify-between overflow-y-auto bg-[#0a0d0f] px-4 pt-20 pb-6 lg:hidden">
            <nav aria-label="Menu"><ul>{links.map(([t, h, s]) => <li key={h} className="border-t border-white/15"><Link href={h} onClick={() => setOpen(false)} className="flex min-h-[4.4rem] flex-col justify-center py-2.5"><span className="head text-[clamp(1.6rem,8.4vw,3.4rem)]">{t}</span><span className="mt-1 text-mist">{s}</span></Link></li>)}</ul></nav>
            <button onClick={toggleSound} aria-pressed={sound} className="mt-4 min-h-11 self-start text-mist">Sound {sound ? "on" : "off"}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
