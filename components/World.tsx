"use client";
import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { asset } from "@/lib/store";
import { input, markEls, marks, onStatus, rest, setStatus, status, world, type Pose } from "@/lib/world";

const WorldScene = lazy(() => import("./scene/WorldScene"));
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* How many see-through sections are on screen. The chamber only renders while that is above zero. */
let open = 0, wanted = false;
const subs = new Set<() => void>();
const ping = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** A page section you can see the chamber through. Dragging it turns the specimen. */
export function Clear({ children, className = "", id, as: Tag = "section" }: { children?: ReactNode; className?: string; id?: string; as?: "section" | "div" | "header" }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let on = false;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting !== on) { on = e.isIntersecting; open += on ? 1 : -1; if (on) wanted = true; ping(); } });
    io.observe(ref.current!);
    return () => { io.disconnect(); if (on) { open--; ping(); } };
  }, []);
  const last = useRef<{ x: number; t: number } | null>(null);
  return (
    <Tag ref={ref as never} id={id} className={`relative touch-pan-y ${className}`}
      onPointerDown={(e: React.PointerEvent) => { if ((e.target as HTMLElement).closest("a,button,input,textarea,select,label")) return; last.current = { x: e.clientX, t: performance.now() }; }}
      onPointerMove={(e: React.PointerEvent) => { const l = last.current; if (!l) return; const dx = (e.clientX - l.x) * 0.0075; input.drag += dx; input.velocity = (dx / Math.max(8, performance.now() - l.t)) * 1000 * 0.6; last.current = { x: e.clientX, t: performance.now() }; }}
      onPointerUp={() => { last.current = null; }} onPointerLeave={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }}>
      {children}
    </Tag>
  );
}

export const useWide = () => { const [w, s] = useState(true); useEffect(() => { const m = matchMedia("(min-width: 900px)"), f = () => s(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []); return w; };
/** Set the chamber's pose for a page or a state. */
export function usePose(p: Partial<Pose>) {
  const key = JSON.stringify(p);
  useIso(() => { Object.assign(world, rest, JSON.parse(key)); }, [key]);
}

class Guard extends Component<{ children: ReactNode }, { dead: boolean }> {
  state = { dead: false };
  static getDerivedStateFromError() { return { dead: true }; }
  componentDidCatch() { setStatus({ failed: true, ready: true, progress: 1 }); }
  render() { return this.state.dead ? <img src={asset("plates/roll-down.jpg")} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50 saturate-50" /> : this.props.children; }
}

export function World() {
  const n = useSyncExternalStore(subscribe, () => open, () => 0);
  const st = useSyncExternalStore(onStatus, () => `${Math.round(status.progress * 100)}|${status.ready}`, () => "0|false");
  const [pct, ready] = [Number(st.split("|")[0]), st.endsWith("true")];
  const [skip, setSkip] = useState(false);
  const [note, setNote] = useState("");
  const load = n > 0 || wanted, showLoader = load && !ready && !skip;
  // Never hold anyone at the door for long.
  useEffect(() => { if (!load || ready) return; const t = setTimeout(() => setSkip(true), 9000); return () => clearTimeout(t); }, [load, ready]);
  const [light] = useState(() => typeof window !== "undefined" && matchMedia("(max-width: 900px), (pointer: coarse)").matches);
  return (
    <>
      <div className="fixed inset-0 z-0 bg-[#040506]" style={{ height: "100lvh" }}>
        {load && <Guard><Suspense fallback={null}><WorldScene active={n > 0} light={light} /></Suspense></Guard>}
        <div className="absolute inset-0 z-10">
          {marks.map((m) => (
            <div key={m.id} ref={(e) => { markEls[m.id] = e; }} data-side="right" className="group absolute top-0 left-0 opacity-0 transition-opacity duration-500">
              <button type="button" aria-label={`${m.name}. ${m.note}`} aria-expanded={note === m.id} onClick={() => setNote(note === m.id ? "" : m.id)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setNote(m.id); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setNote(""); }}
                className="absolute -top-[22px] -left-[22px] grid h-11 w-11 place-items-center"><span className="block h-2 w-2 rounded-full bg-white shadow-[0_0_0_5px_rgba(200,232,242,.18),0_0_18px_4px_rgba(170,220,236,.5)] transition-transform duration-300 group-hover:scale-150" /></button>
              <span className={`pointer-events-none absolute top-0 h-px bg-synapse/60 transition-[width] duration-500 group-data-[side=right]:left-3 group-data-[side=left]:right-3 ${note === m.id ? "w-10" : "w-4"}`} />
              <span className={`pointer-events-none absolute -top-3 text-[15px] leading-tight font-semibold whitespace-nowrap group-data-[side=right]:left-9 group-data-[side=left]:right-9 ${note === m.id ? "hidden" : "max-sm:hidden"}`}>{m.name}</span>
              <span className={`pointer-events-none absolute -top-3 w-52 border-synapse/60 bg-[#040506]/80 p-3 text-[15px] leading-snug backdrop-blur-md transition-all duration-300 group-data-[side=right]:left-[3.25rem] group-data-[side=right]:border-l group-data-[side=left]:right-[3.25rem] group-data-[side=left]:border-r max-sm:w-40 ${note === m.id ? "opacity-100" : "translate-y-1 opacity-0"}`}><b className="mb-1 block">{m.name}</b>{m.note}</span>
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden={!showLoader} className={`fixed inset-0 z-50 bg-[#040506] transition-[clip-path,visibility] duration-[900ms] ease-[cubic-bezier(.7,0,.2,1)] ${showLoader ? "[clip-path:inset(0)]" : "invisible [clip-path:inset(0_0_100%_0)]"}`}>
        {load && <div className="flex h-full flex-col justify-between p-4 sm:p-8">
          <p className="text-lg font-black [font-stretch:125%]">FAI LAB</p>
          <div>
            <p className="text-[clamp(6rem,30vw,26rem)] leading-[.74] font-medium tracking-[-.06em] tabular-nums [font-stretch:125%]" role="progressbar" aria-valuenow={pct} aria-label="Preparing the specimen">{String(pct).padStart(3, "0")}</p>
            <div className="mt-8 h-px bg-white/20"><div className="h-full bg-white transition-[width] duration-300" style={{ width: `${pct}%` }} /></div>
            <p className="mt-3 text-mist">{pct < 60 ? "Preparing the specimen" : pct < 100 ? "Assembling the skeleton" : "Opening the chamber"}</p>
          </div>
        </div>}
      </div>
    </>
  );
}
