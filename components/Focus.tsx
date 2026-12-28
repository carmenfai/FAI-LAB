"use client";
import { useEffect, useRef } from "react";
/** A line of type with one sharp zone that follows the pointer, or drifts on its own. */
export function Focus({ children, className = "", wide = 34 }: { children: string; className?: string; wide?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.style.setProperty("--w", "100%"); return; }
    let raf = 0, f = 0.3, to = 0.3, seen = -1e9, on = false;
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); } });
    const loop = (t: number) => { if (!on) return; if (t - seen > 2200) to = 0.5 + Math.sin(t * 0.00035) * 0.55; f += (to - f) * 0.06; el.style.setProperty("--f", f.toFixed(4)); raf = requestAnimationFrame(loop); };
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); to = (e.clientX - r.left) / r.width; seen = performance.now(); };
    io.observe(el); addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("pointermove", move); };
  }, []);
  return <span ref={ref} className={`focus-type ${className}`} style={{ "--w": `${wide}%` } as React.CSSProperties}><span className="sharp">{children}</span><span aria-hidden className="soft">{children}</span></span>;
}
