import { describe, expect, test } from "bun:test";
import { marqueeSeconds } from "./marquee";

describe("marqueeSeconds", () => {
  test("is 22 seconds a loop at normal speed, longer for a longer list", () => {
    expect(marqueeSeconds(10, 100)).toBe(22);
    expect(marqueeSeconds(20, 100)).toBe(44);
    expect(marqueeSeconds(4, 100)).toBe(22);
  });
  test("a higher speed takes less time; zero stands still", () => {
    expect(marqueeSeconds(10, 200)).toBe(11);
    expect(marqueeSeconds(10, 50)).toBe(44);
    expect(marqueeSeconds(10, 0)).toBe(0);
  });
});

