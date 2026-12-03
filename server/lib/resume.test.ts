import { describe, expect, test } from "bun:test";
import { buildResume, resumeBody } from "./resume";
import { seedContent } from "./seed";
import { openStore } from "./db";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { settings: _s, ...content } = seedContent;
const site = "https://me.dev";

describe("JSON résumé", () => {
  test("dates are ISO, to the month only when months are shown; a role still going has no end", () => {
    const role = { ...content.experience[0]!, startYear: 2022, startMonth: 3, endYear: 2024, endMonth: 6, present: false, showMonth: true };
    const r = buildResume({ ...content, experience: [role, { ...role, present: true, showMonth: false }] }, site);
    expect(r.work[0]).toMatchObject({ startDate: "2022-03", endDate: "2024-06" });
    expect(r.work[1]).toMatchObject({ startDate: "2022" });
    expect(r.work[1]).not.toHaveProperty("endDate");
  });

  test("projects link to their own page, name their employer and repositories, and hide dates switched off", () => {
    const pr = { ...content.projects[0]!, employer: "e", sources: ["github.com/me/x"], startYear: 2023, startMonth: 0, endYear: 2023, endMonth: 0, showMonth: false, showPeriod: false };
    const r = buildResume({ ...content, employers: [{ id: "e", name: "Acme", link: "", logo: "" }], projects: [pr] }, site);
    expect(r.projects[0]).toMatchObject({ url: `${site}/work/${pr.slug}`, entity: "Acme", repositories: ["https://github.com/me/x"] });
    expect(r.projects[0]).not.toHaveProperty("startDate");
  });

  test("skills carry their years; availability is stated", () => {
    const r = buildResume({ ...content, stack: [{ ...content.stack[0]!, years: 4 }, { ...content.stack[1]!, years: 0 }], profile: { ...content.profile, available: true, workTypes: ["Full-time"], timezone: "UTC+5:30" } }, site);
    expect(r.skills[0]).toEqual({ name: content.stack[0]!.title, level: "4 years" });
    expect(r.skills[1]).toEqual({ name: content.stack[1]!.title });
    expect(r.basics.availability).toMatchObject({ status: "Available for work", workTypes: ["Full-time"], timezone: "UTC+5:30" });
  });

  test("the build time does not count as a change", () => {
    const r = buildResume(content, site);
    expect(resumeBody({ ...r, meta: { ...r.meta, lastModified: "2026-01-01" } })).toBe(resumeBody(r));
    expect(resumeBody(buildResume({ ...content, profile: { ...content.profile, title: "Other" } }, site))).not.toBe(resumeBody(r));
  });
});

describe("stored documents", () => {
  test("are kept apart from the content: saving one is not a content change", () => {
    const dir = mkdtempSync(join(tmpdir(), "docs-"));
    const store = openStore(dir);
    const v = store.version();
    expect(store.getDocument("resume.json")).toBeUndefined();
    store.saveDocument("resume.json", "{}");
    expect(store.getDocument("resume.json")?.value).toBe("{}");
    expect(store.version()).toBe(v);
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });
});
