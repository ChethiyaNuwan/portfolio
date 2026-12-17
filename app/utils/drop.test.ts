import { describe, expect, test } from "bun:test";
import { dropOrder } from "./drop";

describe("the order tiles drop in", () => {
  test("goes by where a tile sits, top to bottom, not by its place in the list", () => {
    // two columns, filled one after the other, as CSS columns do
    const boxes = [{ top: 0, left: 0 }, { top: 200, left: 0 }, { top: 0, left: 300 }, { top: 200, left: 300 }];
    const [a, b, c, d] = dropOrder(boxes) as [number, number, number, number];
    expect(a).toBeLessThan(c);
    expect(c).toBeLessThan(b);
    expect(b).toBeLessThan(d);
  });

  test("nothing to order", () => {
    expect(dropOrder([])).toEqual([]);
  });
});
