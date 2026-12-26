export type FieldType = "toggle" | "text" | "textarea" | "number" | "image" | "imagelist" | "select" | "tags" | "period" | "stackpick" | "projectpick" | "color" | "range" | "badges" | "urllist" | "employerpick";
export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  /** heading the field sits under */
  group?: string;
  min?: number;
  max?: number;
  /** period fields: the words of the "still going" switch */
  presentLabel?: string;
  /** image fields: the field of the same entry holding a website, whose icon can be fetched into this one */
  fetchFrom?: string;
  /** the field is left out of the form while this is true of the entry */
  hideIf?: (item: Record<string, unknown>) => boolean;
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
  profile: { label: "Profile", kind: "object", fields: [t("name", "Name"), t("title", "Job title"), { key: "moreTitles", label: "More current roles (comma separated; they take turns with the job title on the home page, at most 5)", type: "tags" }, area("intro", "Intro"), t("email", "Email (used for mailto: links)"), t("phone", "Phone (shown on CV)"), t("location", "Location (shown on CV)"), img("avatar", "Avatar"), img("avatarCutout", "Desktop image on the home page (best as a transparent cut-out; empty = Avatar)"), img("avatarMobile", "Mobile image on the home page, for phones (empty = Desktop image)"), { key: "marquee", label: "Scrolling words at the bottom of the home page (comma separated; empty = job title and service names)", type: "tags" },
    { group: "Availability (what recruiters look for; also given to search engines and AI tools)", key: "available", label: "Open to work (off hides all of this)", type: "toggle" },
    { group: "Availability (what recruiters look for; also given to search engines and AI tools)", key: "availability", label: "Status line on the home page, for example Available for work", type: "text" },
    { group: "Availability (what recruiters look for; also given to search engines and AI tools)", key: "workTypes", label: "Open to (comma separated, for example Full-time, Contract, Freelance)", type: "tags" },
    { group: "Availability (what recruiters look for; also given to search engines and AI tools)", key: "workplace", label: "Where (for example Remote, or Hybrid in Colombo)", type: "text" },
    { group: "Availability (what recruiters look for; also given to search engines and AI tools)", key: "timezone", label: "Time zone (for example UTC+5:30)", type: "text" },
    { group: "Availability (what recruiters look for; also given to search engines and AI tools)", key: "notice", label: "Notice period (for example 1 month)", type: "text" },
    { group: "Availability (what recruiters look for; also given to search engines and AI tools)", key: "relocation", label: "Relocation (for example Open to relocating to the EU)", type: "text" }] },
  sections: { label: "Sections", kind: "list", fixed: true, itemLabel: "label", fields: [t("label", "Name in the navigation (and the section title)"), { key: "visible", label: "Show this section on the home page", type: "toggle" }] },
  theme: {
    label: "Appearance", kind: "object",
    fields: [
      { group: "Branding", key: "favicon", label: "Site icon (a square picture for the browser tab and the installed app; empty = the built-in one)", type: "image" },
      { group: "Branding", key: "logo", label: "Logo (replaces your name in the bottom bar; empty = the name)", type: "image" },
      { group: "Colours", key: "accentDark", label: "Accent colour in dark mode", type: "color" },
      { group: "Colours", key: "accentLight", label: "Accent colour in light mode", type: "color" },
      { group: "Home page", key: "greeting", label: "Big text before your first name (empty = the name alone)", type: "text" },
      { group: "Home page", key: "typingSpeed", label: "Typing speed of the big text", type: "range", min: 25, max: 300 },
      { group: "Home page", key: "roleSize", label: "Job title size", type: "range", min: 50, max: 160 },
      { group: "Home page", key: "avatarSize", label: "Image size on desktop", type: "range", min: 50, max: 160 },
      { group: "Home page", key: "avatarSizeMobile", label: "Image size on phones (100 = the whole cropped picture)", type: "range", min: 50, max: 160 },
      { group: "Home page", key: "heroGlow", label: "Glow behind your picture", type: "toggle" },
      { group: "Home page", key: "glowSpeed", label: "Glow pulse speed (0 = still)", type: "range", min: 0, max: 300 },
      { group: "Home page", key: "marqueeSpeed", label: "Scrolling words speed (0 = still)", type: "range", min: 0, max: 500 },
      { group: "Experience", key: "experienceWidth", label: "Width of the tree on landscape screens", type: "range", min: 50, max: 100 },
      { group: "Stack", key: "stackColumns", label: "Columns on landscape screens, such as laptops (0 = automatic, by screen width)", type: "number", max: 12 },
      { group: "Stack", key: "stackColumnsPortrait", label: "Columns on portrait screens, such as phones (0 = automatic, by screen width)", type: "number", max: 12 },
      { group: "Projects gallery", key: "gallerySize", label: "Picture size on desktop and tablet", type: "range", min: 50, max: 160 },
      { group: "Projects gallery", key: "gallerySizeMobile", label: "Picture size on phones", type: "range", min: 50, max: 160 },
      { group: "Projects gallery", key: "gallerySpeed", label: "Changing speed on desktop and tablet (0 = only by hand)", type: "range", min: 0, max: 300 },
      { group: "Projects gallery", key: "gallerySpeedMobile", label: "Rotating speed on phones (0 = only by hand)", type: "range", min: 0, max: 300 },
      { group: "Achievements", key: "achievementsSize", label: "Card size on desktop and tablet (100 = normal; smaller shows more cards per row, larger fewer)", type: "range", min: 50, max: 160 },
      { group: "Achievements", key: "achievementsSizeMobile", label: "Card size on phones", type: "range", min: 50, max: 160 },
      { group: "Code rain", key: "rain", label: "Show the code rain on the home page", type: "toggle" },
      { group: "Code rain", key: "rainStrength", label: "Brightness", type: "range", min: 10, max: 250 },
      { group: "Code rain", key: "rainSpeed", label: "Falling speed", type: "range", min: 25, max: 300 },
      { group: "Splash screen", key: "splash", label: "Show the splash screen (its text is under Splash screen)", type: "toggle" },
      { group: "Splash screen", key: "splashSpeed", label: "Speed", type: "range", min: 50, max: 300 },
      { group: "Effects", key: "clickBurst", label: "Burst of code symbols on every click", type: "toggle" },
      { group: "Effects", key: "loopSpeed", label: "Speed of the automatic highlights (stack, services, project chips)", type: "range", min: 25, max: 300 },
    ],
  },
  splash: {
    label: "Splash screen", kind: "object",
    fields: [t("command", "Command typed first (empty = none)"), t("banner", "Banner under the command (empty = none)"), area("lines", "Log lines, one per row as: Source | message (at most 16). Use {name}, {projects}, {technologies} and {time}"), t("success", "Success message at the end (empty = none)")],
  },
  counters: { label: "Counters", kind: "list", itemLabel: "title", fields: [t("title", "Title"), { key: "value", label: "Value", type: "number" }] },
  experience: {
    label: "Experience", kind: "list", itemLabel: "company",
    fields: [{ key: "employer", label: "Employer (pick from your employers: its name, logo and link are used)", type: "employerpick" }, { key: "company", label: "Company", type: "text", hideIf: (i) => !!i.employer }, t("title", "Role"), { key: "startYear", label: "Dates", type: "period" }, { key: "labels", label: "Labels", type: "tags" }, area("description", "Description"), { key: "link", label: "Link", type: "text", hideIf: (i) => !!i.employer }, { key: "logo", label: "Logo", type: "image", fetchFrom: "link", hideIf: (i) => !!i.employer }, { key: "stack", label: "Built with (pick from your stack)", type: "stackpick" }],
  },
  employers: {
    label: "Employers", kind: "list", itemLabel: "name",
    fields: [t("name", "Name"), t("link", "Website (its icon can be fetched as the logo)"), { key: "logo", label: "Logo", type: "image", fetchFrom: "link" }],
  },
  stack: { label: "Stack", kind: "list", itemLabel: "title", fields: [t("title", "Title"), { key: "years", label: "Years of experience (shown with the name; 0 = not shown)", type: "number", max: 60 }, area("description", "Description"), img("logo", "Logo"), t("link", "Link")] },
  services: { label: "Services", kind: "list", itemLabel: "title", fields: [t("title", "Title"), area("description", "Description"), img("icon", "Icon"), t("link", "Link"), t("completedWorks", "Completed works (for example 20+; empty = not shown)"), t("experience", "Experience in years (for example 4+; empty = not shown)"), { key: "projects", label: "Projects for this service (pick from your projects)", type: "projectpick" }] },
  projects: {
    label: "Projects", kind: "list", itemLabel: "title",
    fields: [t("title", "Title"), { key: "employer", label: "Built for (pick from your employers; optional)", type: "employerpick" }, area("description", "Description"), t("link", "Domain (without https://)"), t("slug", "Page address: /work/… (letters, numbers and dashes; empty = made from the title. Changing it breaks links already shared)"), { key: "sources", label: "Source code links (repositories, for example https://github.com/you/repo; empty = not shown)", type: "urllist" }, t("type", "Type, such as Utility or SaaS"), t("theme", "Theme"), { key: "pages", label: "Pages", type: "number" }, { key: "platforms", label: "Platforms, such as Web, Android, Windows (shown on the project's page)", type: "tags" }, { key: "startYear", label: "Dates", type: "period", presentLabel: "Still ongoing (present)" }, { key: "showPeriod", label: "Show the dates on the site", type: "toggle" }, { key: "tags", label: "Tags", type: "tags" }, { key: "badges", label: "Badges (coloured pills in the top right corner of the picture, at most 6)", type: "badges" }, img("image", "Cover screenshot"), { key: "gallery", label: "More images (they take turns with the cover in the gallery, and show when the project is opened)", type: "imagelist" }, { key: "stack", label: "Built with (pick from your stack)", type: "stackpick" }],
  },
  testimonials: {
    label: "Testimonials", kind: "list", itemLabel: "name",
    fields: [area("quote", "What they said"), t("name", "Name"), t("role", "Role (for example Engineering Manager)"), t("company", "Company"), img("avatar", "Photo (optional)"), t("link", "Where it can be checked, such as the LinkedIn recommendation (optional)")],
  },
  achievements: {
    label: "Achievements", kind: "list", itemLabel: "title",
    fields: [t("title", "Heading"), area("description", "Description"), img("image", "Picture (optional; upload one or paste its link)"), { key: "tags", label: "Tags (comma separated; shown as pills)", type: "tags" }, { key: "startYear", label: "Dates (optional)", type: "period", presentLabel: "Still ongoing (present)" }],
  },
  tips: {
    label: "Tips", kind: "list", itemLabel: "title",
    fields: [t("title", "Title (what was found)"), area("body", "The tip: what you found out, and how"), area("takeaway", "So… (what follows from it; shown highlighted)"), { key: "tags", label: "Tags (comma separated, such as the technology)", type: "tags" }, t("link", "Link for more (optional)"), { key: "startYear", label: "When you found out (optional)", type: "period" }],
  },
  blog: {
    label: "Blog", kind: "object",
    fields: [t("medium", "Medium username (for example @yourname), or the address of any RSS feed. Empty = no blog section"), { key: "count", label: "How many of the latest posts to show (1 to 12)", type: "number", max: 12 }],
  },
  education: {
    label: "Education", kind: "list", itemLabel: "school",
    fields: [t("school", "School"), t("degree", "Degree / qualification"), { key: "startYear", label: "Dates", type: "period" }, area("details", "Details (one point per line)")],
  },
  faq: { label: "FAQ", kind: "list", itemLabel: "question", fields: [t("question", "Question"), area("answer", "Answer")] },
  socials: {
    label: "Social links", kind: "list", itemLabel: "title",
    fields: [t("title", "Title"), { key: "icon", label: "Icon", type: "select", options: ["github", "linkedin", "instagram", "newspaper", "mail", "whatsapp"] }, t("link", "URL (for WhatsApp: https://wa.me/ then your number with country code, digits only)")],
  },
};

export const sectionOrder = Object.keys(sectionConfigs);

/** admin menu entries that edit the content of a home page section: entry -> section id */
const panelOf: Record<string, string> = { projects: "work", experience: "experience", stack: "stack", services: "services", testimonials: "testimonials", achievements: "achievements", tips: "tips", blog: "blog" };

/** the name of a menu entry: the section's name as set under Sections, else the entry's own */
export function adminLabel(key: string, sections: { id: string; label: string }[]): string {
  return sections.find((s) => s.id === panelOf[key])?.label || sectionConfigs[key]!.label;
}

/** A random id. crypto.randomUUID exists only on secure pages (https or localhost), not when the admin is opened over
 * plain http at a network address, as from a phone on the same Wi-Fi; getRandomValues works everywhere. */
export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40; // version 4
  b[8] = (b[8]! & 0x3f) | 0x80; // variant
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function blankItem(section: string): Record<string, unknown> {
  const item: Record<string, unknown> = { id: newId() };
  if (section === "experience") {
    const y = new Date().getFullYear();
    Object.assign(item, { startYear: y, startMonth: 0, endYear: y, endMonth: 0, present: true, showMonth: false });
  }
  // education may have no dates at all, so none are filled in
  if (section === "education") Object.assign(item, { period: "", startYear: 0, startMonth: 0, endYear: 0, endMonth: 0, present: false, showMonth: false });
  // a project's dates are optional too; months are offered from the start
  if (section === "projects" || section === "achievements") Object.assign(item, { period: "", startYear: 0, startMonth: 0, endYear: 0, endMonth: 0, present: false, showMonth: true });
  if (section === "tips") Object.assign(item, { period: "", startYear: 0, startMonth: 0 });
  for (const f of sectionConfigs[section]!.fields) {
    if (f.type === "period") continue;
    if (f.type === "toggle") {
      item[f.key] = true;
      continue;
    }
    item[f.key] = f.type === "number" ? 0 : f.type === "employerpick" ? "" : f.type === "tags" || f.type === "imagelist" || f.type === "badges" || f.type === "urllist" || f.type === "stackpick" || f.type === "projectpick" ? [] : f.type === "select" ? f.options![0] : "";
  }
  return item;
}
