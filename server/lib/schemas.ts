import { z } from "zod";
import { formatPeriod, parsePeriodText, isPeriodText } from "./period";
import { assignSlugs } from "./slugs";

const short = z.string().trim().max(200);
const long = z.string().trim().max(4000);
const url = z.string().trim().max(2000);
const percent = (min: number, max: number) => z.number().int().min(min).max(max).default(100);
const id = z.string().trim().min(1).max(64);
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #6f8bff");

export const socialIcons = ["github", "linkedin", "instagram", "newspaper", "mail", "whatsapp"] as const;

/** an employer, or "" for none: the id of an entry under Employers */
const employerRef = z.string().trim().max(64).default("");

/** the sections of the home page, in their default order, with their default names in the navigation */
export const panelDefaults = [
  { id: "intro", label: "Intro" },
  { id: "work", label: "Projects" },
  { id: "testimonials", label: "Testimonials" },
  { id: "experience", label: "Experience" },
  { id: "achievements", label: "Achievements" },
  { id: "stack", label: "Stack" },
  { id: "services", label: "Services" },
  { id: "tips", label: "Tips" },
  { id: "blog", label: "Blog" },
  { id: "contact", label: "Contact" },
] as const;
const panelIds = panelDefaults.map((p) => p.id) as [string, ...string[]];

export const sectionSchemas = {
  profile: z.object({
    name: short.min(1),
    title: short,
    /** other roles held now: they take turns with the job title on the home page */
    moreTitles: z.array(short).max(5).default([]),
    intro: long,
    email: z.email().max(200),
    avatar: url,
    /** shown instead of the desktop image on phones; empty = the desktop image */
    avatarMobile: url.default(""),
    /** the desktop image of the home page, best with the background removed (transparent); empty = avatar */
    avatarCutout: url.default(""),
    /** words in the big scrolling band on the home page; empty = job title and service names */
    marquee: z.array(short).max(20).default([]),
    phone: short.default(""),
    location: short.default(""),
    /** what recruiters screen on; an empty field is left out */
    available: z.boolean().default(true),
    availability: short.default("Available for work"),
    workTypes: z.array(short).max(10).default([]),
    workplace: short.default(""),
    timezone: short.default(""),
    notice: short.default(""),
    relocation: short.default(""),
  }),
  counters: z.array(z.object({ id, title: short, value: z.number().int().min(0).max(1_000_000) })).max(20),
  experience: z
    .array(
      z
        .preprocess(
          // entries saved before dates were structured only have the text: read the dates out of it
          (raw) => {
            const e = raw as Record<string, unknown>;
            if (e && typeof e === "object" && e.startYear === undefined) return { ...e, ...parsePeriodText(typeof e.year === "string" ? e.year : "") };
            return raw;
          },
          z.object({
        id,
        year: short.default(""),
        startYear: z.number().int().min(1950).max(2100),
        startMonth: z.number().int().min(0).max(12).default(0),
        endYear: z.number().int().min(1950).max(2100),
        endMonth: z.number().int().min(0).max(12).default(0),
        present: z.boolean().default(false),
        showMonth: z.boolean().default(true),
        title: short,
        company: short,
        labels: z.array(short).max(20),
        description: long,
        link: url,
        logo: url,
        /** ids of the stack items used in this role */
        stack: z.array(id).max(40).default([]),
        /** the employer under Employers; when set, its name, logo and link are used */
        employer: employerRef,
          }),
        )
        // the readable text is always derived from the dates
        .transform((e) => ({ ...e, year: formatPeriod(e) })),
    )
    .max(100),
  stack: z
    .array(z.object({ id, title: short, description: long, logo: url, link: url, /** 0 = not shown */ years: z.number().min(0).max(60).default(0) }))
    .max(100),
  services: z
    .array(
      z.object({
        id,
        title: short,
        description: long,
        icon: url,
        link: url,
        /** ids of the projects that show this service */
        projects: z.array(id).max(40).default([]),
        /** shown as figures beside the service; empty = not shown */
        completedWorks: short.default(""),
        experience: short.default(""),
      }),
    )
    .max(50),
  projects: z
    .array(
      z
        .object({
          id,
          title: short,
          description: long,
          link: url,
          type: short,
          theme: short,
          pages: z.number().int().min(0).max(100_000),
          /** what it runs on, such as Web or Android; shown on the project's page */
          platforms: z.array(short).max(10).default([]),
          image: url,
          tags: z.array(short).max(20).default([]),
          gallery: z.array(url).max(30).default([]),
          /** ids of the stack items used in this project */
          stack: z.array(id).max(40).default([]),
          /** the address of the project's own page, /work/<slug>; empty = made from the title */
          slug: z.string().trim().toLowerCase().max(80).regex(/^[a-z0-9-]*$/, "Use only letters, numbers and dashes").default(""),
          /** who it was built for or at: an entry under Employers */
          employer: employerRef,
          /** links to the source code (repositories); blank rows are dropped */
          sources: z.array(url).max(6).default([]).transform((a) => a.filter(Boolean)),
          /** coloured pills in the top right corner of the project's picture */
          badges: z.array(z.object({ id, label: z.string().trim().min(1, "Give every badge a text").max(40), color: hexColor })).max(6).default([]),
          /** the dates are optional: 0 = none picked. `period` is the text, derived from them */
          period: short.default(""),
          startYear: z.union([z.literal(0), z.number().int().min(1950).max(2100)]).default(0),
          startMonth: z.number().int().min(0).max(12).default(0),
          endYear: z.union([z.literal(0), z.number().int().min(1950).max(2100)]).default(0),
          endMonth: z.number().int().min(0).max(12).default(0),
          present: z.boolean().default(false),
          showMonth: z.boolean().default(true),
          /** false keeps the dates in the admin but off the site */
          showPeriod: z.boolean().default(true),
        })
        .transform((p) => ({ ...p, period: p.startYear ? formatPeriod({ ...p, endYear: p.endYear || p.startYear }) : "" })),
    )
    .max(100)
    .transform(assignSlugs),
  /** companies and clients, which projects and experience entries point at */
  employers: z
    .array(z.object({ id, name: short.min(1, "Give every employer a name"), link: url.default(""), logo: url.default("") }))
    .max(100)
    .default([]),
  testimonials: z
    .array(
      z.object({
        id,
        quote: long.min(1, "Write the quote"),
        name: short.min(1, "Give the name of the person"),
        role: short.default(""),
        company: short.default(""),
        avatar: url.default(""),
        /** where the quote can be checked, such as a LinkedIn recommendation */
        link: url.default(""),
      }),
    )
    .max(30)
    .default([]),
  /** awards, certificates and milestones; the dates are optional, like a project's */
  achievements: z
    .array(
      z
        .object({
          id,
          title: short.min(1, "Give every achievement a heading"),
          description: long.default(""),
          /** an uploaded picture or the address of one; empty = none */
          image: url.default(""),
          tags: z.array(short).max(12).default([]),
          /** 0 = no date picked. `period` is the text, derived from the dates */
          period: short.default(""),
          startYear: z.union([z.literal(0), z.number().int().min(1950).max(2100)]).default(0),
          startMonth: z.number().int().min(0).max(12).default(0),
          endYear: z.union([z.literal(0), z.number().int().min(1950).max(2100)]).default(0),
          endMonth: z.number().int().min(0).max(12).default(0),
          present: z.boolean().default(false),
          showMonth: z.boolean().default(true),
        })
        // most achievements are a single date: an end in the same year with no month picked means the same month
        .transform((a) => {
          const endYear = a.endYear || a.startYear;
          const endMonth = !a.present && endYear === a.startYear && !a.endMonth ? a.startMonth : a.endMonth;
          return { ...a, endYear, endMonth, period: a.startYear ? formatPeriod({ ...a, endYear, endMonth }) : "" };
        }),
    )
    .max(60)
    .default([]),
  /** things learned by doing: what was found, and what follows from it. The date is optional */
  tips: z
    .array(
      z
        .object({
          id,
          title: short.min(1, "Give every tip a title"),
          body: long.default(""),
          /** the "so…" line: what follows from it, shown highlighted */
          takeaway: long.default(""),
          tags: z.array(short).max(12).default([]),
          link: url.default(""),
          period: short.default(""),
          startYear: z.union([z.literal(0), z.number().int().min(1950).max(2100)]).default(0),
          startMonth: z.number().int().min(0).max(12).default(0),
        })
        .transform((t) => ({ ...t, period: t.startYear ? formatPeriod({ startYear: t.startYear, startMonth: t.startMonth, endYear: t.startYear, endMonth: t.startMonth, present: false, showMonth: true }) : "" })),
    )
    .max(100)
    .default([]),
  /** posts pulled from Medium */
  blog: z
    .object({
      /** a Medium username (@name) or the address of any RSS feed; empty = no blog section */
      medium: short.default(""),
      count: z.number().int().min(1).max(12).default(6),
    })
    .default({ medium: "", count: 6 }),
  education: z
    .array(
      z
        .preprocess(
          // entries saved before dates were structured only have the text: read the dates out of it. Text that is not
          // a date is left as written, with no dates picked
          (raw) => {
            const e = raw as Record<string, unknown>;
            if (!e || typeof e !== "object" || e.startYear !== undefined) return raw;
            const text = typeof e.period === "string" ? e.period : "";
            return { ...e, ...(isPeriodText(text) ? parsePeriodText(text) : { startYear: 0 }) };
          },
          z.object({
            id,
            school: short,
            degree: short,
            period: short.default(""),
            /** 0 = no dates picked */
            startYear: z.union([z.literal(0), z.number().int().min(1950).max(2100)]),
            startMonth: z.number().int().min(0).max(12).default(0),
            endYear: z.union([z.literal(0), z.number().int().min(1950).max(2100)]).default(0),
            endMonth: z.number().int().min(0).max(12).default(0),
            present: z.boolean().default(false),
            showMonth: z.boolean().default(false),
            details: long.default(""),
          }),
        )
        .transform((e) => (e.startYear ? { ...e, period: formatPeriod({ ...e, endYear: e.endYear || e.startYear }) } : e)),
    )
    .max(30),
  faq: z.array(z.object({ id, question: short, answer: long })).max(100),
  socials: z
    .array(z.object({ id, title: short, icon: z.enum(socialIcons), link: url }))
    .max(30),
  /** which sections the home page shows, in what order, and what each is called */
  sections: z.preprocess(
    (v) => {
      // keep the saved order, drop unknown or repeated entries, and add any section that is missing at the end
      const seen = new Set<string>();
      const out: { id: string; label: string; visible: boolean }[] = [];
      for (const s of Array.isArray(v) ? v : []) {
        if (!s || typeof s !== "object" || !panelIds.includes((s as { id: string }).id) || seen.has((s as { id: string }).id)) continue;
        seen.add((s as { id: string }).id);
        out.push(s as (typeof out)[number]);
      }
      // a section added in a later version goes after the one before it in the default order, not at the very end
      panelDefaults.forEach((d, i) => {
        if (seen.has(d.id)) return;
        const before = panelDefaults.slice(0, i).map((x) => x.id).reverse().find((x) => seen.has(x));
        const at = before ? out.findIndex((s) => s.id === before) + 1 : 0;
        out.splice(at, 0, { id: d.id, label: d.label, visible: true });
        seen.add(d.id);
      });
      return out;
    },
    z
      .array(z.object({ id: z.enum(panelIds), label: short.min(1), visible: z.boolean().default(true) }))
      .refine((a) => a.some((s) => s.visible), "Keep at least one section shown"),
  ),
  /** how the site looks and moves (admin: Appearance). Speeds and sizes are percentages of normal; speed 0 = still */
  theme: z.object({
    accentDark: hexColor,
    accentLight: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #2447ff"),
    /** the big text on the home page, before the first name */
    greeting: short.default("Hi I’m"),
    typingSpeed: percent(25, 300),
    /** the job title on the home page */
    roleSize: percent(50, 160),
    avatarSize: percent(50, 160),
    avatarSizeMobile: percent(50, 160),
    marqueeSpeed: percent(0, 500),
    /** how much of the section's width the experience tree takes in landscape */
    experienceWidth: percent(50, 100),
    /** columns of stack tiles on landscape and on portrait screens; 0 = by the screen's width */
    stackColumns: z.number().int().min(0).max(12).default(0),
    stackColumnsPortrait: z.number().int().min(0).max(12).default(0),
    gallerySize: percent(50, 160),
    gallerySizeMobile: percent(50, 160),
    /** the cards of the achievements wall: column width and text scale together */
    achievementsSize: percent(50, 160),
    achievementsSizeMobile: percent(50, 160),
    gallerySpeed: percent(0, 300),
    gallerySpeedMobile: percent(0, 300),
    rain: z.boolean().default(true),
    rainStrength: percent(10, 250),
    rainSpeed: percent(25, 300),
    splash: z.boolean().default(true),
    splashSpeed: percent(50, 300),
    clickBurst: z.boolean().default(true),
    /** a soft light in the accent colour behind the picture on the home page */
    heroGlow: z.boolean().default(true),
    /** how fast it pulses; 0 = still */
    glowSpeed: percent(0, 300),
    loopSpeed: percent(25, 300),
    /** the icon of the browser tab and the installed app; empty = the built-in one */
    favicon: url.default(""),
    /** shown in the bottom bar in place of the name; empty = the name */
    logo: url.default(""),
  }),
  /** the start-up log of the splash screen; an empty field leaves that part out */
  splash: z.object({
    command: short,
    banner: short,
    /** one log line per row, "Source | message" */
    lines: long.refine((v) => v.split("\n").filter((l) => l.trim()).length <= 16, "Use at most 16 lines"),
    success: short,
  }),
  settings: z.object({
    cvMode: z.enum(["uploaded", "generated"]),
    cvUploadUrl: url.nullable(),
  }),
} as const;

export type SectionKey = keyof typeof sectionSchemas;
export const sectionKeys = Object.keys(sectionSchemas) as SectionKey[];
export type Content = { [K in SectionKey]: z.infer<(typeof sectionSchemas)[K]> };
export type PublicContent = Omit<Content, "settings">;
