"use client";
import { useEffect, useMemo, useState } from "react";
import { Paired } from "./Charts";
import { usePose, useWide } from "./World";
import { Link } from "@/lib/nav";
import { sampleRecord } from "@/lib/sample";
import { num, useReports } from "@/lib/store";
import { world, type Pose } from "@/lib/world";

/** Each division has one working instrument tied to the specimen. */
const frame = (wide: boolean, z: number, look: number, more: Partial<Pose> = {}): Partial<Pose> => ({ letters: 0, spin: 0.5, camX: wide ? -z * 0.13 : 0, camZ: wide ? z : z * 1.35, look: wide ? look : look - z * 0.13, ...more });
const Range = ({ id, label, value, max, onChange, ends }: { id: string; label: string; value: number; max: number; onChange: (n: number) => void; ends: [string, string] }) => (
  <div><label htmlFor={id} className="font-semibold">{label}</label><input id={id} type="range" min={0} max={max} value={value} onChange={(e) => onChange(+e.target.value)} className="range mt-1" style={{ "--fill": `${(value / max) * 100}%` } as React.CSSProperties} /><div className="flex justify-between text-sm text-mist"><span>{ends[0]}</span><span>{ends[1]}</span></div></div>
);

const joints = [
  { name: "Neck", look: 0.5, z: 1.25, move: "Nod, turn and tilt", test: "Turn your head slowly to each side. Does one side stop sooner?" },
  { name: "Shoulder", look: 0.38, z: 1.35, move: "Reach, rotate and circle", test: "Raise both arms overhead. Do your ribs lift to help?" },
  { name: "Spine", look: 0.18, z: 1.7, move: "Bend, arch, twist and side-bend", test: "Roll down from standing. Where does the curve turn flat?" },
  { name: "Hip", look: -0.12, z: 1.5, move: "Hinge, rotate and swing", test: "Stand on one leg for ten seconds. Does the free hip drop?" },
  { name: "Knee", look: -0.48, z: 1.5, move: "Bend and straighten, with a little rotation", test: "Squat halfway in a mirror. Do your knees track over your toes?" },
  { name: "Ankle", look: -0.86, z: 1.4, move: "Point, flex and tilt", test: "Rise onto your toes ten times. Do you roll to the outside edge?" },
];
function Movement() {
  const [i, setI] = useState(2);
  const wide = useWide(), j = joints[i];
  usePose(frame(wide, j.z, j.look, { contour: 0.7, scan: 0.4, ghost: 0.5 }));
  return (<>
    <p className="font-semibold">Choose a joint to examine</p>
    <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Joint">{joints.map((x, n) => <button key={x.name} aria-pressed={n === i} onClick={() => setI(n)} className={`min-h-11 px-4 font-semibold transition-colors ${n === i ? "bg-white text-black" : "bg-white/10 hover:bg-white/20"}`}>{x.name}</button>)}</div>
    <dl className="mt-6 space-y-4" aria-live="polite"><div><dt className="text-mist">What it does</dt><dd className="text-xl font-semibold">{j.move}</dd></div><div><dt className="text-mist">Try this now</dt><dd className="text-xl font-semibold">{j.test}</dd></div></dl>
  </>);
}

function Behavior() {
  const [d, setD] = useState<boolean[]>(() => Array(28).fill(false));
  const wide = useWide(), n = d.filter(Boolean).length;
  let gap = 0, worst = 0; d.forEach((x) => { gap = x ? 0 : gap + 1; worst = Math.max(worst, gap); });
  usePose(frame(wide, 4, -0.13, { rings: n / 28, contour: 0.08 + n / 40, scan: n / 14 }));
  const say = n === 0 ? "Mark the days you would realistically train. The figure responds to each one." : n === 28 ? "Every day for four weeks. Locate the recovery in that plan, because adaptation depends on it." : worst > 9 ? `${n} days, with an uninterrupted gap of ${worst}. Decide in advance what you will do inside it.` : `${n} days in four weeks. That is ${Math.round((n / 4) * 10) / 10} a week, and ${Math.round(n * 13)} in a year at the same pace.`;
  return (<>
    <p className="font-semibold">Project the next four weeks</p>
    <div className="mt-3 grid max-w-[25rem] grid-cols-7 gap-1.5" role="group" aria-label="Training days">{d.map((x, i) => <button key={i} aria-pressed={x} aria-label={`Week ${Math.floor(i / 7) + 1}, day ${(i % 7) + 1}`} onClick={() => setD(d.map((y, k) => (k === i ? !y : y)))} className={`aspect-square min-h-10 transition-all duration-300 ${x ? "bg-[linear-gradient(160deg,#fff,#9eaeb4_45%,#eef5f7_60%,#6d7b81)]" : "bg-white/10 hover:bg-white/25"}`} />)}</div>
    <p className="mt-6 min-h-[4lh] max-w-[36ch] text-xl font-semibold" aria-live="polite">{say}</p>
    {n > 0 && <button onClick={() => setD(Array(28).fill(false))} className="min-h-11 text-mist hover:text-white"><span className="under">Clear the plan</span></button>}
  </>);
}

function Physical() {
  const [v, setV] = useState(35);
  const wide = useWide();
  const cut = 0.78 - (v / 100) * 1.86;
  usePose(frame(wide, 3.9, -0.13, { contour: 0.1, scan: 0 }));
  useEffect(() => { world.cut = v === 0 ? 2 : cut; }, [v, cut, wide]);
  const at = v < 12 ? ["Surface", "What a mirror reports. It is the least informative layer."] : v < 34 ? ["Shoulder girdle", "Collarbones and shoulder blades hang the arms from the trunk. They move before the arm does."] : v < 50 ? ["Rib cage", "Twelve pairs of ribs that open with every inhale. Bone that is built to move."] : v < 64 ? ["Pelvis", "Where the spine hands its load to the legs."] : v < 84 ? ["Femur", "The longest bone in the body. Bone adds density where it is repeatedly loaded."] : ["Whole frame", "Everything above this line adapts to what you ask of it, slowly and in order."];
  return (<>
    <Range id="layer" label="Lower the tissue" value={v} max={100} onChange={setV} ends={["Surface", "Skeleton"]} />
    <div className="mt-6 min-h-[7.5rem]" aria-live="polite"><p className="text-2xl font-semibold [font-stretch:112%]">{at[0]}</p><p className="mt-2 max-w-[38ch] text-lg text-synapse/85">{at[1]}</p></div>
  </>);
}

function Identity() {
  const [claim, setClaim] = useState("disciplined");
  const [ev, setEv] = useState<string[]>([]);
  const [t, setT] = useState("");
  const wide = useWide(), f = Math.min(1, ev.length / 5);
  usePose(frame(wide, 1.35, 0.56, { contour: 0.05 + f, scan: 0.2 + f, ghost: (1 - f) * 0.45 }));
  return (<>
    <label htmlFor="claim" className="font-semibold">Name something you claim to be</label>
    <p className="mt-2 flex flex-wrap items-baseline gap-x-3 text-[clamp(1.7rem,3.4vw,3rem)] leading-tight font-semibold [font-stretch:115%]"><span>I am</span><input id="claim" value={claim} maxLength={22} onChange={(e) => setClaim(e.target.value)} style={{ filter: `blur(${(1 - f) * 7}px)`, opacity: 0.4 + f * 0.6 }} className="w-[10ch] min-w-0 flex-1 border-b border-white/50 bg-transparent transition-[filter,opacity] duration-700 focus:!blur-none" /></p>
    <form className="mt-6" onSubmit={(e) => { e.preventDefault(); const s = t.trim(); if (s && ev.length < 5) { setEv([...ev, s]); setT(""); } }}>
      <label htmlFor="proof">An action from this month that supports it</label>
      <div className="mt-2 flex gap-2"><input id="proof" value={t} maxLength={90} onChange={(e) => setT(e.target.value)} disabled={ev.length >= 5} className="h-12 min-w-0 flex-1 bg-white/10 px-3 focus:bg-white/15" /><button disabled={ev.length >= 5} className="btn btn-light min-h-12 px-5 disabled:opacity-50">Add</button></div>
    </form>
    <ol className="mt-3">{ev.map((x, i) => <li key={i} className="flex items-baseline gap-3 border-b border-white/20 py-2"><span className="text-mist tabular-nums">{i + 1}</span><span className="min-w-0 flex-1 break-words">{x}</span><button onClick={() => setEv(ev.filter((_, k) => k !== i))} className="py-1 text-sm text-mist underline">Remove</button></li>)}</ol>
    <p className="mt-4 min-h-[3lh] max-w-[38ch] text-synapse/85" aria-live="polite">{ev.length === 0 ? "Unsupported, the claim stays out of focus." : ev.length < 5 ? `${ev.length} of 5. The claim is gaining support.` : "Five supporting observations. The claim now rests on something."} Nothing you type here is saved.</p>
  </>);
}

function Research() {
  const { filed } = useReports();
  const [demo, setDemo] = useState(false);
  const wide = useWide();
  const sample = useMemo(() => sampleRecord(), []);
  const rows = (demo ? sample : filed).slice(-24).map((r) => ({ p: num(r.values.predicted), a: num(r.values.exertion), t: r.title }));
  usePose(frame(wide, 4.2, -0.13, { contour: 1, scan: 1.6 }));
  return (<>
    <p className="font-semibold">Prediction against result</p>
    <p className="mt-1 mb-5 max-w-[42ch] text-synapse/85">{demo ? "Demonstration data, invented to show the instrument. " : ""}{rows.length ? "Each column is one experiment. The distance between the marks is what only the trial could tell you." : "File a report containing both numbers and it is plotted here."}</p>
    <Paired rows={rows} slots={24} className="h-44" label={`${rows.length} experiments, predicted against actual difficulty`} />
    <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-line" aria-pressed={demo} onClick={() => setDemo(!demo)}>{demo ? "Show my own data" : "Show demonstration data"}</button><Link href="/experiments/foundation" className="btn btn-light">Start with the Foundation Protocol</Link></div>
  </>);
}
export const instruments: Record<string, { title: string; El: () => React.ReactNode }> = {
  movement: { title: "Joint examination", El: Movement }, behavior: { title: "Consistency plan", El: Behavior }, physical: { title: "Dissection", El: Physical }, identity: { title: "Claim test", El: Identity }, research: { title: "Trial plot", El: Research },
};
