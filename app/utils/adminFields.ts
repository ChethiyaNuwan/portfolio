export type FieldType = "toggle" | "text" | "textarea" | "number" | "image" | "imagelist" | "select" | "tags" | "period" | "stackpick" | "color";
export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
}
export interface SectionConfig {
  label: string;
  kind: "object" | "list";
  fixed?: boolean; // list whose items cannot be added or deleted, only reordered and edited
  itemLabel?: string; // field used as the list item heading
  fields: FieldDef[];
}

const t = (key: string, label: string): FieldDef => ({ key, label, type: "text" });
const area = (key: string, label: string): FieldDef => ({ key, label, type: "textarea" });
const img = (key: string, label: string): FieldDef => ({ key, label, type: "image" });

export const sectionConfigs: Record<string, SectionConfig> = {
  profile: { label: "Profile", kind: "object", fields: [t("name", "Name"), t("title", "Job title"), area("intro", "Intro"), t("email", "Email (used for mailto: links)"), t("phone", "Phone (shown on CV)"), t("location", "Location (shown on CV)"), img("avatar", "Avatar"), img("avatarMobile", "Avatar for phones (optional, used only without a cut-out)"), img("avatarCutout", "Cut-out photo for the home page (transparent PNG or WebP; empty = Avatar)"), { key: "marquee", label: "Scrolling words at the bottom of the home page (comma separated; empty = job title and service names)", type: "tags" }] },
  sections: { label: "Sections", kind: "list", fixed: true, itemLabel: "label", fields: [t("label", "Name in the navigation (and the section title)"), { key: "visible", label: "Show this section on the home page", type: "toggle" }] },
  theme: { label: "Appearance", kind: "object", fields: [{ key: "accentDark", label: "Accent colour in dark mode", type: "color" }, { key: "accentLight", label: "Accent colour in light mode", type: "color" }] },
  counters: { label: "Counters", kind: "list", itemLabel: "title", fields: [t("title", "Title"), { key: "value", label: "Value", type: "number" }] },
  experience: {
    label: "Experience", kind: "list", itemLabel: "company",
    fields: [t("company", "Company"), t("title", "Role"), { key: "startYear", label: "Dates", type: "period" }, { key: "labels", label: "Labels", type: "tags" }, area("description", "Description"), t("link", "Link"), img("logo", "Logo")],
  },
  stack: { label: "Stack", kind: "list", itemLabel: "title", fields: [t("title", "Title"), area("description", "Description"), img("logo", "Logo"), t("link", "Link")] },
  services: { label: "Services", kind: "list", itemLabel: "title", fields: [t("title", "Title"), area("description", "Description"), img("icon", "Icon"), t("link", "Link")] },
  plans: {
    label: "Service plans", kind: "list", itemLabel: "service",
    fields: [t("service", "Service"), area("description", "Description"), t("completedWorks", "Completed works"), t("experience", "Experience"), img("icon", "Icon")],
  },
  projects: {
    label: "Projects", kind: "list", itemLabel: "title",
    fields: [t("title", "Title"), area("description", "Description"), t("link", "Domain (without https://)"), t("type", "Type"), t("theme", "Theme"), { key: "pages", label: "Pages", type: "number" }, { key: "tags", label: "Tags", type: "tags" }, img("image", "Cover screenshot"), { key: "gallery", label: "More images (shown when the project is highlighted and opened)", type: "imagelist" }, { key: "stack", label: "Built with (pick from your stack)", type: "stackpick" }],
  },
  education: {
    label: "Education", kind: "list", itemLabel: "school",
    fields: [t("school", "School"), t("degree", "Degree / qualification"), t("period", "Period"), area("details", "Details (one point per line)")],
  },
  faq: { label: "FAQ", kind: "list", itemLabel: "question", fields: [t("question", "Question"), area("answer", "Answer")] },
  socials: {
    label: "Social links", kind: "list", itemLabel: "title",
    fields: [t("title", "Title"), { key: "icon", label: "Icon", type: "select", options: ["github", "linkedin", "instagram", "newspaper", "mail"] }, t("link", "URL")],
  },
};

export const sectionOrder = Object.keys(sectionConfigs);

/** admin menu entries that edit the content of a home page section: entry -> section id */
const panelOf: Record<string, string> = { projects: "work", experience: "experience", stack: "stack", services: "services" };

/** the name of a menu entry: the section's name as set under Sections, else the entry's own */
export function adminLabel(key: string, sections: { id: string; label: string }[]): string {
  return sections.find((s) => s.id === panelOf[key])?.label || sectionConfigs[key]!.label;
}

export function blankItem(section: string): Record<string, unknown> {
  const item: Record<string, unknown> = { id: crypto.randomUUID() };
  if (section === "experience") {
    const y = new Date().getFullYear();
    Object.assign(item, { startYear: y, startMonth: 0, endYear: y, endMonth: 0, present: true, showMonth: false });
  }
  for (const f of sectionConfigs[section]!.fields) {
    if (f.type === "period") continue;
    item[f.key] = f.type === "number" ? 0 : f.type === "tags" || f.type === "imagelist" || f.type === "stackpick" ? [] : f.type === "select" ? f.options![0] : "";
  }
  return item;
}
