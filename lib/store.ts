"use client";
import { useMemo, useSyncExternalStore } from "react";
import { experiments, type Experiment } from "@/content/experiments";

export type Values = Record<string, string>;
export type Report = {
  id: string;
  slug: string; // experiment
  no: number;
  title: string;
  status: "draft" | "filed";
  values: Values;
  createdAt: number;
  updatedAt: number;
  filedAt: number | null;
  deleted?: boolean;
  kind?: "log"; // a quick data point rather than a full report
};
export type Account = { email: string; subjectNo: number | null; admin: boolean } | null;
type State = {
  reports: Record<string, Report>;
  initials: string;
  custom: Experiment[]; // made in Studio on this device
  dirty: string[]; // reports still to be sent to the account
  /* not saved */
  loaded: boolean;
  remote: Experiment[]; // published from Studio
  account: Account;
  sync: "local" | "idle" | "syncing" | "error";
  storage: boolean;
};

const KEY = "fai-lab.v2";
const initial: State = { reports: {}, initials: "", custom: [], dirty: [], loaded: false, remote: [], account: null, sync: "local", storage: true };
let state = initial;
const listeners = new Set<() => void>();
const changed = new Set<() => void>();
export const onReportChange = (fn: () => void) => { changed.add(fn); return () => { changed.delete(fn); }; };

function read(): Partial<State> {
  const raw = localStorage.getItem(KEY);
  if (raw) return JSON.parse(raw);
  // Entries saved by the first version of the site become filed reports.
  const old = JSON.parse(localStorage.getItem("fai-lab.v1") ?? "null") as { entries?: { id: string; film: string; predicted: number; actual: number; note: string; at: number }[] } | null;
  const reports: Record<string, Report> = {};
  for (const e of old?.entries ?? []) {
    const x = experiments.find((k) => k.plate === e.film);
    if (x) reports[e.id] = { id: e.id, slug: x.slug, no: x.no, title: x.title, status: "filed", createdAt: e.at, updatedAt: e.at, filedAt: e.at,
      values: { date: day(new Date(e.at)), predicted: String(e.predicted), exertion: String(e.actual), ...(e.note ? { notice: e.note } : {}) } };
  }
  return { reports };
}
function boot() {
  if (state.loaded || typeof window === "undefined") return;
  try { state = { ...state, ...read(), loaded: true }; } catch { state = { ...state, loaded: true, storage: false }; }
  addEventListener("storage", (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try { state = { ...state, ...JSON.parse(e.newValue) }; listeners.forEach((l) => l()); } catch { /* ignore */ }
  });
}
export function patch(next: Partial<State>) {
  state = { ...state, ...next };
  let storage = true;
  try {
    const { reports, initials, custom, dirty } = state;
    localStorage.setItem(KEY, JSON.stringify({ reports, initials, custom, dirty }));
  } catch { storage = false; }
  if (storage !== state.storage) state = { ...state, storage };
  listeners.forEach((l) => l());
}
export const peek = () => state;
const subscribe = (l: () => void) => {
  listeners.add(l);
  if (!state.loaded) { boot(); queueMicrotask(() => listeners.forEach((x) => x())); }
  return () => { listeners.delete(l); };
};
export const useLab = () => useSyncExternalStore(subscribe, () => state, () => initial);

/** Built-in experiments, then published ones, then drafts from this device. Same slug replaces. */
export function useCatalog() {
  const { remote, custom } = useLab();
  return useMemo(() => {
    const m = new Map<string, Experiment>();
    for (const e of [...experiments, ...remote, ...custom]) m.set(e.slug, e);
    return [...m.values()].sort((a, b) => a.no - b.no);
  }, [remote, custom]);
}
export function useReports() {
  const { reports } = useLab();
  return useMemo(() => {
    const all = Object.values(reports).filter((r) => !r.deleted && r.kind !== "log");
    return {
      all: all.sort((a, b) => b.updatedAt - a.updatedAt),
      filed: all.filter((r) => r.status === "filed").sort((a, b) => stamp(a) - stamp(b)),
      drafts: all.filter((r) => r.status === "draft"),
    };
  }, [reports]);
}

/** Quick data points, newest first. */
export function useLogs() {
  const { reports } = useLab();
  return useMemo(() => Object.values(reports).filter((r) => r.kind === "log" && !r.deleted).sort((a, b) => stamp(b) - stamp(a)), [reports]);
}

export function day(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
/** The report's own date decides where it sits in the record; filing time breaks ties. */
export const stamp = (r: Report) => {
  const [y, m, d] = (r.values.date || day(new Date(r.createdAt))).split("-").map(Number);
  return new Date(y, m - 1, d).getTime() + ((r.filedAt ?? r.updatedAt) % 86400000) / 1000;
};
export const showDate = (s?: string) => { const [y, m, d] = (s ?? "").split("-").map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : ""; };
export const num = (s?: string) => { const n = parseFloat(s ?? ""); return Number.isFinite(n) ? n : null; };

function put(r: Report) {
  patch({ reports: { ...state.reports, [r.id]: r }, dirty: [...new Set([...state.dirty, r.id])] });
  changed.forEach((f) => f());
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const lab = {
  /** Resume the open draft for this experiment, or start a new report. */
  begin(x: Experiment, values: Values = {}) {
    boot();
    const open = Object.values(state.reports).find((r) => r.slug === x.slug && r.status === "draft" && !r.deleted);
    if (open) return open.id;
    const now = Date.now(), id = newId();
    put({ id, slug: x.slug, no: x.no, title: x.title, status: "draft", createdAt: now, updatedAt: now, filedAt: null,
      values: { date: day(), initials: state.initials, objective: "", ...(x.protocol ? {} : { movements: x.movement }), ...values } });
    return id;
  },
  fileNew(x: Experiment, values: Values) {
    boot();
    const now = Date.now(), id = newId();
    put({ id, slug: x.slug, no: x.no, title: x.title, status: "filed", createdAt: now, updatedAt: now, filedAt: now, values: { date: day(), initials: state.initials, movements: x.movement, ...values } });
    return id;
  },
  log(values: Values) {
    boot();
    const now = Date.now(), id = newId();
    put({ id, slug: "", no: 0, title: values.what, status: "filed", kind: "log", createdAt: now, updatedAt: now, filedAt: now, values: { date: day(), ...values } });
    return id;
  },
  set(id: string, key: string, value: string) {
    const r = state.reports[id];
    if (!r) return;
    if (key === "initials") state = { ...state, initials: value };
    put({ ...r, values: { ...r.values, [key]: value }, updatedAt: Date.now() });
  },
  file(id: string) { const r = state.reports[id]; if (r) put({ ...r, status: "filed", filedAt: r.filedAt ?? Date.now(), updatedAt: Date.now() }); },
  reopen(id: string) { const r = state.reports[id]; if (r) put({ ...r, status: "draft", updatedAt: Date.now() }); },
  remove(id: string) { const r = state.reports[id]; if (r) put({ ...r, deleted: true, values: {}, updatedAt: Date.now() }); },
  /** Removes everything this site has saved in the browser. */
  erase() { try { localStorage.removeItem(KEY); localStorage.removeItem("fai-lab.v1"); } catch { /* storage blocked */ } state = { ...state, reports: {}, initials: "", custom: [], dirty: [] }; listeners.forEach((l) => l()); },
  setInitials(initials: string) { patch({ initials }); changed.forEach((f) => f()); },
  saveCustom(x: Experiment) { boot(); patch({ custom: [...state.custom.filter((c) => c.slug !== x.slug), x] }); },
  removeCustom(slug: string) { patch({ custom: state.custom.filter((c) => c.slug !== slug) }); },
};

/** Shared by the page and the 3D scene; GSAP writes to it, the render loop reads it. */
export const stage = {
  yaw: Math.PI * 0.86, spin: 1, roll: 0, x: -0.4, y: 0, z: 0, camZ: 15, light: 0, letters: 1, xray: 1, sway: 0,
  drag: 0, filled: 24, evidence: 0,
};
/** Public file path. The preview build is served from a relative folder. */
export const asset = (p: string) => (process.env.NEXT_PUBLIC_ASSET_BASE ?? "/") + p;
export const isPreview = process.env.NEXT_PUBLIC_PREVIEW === "1";
