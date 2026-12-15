// /resume.json: the portfolio as a JSON Resume (https://jsonresume.org/schema), for recruiting tools and AI agents that
// read résumés. It is built from the content on request in the admin and stored, so what is published only changes
// when the owner rebuilds it; the admin compares it with a fresh build to tell when it is out of date.
import { employerOf } from "./employers";
import type { PublicContent } from "./schemas";

type Content = PublicContent;
interface Dated {
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
  present: boolean;
  showMonth: boolean;
}

const externalUrl = (link: string) => (!link || link.startsWith("#") ? "" : /^https?:\/\//i.test(link) ? link : link.startsWith("/") ? "" : `https://${link}`);
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
const pad = (n: number) => String(n).padStart(2, "0");
/** ISO 8601 to the precision that is known: "2023-03" or "2023" */
const isoDate = (year: number, month: number, showMonth: boolean) => (!year ? "" : showMonth && month >= 1 && month <= 12 ? `${year}-${pad(month)}` : String(year));

function dates(d: Dated): { startDate?: string; endDate?: string } {
  if (!d.startYear) return {};
  const startDate = isoDate(d.startYear, d.startMonth, d.showMonth);
  if (d.present) return { startDate };
  return { startDate, endDate: isoDate(d.endYear || d.startYear, d.endMonth, d.showMonth) };
}

/** drops empty strings and lists so the file holds only what is known */
function compact<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined && !(Array.isArray(v) && !v.length))) as T;
}

/** where a social link points: "GitHub" from https://github.com/name, with the user name when it is in the address */
function profileOf(s: Content["socials"][number]) {
  const network = { github: "GitHub", linkedin: "LinkedIn", instagram: "Instagram", newspaper: "Medium", mail: "Email", whatsapp: "WhatsApp" }[s.icon];
  let username = "";
  try {
    const parts = new URL(s.link).pathname.split("/").filter(Boolean);
    username = (parts[0] === "in" ? parts[1] : parts[0])?.replace(/^@/, "") ?? "";
  } catch {
    // not an address
  }
  return compact({ network, username, url: s.link });
}

export function buildResume(c: Content, site: string) {
  const p = c.profile;
  const stackName = (id: string) => c.stack.find((s) => s.id === id)?.title ?? "";
  const availability = p.available
    ? compact({ status: p.availability, workTypes: p.workTypes, workplace: p.workplace, timezone: p.timezone, notice: p.notice, relocation: p.relocation })
    : { status: "Not looking for work" };

  return {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: compact({
      name: p.name,
      label: p.title,
      image: p.avatar ? (p.avatar.startsWith("/") ? `${site}${p.avatar}` : p.avatar) : "",
      email: p.email,
      phone: p.phone,
      url: `${site}/`,
      summary: oneLine(p.intro),
      location: p.location ? { city: p.location } : undefined,
      profiles: c.socials.filter((s) => /^https?:\/\//i.test(s.link)).map(profileOf),
      /** not part of the JSON Resume schema: what a recruiter needs to know first */
      availability,
    }),
    work: c.experience.map((e) =>
      compact({
        name: e.company,
        position: e.title,
        url: externalUrl(e.link),
        ...dates(e),
        summary: oneLine(e.description),
        highlights: e.labels,
        keywords: e.stack.map(stackName).filter(Boolean),
      }),
    ),
    education: c.education.map((e) =>
      compact({
        institution: e.school,
        studyType: e.degree,
        ...(e.startYear ? dates({ ...e, startYear: e.startYear, endYear: e.endYear || e.startYear }) : {}),
        courses: e.details.split("\n").map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean),
      }),
    ),
    skills: c.stack.map((s) => compact({ name: s.title, level: s.years ? `${s.years} year${s.years === 1 ? "" : "s"}` : "" })),
    projects: c.projects.map((pr) =>
      compact({
        name: pr.title,
        description: oneLine(pr.description),
        url: `${site}/work/${pr.slug}`,
        ...(pr.showPeriod ? dates(pr) : {}),
        entity: employerOf(c, pr.employer)?.name ?? "",
        type: pr.type,
        keywords: [...pr.tags, ...pr.stack.map(stackName)].filter(Boolean),
        roles: [] as string[],
        /** not part of the schema: the live site and the source code */
        live: externalUrl(pr.link),
        repositories: pr.sources.map(externalUrl).filter(Boolean),
      }),
    ),
    awards: c.achievements.map((a) => compact({ title: a.title, date: isoDate(a.startYear, a.startMonth, a.showMonth), summary: oneLine(a.description) })),
    references: c.testimonials.map((t) => compact({ name: [t.name, [t.role, t.company].filter(Boolean).join(", ")].filter(Boolean).join(" — "), reference: oneLine(t.quote) })),
    meta: { canonical: `${site}/resume.json`, version: "v1.0.0" },
  };
}

export type Resume = ReturnType<typeof buildResume>;

/** the text that is compared to tell whether the stored file is out of date (the build time aside) */
export const resumeBody = (r: unknown) => JSON.stringify({ ...(r as object), meta: { ...((r as { meta?: object }).meta ?? {}), lastModified: undefined } });
