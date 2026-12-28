"use client";
import { useState } from "react";
/** Runs a PDF export and reports how it went. */
export function PdfButton({ make, children, className = "btn btn-line" }: { make: () => Promise<"saved" | "declined">; children: React.ReactNode; className?: string }) {
  const [s, setS] = useState<"" | "busy" | "saved" | "failed">("");
  const run = async () => {
    setS("busy");
    try { setS((await make()) === "saved" ? "saved" : ""); } catch { setS("failed"); }
    setTimeout(() => setS((x) => (x === "saved" ? "" : x)), 2600);
  };
  return <button type="button" onClick={run} disabled={s === "busy"} aria-live="polite" className={className}>{s === "busy" ? "Preparing PDF" : s === "saved" ? "PDF ready" : s === "failed" ? "PDF failed, try again" : children}</button>;
}
