"use client";
import { useEffect, useRef, useState } from "react";
import { departments } from "@/content/departments";
import { Link } from "@/lib/nav";
import { useCatalog } from "@/lib/store";
import { world, type Pose } from "@/lib/world";

export const divisionPose: Record<string, Partial<Pose>> = {
  movement: { look: -0.28, camZ: 2.7, contour: 0.2, scan: 0.6, ghost: 0.7, cut: 2 },
  behavior: { look: -0.13, camZ: 4.4, rings: 1, contour: 0.1, scan: 0, cut: 2 },
  physical: { look: 0.16, camZ: 2.2, cut: 0.2, contour: 0.15, scan: 0, ghost: 0 },
  identity: { look: 0.6, camZ: 1.15, contour: 0.6, scan: 0.3, cut: 2, ghost: 0 },
  research: { look: -0.13, camZ: 4.6, contour: 1, scan: 1.6, cut: 2 },
};
const zero = { ghost: 0, rings: 0, cut: 2, contour: 0.1, scan: 0.5 };

/** The division index. Pointing at one sends the camera to what it studies. */
export function Divisions({ side = 0 }: { side?: number }) {
  const all = useCatalog();
  const [on, setOn] = useState(0);
  const [live, setLive] = useState(false);
  const box = useRef<HTMLUListElement>(null);
  useEffect(() => { const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: "-30% 0px -30% 0px" }); io.observe(box.current!); return () => io.disconnect(); }, []);
  useEffect(() => {
    if (!live) return;
    const wide = innerWidth >= 900, p = divisionPose[departments[on]?.id] ?? {};
    Object.assign(world, zero, p, { camX: wide ? -side * (p.camZ ?? 4) * 0.1 : 0, camZ: (p.camZ ?? 4) * (wide ? 1 : 1.25), marks: 0, letters: 0, spin: 0.7 });
  }, [on, live, side]);
  // On touch screens the row nearest the middle is the active one.
  useEffect(() => {
    if (matchMedia("(hover: hover)").matches) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setOn(Number((e.target as HTMLElement).dataset.i))), { rootMargin: "-48% 0px -48% 0px" });
    box.current!.querySelectorAll("li").forEach((l) => io.observe(l));
    return () => io.disconnect();
  }, []);
  return (
    <ul ref={box} className="border-b border-white/25">
      {departments.map((d, i) => (
        <li key={d.id} data-i={i} className="border-t border-white/25" onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }}>
          <Link href={`/research/${d.id}`} onFocus={() => setOn(i)} className="block py-5 md:py-6">
            <span className="flex items-baseline justify-between gap-4">
              <span className={`text-[clamp(1.35rem,3.1vw,3rem)] leading-[1.02] font-semibold tracking-[-.03em] transition-[font-stretch,color] duration-500 ${on === i ? "text-white [font-stretch:122%]" : "text-mist [font-stretch:86%]"}`}>{d.name}</span>
              <span className="shrink-0 text-mist tabular-nums">{all.filter((x) => x.department === d.id).length}<span className="max-sm:hidden"> experiments</span></span>
            </span>
            <span className={`grid transition-[grid-template-rows,opacity] duration-500 ${on === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><span className="overflow-hidden"><span className="block max-w-[46ch] pt-2 text-synapse/85">{d.scope}</span><span className="mt-2 inline-block pb-1 font-semibold">Enter the division</span></span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
