import { describe, expect, test } from "bun:test";
import { projectPeriod, projectPictures } from "./projects";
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
