import { describe, expect, test } from "bun:test";
import { availabilityParts } from "./availability";

describe("availability", () => {
  const p = { available: true, workTypes: ["Full-time", "Contract"], workplace: "Remote", timezone: "", notice: "1 month", relocation: "" };
  test("only the details that are filled in are listed", () => {
    expect(availabilityParts(p)).toEqual([
      { label: "Open to", value: "Full-time, Contract" },
      { label: "Where", value: "Remote" },
      { label: "Notice", value: "1 month" },
    ]);
  });
  test("nothing is listed when not looking", () => {
    expect(availabilityParts({ ...p, available: false })).toEqual([]);
  });
});
