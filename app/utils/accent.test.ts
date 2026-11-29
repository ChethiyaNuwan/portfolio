import { describe, expect, test } from "bun:test";
import { onColor } from "./accent";

describe("onColor", () => {
  test("picks the more readable text colour for any accent", () => {
    expect(onColor("#14b8a6")).toBe("#000000");
    expect(onColor("#0f766e")).toBe("#ffffff");
    expect(onColor("#000000")).toBe("#ffffff");
    expect(onColor("#ffffff")).toBe("#000000");
    expect(onColor("#FFEE88")).toBe("#000000");
  });
});
