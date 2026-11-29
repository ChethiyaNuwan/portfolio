import { describe, expect, test } from "bun:test";
import { decodeFrame, splitRole } from "./decode";

describe("decodeFrame", () => {
  test("keeps settled characters and spaces, scrambles the rest, never changes length", () => {
    const f = decodeFrame("AB C", 1, () => 0);
    expect(f).toHaveLength(4);
    expect(f[0]).toBe("A");
    expect(f[2]).toBe(" ");
    expect(f[1]).not.toBe("B");
  });
  test("is the real text once everything has settled", () => {
    expect(decodeFrame("Engineer", 8, () => 0.5)).toBe("Engineer");
  });
});

describe("splitRole", () => {
  test("puts the last word in the pill", () => {
    expect(splitRole("Fullstack Engineer")).toEqual({ lead: "Fullstack", pill: "Engineer" });
    expect(splitRole("  Senior  Software Engineer ")).toEqual({ lead: "Senior Software", pill: "Engineer" });
    expect(splitRole("Developer")).toEqual({ lead: "", pill: "Developer" });
    expect(splitRole("")).toEqual({ lead: "", pill: "" });
  });
});
