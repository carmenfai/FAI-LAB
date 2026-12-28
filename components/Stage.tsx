"use client";
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";

class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { dead: boolean }> {
  state = { dead: false };
  static getDerivedStateFromError() { return { dead: true }; }
  render() { return this.state.dead ? this.props.fallback : this.props.children; }
}
/** Mounts a 3D scene as it nears the screen and releases it once it has gone. Phones keep a much shorter leash than desktops, and a scene whose graphics are taken away by the device is restarted once, then replaced by a still. */
export function Stage({ children, fallback = null, className = "absolute inset-0" }: { children: (active: boolean) => ReactNode; fallback?: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false), [active, setActive] = useState(false), [lost, setLost] = useState(0), [rest, setRest] = useState(false);
  useEffect(() => {
    const small = matchMedia("(max-width: 900px), (pointer: coarse)").matches, el = ref.current!;
    const a = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    const b = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: small ? "35% 0px" : "90% 0px" });
    const c = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setNear(false); }, { rootMargin: small ? "60% 0px" : "260% 0px" });
    for (const o of [a, b, c]) o.observe(el);
    let t: ReturnType<typeof setTimeout>;
    // Our own clean-up also ends a context, but by then the canvas has left the page.
    const gone = (e: Event) => { if (!(e.target as Node).isConnected) return; e.preventDefault(); setRest(true); setLost((n) => n + 1); t = setTimeout(() => setRest(false), 900); };
    el.addEventListener("webglcontextlost", gone, true);
    return () => { for (const o of [a, b, c]) o.disconnect(); clearTimeout(t); el.removeEventListener("webglcontextlost", gone, true); };
  }, []);
  return <div ref={ref} className={className}>{lost > 1 ? fallback : near && !rest && <Guard fallback={fallback}><Suspense fallback={null}>{children(active)}</Suspense></Guard>}</div>;
}
