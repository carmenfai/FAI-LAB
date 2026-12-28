/** Research divisions. Add one here and it appears in the archive, filters, research pages and Subject Files. */
export const departments = [
  { id: "movement", name: "Movement & Performance", scope: "Strength, mobility, Pilates, conditioning, coordination and physical capability.", question: "What can this body do, and what does it do when it gets tired?" },
  { id: "behavior", name: "Behavior & Discipline", scope: "Habits, consistency, behavioral patterns and personal accountability.", question: "What do you do when nobody has asked you to?" },
  { id: "physical", name: "Physical Development", scope: "Body composition, muscular development, recovery and physical adaptation.", question: "What does the body build when the demand is repeated?" },
  { id: "identity", name: "Identity & Psychology", scope: "Self-perception, confidence, resilience, and how behavior shapes identity.", question: "Which claims about yourself have evidence behind them?" },
  { id: "research", name: "Research & Experimentation", scope: "Protocols, experiments, observations, results and longitudinal progress.", question: "How do you find out whether something works for you?" },
];
export const departmentName = (id: string) => departments.find((d) => d.id === id)?.name ?? "Unassigned";

export const principles = ["Breath", "Centering", "Concentration", "Control", "Precision", "Flow"];
