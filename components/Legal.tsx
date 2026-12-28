"use client";
import { useState, type ReactNode } from "react";
import { Footer } from "./Footer";
import { site } from "@/content/site";
import { Link } from "@/lib/nav";
import { isPreview, lab, useLab } from "@/lib/store";

export const legalLinks = [["Privacy", "/privacy"], ["Cookies", "/cookies"], ["Terms", "/terms"], ["Accessibility", "/accessibility"], ["Contact", "/contact"]];
const UPDATED = "December 28, 2026";
const A = ({ href, children }: { href: string; children: ReactNode }) => href.startsWith("/") ? <Link href={href} className="font-semibold underline underline-offset-4">{children}</Link> : <a href={href} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">{children}</a>;
const S = ({ title, children }: { title: string; children: ReactNode }) => <section className="grid gap-x-12 gap-y-3 border-t border-ink/35 py-8 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><h2 className="text-[clamp(1.35rem,2.1vw,1.9rem)] leading-tight font-semibold tracking-[-.02em] [font-stretch:108%]">{title}</h2><div className="min-w-0 max-w-[66ch] space-y-4 text-lg [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-6">{children}</div></section>;

function Page({ title, lead, children, dated = true }: { title: string; lead: ReactNode; children: ReactNode; dated?: boolean }) {
  return (<>
    <article data-tone="light" className="relative z-10 min-h-svh bg-paper px-4 pt-24 pb-24 text-ink sm:px-8 sm:pt-32">
      <h1 className="head text-[clamp(2.4rem,7.4vw,8rem)] [overflow-wrap:anywhere]">{title}</h1>
      <div className="mt-7 mb-12 max-w-[60ch] text-[clamp(1.2rem,1.7vw,1.5rem)] leading-snug font-medium">{lead}</div>
      {dated && <p className="mb-8">Last updated {UPDATED}</p>}
      {children}
    </article>
    <Footer />
  </>);
}
const who = site.operator ? `FAI LAB is operated by ${site.operator}${site.address ? `, ${site.address}` : " in the United States"}.` : "FAI LAB is an independent project operated from the United States.";

function Erase() {
  const { loaded, reports, custom, initials } = useLab(), [ask, setAsk] = useState(false), [msg, setMsg] = useState("");
  const n = Object.values(reports).filter((r) => !r.deleted).length + custom.length;
  return (
    <div className="border border-ink/40 p-5">
      <p className="font-semibold">{!loaded ? "Reading this browser." : n || initials ? `This browser holds ${n} saved ${n === 1 ? "entry" : "entries"}.` : "This browser holds nothing from FAI LAB."}</p>
      {(n > 0 || initials) && (ask
        ? <div className="mt-3 flex flex-wrap items-center gap-2"><p className="w-full">This removes every report, log, draft and your initials from this browser. It cannot be undone.</p><button className="btn btn-dark" onClick={() => { lab.erase(); setAsk(false); setMsg("Everything FAI LAB saved in this browser has been erased."); }}>Erase everything</button><button className="btn bg-ink/10" onClick={() => setAsk(false)}>Keep it</button></div>
        : <button className="btn btn-dark mt-3" onClick={() => { setAsk(true); setMsg(""); }}>Erase my data from this browser</button>)}
      <p role="status" className="mt-2 font-medium">{msg}</p>
    </div>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy policy" lead="What you record here stays in your own browser. FAI LAB receives only what you choose to send through a form.">
      <S title="Who we are"><p>{who} You can reach us through the <A href="/contact">contact form</A>{site.email && <> or at {site.email}</>}. In this policy, &ldquo;we&rdquo; means FAI LAB.</p></S>
      <S title="What stays on your device">
        <p>Reports, data logs, your initials and any experiment drafts are saved in your browser&rsquo;s own storage. They can include health information such as measurements, effort, sleep, injuries and mood.</p>
        <p>That information is not sent to us. We cannot see it, recover it or share it. PDFs and Lab Rat cards are made inside your browser as well. Anyone who can use this browser can open your file, so take care on a shared device.</p>
        <Erase />
      </S>
      <S title="What you send us">
        <ul>
          <li><strong>Lab Rats emails.</strong> Your email address and a record that you agreed. We use it to tell you when a group experiment opens.</li>
          <li><strong>Contact form.</strong> Your email address, your message, its topic and your name if you give one. We use them to answer you.</li>
        </ul>
        <p>Both forms are received by Netlify, the company that hosts this site. It also records the IP address and browser type used to submit them. Please leave health details out of these forms.</p>
        <p>Where the law asks for a legal basis, ours is your consent for the emails, and our legitimate interest in replying for contact messages.</p>
      </S>
      <S title="What is collected automatically"><p>Netlify keeps technical logs in order to deliver and protect the site. They include your IP address, browser type and the pages requested. See <A href="https://www.netlify.com/privacy/">Netlify&rsquo;s privacy statement</A>.</p><p>We use no analytics, advertising, tracking pixels or profiling.</p></S>
      <S title="Films on YouTube"><p>Some experiments include a film hosted on YouTube. Nothing loads from YouTube until you press play. After that, Google receives information such as your IP address and may store cookies, under <A href="https://policies.google.com/privacy">its own privacy policy</A>.</p></S>
      <S title="What we never do"><p>We do not sell personal information, share it for advertising, or use it to make automated decisions about you. We disclose it only to Netlify, which stores it for us, or when the law requires it.</p></S>
      <S title="How long we keep it"><ul><li>Lab Rats email addresses: until you ask us to stop, or until the list closes.</li><li>Contact messages: up to 12 months after the conversation ends.</li><li>What is in your browser: until you erase it.</li></ul></S>
      <S title="Your choices and rights"><p>You can ask us for a copy of what we hold about you, ask us to correct or delete it, or withdraw your consent. Use the <A href="/contact">contact form</A> and choose &ldquo;Privacy request&rdquo;. We answer within 30 days, and we will not treat you differently for asking. If you live in the European Union or the United Kingdom, you can also complain to your data protection authority.</p></S>
      <S title="Consumer health data"><p>We do not collect consumer health data. What you write in reports and logs remains on your device. If we introduce accounts that store reports, we will update this policy first and ask for your separate consent.</p></S>
      <S title="Do Not Track"><p>We do not track visitors across other websites, so the site behaves the same way whether or not your browser sends a Do Not Track or Global Privacy Control signal. We do not allow other companies to track you here, except YouTube if you choose to play a film.</p></S>
      <S title="Age"><p>FAI LAB is intended for adults aged 18 and over. We do not knowingly collect information from anyone younger. If you believe a child has sent us their details, contact us and we will delete them.</p></S>
      <S title="Where data is handled"><p>Form submissions are processed in the United States and in other places where Netlify operates. We protect access to them with a password-protected account, though no online service can promise perfect security.</p></S>
      <S title="Changes"><p>We will post any change here and update the date above. If a change affects how we use details you have already given us, we will ask you first.</p></S>
    </Page>
  );
}

export function Cookies() {
  return (
    <Page title="Cookie notice" lead="FAI LAB sets no cookies. It uses one item of browser storage, and only to save what you write.">
      <S title="What is stored">
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Browser storage used by FAI LAB"><table className="w-full min-w-[31rem] text-left text-base"><thead><tr className="border-b-2 border-ink">{["Name", "Purpose", "When it is set", "How long it lasts"].map((h) => <th key={h} scope="col" className="py-2 pr-5 font-semibold">{h}</th>)}</tr></thead>
          <tbody><tr className="border-b border-ink/35 align-top"><th scope="row" className="py-3 pr-5 font-semibold">fai-lab.v2</th><td className="py-3 pr-5">Holds your reports, logs, initials and drafts</td><td className="py-3 pr-5">When you write, log or draft something</td><td className="py-3">Until you erase it here or clear your browser data</td></tr></tbody></table></div>
        <p>This is local storage, which works like a cookie but is never sent to us. The site needs it to do what you ask when you save an entry.</p>
      </S>
      <S title="Why there is no consent banner"><p>A banner asks permission for storage that is not essential, such as advertising or analytics. We use neither. If that ever changes, we will ask before anything is stored.</p></S>
      <S title="YouTube"><p>YouTube may store cookies on your device after you press play on a film. Until then, nothing from YouTube loads. You can read <A href="https://policies.google.com/technologies/cookies">how Google uses cookies</A>, and remove them in your browser settings.</p></S>
      <S title="Erase it"><Erase /></S>
    </Page>
  );
}

export function Terms() {
  return (
    <Page title="Terms of service" lead="The conditions for using FAI LAB. If you do not agree with them, please do not use the site.">
      <S title="What FAI LAB is"><p>{who} It offers movement education, films, reflection exercises and tools for keeping your own records. The words laboratory, institute, research, experiment and subject describe our approach to self-study. FAI LAB is not a medical provider, an academic institution or a clinical study, and nobody is enrolled in research by using it.</p></S>
      <S title="Your health comes first">
        <p>Nothing here is medical, psychological, physical therapy or nutrition advice, and it does not replace a professional who knows you.</p>
        <p>Exercise carries a risk of injury. Speak with a doctor before you begin if you are pregnant, injured, recovering, managing a condition, or unsure. Work within your ability on a safe surface. Stop at once if you feel pain, dizziness, chest discomfort or shortness of breath, and get medical help if it does not pass.</p>
        <p>You decide whether and how to take part, and to the extent the law allows, you accept the ordinary risks of doing so. If you are in distress or thinking about harming yourself, contact your local emergency number or a crisis line.</p>
      </S>
      <S title="Who may use it"><p>You must be 18 or older.</p></S>
      <S title="Cost"><p>FAI LAB is free. Nothing is sold on this site and no payment details are collected. If that changes, prices, refund terms and seller details will be shown before you buy.</p></S>
      <S title="Your content"><p>Everything you write remains yours. It is kept in your browser, and we do not receive it. Keep your own copies, because clearing your browser erases it and we cannot restore it.</p></S>
      <S title="Our content"><p>The name FAI LAB, the text, films, design and images on this site belong to us or are used under license. You may use the site, print reports and share your own card and PDFs. Please do not copy, resell or republish our material without written permission.</p></S>
      <S title="Fair use of the site"><p>Do not break the law, send malicious code, try to reach data that is not yours, or disrupt the site for other people.</p></S>
      <S title="Research we cite"><p>We link to published studies so you can read them yourself. They report averages across groups and do not predict your result. Their authors have not reviewed or endorsed FAI LAB.</p></S>
      <S title="No promised results"><p>We do not promise any particular physical, psychological or personal outcome. Demonstration data is invented and labeled as such.</p></S>
      <S title="Liability"><p>The site is provided as it is, without warranties of any kind, to the extent the law allows. To the same extent, we are not liable for indirect or consequential losses, or for lost data. Nothing in these terms limits liability that cannot legally be limited, or rights you have as a consumer where you live.</p></S>
      <S title="Changes and law"><p>We may update these terms and will change the date above when we do. {site.law ? `They are governed by the laws of ${site.law}, without removing any protection the law of your home gives you.` : "They do not remove any protection the law of your home gives you."}</p></S>
      <S title="Credits"><p>The figure is based on the MakeHuman base mesh, released under CC0. The typeface is Archivo by The Archivo Project Authors, used under the SIL Open Font License 1.1. The site is built with open-source software including Next.js, React, three.js, Motion, Lenis and jsPDF, and with GSAP under its standard license.</p></S>
      <S title="Contact"><p>Questions about these terms: use the <A href="/contact">contact form</A>.</p></S>
    </Page>
  );
}

export function Accessibility() {
  return (
    <Page title="Accessibility" lead="FAI LAB should be usable by everyone who wants to take part. We work toward the Web Content Accessibility Guidelines 2.2, level AA.">
      <S title="What is in place"><ul><li>Every function works with a keyboard alone.</li><li>Images that carry meaning have text descriptions, and form fields have labels.</li><li>The opening film is silent, lasts three and a half seconds, has a text description, and does not play if your device is set to reduce motion.</li><li>Moving scenes can be stopped with &ldquo;Motion&rdquo; at the foot of every page. They stop by themselves if your device is set to reduce motion.</li><li>Sound is off until you turn it on.</li></ul></S>
      <S title="Known limits"><ul><li>The light table of films is a visual scene. The same experiments are listed as links directly below it, or on the Experiments page.</li><li>Downloaded PDFs are not tagged for screen readers. The same report can be read in full on the site.</li><li>Films on YouTube depend on YouTube&rsquo;s player and captions.</li></ul></S>
      <S title="Tell us about a barrier"><p>If something does not work for you, use the <A href="/contact">contact form</A> and choose &ldquo;Accessibility&rdquo;. Tell us the page and what you use to browse. We aim to reply within five business days.</p></S>
    </Page>
  );
}

const topics = ["General question", "Privacy request", "Accessibility", "Stop my emails", "Copyright or rights"];
export function Contact() {
  const [v, setV] = useState({ name: "", email: "", topic: topics[0], message: "" }), [msg, setMsg] = useState(""), [bad, setBad] = useState(""), [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setMsg(""); setBad(""); };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(v.email)) { setBad("email"); return setMsg("Enter an email address like name@example.com so we can reply."); }
    if (!v.message.trim()) { setBad("message"); return setMsg("Write a message first."); }
    if (isPreview) return setMsg("The form sends on the live site. This is the preview.");
    setBusy(true);
    try {
      const r = await fetch("/__forms.html", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ "form-name": "contact", ...v, "bot-field": "" }).toString() });
      if (!r.ok) throw new Error(); setMsg("Sent. We will reply to the address you gave."); setV({ name: "", email: "", topic: topics[0], message: "" });
    } catch { setMsg("That didn't send. Try again in a minute."); }
    setBusy(false);
  };
  const box = "mt-1.5 w-full rounded-[3px] bg-white px-4 text-lg shadow-[inset_0_0_0_1px_rgba(6,22,29,.6)]";
  return (
    <Page dated={false} title="Contact" lead={<>Questions, privacy requests and accessibility problems all arrive in the same place.{site.email && <> You can also write to {site.email}.</>}</>}>
      <form onSubmit={send} noValidate className="grid max-w-[44rem] gap-6 border-t border-ink/35 pt-8">
        <div><label htmlFor="ct-topic" className="font-semibold">Topic</label><select id="ct-topic" value={v.topic} onChange={set("topic")} className={`${box} h-[52px] [color-scheme:light]`}>{topics.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label htmlFor="ct-name" className="font-semibold">Name (optional)</label><input id="ct-name" autoComplete="name" maxLength={80} value={v.name} onChange={set("name")} className={`${box} h-[52px]`} /></div>
        <div><label htmlFor="ct-email" className="font-semibold">Email address</label><input id="ct-email" type="email" required autoComplete="email" value={v.email} onChange={set("email")} aria-invalid={bad === "email"} aria-describedby="ct-msg" className={`${box} h-[52px]`} /></div>
        <div><label htmlFor="ct-message" className="font-semibold">Message</label><textarea id="ct-message" required rows={6} maxLength={4000} value={v.message} onChange={set("message")} aria-invalid={bad === "message"} aria-describedby="ct-note ct-msg" className={`${box} py-3`} /></div>
        <p id="ct-note">We use these details only to answer you, and we keep messages for up to 12 months. Please leave out health information. <A href="/privacy">Privacy policy</A></p>
        <div><button disabled={busy} className="btn btn-dark">{busy ? "Sending" : "Send message"}</button><p id="ct-msg" role="status" className="mt-3 min-h-6 font-medium">{msg}</p></div>
      </form>
    </Page>
  );
}
