import { describe, expect, test } from "bun:test";
import { headAnchor, layoutIntro } from "./intro";

const image = (w: number, h: number, opaque: (x: number, y: number) => boolean) => {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (opaque(x, y)) d[(y * w + x) * 4 + 3] = 255;
  return d;
};
const FALLBACK = { top: 0.15, centerX: 0.5 };

describe("headAnchor", () => {
  test("finds the top of the subject and the middle of its head", () => {
    // head: x 60..79, y 20..59; wide shoulders below
    const a = headAnchor(image(100, 100, (x, y) => (x >= 60 && x < 80 && y >= 20 && y < 60) || (y >= 70 && x >= 10)), 100, 100);
    expect(a.top).toBeCloseTo(0.2, 2);
    expect(a.centerX).toBeCloseTo(0.7, 2);
  });
  test("falls back when the image is empty or has no transparency", () => {
    expect(headAnchor(image(10, 10, () => false), 10, 10)).toEqual(FALLBACK);
    expect(headAnchor(image(10, 10, () => true), 10, 10)).toEqual(FALLBACK);
    expect(headAnchor(new Uint8ClampedArray(0), 0, 0)).toEqual(FALLBACK);
  });
});

describe("layoutIntro", () => {
  const anchor = { top: 0.145, centerX: 0.553 };
  const cases = [
    { width: 1440, height: 780, narrow: false },
    { width: 1280, height: 530, narrow: false },
    { width: 390, height: 380, narrow: true },
    { width: 360, height: 200, narrow: true },
  ];
  for (const c of cases) {
    test(`fits ${c.width}x${c.height}`, () => {
      const nameWidthAt100 = c.narrow ? 360 : 640;
      const l = layoutIntro({ ...c, nameWidthAt100, capHeight: 0.86, anchor, imageAspect: 1 });
      expect((nameWidthAt100 * l.nameFont) / 100).toBeLessThanOrEqual(c.width);
      expect(l.photoLeft + l.photoHeight * anchor.centerX).toBeCloseTo(c.width / 2, 1);
      const nameHeight = l.nameFont * 0.86 * (c.narrow ? 2 : 1) * l.nameStretch;
      const headTop = c.height - l.photoBottom - l.photoHeight * (1 - anchor.top);
      const covered = (headTop - l.nameTop) / nameHeight;
      expect(covered).toBeGreaterThanOrEqual(0.55);
      expect(covered).toBeLessThanOrEqual(0.9);
      expect(l.nameTop).toBeGreaterThanOrEqual(8);
    });
  }
});
