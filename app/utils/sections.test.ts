import { describe, expect, test } from "bun:test";
import { sectionLink, shownSections } from "./sections";

const sections = ["intro", "work", "testimonials", "blog", "stack"].map((id) => ({ id, visible: id !== "stack" }));

describe("the sections in the bottom bar", () => {
  test("hidden and empty ones are left out", () => {
    const ids = (posts: number, testimonials: unknown[]) => shownSections(sections, { testimonials, achievements: [], tips: [] }, posts).map((s) => s.id);
    expect(ids(0, [])).toEqual(["intro", "work"]);
    expect(ids(2, [{}])).toEqual(["intro", "work", "testimonials", "blog"]);
  });

  test("tips show only when there are some", () => {
    const withTips = [...sections, { id: "tips", visible: true }];
    expect(shownSections(withTips, { testimonials: [{}], achievements: [], tips: [] }, 2).map((s) => s.id)).not.toContain("tips");
    expect(shownSections(withTips, { testimonials: [{}], achievements: [], tips: [{}] }, 2).map((s) => s.id)).toContain("tips");
  });

  test("links lead to the home page, or to the contact page", () => {
    expect(["intro", "work", "contact"].map(sectionLink)).toEqual(["/", "/#work", "/contact"]);
  });
});
