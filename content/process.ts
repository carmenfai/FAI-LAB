import type { Pose } from "@/lib/world";
/** The six stages. Each one puts the specimen in a different state. */
export const stages: { name: string; line: string; detail: string; pose: Partial<Pose> }[] = [
  { name: "Observe", line: "Understand your current state.", detail: "Describe before you correct. Record what is present, in plain language and accurate numbers.", pose: { contour: 0.75, scan: 1.2, spin: 0.7 } },
  { name: "Hypothesize", line: "Establish what you intend to change.", detail: "State what you expect and why. A prediction that could prove wrong is the only useful kind.", pose: { ghost: 1, contour: 0.1, scan: 0.2, spin: 0.4 } },
  { name: "Experiment", line: "Execute the protocol.", detail: "Carry out the procedure as written. Deviations are permitted. Undocumented ones are not.", pose: { spin: 3.4, scan: 2.2, contour: 0.25 } },
  { name: "Measure", line: "Collect evidence.", detail: "Repetitions, minutes, load, effort. Measure the same way each time, or the comparison means nothing.", pose: { rings: 1, contour: 0.25, scan: 0, spin: 0.5 } },
  { name: "Analyze", line: "Evaluate the results.", detail: "Set the result beside the prediction. The distance between them is where the information is.", pose: { cut: 0.12, contour: 0.2, scan: 0, spin: 0.6 } },
  { name: "Repeat", line: "Refine the next experiment.", detail: "Change one variable and run it again. A single trial is an anecdote. A series is evidence.", pose: { contour: 0.35, scan: 1.6, spin: 1.2, rings: 0.35 } },
];
