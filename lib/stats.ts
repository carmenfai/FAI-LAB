import { departments } from "@/content/departments";
import type { Experiment } from "@/content/experiments";
import { num, stamp, type Report } from "./store";

export const metrics = [
  { key: "reps", name: "Repetitions", unit: "" },
  { key: "duration", name: "Duration", unit: " min" },
  { key: "load", name: "Load", unit: " lb" },
  { key: "exertion", name: "Difficulty", unit: "/10" },
] as const;
export type Metric = (typeof metrics)[number]["key"];

export const midnight = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export const weekStart = (t: number) => { const d = new Date(midnight(t)); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay()).getTime(); };

export function summary(filed: Report[], catalog: Experiment[]) {
  const weeks = new Set(filed.map((r) => weekStart(stamp(r)))).size;
  const withOutcome = filed.filter((r) => r.values.outcome);
  const kept = withOutcome.filter((r) => r.values.outcome === "Completed as planned").length;
  const paired = filed.filter((r) => num(r.values.predicted) !== null && num(r.values.exertion) !== null);
  const easier = paired.filter((r) => num(r.values.exertion)! < num(r.values.predicted)!).length;
  const dept = new Map(catalog.map((x) => [x.slug, x.department]));
  const byDepartment = departments.map((d) => ({ ...d, count: filed.filter((r) => dept.get(r.slug) === d.id).length }));
  return { count: filed.length, weeks, kept, withOutcome: withOutcome.length, paired: paired.length, easier, byDepartment };
}

/** Plain facts read from the numbers. Nothing here is guessed or graded. */
export function findings(filed: Report[]) {
  const out: string[] = [];
  for (const slug of new Set(filed.map((r) => r.slug))) {
    const runs = filed.filter((r) => r.slug === slug);
    for (const m of metrics) {
      const pts = runs.map((r) => num(r.values[m.key])).filter((n): n is number => n !== null);
      if (pts.length < 2) continue;
      const a = pts[0], b = pts[pts.length - 1];
      if (m.key === "exertion" ? b < a : b > a) out.push(`${runs[0].title.replace(/^The /, "")}: ${m.name.toLowerCase()} went from ${a} to ${b}${m.unit} across ${pts.length} trials.`);
    }
  }
  return out;
}
/** Metrics with at least two readings for one experiment. */
export const series = (filed: Report[], slug: string, key: Metric) =>
  filed.filter((r) => r.slug === slug && num(r.values[key]) !== null).map((r) => ({ t: stamp(r), v: num(r.values[key])!, id: r.id }));
