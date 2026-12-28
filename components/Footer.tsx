"use client";
import { links } from "./Nav";
import { site } from "@/content/site";
import { cloudOn } from "@/lib/cloud";
import { Link } from "@/lib/nav";
import { useLab } from "@/lib/store";

export function Footer() {
  const { account } = useLab();
  const out = [["YouTube", site.youtube], ["Instagram", site.instagram], [site.email, site.email && `mailto:${site.email}`]].filter(([, u]) => u);
  return (
    <footer className="relative z-10 border-t border-white/15 bg-[#010101] px-4 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
        <p className="max-w-[34ch] text-mist">FAI LAB studies the deliberate construction of human potential. It is not medical care: consult a professional about pain, injury or a health condition.</p>
        <ul className="flex flex-wrap gap-x-6">{[...links.map(([t, h]) => [t, h]), ...(!cloudOn || account?.admin ? [["Studio", "/studio"]] : [])].map(([t, h]) => <li key={h}><Link href={h} className="block py-2 text-mist hover:text-white"><span className="under">{t}</span></Link></li>)}{out.map(([t, h]) => <li key={h}><a href={h} className="block py-2 text-mist hover:text-white">{t}</a></li>)}</ul>
      </div>
      <p className="mt-8 text-sm text-mist">© 2026 FAI LAB</p>
    </footer>
  );
}
