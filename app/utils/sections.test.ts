import { describe, expect, test } from "bun:test";
import { sectionLink, shownSections } from "./sections";

const sections = ["intro", "work", "testimonials", "blog", "stack"].map((id) => ({ id, visible: id !== "stack" }));

describe("the sections in the bottom bar", () => {
  test("hidden and empty ones are left out", () => {
    const ids = (posts: number, testimonials: unknown[]) => shownSections(sections, { testimonials, achievements: [] }, posts).map((s) => s.id);
    expect(ids(0, [])).toEqual(["intro", "work"]);
    expect(ids(2, [{}])).toEqual(["intro", "work", "testimonials", "blog"]);
  });

  test("links lead to the home page, or to the contact page", () => {
    expect(["intro", "work", "contact"].map(sectionLink)).toEqual(["/", "/#work", "/contact"]);
  });
});
