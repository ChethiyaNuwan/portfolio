import { describe, expect, test } from "bun:test";
import { FULL, fitRatio, moveRect, resizeRect, toPixels } from "./crop";

const close = (a: object, b: object) => {
  for (const [k, v] of Object.entries(b)) expect((a as Record<string, number>)[k]).toBeCloseTo(v as number, 5);
};

describe("moveRect", () => {
  test("moves, but never outside the image", () => {
    const r = { x: 0.2, y: 0.2, w: 0.5, h: 0.5 };
    close(moveRect(r, 0.1, -0.1), { x: 0.3, y: 0.1, w: 0.5, h: 0.5 });
    close(moveRect(r, 9, -9), { x: 0.5, y: 0, w: 0.5, h: 0.5 });
  });
});

describe("resizeRect", () => {
  test("drags one corner and keeps the opposite one", () => {
    close(resizeRect(FULL, "se", -0.4, -0.5), { x: 0, y: 0, w: 0.6, h: 0.5 });
    close(resizeRect(FULL, "nw", 0.25, 0.5), { x: 0.25, y: 0.5, w: 0.75, h: 0.5 });
  });
  test("stops at the image edge and at a smallest size", () => {
    close(resizeRect(FULL, "se", 5, 5), FULL);
    const tiny = resizeRect(FULL, "se", -5, -5);
    expect(tiny.w).toBeCloseTo(0.05, 5);
    expect(tiny.h).toBeCloseTo(0.05, 5);
  });
  test("keeps a fixed shape (width over height, in image fractions) inside the image", () => {
    const r = resizeRect({ x: 0.5, y: 0.5, w: 0.2, h: 0.4 }, "se", 1, 0, 0.5);
    close(r, { x: 0.5, y: 0.5, w: 0.25, h: 0.5 });
  });
});

describe("fitRatio", () => {
  test("is the largest centred area of that shape", () => {
    // a square cut from a picture twice as wide as high: ratio in fractions is 0.5
    close(fitRatio(0.5), { x: 0.25, y: 0, w: 0.5, h: 1 });
    close(fitRatio(2), { x: 0, y: 0.25, w: 1, h: 0.5 });
  });
});

describe("toPixels", () => {
  test("converts to whole source pixels and the size to save, at most 2000 on the long side", () => {
    expect(toPixels({ x: 0.25, y: 0, w: 0.5, h: 1 }, 800, 400)).toEqual({ sx: 200, sy: 0, sw: 400, sh: 400, width: 400, height: 400 });
    expect(toPixels(FULL, 4000, 3000)).toMatchObject({ sw: 4000, sh: 3000, width: 2000, height: 1500 });
  });
});
