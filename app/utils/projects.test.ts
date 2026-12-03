import { describe, expect, test } from "bun:test";
import { projectPeriod, projectPictures, sourceLinks } from "./projects";
import { badgeStyle } from "./badges";

describe("projects", () => {
  test("the pictures take turns cover first, without blanks or repeats", () => {
    expect(projectPictures({ image: "a", gallery: ["b", "", "a", "c"] })).toEqual(["a", "b", "c"]);
    expect(projectPictures({ image: "", gallery: [] })).toEqual([]);
  });
  test("the dates show only when picked and switched on", () => {
    expect(projectPeriod({ period: "2023 - Present", showPeriod: true })).toBe("2023 - Present");
    expect(projectPeriod({ period: "2023 - Present", showPeriod: false })).toBe("");
    expect(projectPeriod({ period: "" })).toBe("");
  });
  test("a badge's text reads on its colour; a half-typed colour falls back", () => {
    expect(badgeStyle("#f59e0b").color).toBe("#000000");
    expect(badgeStyle("#111111").color).toBe("#ffffff");
    expect(badgeStyle("#12").backgroundColor).toBe("#475569");
  });
});

describe("source links", () => {
  test("one link is just Source, with its host", () => {
    expect(sourceLinks(["github.com/me/site"])).toEqual([{ href: "https://github.com/me/site", label: "Source", host: "github" }]);
  });
  test("several are named after their repositories", () => {
    const l = sourceLinks(["https://github.com/me/site-web.git", "https://gitlab.com/me/site-api", " ", "https://example.com/code"]);
    expect(l.map((x) => [x.label, x.host])).toEqual([["site-web", "github"], ["site-api", "gitlab"], ["code", "other"]]);
  });
});
