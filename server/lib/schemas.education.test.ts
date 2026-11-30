import { describe, expect, test } from "bun:test";
import { sectionSchemas } from "./schemas";

describe("education dates", () => {
  const old = { id: "e1", school: "University", degree: "BSc", details: "" };
  const parse = (o: object) => sectionSchemas.education.parse([{ ...old, ...o }])[0]!;

  test("an entry saved with only the text is read into dates", () => {
    expect(parse({ period: "Mar 2018 - 2022" })).toMatchObject({ startYear: 2018, startMonth: 3, endYear: 2022, endMonth: 0, present: false });
    expect(parse({ period: "2024 - Present" })).toMatchObject({ startYear: 2024, present: true, period: "2024 - Present" });
  });

  test("the text is derived from the picked dates", () => {
    const e = parse({ period: "ignored", startYear: 2019, startMonth: 9, endYear: 2023, endMonth: 6, present: false, showMonth: true });
    expect(e.period).toBe("Sep 2019 - Jun 2023");
    expect(parse({ ...e, showMonth: false }).period).toBe("2019 - 2023");
  });

  test("text that is not a date is kept as written, with no dates picked", () => {
    for (const period of ["Expected next year", "2022 - Expected", "1890", ""]) expect(parse({ period })).toMatchObject({ startYear: 0, period });
  });

  test("saving again changes nothing", () => {
    for (const period of ["2018 - 2022", "Expected next year", ""]) {
      const once = parse({ period });
      expect(sectionSchemas.education.parse([once])[0]).toEqual(once);
    }
  });
});
