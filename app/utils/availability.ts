/** The details of availability as short phrases, for the contact section: what, where, when. */
export function availabilityParts(p: { available: boolean; workTypes: string[]; workplace: string; timezone: string; notice: string; relocation: string }): { label: string; value: string }[] {
  if (!p.available) return [];
  return [
    { label: "Open to", value: p.workTypes.join(", ") },
    { label: "Where", value: p.workplace },
    { label: "Time zone", value: p.timezone },
    { label: "Notice", value: p.notice },
    { label: "Relocation", value: p.relocation },
  ].filter((x) => x.value.trim());
}
