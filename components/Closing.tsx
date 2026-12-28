"use client";
import { site } from "@/content/site";
import { cloudOn } from "@/lib/cloud";
import { Link } from "@/lib/nav";
import { useLab } from "@/lib/store";

export function Closing() {
  const { account } = useLab();
  const out = [["YouTube", site.youtube], ["Instagram", site.instagram], [site.email, site.email && `mailto:${site.email}`]].filter(([, u]) => u);
  return (
    <section className="plate relative z-10 flex min-h-svh flex-col justify-between px-4 pt-24 pb-6 text-ink sm:px-8 sm:pt-32">
      <h2 className="display pressed text-[clamp(2.7rem,12vw,13.6rem)] leading-[.92]">Build the evidence</h2>
      <div className="mt-14 grid gap-10 text-white md:grid-cols-2 md:gap-16">
        <p className="max-w-[20ch] text-[clamp(1.6rem,3vw,2.7rem)] leading-[1.08] font-bold tracking-tight [font-stretch:112%]">You are both the experiment and the evidence.</p>
        <div className="max-w-[34rem] text-lg">
          <p>We are all data. Every repetition, every uncomfortable moment and every commitment kept adds to the person we are becoming. Want to become disciplined? Collect evidence of discipline.</p>
          <p className="mt-4">The data measures what you did. It never measures what you are worth.</p>
          <Link href="/archive" className="btn btn-light mt-7">Begin an experiment</Link>
        </div>
      </div>
      <footer className="mt-16 flex flex-wrap gap-x-6 border-t border-white/50 pt-3 text-white">
        {[["Method", "/#method"], ["Archive", "/archive"], ["Subject File", "/subject-file"], ...(!cloudOn || account?.admin ? [["Studio", "/studio"]] : [])].map(([t, h]) => <Link key={t} href={h} className="py-2 font-medium hover:underline">{t}</Link>)}
        {out.map(([t, h]) => <a key={t} href={h} className="py-2 font-medium hover:underline">{t}</a>)}
        <span className="ml-auto py-2">© 2026 FAI LAB</span>
      </footer>
    </section>
  );
}
