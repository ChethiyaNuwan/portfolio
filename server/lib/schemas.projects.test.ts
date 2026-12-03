import { describe, expect, test } from "bun:test";
import { sectionSchemas } from "./schemas";

describe("project badges and dates", () => {
  const old = { id: "p1", title: "Site", description: "", link: "example.com", type: "Web", theme: "Dark", pages: 3, image: "/a.png" };
  const parse = (o: object = {}) => sectionSchemas.projects.parse([{ ...old, ...o }])[0]!;

  test("a project saved before badges and dates gets none, with the dates shown once picked", () => {
    expect(parse()).toMatchObject({ badges: [], startYear: 0, period: "", showPeriod: true });
  });

  test("the text is derived from the picked dates", () => {
    expect(parse({ startYear: 2024, startMonth: 3, endYear: 2024, endMonth: 9, showMonth: true }).period).toBe("Mar 2024 - Sep 2024");
    expect(parse({ startYear: 2023, present: true, showMonth: false }).period).toBe("2023 - Present");
    expect(parse({ startYear: 2022, endYear: 0, showMonth: false }).period).toBe("2022");
  });

  test("badges need a text and a full colour", () => {
    expect(parse({ badges: [{ id: "b", label: "Live", color: "#16a34a" }] }).badges).toHaveLength(1);
    expect(() => parse({ badges: [{ id: "b", label: "", color: "#16a34a" }] })).toThrow();
    expect(() => parse({ badges: [{ id: "b", label: "Live", color: "green" }] })).toThrow();
  });

  test("saving again changes nothing", () => {
    const once = parse({ startYear: 2021, endYear: 2022, badges: [{ id: "b", label: "New", color: "#2563eb" }] });
    expect(sectionSchemas.projects.parse([once])[0]).toEqual(once);
  });
});
