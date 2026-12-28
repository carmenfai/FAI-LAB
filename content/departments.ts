/** Research divisions. Add one here and it appears in the archive, filters, research pages and Subject Files. */
export const departments = [
  { id: "movement", name: "Movement & Performance", scope: "Strength, mobility, Pilates, conditioning, coordination and physical capability.", question: "What is this body capable of, and what changes when it fatigues?" },
  { id: "behavior", name: "Behavior & Discipline", scope: "Habits, consistency, behavioral patterns and personal accountability.", question: "What do you do when no one is observing?" },
  { id: "physical", name: "Physical Development", scope: "Body composition, muscular development, recovery and physical adaptation.", question: "How does the body adapt when a demand is repeated?" },
  { id: "identity", name: "Identity & Psychology", scope: "Self-perception, confidence, resilience, and how behavior shapes identity.", question: "Which claims about yourself have evidence behind them?" },
  { id: "research", name: "Research & Experimentation", scope: "Protocols, experiments, observations, results and longitudinal progress.", question: "How would you know whether something works for you?" },
];
export const departmentName = (id: string) => departments.find((d) => d.id === id)?.name ?? "Unassigned";

export const principles = ["Breath", "Centering", "Concentration", "Control", "Precision", "Flow"];
