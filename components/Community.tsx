"use client";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Footer } from "./Footer";
import { PdfButton } from "./PdfButton";
import { Link } from "@/lib/nav";
import { saveFile } from "@/lib/save";
import { asset, isPreview, lab, useCatalog, useLab } from "@/lib/store";
import { useGo } from "@/lib/nav";

const KitScene = lazy(() => import("./scene/KitScene"));

/** Draws the member card as an image to keep or post. */
async function drawCard(name: string, pledge: string): Promise<Blob> {
  await document.fonts.load("700 80px Archivo");
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const img = new Image(); img.src = asset("plates/swan.jpg"); await img.decode();
  g.fillStyle = "#040506"; g.fillRect(0, 0, W, H);
  g.filter = "saturate(.4) contrast(1.1)"; g.drawImage(img, 60, 300, 960, 768); g.filter = "none";
  const fit = (t: string, max: number, size: number, w = 700) => { do { g.font = `${w} ${size}px Archivo`; size -= 2; } while (g.measureText(t).width > max && size > 20); };
  g.fillStyle = "#fff"; if ("fontStretch" in g) (g as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = "expanded";
  fit("FAI LAB", 960, 200, 800); g.fillText("FAI LAB", 54, 230);
  g.font = "600 40px Archivo"; g.fillText("Lab Rat", 60, 1130); fit(name || "Subject", 900, 84); g.fillText(name || "Subject", 57, 1208);
  g.fillStyle = "#aebbc0"; fit(pledge ? `For seven days I will ${pledge}` : "Build the evidence.", 960, 38, 500); g.fillText(pledge ? `For seven days I will ${pledge}` : "Build the evidence.", 60, 1286);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("card"))), "image/png"));
}

export function Community() {
  const { initials } = useLab();
  const all = useCatalog();
  const go = useGo();
  const [name, setName] = useState(""), [pledge, setPledge] = useState("");
  const [email, setEmail] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [yes, setYes] = useState(false);
  const spin = useRef(0), last = useRef<number | null>(null), box = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false), [active, setActive] = useState(true);
  useEffect(() => { setUp(true); const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting)); io.observe(box.current!); return () => io.disconnect(); }, []);
  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg("Enter an email address like name@example.com.");
    if (!yes) return setMsg("Tick the box to confirm you are 18 or older and want these emails.");
    if (isPreview) return setMsg("Sign-up works on the live site. This is the preview.");
    setBusy(true);
    try {
      const r = await fetch("/__forms.html", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ "form-name": "lab-rats", email, consent: "I am 18 or older and want emails about FAI LAB group experiments.", "bot-field": "" }).toString() });
      if (!r.ok) throw new Error();
      setMsg("You're on the list. We'll write when the first group experiment opens."); setEmail(""); setYes(false);
    } catch { setMsg("That didn't go through. Try again in a minute."); }
    setBusy(false);
  };
  const begin = () => { const x = all.find((e) => e.slug === "foundation"); if (!x) return; const id = lab.begin(x); if (pledge.trim()) lab.set(id, "testing", `For seven days I will ${pledge.trim()}`); go(`/reports/${id}`); };
  const field = "mt-1.5 h-[52px] w-full rounded-[3px] bg-white/10 px-4 shadow-[inset_0_0_0_1px_rgba(219,234,229,.5)] text-lg placeholder:text-mist focus:bg-white/15";
  return (
    <div className="relative z-10 bg-[#010101]">
      <header className="grid items-center gap-8 px-4 pt-24 pb-16 sm:px-8 lg:min-h-svh lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div>
          <h1 className="head text-[clamp(2.9rem,8.4vw,9.4rem)]">The Lab<br />Rats</h1>
          <p className="mt-6 max-w-[27ch] text-[clamp(1.3rem,2.1vw,2rem)] leading-snug font-semibold">You are not here to watch someone else transform. You are here to participate in your own development.</p>
          <p className="mt-4 max-w-[46ch] text-lg text-mist">The Lab Rats are a research collective. Members state what they intend to test, carry it out, and document the result, including the results they did not want. There is no feed to perform for.</p>
          <div className="mt-8 grid max-w-[34rem] gap-4">
            <label>Name on your card<input id="rat-name" value={name} maxLength={18} onChange={(e) => setName(e.target.value)} placeholder={initials || "First name or initials"} className={field} /></label>
            <label>For seven days I will<input id="rat-pledge" value={pledge} maxLength={60} onChange={(e) => setPledge(e.target.value)} placeholder="train before I open my phone" className={field} /></label>
            <p className="text-mist">Your name and commitment stay in this browser. They are used only to draw the card and open your report.</p>
            <div className="flex flex-wrap gap-2"><button onClick={begin} className="btn btn-light">Start the seven days</button><PdfButton busy="Drawing card" done="Card saved" fail="Card failed, try again" make={async () => saveFile("FAI-LAB-lab-rat.png", await drawCard(name.trim() || initials, pledge.trim()))}>Save my card</PdfButton></div>
          </div>
        </div>
        <div ref={box} className="relative h-[118vw] max-h-[80svh] cursor-grab touch-pan-y active:cursor-grabbing lg:h-[82svh]"
          onPointerDown={(e) => { last.current = e.clientX; }} onPointerMove={(e) => { if (last.current !== null) { spin.current += (e.clientX - last.current) * 0.012; last.current = e.clientX; } }} onPointerUp={() => { last.current = null; }} onPointerLeave={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }}>
          {up && <Suspense fallback={null}><KitScene spin={spin} active={active} badge={{ name: name.trim() || initials || "Lab Rat", line: "Lab Rat, class of 2026" }} /></Suspense>}
        </div>
      </header>
      <section data-tone="light" className="bg-paper px-4 py-20 text-ink sm:px-8 sm:py-32">
        <h2 className="head text-[clamp(2rem,6.4vw,7rem)]">Terms of participation</h2>
        <ul className="mt-12 border-b border-ink/40">{[["Report accurately", "A missed day is data. Omitting it corrupts the record."], ["Compare against your baseline", "Other people’s results answer other people’s questions."], ["Document the anomaly", "Rest, injury and difficult weeks are conditions of the experiment. Note them."], ["Keep worth out of it", "We measure behavior and development. Human value is outside the scope of the study."]].map(([a, b]) => <li key={a} className="grid gap-x-8 gap-y-1 border-t border-ink/40 py-5 md:grid-cols-2 md:items-baseline"><span className="text-[clamp(1.4rem,2.8vw,2.6rem)] leading-tight font-semibold tracking-[-.02em] [font-stretch:110%]">{a}</span><span className="text-lg">{b}</span></li>)}</ul>
      </section>
      <section data-tone="light" className="plate px-4 py-20 text-ink sm:px-8 sm:py-32">
        <h2 className="display pressed max-w-[12ch] text-[clamp(2.2rem,7.6vw,8.6rem)] leading-[.93]">Join the next group trial</h2>
        <form onSubmit={join} noValidate className="mt-10 max-w-[34rem] text-ink"><label htmlFor="rat-email" className="text-lg font-medium">Your email address</label><p className="mt-1 max-w-[48ch]">We use it to tell you when a group experiment opens, and for nothing else.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row"><input id="rat-email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setMsg(""); }} placeholder="name@example.com" className="h-[52px] w-full min-w-0 shrink-0 sm:w-auto sm:flex-1 sm:shrink rounded-[3px] bg-white px-4 text-ink shadow-[inset_0_0_0_1px_rgba(6,22,29,.6)] placeholder:text-ink/75" /><button disabled={busy} className="btn btn-dark">{busy ? "Sending" : "Join the Lab Rats"}</button></div>
          <label htmlFor="rat-yes" className="mt-4 flex max-w-[34rem] cursor-pointer items-start gap-3 py-2 font-medium"><input id="rat-yes" type="checkbox" checked={yes} onChange={(e) => { setYes(e.target.checked); setMsg(""); }} className="mt-1 h-5 w-5 shrink-0 accent-[#06161d] [color-scheme:light]" /><span>I am 18 or older and want emails about FAI LAB group experiments. I can stop them at any time.</span></label>
          <p className="mt-1">Your address is stored by our host, Netlify. <Link href="/privacy" className="font-semibold underline underline-offset-4">Privacy policy</Link></p>
          <p role="status" className="mt-3 min-h-6 font-medium">{msg}</p></form>
        <Link href="/experiments" className="mt-6 inline-block min-h-11 font-semibold text-ink"><span className="under pb-0.5">Or begin independently</span></Link>
      </section>
      <Footer />
    </div>
  );
}
