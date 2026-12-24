import { describe, expect, test } from "bun:test";
import { windowStart } from "./serviceWindow";

describe("the window of service names", () => {
  test("everything shows when there are few", () => {
    expect(windowStart(0, 2, 3)).toBe(0);
    expect(windowStart(1, 0, 2)).toBe(0);
  });

  test("walking down moves it one name at a time, walking up likewise", () => {
    let start = 0;
    const seen: number[] = [];
    for (const chosen of [1, 2, 3, 4, 5]) seen.push((start = windowStart(start, chosen, 6)));
    expect(seen).toEqual([0, 0, 1, 2, 3]);
    for (const chosen of [4, 3, 2]) seen.push((start = windowStart(start, chosen, 6)));
    expect(seen.slice(5)).toEqual([3, 3, 2]);
  });

  test("wrapping around jumps to the other end", () => {
    expect(windowStart(3, 0, 6)).toBe(0);
    expect(windowStart(0, 5, 6)).toBe(3);
  });
});
