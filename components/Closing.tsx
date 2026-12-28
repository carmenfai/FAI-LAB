"use client";
import { Link } from "@/lib/nav";

export function Closing() {
  return (
    <section data-tone="light" className="plate relative z-10 flex min-h-svh flex-col justify-between px-4 pt-24 pb-6 text-ink sm:px-8 sm:pt-32">
      <h2 className="display pressed text-[clamp(2.7rem,12vw,13.6rem)] leading-[.92]">Build the evidence</h2>
      <div className="mt-14 grid gap-10 text-white md:grid-cols-2 md:gap-16">
        <p className="max-w-[20ch] text-[clamp(1.6rem,3vw,2.7rem)] leading-[1.08] font-bold tracking-tight [font-stretch:112%]">You are both the experiment and the evidence.</p>
        <div className="max-w-[34rem] text-lg">
          <p>No one becomes disciplined by describing discipline. The quality appears once the behavior has been repeated often enough to be undeniable, first to you and then to anyone who examines the record.</p>
          <p className="mt-4">The record measures what you do. It makes no judgment about what you are worth, because that was never in question.</p>
          <Link href="/experiments" className="btn btn-light mt-7">Begin an experiment</Link>
        </div>
      </div>
    </section>
  );
}
