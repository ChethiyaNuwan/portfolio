import type { PublicContent } from "./schemas";
import { employerOf } from "./employers";

type Content = PublicContent;

export function normalizeSiteUrl(configured: string | undefined, requestOrigin: string): string {
  const pick = configured?.trim() || requestOrigin;
  return pick.replace(/\/+$/, "");
}

export function absoluteUrl(site: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${site}/${path.replace(/^\/+/, "")}`;
}

/** External project links are stored without a scheme (e.g. "example.com"). */
const externalUrl = (link: string) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);

/** JSON for an inline <script type="application/ld+json"> that cannot close the tag early. */
export function jsonLdScript(data: unknown): string {
  const LS = String.fromCharCode(0x2028);
  const PS = String.fromCharCode(0x2029);
  return JSON.stringify(data).replace(/</g, "\\u003c").split(LS).join("\\u2028").split(PS).join("\\u2029");
}

/** what a recruiter screens on, as one line; empty when not looking */
export function availabilityLine(p: Content["profile"]): string {
  if (!p.available) return "";
  const parts = [p.workTypes.join(", "), p.workplace, p.timezone && `time zone ${p.timezone}`, p.notice && `notice ${p.notice}`, p.relocation && `relocation: ${p.relocation}`].filter(Boolean);
  return `${p.availability || "Available for work"}${parts.length ? ` (${parts.join("; ")})` : ""}`;
}

/** a post from the blog section, for the AI files */
export interface PostLink {
  title: string;
  link: string;
  date: string;
}

export interface SeoExtras {
  /** whether /resume.json has been published */
  resume?: boolean;
  posts?: PostLink[];
}

const projectPage = (site: string, slug: string) => `${site}/work/${slug}`;
const years = (n: number) => (n ? ` (${n} yr${n === 1 ? "" : "s"})` : "");

const firstSentence = (s: string) => s.trim().split(/(?<=[.!?])\s/)[0] ?? "";
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

/** A search-result description: one line, cut at a word boundary within `max` characters. */
export function metaDescription(text: string, max = 160): string {
  const line = oneLine(text);
  if (line.length <= max) return line;
  const cut = line.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "")}…`;
}

const PAGES = [
  { path: "", name: "Home", about: "Introduction, selected work, experience, skills and contact." },
  { path: "/contact", name: "Contact", about: "Email address, social links and frequently asked questions." },
];

export function llmsTxt(c: Content, site: string, extras: SeoExtras = {}): string {
  const p = c.profile;
  const where = p.location ? ` based in ${p.location}` : "";
  const lines = [
    `# ${p.name}`,
    "",
    `> ${p.title}${where}. ${oneLine(p.intro)}`,
    "",
    `Contact: ${p.email}. This is a personal portfolio website; the pages below describe the person, their work and how to get in touch.`,
    ...(availabilityLine(p) ? ["", `Availability: ${availabilityLine(p)}.`] : []),
    "",
    "## Pages",
    ...PAGES.map((pg) => `- [${pg.name}](${site}${pg.path || "/"}): ${pg.about}`),
    "",
  ];
  if (c.projects.length) {
    lines.push("## Work", ...c.projects.map((pr) => `- [${pr.title}](${projectPage(site, pr.slug)}): ${firstSentence(pr.description)}`), "");
  }
  lines.push(
    "## Optional",
    `- [Full content](${site}/llms-full.txt): the complete portfolio as one Markdown document`,
    `- [Résumé (PDF)](${site}/cv): downloadable CV`,
    ...(extras.resume ? [`- [Résumé (JSON)](${site}/resume.json): the same in the JSON Resume format, for tools`] : []),
    "",
  );
  return lines.join("\n");
}

export function llmsFullTxt(c: Content, site: string, extras: SeoExtras = {}): string {
  const p = c.profile;
  const out: string[] = [`# ${p.name}`, "", `${p.title}`, ""];
  out.push(oneLine(p.intro), "");
  out.push("## Contact", `- Email: ${p.email}`);
  if (p.phone) out.push(`- Phone: ${p.phone}`);
  if (p.location) out.push(`- Location: ${p.location}`);
  for (const s of c.socials) out.push(`- ${s.title}: ${s.link}`);
  out.push(`- Website: ${site}/`, "");
  if (availabilityLine(p)) out.push("## Availability", availabilityLine(p), "");

  if (c.experience.length) {
    out.push("## Experience");
    for (const e of c.experience) {
      out.push(`### ${e.title}, ${e.company} (${e.year})`);
      if (e.labels.length) out.push(`Focus: ${e.labels.join(", ")}`);
      out.push(oneLine(e.description), "");
    }
  }
  if (c.stack.length) out.push("## Skills", c.stack.map((s) => `${s.title}${years(s.years)}`).join(", "), "");
  if (c.education.length) {
    out.push("## Education");
    for (const e of c.education) out.push(`- ${e.degree}, ${e.school} (${e.period})${e.details ? `: ${oneLine(e.details)}` : ""}`);
    out.push("");
  }
  if (c.projects.length) {
    out.push("## Projects");
    for (const pr of c.projects) {
      const em = employerOf(c, pr.employer);
      out.push(`### ${pr.title}`, `- Page: ${projectPage(site, pr.slug)}`, `- Link: ${externalUrl(pr.link)}`, ...(em ? [`- For: ${em.name}`] : []), `- Type: ${pr.type}${pr.tags.length ? ` (${pr.tags.join(", ")})` : ""}`, ...(pr.platforms?.length ? [`- Platforms: ${pr.platforms.join(", ")}`] : []), ...(pr.showPeriod && pr.period ? [`- When: ${pr.period}`] : []), ...(pr.sources.length ? [`- Source: ${pr.sources.map(externalUrl).join(", ")}`] : []), oneLine(pr.description), "");
    }
  }
  if (c.services.length) {
    out.push("## Services");
    for (const s of c.services) {
      const figures = [s.completedWorks && `completed works ${s.completedWorks}`, s.experience && `experience ${s.experience} years`].filter(Boolean);
      out.push(`- ${s.title}: ${oneLine(s.description)}${figures.length ? ` (${figures.join(", ")})` : ""}`);
    }
    out.push("");
  }
  if (c.achievements.length) {
    out.push("## Achievements");
    for (const a of c.achievements) out.push(`- ${a.title}${a.period ? ` (${a.period})` : ""}${a.description ? `: ${oneLine(a.description)}` : ""}${a.tags.length ? ` [${a.tags.join(", ")}]` : ""}`);
    out.push("");
  }
  if (c.tips.length) {
    out.push("## Tips");
    for (const t of c.tips) out.push(`- ${t.title}${t.body ? `: ${oneLine(t.body)}` : ""}${t.takeaway ? ` So: ${oneLine(t.takeaway)}` : ""}${t.tags.length ? ` [${t.tags.join(", ")}]` : ""}`);
    out.push("");
  }
  if (c.testimonials.length) {
    out.push("## Testimonials");
    for (const t of c.testimonials) out.push(`> ${oneLine(t.quote)}`, `— ${[t.name, t.role, t.company].filter(Boolean).join(", ")}`, "");
  }
  if (extras.posts?.length) {
    out.push("## Writing");
    for (const post of extras.posts) out.push(`- [${post.title}](${post.link})${post.date ? ` (${post.date.slice(0, 10)})` : ""}`);
    out.push("");
  }
  if (c.faq.length) {
    out.push("## FAQ");
    for (const f of c.faq) out.push(`### ${f.question}`, oneLine(f.answer), "");
  }
  out.push(`Résumé (PDF): ${site}/cv`, ...(extras.resume ? [`Résumé (JSON Resume): ${site}/resume.json`] : []), "");
  return out.join("\n");
}

const xmlEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function sitemapXml(site: string, updatedAt?: number, projects: { slug: string }[] = []): string {
  // every public page is built from the same editable content, so they share one last-modified date
  const lastmod = updatedAt ? `<lastmod>${new Date(updatedAt).toISOString()}</lastmod>` : "";
  const paths = [...PAGES.map((pg) => pg.path || "/"), ...projects.map((pr) => `/work/${pr.slug}`)];
  const urls = paths.map((path) => `  <url><loc>${xmlEscape(site + path)}</loc>${lastmod}</url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(site: string): string {
  return ["User-agent: *", "Allow: /", "Allow: /llms.txt", "Allow: /llms-full.txt", "Allow: /resume.json", "Disallow: /admin", "Disallow: /api/", "", `Sitemap: ${site}/sitemap.xml`, ""].join("\n");
}

const CTX = "https://schema.org";

function organization(name: string, link: string, logo: string, site: string) {
  const url = link && !link.startsWith("/") && !link.startsWith("#") ? externalUrl(link) : "";
  return { "@type": "Organization", name, ...(url ? { url } : {}), ...(logo ? { logo: absoluteUrl(site, logo) } : {}) };
}

/** ISO date of a project's start or end, to the month when months are shown */
function isoOf(year: number, month: number, showMonth: boolean) {
  return year ? (showMonth && month ? `${year}-${String(month).padStart(2, "0")}` : String(year)) : "";
}

/** One project as schema.org data: the work, who it was for, when, and its source code. */
export function projectJsonLd(c: Content, pr: Content["projects"][number], site: string): object {
  const em = employerOf(c, pr.employer);
  const start = pr.showPeriod ? isoOf(pr.startYear, pr.startMonth, pr.showMonth) : "";
  const end = pr.showPeriod && !pr.present ? isoOf(pr.endYear || pr.startYear, pr.endMonth, pr.showMonth) : "";
  const stack = pr.stack.map((id) => c.stack.find((s) => s.id === id)?.title).filter(Boolean);
  return {
    "@type": "CreativeWork",
    "@id": `${projectPage(site, pr.slug)}#work`,
    name: pr.title,
    description: oneLine(pr.description),
    url: projectPage(site, pr.slug),
    ...(pr.link ? { sameAs: externalUrl(pr.link) } : {}),
    image: [pr.image, ...pr.gallery].filter(Boolean).map((i) => absoluteUrl(site, i)),
    genre: pr.type,
    keywords: [...pr.tags, ...stack].join(", "),
    author: { "@id": `${site}/#person` },
    ...(em ? { sourceOrganization: organization(em.name, em.link, em.logo, site) } : {}),
    ...(start ? { dateCreated: start, temporalCoverage: `${start}/${end || ".."}` } : {}),
    ...(pr.sources.length ? { hasPart: pr.sources.map((u) => ({ "@type": "SoftwareSourceCode", codeRepository: externalUrl(u), ...(stack.length ? { programmingLanguage: stack } : {}) })) } : {}),
  };
}

/** The page of one project: the work itself, and where it sits in the site. */
export function projectPageJsonLd(c: Content, pr: Content["projects"][number], site: string): object[] {
  return [
    { "@context": CTX, ...projectJsonLd(c, pr, site) },
    {
      "@context": CTX,
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${site}/` },
        { "@type": "ListItem", position: 2, name: "Projects", item: `${site}/#work` },
        { "@type": "ListItem", position: 3, name: pr.title, item: projectPage(site, pr.slug) },
      ],
    },
  ];
}

/** The home page is a profile page about the person (what search engines look for on a portfolio). */
export function profilePageJsonLd(site: string, updatedAt?: number): object {
  return { "@context": CTX, "@type": "ProfilePage", "@id": `${site}/#profile`, url: `${site}/`, mainEntity: { "@id": `${site}/#person` }, ...(updatedAt ? { dateModified: new Date(updatedAt).toISOString() } : {}) };
}

export function personJsonLd(c: Content, site: string): object {
  const p = c.profile;
  const current = c.experience.find((e) => e.present);
  return {
    "@context": CTX,
    "@type": "Person",
    "@id": `${site}/#person`,
    name: p.name,
    jobTitle: p.title,
    description: oneLine(p.intro),
    url: `${site}/`,
    image: absoluteUrl(site, p.avatar),
    email: `mailto:${p.email}`,
    ...(p.phone ? { telephone: p.phone } : {}),
    ...(p.location ? { address: { "@type": "PostalAddress", addressLocality: p.location } } : {}),
    sameAs: c.socials.map((s) => s.link).filter((u) => /^https?:\/\//i.test(u)),
    knowsAbout: c.stack.map((s) => s.title),
    ...(c.education.length ? { alumniOf: c.education.map((e) => ({ "@type": "EducationalOrganization", name: e.school })) } : {}),
    ...(current ? { worksFor: organization(current.company, current.link, current.logo, site) } : {}),
  };
}

export function websiteJsonLd(c: Content, site: string): object {
  return {
    "@context": CTX,
    "@type": "WebSite",
    "@id": `${site}/#website`,
    url: `${site}/`,
    name: `${c.profile.name} • Portfolio`,
    description: oneLine(c.profile.intro),
    inLanguage: "en",
    author: { "@id": `${site}/#person` },
  };
}

export function projectsJsonLd(c: Content, site: string): object {
  return {
    "@context": CTX,
    "@type": "ItemList",
    name: `Projects by ${c.profile.name}`,
    itemListElement: c.projects.map((pr, i) => ({ "@type": "ListItem", position: i + 1, item: projectJsonLd(c, pr, site) })),
  };
}

export function faqJsonLd(c: Content): object {
  return {
    "@context": CTX,
    "@type": "FAQPage",
    mainEntity: c.faq.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
}
