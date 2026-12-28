"use client";
import { useState } from "react";
/** Runs a PDF export and reports how it went. */
export function PdfButton({ make, children, className = "btn btn-line", busy = "Preparing PDF", done = "PDF ready", fail = "PDF failed, try again" }: { make: () => Promise<"saved" | "declined">; children: React.ReactNode; className?: string; busy?: string; done?: string; fail?: string }) {
  const [s, setS] = useState<"" | "busy" | "saved" | "failed">("");
  const run = async () => {
    setS("busy");
    try { setS((await make()) === "saved" ? "saved" : ""); } catch { setS("failed"); }
    setTimeout(() => setS((x) => (x === "saved" ? "" : x)), 2600);
  };
  return <button type="button" onClick={run} disabled={s === "busy"} aria-live="polite" className={className}>{s === "busy" ? busy : s === "saved" ? done : s === "failed" ? fail : children}</button>;
}
