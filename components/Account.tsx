"use client";
import { useState } from "react";
import { Link } from "@/lib/nav";
import { code } from "@/content/experiments";
import { cloudOn, deleteAccount, signIn, signOut, sync } from "@/lib/cloud";
import { useLab } from "@/lib/store";

/** Says plainly where reports live, and offers sync when the backend is connected. */
export function Account() {
  const { account, sync: state, dirty } = useLab();
  const [email, setEmail] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), [ok, setOk] = useState(false);
  const run = async (f: () => Promise<unknown>, ok: string, bad: string) => { setBusy(true); setMsg(""); try { await f(); setMsg(ok); } catch { setMsg(bad); } setBusy(false); };
  return (
    <section id="account" className="border-t border-slate/60 px-4 py-20 sm:px-8">
      <div className="max-w-[40rem]">
        <h2 className="text-[clamp(1.5rem,2.8vw,2.5rem)] leading-tight font-extrabold tracking-tight [font-stretch:118%]">Where your file is kept</h2>
        {!cloudOn ? (
          <p className="mt-4 text-lg text-mist">In this browser, on this device. Clearing your browsing data erases it, and it won&rsquo;t appear on your other devices. Download your archive to keep a copy.</p>
        ) : account ? (<>
          <p className="mt-4 text-lg text-mist">{account.email}{account.subjectNo && `, Subject ${code(account.subjectNo)}`}. {state === "syncing" ? "Syncing now." : state === "error" ? "Some changes haven't reached your account yet." : dirty.length ? "Changes are waiting to sync." : "Everything is saved to your account."} Only you can read your reports.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {(state === "error" || dirty.length > 0) && <button className="btn btn-light" disabled={busy} onClick={() => sync()}>Sync now</button>}
            <button className="btn btn-line" disabled={busy} onClick={() => run(signOut, "Signed out. Your reports are safe in your account.", "Some changes haven't synced, so you are still signed in. Check your connection and try again.")}>Sign out</button>
            {sure ? <button className="btn btn-light" disabled={busy} onClick={() => run(deleteAccount, "Your account and reports are deleted.", "That didn't go through. Nothing was deleted.")}>Delete everything permanently</button>
              : <button className="btn btn-line" onClick={() => setSure(true)}>Delete account</button>}
            {sure && <button className="btn btn-line" onClick={() => setSure(false)}>Keep account</button>}
          </div>
        </>) : (<>
          <p className="mt-4 text-lg text-mist">Right now, only in this browser. Sign in to be assigned a subject number and open your file on any device. The reports you already have come with you.</p>
          <form className="mt-6 flex flex-col gap-2 sm:flex-row" noValidate onSubmit={(e) => { e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg("Enter an email address like name@example.com."); if (!ok) return setMsg("Tick the box to agree before an account is created."); void run(() => signIn(email), `Check ${email} for a sign-in link.`, "The link didn't send. Wait a minute and try again."); }}>
            <label htmlFor="email" className="sr-only">Email address</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="h-[52px] w-full min-w-0 shrink-0 sm:w-auto sm:flex-1 sm:shrink rounded-[3px] bg-signal px-4 placeholder:text-mist" />
            <button className="btn btn-light" disabled={busy}>Email me a sign-in link</button>
          </form>
          <label htmlFor="acct-ok" className="mt-4 flex cursor-pointer items-start gap-3 py-2"><input id="acct-ok" type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); setMsg(""); }} className="mt-1 h-5 w-5 shrink-0" /><span>I am 18 or older, and I agree that FAI LAB stores the reports and logs I write. They can include health information such as measurements, effort, sleep and mood. They are used only to show my file to me on my devices, and I can delete them at any time.</span></label>
          <p className="mt-1 text-mist"><Link href="/privacy" className="underline underline-offset-4">Privacy policy</Link></p>
        </>)}
        <p role="status" className="mt-4 min-h-6">{msg}</p>
      </div>
    </section>
  );
}
