"use client";
/** A 1 to 10 difficulty slider with its reading. */
export function Scale({ id, label, value, onChange, low = "Easy", high = "Impossible", unset }: {
  id: string; label: string; value: number; onChange: (n: number) => void; low?: string; high?: string; unset?: boolean;
}) {
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <label htmlFor={id} className="font-medium">{label}</label>
        <output htmlFor={id} className="text-5xl leading-none font-black tabular-nums [font-stretch:125%]">{unset ? <span className="text-lg font-medium [font-stretch:100%]">Not set</span> : value}</output>
      </div>
      <input id={id} type="range" min={1} max={10} step={1} value={value} onChange={(e) => onChange(+e.target.value)}
        onPointerUp={(e) => unset && onChange(+e.currentTarget.value)}
        className={`range mt-1 ${unset ? "opacity-60" : ""}`} style={{ "--fill": `${((value - 1) / 9) * 100}%` } as React.CSSProperties} />
      <div className="flex justify-between text-sm opacity-70"><span>{low}</span><span>{high}</span></div>
    </div>
  );
}
