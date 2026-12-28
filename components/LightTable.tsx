"use client";
import { lazy, useCallback, useRef, useState } from "react";
import type { Sheet, TableApi } from "./scene/TableScene";
import { Stage } from "./Stage";
import { tick } from "@/lib/sound";

const TableScene = lazy(() => import("./scene/TableScene"));

/** A light table of films. Pick one up, throw it, stack them, or tap to open. The same items are always listed as links nearby. */
export function LightTable({ sheets, onOpen, className = "h-svh", children }: { sheets: Sheet[]; onOpen: (id: string) => void; className?: string; children?: React.ReactNode }) {
  const api = useRef<TableApi>({ x: 0.5, y: 0.5, down: false, tap: 0 }), box = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState<Sheet | null>(null);
  const at = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); api.current.x = (e.clientX - r.left) / r.width; api.current.y = 1 - (e.clientY - r.top) / r.height; };
  const hold = useCallback((s: Sheet | null) => { setHeld(s); if (s) tick(); }, []);
  return (
    <div ref={box} data-tone="light" className={`relative touch-pan-y overflow-hidden bg-lightbox text-ink select-none ${held ? "cursor-grabbing" : "cursor-grab"} ${className}`}
      onPointerDown={(e) => { if ((e.target as HTMLElement).closest("a,button,input,label,form")) return; at(e); api.current.down = true; if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={at} onPointerUp={() => { api.current.down = false; }} onPointerCancel={() => { api.current.down = false; }} onPointerLeave={(e) => { if (e.pointerType !== "mouse") api.current.down = false; }}>
      <Stage>{(active) => <TableScene sheets={sheets} api={api} active={active} onOpen={onOpen} onHold={hold} />}</Stage>
      {children}
      <p aria-live="polite" className={`pointer-events-none absolute inset-x-0 bottom-24 text-center font-semibold transition-opacity ${held ? "opacity-100" : "opacity-0"}`}>{held ? `${held.code} ${held.title}` : ""}</p>
    </div>
  );
}
