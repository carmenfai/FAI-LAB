/** Add a department here and it appears across the archive, filters and Subject File. */
export const departments = [
  { id: "behavioral", name: "Behavioral Development", scope: "Discipline, consistency, follow-through" },
  { id: "physical", name: "Physical Performance", scope: "Strength, conditioning, endurance" },
  { id: "mobility", name: "Mobility & Movement", scope: "Flexibility, Pilates, coordination, control" },
  { id: "mental", name: "Mental Performance", scope: "Resilience, focus, confidence" },
  { id: "self", name: "Self-Study", scope: "Reflection, identity, self-awareness" },
];
export const departmentName = (id: string) => departments.find((d) => d.id === id)?.name ?? "Unassigned";

export const principles = ["Breath", "Centering", "Concentration", "Control", "Precision", "Flow"];
