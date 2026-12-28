/** The laboratory report. Screens, autosave and PDFs are all generated from this file. */
export type Field = {
  key: string;
  label: string;
  type: "daily" | "compare" | "long" | "short" | "number" | "scale" | "choice" | "date";
  options?: string[];
  hint?: string;
  unit?: string;
  low?: string;
  high?: string;
  base?: string; // compare with this earlier measurement
  lower?: boolean; // a smaller number is the improvement
};
export type Section = { id: string; letter: string; title: string; note?: string; fields: Field[] };

export const sections: Section[] = [
  { id: "subject", letter: "A", title: "Subject information", fields: [
    { key: "date", label: "Date", type: "date" },
    { key: "initials", label: "Subject initials", type: "short" },
  ] },
  { id: "hypothesis", letter: "B", title: "Hypothesis", note: "Complete this before the session. A prediction made afterward is only a memory.", fields: [
    { key: "testing", label: "What are you testing today?", type: "long" },
    { key: "expect", label: "What do you expect to discover about yourself?", type: "long" },
    { key: "predicted", label: "Predicted difficulty", type: "scale", low: "Easy", high: "Impossible" },
  ] },
  { id: "objective", letter: "C", title: "Objective", fields: [
    { key: "objective", label: "What physical, behavioral or psychological principle are you examining? Put it in your own words.", type: "long" },
  ] },
  { id: "procedure", letter: "D", title: "Procedure", fields: [
    { key: "movements", label: "What movements did you perform?", type: "long" },
    { key: "intensity", label: "Intensity", type: "choice", options: ["Light", "Moderate", "Hard"] },
  ] },
  { id: "observations", letter: "E", title: "Observations", fields: [
    { key: "notice", label: "What did you notice?", type: "long" },
    { key: "resistance", label: "Where did you experience resistance?", type: "long" },
    { key: "challenge", label: "What challenged you?", type: "long" },
    { key: "strongest", label: "When did you feel strongest?", type: "long" },
    { key: "modified", label: "Did you modify anything?", type: "long" },
  ] },
  { id: "results", letter: "F", title: "Results and data", note: "Record what applies and leave the rest blank.", fields: [
    { key: "reps", label: "Repetitions", type: "number" },
    { key: "duration", label: "Duration", type: "number", unit: "min" },
    { key: "load", label: "Resistance or load", type: "number", unit: "lb" },
    { key: "exertion", label: "Actual difficulty", type: "scale", low: "Easy", high: "Impossible" },
    { key: "outcome", label: "Consistency", type: "choice", options: ["Completed as planned", "Modified", "Stopped early"] },
    { key: "improvements", label: "What improved since your last trial?", type: "long" },
  ] },
  { id: "anomalies", letter: "G", title: "Anomalies", note: "Interruptions and setbacks are part of the experiment. Document them without judgment.", fields: [
    { key: "interrupted", label: "What interrupted the experiment?", type: "long" },
    { key: "unexpected", label: "What unexpected outcomes occurred?", type: "long" },
    { key: "investigate", label: "What would you investigate further?", type: "long" },
  ] },
  { id: "application", letter: "H", title: "Behavioral application", fields: [
    { key: "application", label: "How does today's principle extend beyond exercise?", type: "long" },
  ] },
  { id: "conclusion", letter: "I", title: "Conclusion", fields: [
    { key: "revealed", label: "What did the experiment reveal?", type: "long" },
    { key: "evidence", label: "What evidence did you collect?", type: "long" },
    { key: "learned", label: "What did you learn about yourself?", type: "long" },
  ] },
  { id: "next", letter: "J", title: "Next trial", fields: [
    { key: "next", label: "In your next experiment you will", type: "choice", options: ["Modify", "Maintain", "Challenge"] },
    { key: "nextDetail", label: "What exactly?", type: "long" },
  ] },
];

/** Baseline tests for multi-day protocols. b_ is day 1, r_ is the retest. */
export const measures = [
  { key: "plank", label: "Plank hold", unit: "sec" },
  { key: "balance", label: "One-leg balance, eyes closed", unit: "sec" },
  { key: "pushups", label: "Push-ups with full control", unit: "reps" },
  { key: "reach", label: "Roll down: fingertips to floor", unit: "in", lower: true },
];
const pick = (id: string, letter: string, extra: Partial<Section> = {}): Section => ({ ...sections.find((s) => s.id === id)!, letter, ...extra });
const field = (k: string) => sections.flatMap((s) => s.fields).find((f) => f.key === k)!;

export const protocolSections: Section[] = [
  pick("subject", "A"),
  { id: "initial", letter: "B", title: "Initial observations", note: "Day 1. Measure before you train, and record the first number you get.", fields: [
    ...measures.map((m): Field => ({ key: `b_${m.key}`, label: m.label, unit: m.unit, type: "number" })),
    { key: "state", label: "Describe your current state: energy, sleep, mood, anything sore.", type: "long" },
  ] },
  pick("hypothesis", "C", { note: "Establish what you expect before you begin." }),
  { id: "procedure", letter: "D", title: "Experimental procedure", fields: [{ key: "movements", label: "Which experiments will you run, and at what time of day?", type: "long" }, field("intensity")] },
  { id: "daily", letter: "E", title: "Daily observations", note: "One mark and one line a day. Missed days belong in the record.", fields: [{ key: "daily", label: "Seven-day log", type: "daily" }] },
  { id: "measurements", letter: "F", title: "Performance measurements", note: "Day 7. Same order, same conditions.", fields: [
    ...measures.map((m): Field => ({ key: `r_${m.key}`, label: m.label, unit: m.unit, type: "number", base: `b_${m.key}`, lower: m.lower })), field("exertion"),
  ] },
  pick("anomalies", "G", { title: "Anomalies and setbacks" }),
  { id: "results", letter: "H", title: "Results", fields: [{ key: "compare", label: "Day 1 against day 7", type: "compare" }, field("outcome")] },
  { id: "analysis", letter: "I", title: "Analysis", fields: [{ key: "analysis", label: "What explains the difference, or the lack of one?", type: "long" }, field("application")] },
  pick("conclusion", "J"),
  pick("next", "K", { title: "Next experiment" }),
];
export const sectionsFor = (x: { protocol?: boolean }) => (x.protocol ? protocolSections : sections);

export type Day = { k: "" | "kept" | "part" | "missed"; n: string };
export const readDays = (raw?: string): Day[] => {
  let a: Day[] = [];
  try { a = JSON.parse(raw || "[]"); } catch { /* start clean */ }
  return Array.from({ length: 7 }, (_, i) => a[i] ?? { k: "", n: "" });
};
export const dayWords = { kept: "Completed", part: "Partly", missed: "Missed" } as const;
