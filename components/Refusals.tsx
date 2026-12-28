"use client";
import { useRef, useState } from "react";

const items = [
  { no: "Hesitation", against: "Postponing the work until you feel ready.", yes: "Begin unready", why: "Readiness is an outcome of practice. It cannot also be the condition for starting." },
  { no: "Empty affirmation", against: "Asserting an identity your behavior has yet to support.", yes: "Submit it to trial", why: "A claim becomes credible when it survives a test it could have failed." },
  { no: "Perpetual restarts", against: "Beginning again without examining what ended the last attempt.", yes: "Examine the break", why: "What stopped you is among the most useful data you own. Record it before you resume." },
  { no: "Passive consumption", against: "Accumulating advice in place of experience.", yes: "Apply one thing", why: "Information changes what you know. Application changes what you can do." },
  { no: "Appearance as proof", against: "Reading the surface of the body as the full account of its development.", yes: "Measure capacity", why: "Strength, control, recovery and follow-through are all observable without a mirror." },
  { no: "External validation", against: "Requiring another person to confirm your worth.", yes: "Be your own proof", why: "Your worth is not under examination. Your capabilities are, and you are qualified to document them." },
];

/** A dark film with the evidence hidden behind it. The pointer is a lightbox; a tap turns a whole row over. */
export function Refusals() {
  const box = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || !box.current || !lens.current) return;
    const r = box.current.getBoundingClientRect();
    lens.current.style.setProperty("--x", `${e.clientX - r.left}px`);
    lens.current.style.setProperty("--y", `${e.clientY - r.top}px`);
    lens.current.style.setProperty("--r", "min(15vw, 210px)");
  };
  const row = "box-content grid h-[8.6rem] content-center gap-x-10 gap-y-1.5 px-4 sm:px-8 md:h-[clamp(8rem,10.8vw,11.5rem)] md:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] md:items-center";
  const big = "text-left text-[clamp(1.5rem,5.1vw,5.2rem)] leading-[.95] font-black tracking-[-.035em] uppercase [font-stretch:125%]";
  return (
    <section id="against" className="relative z-10 bg-[#010101] pt-24 pb-24 sm:pt-36">
      <div className="px-4 sm:px-8">
        <h2 className="max-w-[24ch] text-[clamp(1.9rem,4.4vw,4rem)] leading-[1.02] font-bold tracking-tight [font-stretch:112%]">We question any identity that has no evidence behind it.</h2>
        <p className="mt-5 max-w-[46ch] text-lg text-mist">Six habits of thought interrupt development. Hold each one to the light to read our position.</p>
      </div>
      <div ref={box} className="relative mt-12 overflow-hidden" onPointerMove={move} onPointerLeave={() => lens.current?.style.setProperty("--r", "0px")}>
        <ul>
          {items.map((x, i) => (
            <li key={x.no} className="border-t border-slate/60">
              <button aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className={`w-full ${row.replace("box-content ", "")}`}>
                <span className={`${big} text-slate`}>{x.no}</span>
                <span className="text-left text-mist">{x.against}</span>
                {open === i && <span className="sr-only">{x.yes}. {x.why}</span>}
              </button>
            </li>
          ))}
        </ul>
        <ul ref={lens} aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_var(--x,50%)_var(--y,50%),#eef9fd,#b4dbe9_70%)] text-ink transition-[clip-path] duration-150 ease-out [clip-path:circle(var(--r,0px)_at_var(--x,50%)_var(--y,50%))]">
          {items.map((x) => <li key={x.no} className={`border-t border-ink/25 ${row}`}><span className={big}>{x.yes}</span><span className="font-medium">{x.why}</span></li>)}
        </ul>
        <ul aria-hidden className="pointer-events-none absolute inset-0 text-ink">
          {items.map((x, i) => (
            <li key={x.no} className={`border-t border-transparent bg-lightbox bg-clip-padding transition-[clip-path] duration-500 ease-out ${row}`} style={{ clipPath: open === i ? "inset(0 0 0 0)" : "inset(0 100% 0 0)" }}>
              <span className={big}>{x.yes}</span><span className="font-medium">{x.why}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-10 max-w-[52ch] px-4 text-lg text-synapse/85 sm:px-8">We have no objection to rest, imperfection or setbacks. Every serious study contains anomalies, and an honest record keeps them.</p>
    </section>
  );
}
