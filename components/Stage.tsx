"use client";
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";

class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { dead: boolean }> {
  state = { dead: false };
  static getDerivedStateFromError() { return { dead: true }; }
  render() { return this.state.dead ? this.props.fallback : this.props.children; }
}
/** Mounts a 3D scene as it nears the screen and releases it once it is far away, so phones never hold them all at once. */
export function Stage({ children, fallback = null, className = "absolute inset-0" }: { children: (active: boolean) => ReactNode; fallback?: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false), [active, setActive] = useState(false);
  useEffect(() => {
    const a = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    const b = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: "90% 0px" });
    const c = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setNear(false); }, { rootMargin: "260% 0px" });
    for (const o of [a, b, c]) o.observe(ref.current!);
    return () => { for (const o of [a, b, c]) o.disconnect(); };
  }, []);
  return <div ref={ref} className={className}>{near && <Guard fallback={fallback}><Suspense fallback={null}>{children(active)}</Suspense></Guard>}</div>;
}
