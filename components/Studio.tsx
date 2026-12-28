"use client";
import { useState } from "react";
import { Missing } from "./ExperimentView";
import { departments } from "@/content/departments";
import { code, experiments, type Experiment } from "@/content/experiments";
import { cloudOn, publish, unpublish } from "@/lib/cloud";
import { Link } from "@/lib/nav";
import { asset, lab, useCatalog, useLab } from "@/lib/store";

const plates = experiments.map((e) => e.plate);
const slugify = (s: string) => s.toLowerCase().replace(/^the /, "").replace(/ experiment$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const video = (s: string) => s.trim().match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] ?? (/^[\w-]{11}$/.test(s.trim()) ? s.trim() : "");
type Form = Record<"title" | "movement" | "department" | "principle" | "minutes" | "youtube" | "objective" | "question" | "equipment" | "preparation" | "method" | "watch" | "application" | "plate", string>;
const blank: Form = { title: "", movement: "", department: departments[0].id, principle: "Control", minutes: "15", youtube: "", objective: "", question: "", equipment: "Mat", preparation: "", method: "", watch: "", application: "", plate: plates[0] };
const toForm = (x: Experiment): Form => ({ ...x, minutes: String(x.minutes), youtube: x.youtubeId ? `https://youtu.be/${x.youtubeId}` : "", equipment: x.equipment.join(", "), method: x.method.join("\n") });

/** Add and edit experiments without touching code or redeploying. */
export function Studio() {
  const all = useCatalog();
  const { account, custom, remote } = useLab();
  const [edit, setEdit] = useState<Experiment | null>(null);
  const [f, setF] = useState<Form>(blank);
  const [msg, setMsg] = useState(""), [link, setLink] = useState(""), [busy, setBusy] = useState(false);
  if (cloudOn && !account?.admin) return <Missing title="Studio is for the lab team">Sign in from your Subject File with an account that can publish experiments.</Missing>;
  const bind = (k: keyof Form) => ({ id: `st-${k}`, value: f[k], onChange: (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setMsg(""); } });
  const load = (x: Experiment | null) => { setEdit(x); setF(x ? toForm(x) : blank); setMsg(""); setLink(""); scrollTo({ top: 0 }); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = edit?.slug ?? slugify(f.title), id = video(f.youtube);
    if (!f.title.trim() || !f.movement.trim() || !f.objective.trim() || !slug) return setMsg("Add a title, a movement and an objective.");
    if (!edit && all.some((x) => x.slug === slug)) return setMsg("An experiment with that title already exists. Change the title, or edit the existing one.");
    if (f.youtube.trim() && !id) return setMsg("That doesn't look like a YouTube link. Paste the address of the video page.");
    const x: Experiment = { no: edit?.no ?? Math.max(0, ...all.map((a) => a.no)) + 1, slug, title: f.title.trim(), movement: f.movement.trim(), department: f.department, principle: f.principle.trim() || "Control", minutes: Math.max(1, Math.round(+f.minutes) || 1), objective: f.objective.trim(), question: f.question.trim() || f.objective.trim(),
      equipment: f.equipment.split(",").map((s) => s.trim()).filter(Boolean), preparation: f.preparation.trim() || "None", method: f.method.split("\n").map((s) => s.trim()).filter(Boolean), watch: f.watch.trim() || "Anything you didn't expect.", application: f.application.trim() || "How does today's principle extend beyond exercise?", plate: f.plate, ...(id ? { youtubeId: id } : {}) };
    setBusy(true);
    try { if (cloudOn) await publish(x); else lab.saveCustom(x); setMsg(cloudOn ? "Published." : "Saved in this browser."); setLink(`/experiments/${slug}`); setEdit(x); } catch { setMsg("That didn't save. Check your connection and try again."); }
    setBusy(false);
  };
  const editable = new Set([...remote, ...custom].map((x) => x.slug));
  const drop = async (x: Experiment) => { setBusy(true); try { if (cloudOn) await unpublish(x.slug); else lab.removeCustom(x.slug); load(null); setMsg(experiments.some((e) => e.slug === x.slug) ? "Restored the original version." : "Removed."); } catch { setMsg("That didn't go through. Try again."); } setBusy(false); };
  const box = "mt-1.5 w-full rounded-[3px] bg-signal px-3.5 focus:bg-[#1e323b]", one = `${box} h-12`;
  const L = (k: keyof Form, t: string, el: React.ReactNode, wide?: boolean) => <div className={wide ? "sm:col-span-2" : ""}><label htmlFor={`st-${k}`} className="font-medium">{t}</label>{el}</div>;

  return (
    <div className="min-h-svh bg-[#010101] px-4 pt-24 pb-24 sm:px-8">
      <h1 className="display steel -ml-[.04em] pb-[.06em] text-[clamp(3rem,10vw,10rem)]">Studio</h1>
      <p className="mt-4 max-w-[56ch] text-lg text-mist">{cloudOn ? "Publish an experiment and it appears in the archive for everyone, with its own page, lab report and PDF." : "Draft an experiment and it appears in your archive with its own page, lab report and PDF. Drafts stay in this browser until the site's database is connected."}</p>
      <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <form onSubmit={save} className="grid content-start gap-x-4 gap-y-6 sm:grid-cols-2">
          <h2 className="text-2xl font-bold [font-stretch:112%] sm:col-span-2">{edit ? `Editing ${code(edit.no)}, ${edit.title}` : "New experiment"}</h2>
          {L("title", "Title", <input {...bind("title")} placeholder="The Courage Experiment" className={`${one} placeholder:text-mist/70`} />, true)}
          {L("youtube", "YouTube link", <input {...bind("youtube")} placeholder="https://youtu.be/..." className={`${one} placeholder:text-mist/70`} />, true)}
          {L("movement", "Movement", <input {...bind("movement")} className={one} />)}
          {L("minutes", "Minutes", <input {...bind("minutes")} type="number" min={1} className={one} />)}
          {L("department", "Department", <select {...bind("department")} className={one}>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>)}
          {L("principle", "Principle", <input {...bind("principle")} className={one} />)}
          {L("objective", "Objective", <textarea {...bind("objective")} rows={2} className={`${box} py-2.5`} />, true)}
          {L("question", "The question it asks", <textarea {...bind("question")} rows={2} className={`${box} py-2.5`} />, true)}
          {L("method", "Method, one step per line", <textarea {...bind("method")} rows={5} className={`${box} py-2.5`} />, true)}
          {L("equipment", "Equipment, separated by commas", <input {...bind("equipment")} className={one} />)}
          {L("preparation", "Preparation", <input {...bind("preparation")} className={one} />)}
          {L("watch", "Watch for", <input {...bind("watch")} className={one} />, true)}
          {L("application", "Question for life outside the workout", <textarea {...bind("application")} rows={2} className={`${box} py-2.5`} />, true)}
          <fieldset className="sm:col-span-2"><legend className="font-medium">X-ray plate</legend>
            <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-6">{plates.map((p) => <button type="button" key={p} aria-label={p.replaceAll("-", " ")} aria-pressed={f.plate === p} onClick={() => setF({ ...f, plate: p })} className={`relative aspect-[5/4] overflow-hidden rounded-[3px] transition-shadow ${f.plate === p ? "shadow-[0_0_0_3px_#dbeae5]" : "opacity-60 hover:opacity-100"}`}><img src={asset(`plates/${p}.jpg`)} alt="" className="h-full w-full object-cover" /></button>)}</div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <button className="btn btn-light" disabled={busy}>{cloudOn ? "Publish experiment" : "Save experiment"}</button>
            {edit && <button type="button" className="btn btn-line" onClick={() => load(null)}>New experiment</button>}
            {edit && editable.has(edit.slug) && <button type="button" className="btn btn-line" disabled={busy} onClick={() => drop(edit)}>{experiments.some((e) => e.slug === edit.slug) ? "Undo my changes" : "Remove"}</button>}
            <p role="status" className="w-full pt-2">{msg} {link && msg && <Link href={link} className="font-semibold underline underline-offset-4">Open the page</Link>}</p>
          </div>
        </form>
        <div><h2 className="text-2xl font-bold [font-stretch:112%]">In the archive</h2>
          <ul className="mt-3 border-t border-slate/60">{all.map((x) => <li key={x.slug} className="border-b border-slate/60"><button onClick={() => load(x)} className="flex min-h-12 w-full items-center gap-4 py-2 text-left hover:text-white"><span className="text-mist tabular-nums">{code(x.no)}</span><span className="flex-1">{x.title}</span><span className="text-sm text-mist">{x.youtubeId ? "Film linked" : "No film"}</span></button></li>)}</ul>
        </div>
      </div>
    </div>
  );
}
