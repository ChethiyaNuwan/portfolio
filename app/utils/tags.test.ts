import { describe, expect, test } from "bun:test";
import { draftFor, parseTags } from "./tags";

describe("parseTags", () => {
  test("splits on commas, keeps spaces inside an entry, drops blanks", () => {
    expect(parseTags(" Web Design ,Mobile App Development,, ")).toEqual(["Web Design", "Mobile App Development"]);
  });
});

describe("draftFor", () => {
  // typing "Web Design, Apps" one character at a time must never rewrite what is in the box
  test("keeps the typed text while it still means the saved list", () => {
    let draft = "";
    for (const ch of "Web Design, Apps ") {
      draft += ch;
      expect(draftFor(draft, parseTags(draft))).toBe(draft);
    }
  });
  test("shows the saved list when it changed from outside (loading, reordering)", () => {
    expect(draftFor("old, ", ["New One", "Two"])).toBe("New One, Two");
    expect(draftFor("", ["A"])).toBe("A");
    expect(draftFor("a, b", [])).toBe("");
  });
});
