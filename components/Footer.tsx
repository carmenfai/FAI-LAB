"use client";
import { legalLinks } from "./Legal";
import { links } from "./Nav";
import { toggleMotion, useStill } from "@/lib/motion";
import { site } from "@/content/site";
import { cloudOn } from "@/lib/cloud";
import { Link } from "@/lib/nav";
import { useLab } from "@/lib/store";

export function Footer() {
  const { account } = useLab(), still = useStill();
  const out = [["YouTube", site.youtube], ["Instagram", site.instagram], [site.email, site.email && `mailto:${site.email}`]].filter(([, u]) => u);
  return (
    <footer className="relative z-10 border-t border-white/15 bg-[#010101] px-4 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
        <p className="max-w-[34ch] text-mist">FAI LAB is a movement and self-study platform. It is not a medical provider, an academic institution or a clinical study. Consult a professional about pain, injury or a health condition.</p>
        <ul className="flex flex-wrap gap-x-6">{[...links.map(([t, h]) => [t, h]), ...(!cloudOn || account?.admin ? [["Studio", "/studio"]] : [])].map(([t, h]) => <li key={h}><Link href={h} className="block py-2 text-mist hover:text-white"><span className="under">{t}</span></Link></li>)}{out.map(([t, h]) => <li key={h}><a href={h} className="block py-2 text-mist hover:text-white">{t}</a></li>)}</ul>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-10 gap-y-2 text-mist"><p className="text-sm">© 2026 FAI LAB</p><ul className="flex flex-wrap gap-x-6">{legalLinks.map(([t, h]) => <li key={h}><Link href={h} className="block py-2 hover:text-white"><span className="under">{t}</span></Link></li>)}<li><button onClick={toggleMotion} aria-pressed={!still} className="py-2 hover:text-white">Motion {still ? "off" : "on"}</button></li></ul></div>
    </footer>
  );
}
