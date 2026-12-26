import { describe, expect, test } from "bun:test";
import { panelDefaults, sectionSchemas } from "./schemas";
import { seedContent } from "./seed";

describe("content schemas", () => {
  test("seed content satisfies every section schema", () => {
    for (const [key, schema] of Object.entries(sectionSchemas)) {
      const result = schema.safeParse((seedContent as Record<string, unknown>)[key]);
      expect(result.success, `section ${key}`).toBe(true);
    }
  });

  test("projects reject non-numeric pages", () => {
    const bad = seedContent.projects.map((p) => ({ ...p, pages: "x" }));
    expect(sectionSchemas.projects.safeParse(bad).success).toBe(false);
  });

  test("settings reject unknown cvMode", () => {
    expect(sectionSchemas.settings.safeParse({ cvMode: "pdf", cvUploadUrl: null }).success).toBe(false);
  });

  test("socials reject unknown icon", () => {
    const bad = [{ id: "1", title: "x", icon: "tiktok", link: "https://x.test" }];
    expect(sectionSchemas.socials.safeParse(bad).success).toBe(false);
  });

  test("description over 4000 chars is rejected", () => {
    const bad = seedContent.faq.map((f) => ({ ...f, answer: "a".repeat(5000) }));
    expect(sectionSchemas.faq.safeParse(bad).success).toBe(false);
  });
});

describe("redesign content model", () => {
  test("the education section exists and the seed satisfies it", () => {
    expect(sectionSchemas.education.safeParse(seedContent.education).success).toBe(true);
  });

  test("old-format profile and projects parse with defaults for the new fields", () => {
    const { phone: _p, location: _l, ...oldProfile } = seedContent.profile;
    const parsedProfile = sectionSchemas.profile.parse(oldProfile);
    expect(parsedProfile.phone).toBe("");
    expect(parsedProfile.location).toBe("");

    const oldProjects = seedContent.projects.map(({ tags: _t, gallery: _g, ...rest }) => rest);
    const parsed = sectionSchemas.projects.parse(oldProjects);
    expect(parsed[0]!.tags).toEqual([]);
    expect(parsed[0]!.gallery).toEqual([]);
  });
});

describe("structured experience dates", () => {
  const old = { id: "1", year: "Jan 2023 - Jun 2023", title: "Dev", company: "Acme", labels: [], description: "", link: "", logo: "" };

  test("a role keeps the stack picked for it, and one saved before there was a choice has none", () => {
    expect(sectionSchemas.experience.parse([old])[0]!.stack).toEqual([]);
    expect(sectionSchemas.experience.parse([{ ...old, stack: ["4", "7"] }])[0]!.stack).toEqual(["4", "7"]);
  });

  test("an entry saved with only the text is read into dates", () => {
    const [e] = sectionSchemas.experience.parse([old]);
    expect(e).toMatchObject({ startYear: 2023, startMonth: 1, endYear: 2023, endMonth: 6, present: false, showMonth: true });
    expect(e!.year).toBe("Jan 2023 - Jun 2023");
  });

  test("the text is always derived from the dates, and hiding months drops them", () => {
    const [e] = sectionSchemas.experience.parse([{ ...old, year: "ignored", startYear: 2020, startMonth: 4, endYear: 2024, endMonth: 9, present: false, showMonth: false }]);
    expect(e!.year).toBe("2020 - 2024");
    const [p] = sectionSchemas.experience.parse([{ ...old, startYear: 2022, startMonth: 3, endYear: 2022, endMonth: 0, present: true, showMonth: true }]);
    expect(p!.year).toBe("Mar 2022 - Present");
  });

  test("an out-of-range year is rejected", () => {
    expect(sectionSchemas.experience.safeParse([{ ...old, startYear: 1800, endYear: 2000 }]).success).toBe(false);
  });

  test("projects take a list of stack ids and default to none; the marquee words default to empty", () => {
    expect(sectionSchemas.projects.parse([{ ...seedContent.projects[0]!, stack: undefined }])[0]!.stack).toEqual([]);
    expect(sectionSchemas.profile.parse({ ...seedContent.profile, marquee: undefined }).marquee).toEqual([]);
  });
});

describe("theme accent", () => {
  test("accepts two hex colours and rejects anything else", () => {
    expect(sectionSchemas.theme.safeParse({ accentDark: "#ff7a1a", accentLight: "#d6006f" }).success).toBe(true);
    expect(sectionSchemas.theme.safeParse({ accentDark: "red", accentLight: "#d6006f" }).success).toBe(false);
    expect(sectionSchemas.theme.safeParse({ accentDark: "#fff", accentLight: "#d6006f" }).success).toBe(false);
    expect(sectionSchemas.theme.safeParse(seedContent.theme).success).toBe(true);
  });
});

describe("job titles", () => {
  const profile = () => ({ ...(seedContent.profile as Record<string, unknown>) });
  test("more current roles are optional and kept in order", () => {
    expect(sectionSchemas.profile.parse(profile()).moreTitles).toEqual([]);
    expect(sectionSchemas.profile.parse({ ...profile(), moreTitles: ["Tech Lead", "Open source maintainer"] }).moreTitles).toEqual(["Tech Lead", "Open source maintainer"]);
    expect(sectionSchemas.profile.safeParse({ ...profile(), moreTitles: Array(6).fill("x") }).success).toBe(false);
  });
});

describe("tips", () => {
  const tip = { id: "t1", title: "Liquibase rollbacks", body: "The rollback section is not part of the checksum.", takeaway: "Fix it any time, but test it." };
  test("a tip needs a title, and the rest is optional", () => {
    expect(sectionSchemas.tips.safeParse([tip]).success).toBe(true);
    expect(sectionSchemas.tips.safeParse([{ id: "t2", title: "" }]).success).toBe(false);
    expect(sectionSchemas.tips.parse(undefined)).toEqual([]);
  });
  test("a date is optional and becomes the text shown on the card", () => {
    const [t] = sectionSchemas.tips.parse([{ ...tip, startYear: 2025, startMonth: 3 }]);
    expect(t!.period).toBe("Mar 2025");
    expect(sectionSchemas.tips.parse([tip])[0]!.period).toBe("");
  });
});

describe("sections", () => {
  test("old data without sections gets every section in the default order", () => {
    const parsed = sectionSchemas.sections.parse(undefined);
    expect(parsed.map((s) => s.id)).toEqual(["intro", "work", "testimonials", "experience", "achievements", "stack", "services", "tips", "blog", "contact"]);
  });
  test("keeps the saved order, adds missing sections, drops unknown ones", () => {
    const parsed = sectionSchemas.sections.parse([{ id: "contact", label: "Hire me", visible: true }, { id: "nope", label: "x", visible: true }, { id: "intro", label: "Hi", visible: false }]);
    expect(parsed.map((s) => s.id).slice(0, 2)).toEqual(["contact", "intro"]);
    expect(parsed).toHaveLength(10);
  });
  test("a section added later goes after the one before it in the default order, not at the end", () => {
    const saved = ["intro", "work", "experience", "stack", "services", "contact"].map((id) => ({ id, label: id, visible: true }));
    expect(sectionSchemas.sections.parse(saved).map((s) => s.id)).toEqual(["intro", "work", "testimonials", "experience", "achievements", "stack", "services", "tips", "blog", "contact"]);
    const moved = ["contact", "services", "intro", "work", "experience", "stack"].map((id) => ({ id, label: id, visible: true }));
    expect(sectionSchemas.sections.parse(moved).map((s) => s.id)).toEqual(["contact", "services", "tips", "blog", "intro", "work", "testimonials", "experience", "achievements", "stack"]);
  });
  test("at least one section must stay shown", () => {
    const hidden = panelDefaults.map(({ id }) => ({ id, label: id, visible: false }));
    expect(sectionSchemas.sections.safeParse(hidden).success).toBe(false);
  });
});

describe("job title size", () => {
  test("starts at normal for a theme saved without it, and stays in range", () => {
    const { roleSize: _r, ...old } = seedContent.theme;
    expect(sectionSchemas.theme.parse(old).roleSize).toBe(100);
    expect(sectionSchemas.theme.safeParse({ ...old, roleSize: 400 }).success).toBe(false);
  });
});

describe("achievements", () => {
  const base = { id: "a1", title: "Best Paper" };
  test("an entry needs only a heading; the dates, picture and tags are optional", () => {
    const [a] = sectionSchemas.achievements.parse([base]);
    expect(a).toMatchObject({ description: "", image: "", tags: [], startYear: 0, period: "" });
  });
  test("the readable date is made from the picked dates", () => {
    const [a] = sectionSchemas.achievements.parse([{ ...base, startYear: 2024, startMonth: 3, showMonth: true }]);
    expect(a!.period).toBe("Mar 2024");
  });
  test("a heading is required, and old data without achievements reads as none", () => {
    expect(sectionSchemas.achievements.safeParse([{ id: "a1", title: "" }]).success).toBe(false);
    expect(sectionSchemas.achievements.parse(undefined)).toEqual([]);
  });
});
