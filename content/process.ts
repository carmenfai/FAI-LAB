import type { Pose } from "@/lib/world";
/** The six stages. Each one puts the specimen in a different state. */
export const stages: { name: string; line: string; detail: string; pose: Partial<Pose> }[] = [
  { name: "Observe", line: "Understand your current state.", detail: "Look before you fix. Record what is there, in plain words and honest numbers.", pose: { contour: 0.75, scan: 1.2, spin: 0.7 } },
  { name: "Hypothesize", line: "Establish what you intend to change.", detail: "Say what you expect and why. The outline is a prediction. The body inside it is the evidence so far.", pose: { ghost: 1, contour: 0.1, scan: 0.2, spin: 0.4 } },
  { name: "Experiment", line: "Execute the protocol.", detail: "Do the thing you wrote down, in the way you wrote it down. Then stop.", pose: { spin: 3.4, scan: 2.2, contour: 0.25 } },
  { name: "Measure", line: "Collect evidence.", detail: "Repetitions, minutes, load, effort. Take the same measurement the same way every time.", pose: { rings: 1, contour: 0.25, scan: 0, spin: 0.5 } },
  { name: "Analyze", line: "Evaluate the results.", detail: "Look underneath. Compare what happened with what you predicted, and explain the gap.", pose: { cut: 0.12, contour: 0.2, scan: 0, spin: 0.6 } },
  { name: "Repeat", line: "Refine the next experiment.", detail: "Change one thing and go again. A single trial is an anecdote. A series is evidence.", pose: { contour: 0.35, scan: 1.6, spin: 1.2, rings: 0.35 } },
];
