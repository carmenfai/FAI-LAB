"use client";
/** Accounts and sync through Supabase. With no keys set, the site runs in local mode and says so. */
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Experiment } from "@/content/experiments";
import { onReportChange, patch, peek, type Report } from "./store";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const cloudOn = !!(url && key);

let client: SupabaseClient | null = null;
let user: User | null = null;
let started = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;

const db = async () => {
  if (!client) client = (await import("@supabase/supabase-js")).createClient(url!, key!);
  return client;
};

export async function startCloud() {
  if (!cloudOn || started) return;
  started = true;
  const c = await db();
  onReportChange(() => { if (user) { clearTimeout(timer); timer = setTimeout(() => void sync(), 1200); } });
  addEventListener("online", () => void sync());
  c.auth.onAuthStateChange((_e, session) => {
    const next = session?.user ?? null;
    if (next?.id === user?.id) return;
    user = next;
    if (!user) return patch({ account: null, sync: "local" });
    patch({ account: { email: user.email ?? "", subjectNo: null, admin: false }, sync: "syncing" });
    // Supabase holds a lock during this callback, so queries wait for the next tick.
    setTimeout(() => void loadProfile().then(sync), 0);
  });
  await loadPublished();
}

export async function loadPublished() {
  const { data } = await (await db()).from("experiments").select("body");
  if (data) patch({ remote: data.map((d) => d.body as Experiment) });
}
async function loadProfile() {
  const c = await db(), me = user;
  if (!me) return;
  const [p, a] = await Promise.all([
    c.from("profiles").select("subject_no, initials").eq("id", me.id).maybeSingle(),
    c.from("admins").select("user_id").eq("user_id", me.id).maybeSingle(),
  ]);
  if (user?.id !== me.id) return;
  patch({ account: { email: me.email ?? "", subjectNo: p.data?.subject_no ?? null, admin: !!a.data }, ...(p.data?.initials && !peek().initials ? { initials: p.data.initials } : {}) });
}

/** Pull, keep the newer copy of each report, then push what changed here. */
export function sync(): Promise<void> {
  if (!user) return Promise.resolve();
  if (running) return running.then(() => (peek().dirty.length ? sync() : undefined));
  running = run().finally(() => { running = null; });
  return running;
}
async function run() {
  const c = await db(), me = user!;
  patch({ sync: "syncing" });
  try {
    const { data, error } = await c.from("reports").select("id, body, updated_at, deleted");
    if (error) throw error;
    const merged = { ...peek().reports };
    for (const row of data) {
      const mine = merged[row.id];
      if (!mine || mine.updatedAt < Number(row.updated_at)) merged[row.id] = { ...(row.body as Report), id: row.id, updatedAt: Number(row.updated_at), deleted: row.deleted };
    }
    const known = new Map(data.map((r) => [r.id, Number(r.updated_at)]));
    const send = Object.values(merged).filter((r) => (known.get(r.id) ?? -1) < r.updatedAt);
    patch({ reports: { ...merged, ...newerThan(merged) } });
    if (send.length) {
      const { error: e } = await c.from("reports").upsert(send.map((r) => ({ id: r.id, user_id: me.id, body: r, updated_at: r.updatedAt, deleted: !!r.deleted })), { onConflict: "user_id,id" });
      if (e) throw e;
    }
    const sent = new Map(send.map((r) => [r.id, r.updatedAt]));
    const { error: pe } = await c.from("profiles").update({ initials: peek().initials.slice(0, 4) }).eq("id", me.id);
    if (pe) throw pe;
    patch({ sync: "idle", dirty: peek().dirty.filter((id) => (peek().reports[id]?.updatedAt ?? 0) > (sent.get(id) ?? known.get(id) ?? 0)) });
  } catch {
    patch({ sync: "error" });
  }
}
/** Anything typed while the request was in flight wins over the merged copy. */
const newerThan = (m: Record<string, Report>) => Object.fromEntries(Object.entries(peek().reports).filter(([id, r]) => !m[id] || r.updatedAt > m[id].updatedAt));

export async function signIn(email: string) {
  const { error } = await (await db()).auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/subject-files` } });
  if (error) throw error;
}
/** Sends anything outstanding first, then clears this device so the next person starts clean. */
export async function signOut() {
  await sync();
  if (peek().dirty.length || peek().sync === "error") throw new Error("unsynced");
  await (await db()).auth.signOut({ scope: "local" });
  user = null;
  patch({ account: null, reports: {}, dirty: [], initials: "", sync: "local" });
}
export async function deleteAccount() {
  const c = await db();
  const { error } = await c.rpc("delete_my_account");
  if (error) throw error;
  await c.auth.signOut({ scope: "local" });
  user = null;
  patch({ account: null, reports: {}, dirty: [], initials: "", sync: "local" });
}
export async function publish(x: Experiment) {
  const { error } = await (await db()).from("experiments").upsert({ slug: x.slug, body: x });
  if (error) throw error;
  await loadPublished();
}
export async function unpublish(slug: string) {
  const { error } = await (await db()).from("experiments").delete().eq("slug", slug);
  if (error) throw error;
  await loadPublished();
}
