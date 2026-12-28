"use client";
import { useLayoutEffect, useRef, useState } from "react";

type Row = { p: number | null; a: number | null; t: string };
/** Predicted against actual difficulty, one column per session. */
export function Paired({ rows, slots, className = "", label }: { rows: Row[]; slots: number; className?: string; label: string }) {
  const [on, setOn] = useState<number | null>(null);
  const r = on === null ? null : rows[on];
  return (
    <div>
      <div className={`relative flex items-stretch gap-[3px] border-b-2 border-current ${className}`} role="img" aria-label={label} onPointerLeave={() => setOn(null)}>
        {Array.from({ length: Math.max(slots, rows.length) }, (_, i) => {
          const x = rows[i];
          return (
            <div key={i} className={`relative flex-1 transition-colors ${on === i && x ? "bg-current/10" : ""}`} onPointerEnter={() => setOn(i)}>
              {x && x.p !== null && x.a !== null && <span className="absolute inset-x-[42%] bg-current opacity-35 transition-all duration-500" style={{ bottom: `${Math.min(x.a, x.p) * 9.2}%`, height: `${Math.abs(x.p - x.a) * 9.2}%` }} />}
              {x && x.p !== null && <span className="absolute inset-x-0 h-[6px] border-[1.5px] border-current opacity-70 md:h-[7px]" style={{ bottom: `calc(${x.p * 9.2}% - 3px)` }} />}
              {x && x.a !== null && <span className="absolute inset-x-0 h-[6px] bg-current md:h-[7px]" style={{ bottom: `calc(${x.a * 9.2}% - 3px)` }} />}
              {x && x.p === null && x.a === null && <span className="absolute inset-x-[30%] bottom-0 h-1.5 bg-current" />}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex min-h-5 flex-wrap gap-x-5 text-sm">
        {r ? <span>{r.t}: predicted {r.p ?? "not recorded"}, actual {r.a ?? "not recorded"}</span> : (<>
          <span><i className="mr-2 inline-block h-[7px] w-4 border-[1.5px] border-current opacity-70" />Predicted difficulty</span>
          <span><i className="mr-2 inline-block h-[7px] w-4 bg-current" />Actual difficulty</span>
        </>)}
      </div>
    </div>
  );
}

const short = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** One measurement of one experiment over its trials. */
export function Trend({ pts, unit, name, onPick }: { pts: { t: number; v: number; id: string }[]; unit: string; name: string; onPick?: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [on, setOn] = useState<number | null>(null);
  useLayoutEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect(); }, []);
  const h = 230, l = 44, r = 58, top = 24, b = 34;
  const max = Math.max(...pts.map((p) => p.v)) || 1;
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find((s) => max / s <= 4) ?? Math.ceil(max / 4);
  const hi = Math.ceil(max / step) * step;
  const x = (i: number) => l + (pts.length === 1 ? 0 : (i / (pts.length - 1)) * (w - l - r)), y = (v: number) => h - b - (v / hi) * (h - b - top);
  const cur = on ?? pts.length - 1;
  return (
    <div ref={box} className="w-full" onPointerLeave={() => setOn(null)}
      onPointerMove={(e) => { const px = e.clientX - box.current!.getBoundingClientRect().left; setOn(Math.max(0, Math.min(pts.length - 1, Math.round(((px - l) / (w - l - r)) * (pts.length - 1))))); }}>
      <svg width={w} height={h} role="img" aria-label={`${name}: ${pts.map((p) => `${short(p.t)} ${p.v}${unit}`).join(", ")}`} className="block overflow-visible">
        {Array.from({ length: Math.round(hi / step) + 1 }, (_, i) => i * step).map((v) => (
          <g key={v}><line x1={l} x2={w - r} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={v ? 0.15 : 0.7} /><text x={l - 10} y={y(v) + 4} textAnchor="end" fontSize="13" fill="currentColor" opacity=".75">{v}</text></g>
        ))}
        <line x1={x(cur)} x2={x(cur)} y1={top} y2={h - b} stroke="currentColor" strokeOpacity=".35" />
        <polyline points={pts.map((p, i) => `${x(i)},${y(p.v)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        {pts.map((p, i) => <circle key={p.id} cx={x(i)} cy={y(p.v)} r={i === cur ? 6 : 4} fill={i === cur ? "currentColor" : "#c4e3ee"} stroke="currentColor" strokeWidth="2" className={onPick ? "cursor-pointer" : ""} onClick={() => onPick?.(p.id)} />)}
        <text x={x(cur) + 12} y={y(pts[cur].v) - 9} fontSize="16" fontWeight="800" fill="currentColor">{pts[cur].v}{unit}</text>
        <text x={Math.max(l + 16, Math.min(w - r, x(cur)))} y={h - 10} textAnchor="middle" fontSize="13" fill="currentColor">{short(pts[cur].t)}</text>
      </svg>
    </div>
  );
}

/** Six months of days. Darker cells hold more filed experiments. */
export function Calendar({ days }: { days: Map<number, number> }) {
  const [tip, setTip] = useState("");
  const now = new Date(), WEEKS = 26;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - (WEEKS - 1) * 7);
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const total = cells.reduce((a, d) => a + (days.get(d.getTime()) ?? 0), 0);
  return (
    <div>
      <div className="grid grid-flow-col gap-[3px]" style={{ gridTemplateRows: "repeat(7, minmax(0,1fr))", gridTemplateColumns: `repeat(${WEEKS}, minmax(0,1fr))` }} role="img" aria-label={`${total} experiments in the last ${WEEKS} weeks`} onPointerLeave={() => setTip("")}>
        {cells.map((d) => {
          const n = days.get(d.getTime()) ?? 0, future = d > now;
          return <span key={d.getTime()} onPointerEnter={() => !future && setTip(`${d.toLocaleDateString("en-US", { month: "long", day: "numeric" })}: ${n || "no"} ${n === 1 ? "experiment" : "experiments"}`)}
            className="aspect-square rounded-[1px]" style={{ background: future ? "transparent" : n ? `rgba(6,22,29,${n === 1 ? 0.62 : n === 2 ? 0.82 : 1})` : "rgba(6,22,29,.1)" }} />;
        })}
      </div>
      <div className="mt-2 flex min-h-5 justify-between text-sm"><span>{tip || short(cells[0].getTime())}</span>{!tip && <span>Today</span>}</div>
    </div>
  );
}
