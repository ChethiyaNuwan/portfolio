// "Service plans" used to be a section of their own, shown on a separate page. Their figures now belong to the services.
interface Plan {
  service?: string;
  completedWorks?: string;
  experience?: string;
}
type Service = { title?: string; completedWorks?: string; experience?: string };

const words = (s: string) => s.toLowerCase().split(/\W+/).filter(Boolean);
// "Mobile Dev" names "Mobile App Development": each of its words starts a word of the service
const names = (plan: string, title: string) => words(plan).length > 0 && words(plan).every((w) => words(title).some((t) => t.startsWith(w)));

export function mergePlans<S extends Service>(services: S[], plans: Plan[]): S[] {
  return services.map((s) => {
    const p = plans.find((p) => names(p.service ?? "", s.title ?? ""));
    if (!p) return s;
    return { ...s, completedWorks: s.completedWorks || p.completedWorks, experience: s.experience || p.experience };
  });
}
