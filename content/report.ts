/** The laboratory report. Screens, autosave and PDFs are all generated from this file. */
export type Field = {
  key: string;
  label: string;
  type: "long" | "short" | "number" | "scale" | "choice" | "date";
  options?: string[];
  hint?: string;
  unit?: string;
  low?: string;
  high?: string;
};
export type Section = { id: string; letter: string; title: string; note?: string; fields: Field[] };

export const sections: Section[] = [
  { id: "subject", letter: "A", title: "Subject information", fields: [
    { key: "date", label: "Date", type: "date" },
    { key: "initials", label: "Subject initials", type: "short" },
  ] },
  { id: "hypothesis", letter: "B", title: "Hypothesis", note: "Fill this in before you press play.", fields: [
    { key: "testing", label: "What are you testing today?", type: "long" },
    { key: "expect", label: "What do you expect to discover about yourself?", type: "long" },
    { key: "predicted", label: "How hard do you predict it will be?", type: "scale", low: "Easy", high: "Impossible" },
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
  { id: "results", letter: "F", title: "Results and data", note: "Record what applies. Leave the rest blank.", fields: [
    { key: "reps", label: "Repetitions", type: "number" },
    { key: "duration", label: "Duration", type: "number", unit: "min" },
    { key: "load", label: "Resistance or load", type: "number", unit: "lb" },
    { key: "exertion", label: "How hard was it?", type: "scale", low: "Easy", high: "Impossible" },
    { key: "outcome", label: "Consistency", type: "choice", options: ["Completed as planned", "Modified", "Stopped early"] },
    { key: "improvements", label: "What improved since your last trial?", type: "long" },
  ] },
  { id: "anomalies", letter: "G", title: "Anomalies", note: "Interruptions and setbacks are part of the experiment. Record them without judging them.", fields: [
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
