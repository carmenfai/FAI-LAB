"use client";
import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { asset } from "@/lib/store";
import { input, rest, setStatus, world, type Pose } from "@/lib/world";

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
    <Tag ref={ref as never} id={id} data-tone="light" className={`neg relative touch-pan-y text-ink ${className}`}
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
  const load = n > 0 || wanted;
  const [light] = useState(() => typeof window !== "undefined" && matchMedia("(max-width: 900px), (pointer: coarse)").matches);
  return (
    <>
      <div aria-hidden className="neg fixed inset-0 z-0 bg-paper" style={{ height: "100lvh" }}>
        {load && <Guard><Suspense fallback={null}><WorldScene active={n > 0} light={light} /></Suspense></Guard>}
      </div>
    </>
  );
}
