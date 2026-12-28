import { experiments } from "@/content/experiments";
import { day, type Report } from "./store";
/** An invented 12-week record, shown only behind the "Sample record" banner. */
export function sampleRecord(): Report[] {
  const order = ["discipline", "attention", "control", "discipline", "composure", "patience", "endurance", "discipline", "consistency", "trust", "openness", "control"];
  const notes: Record<number, string> = { 9: "I nearly skipped it. Starting was the hard part, and it lasted a minute.", 22: "I stop when I am bored more often than when I am tired.", 35: "I kept the count I set, even though nobody would have known.", 46: "I trust my plan more than my mood now." };
  const now = new Date();
  return Array.from({ length: 48 }, (_, i) => {
    const x = experiments.find((e) => e.slug === order[i % 12])!, k = Math.floor(i / 12), wob = (i * 7) % 3;
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - Math.round((47 - i) * 1.72));
    const predicted = 8 - (i % 3 === 0 ? 1 : 0) - (k > 2 ? 1 : 0), t = d.getTime();
    return { id: `sample-${i}`, slug: x.slug, no: x.no, title: x.title, status: "filed", createdAt: t, updatedAt: t, filedAt: t + i, values: {
      date: day(d), predicted: String(predicted), exertion: String(Math.max(3, predicted - (i % 5 === 1 ? -1 : k) - (wob === 0 ? 1 : 0))),
      reps: String((x.slug === "discipline" ? 50 + i : 6 + k * 2 + wob)), duration: String(x.minutes + k), outcome: i % 9 === 4 ? "Modified" : i % 17 === 8 ? "Stopped early" : "Completed as planned", ...(notes[i] ? { learned: notes[i] } : {}) } };
  });
}
