import { describe, expect, test } from "bun:test";
import { headAnchor, isSeeThrough, layoutIntro, solidAt } from "./intro";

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
      const nameWidthAt100 = 640;
      const l = layoutIntro({ ...c, nameWidthAt100, capHeight: 0.86, anchor, imageAspect: 1 });
      expect((nameWidthAt100 * l.nameFont) / 100).toBeLessThanOrEqual(c.width);
      expect(l.photoLeft + l.photoHeight * anchor.centerX).toBeCloseTo(c.width / 2, 1);
      const nameHeight = l.nameFont * 0.86 * l.nameStretch;
      const headTop = c.height - l.photoBottom - l.photoHeight * (1 - anchor.top);
      const covered = (headTop - l.nameTop) / nameHeight;
      expect(covered).toBeGreaterThanOrEqual(0.55);
      expect(covered).toBeLessThanOrEqual(0.9);
      expect(l.nameTop).toBeGreaterThanOrEqual(8);
      // enlarged: the photo runs past the bottom of its area, never leaving a gap under it
      if (c.narrow) expect(l.photoBottom).toBe(0);
      else expect(l.photoBottom).toBeLessThan(0);
    });
  }
});

describe("layoutIntro photo size", () => {
  const input = { width: 1440, height: 780, narrow: false, nameWidthAt100: 640, capHeight: 0.86, anchor: { top: 0.145, centerX: 0.553 }, imageAspect: 1 };
  const headTop = (l: ReturnType<typeof layoutIntro>) => 780 - l.photoBottom - l.photoHeight * (1 - 0.145);
  const normal = layoutIntro(input);

  test("is normal unless set", () => {
    expect(layoutIntro({ ...input, size: 1 })).toEqual(normal);
  });
  test("larger grows downwards from the head", () => {
    const l = layoutIntro({ ...input, size: 1.3 });
    expect(l.photoHeight).toBeCloseTo(normal.photoHeight * 1.3, 3);
    expect(headTop(l)).toBeCloseTo(headTop(normal), 3);
  });
  test("smaller leaves no gap underneath, and the name comes down with the head", () => {
    const l = layoutIntro({ ...input, size: 0.6 });
    expect(l.photoHeight).toBeCloseTo(normal.photoHeight * 0.6, 3);
    expect(l.photoBottom).toBeLessThanOrEqual(0);
    expect(headTop(l) - l.nameTop).toBeCloseTo(headTop(normal) - normal.nameTop, 3);
  });
});

describe("isSeeThrough", () => {
  test("tells a cut-out from a plain photo", () => {
    expect(isSeeThrough(image(4, 4, () => true))).toBe(false);
    expect(isSeeThrough(image(4, 4, (x) => x > 0))).toBe(true);
    expect(isSeeThrough(new Uint8ClampedArray(0))).toBe(false);
  });
});

describe("solidAt", () => {
  const half = image(10, 10, (x) => x >= 5); // right half solid
  test("is true only over the subject", () => {
    expect(solidAt(half, 10, 10, 0.75, 0.5)).toBe(true);
    expect(solidAt(half, 10, 10, 0.25, 0.5)).toBe(false);
  });
  test("is false outside the picture", () => {
    expect(solidAt(half, 10, 10, 1.2, 0.5)).toBe(false);
    expect(solidAt(half, 10, 10, 0.75, -0.1)).toBe(false);
  });
});

describe("layoutIntro name on phones", () => {
  const at = (width: number, height: number) => layoutIntro({ width, height, narrow: true, nameWidthAt100: 640, capHeight: 0.86, anchor: { top: 0.145, centerX: 0.553 }, imageAspect: 1 });

  for (const [width, height] of [[390, 420], [430, 480], [360, 200]] as const) {
    test(`the whole line spans the width at ${width}x${height}, the letters made taller`, () => {
      const l = at(width, height);
      expect((640 * l.nameFont) / 100 / width).toBeCloseTo(0.98, 2);
      expect(l.nameStretch).toBeGreaterThanOrEqual(1);
      expect(l.nameStretch).toBeLessThanOrEqual(2);
    });
  }
});

describe("layoutIntro photo on phones", () => {
  const anchor = { top: 0.145, centerX: 0.5 };
  const at = (imageAspect: number, size?: number) => layoutIntro({ width: 390, height: 460, narrow: true, nameWidthAt100: 640, capHeight: 0.86, anchor, imageAspect, size });

  for (const aspect of [0.6, 1, 1.6]) {
    test(`shows the whole picture as cropped (shape ${aspect}), standing on the bottom`, () => {
      const l = at(aspect);
      expect(l.photoBottom).toBe(0);
      expect(l.photoHeight * aspect).toBeLessThanOrEqual(390.01);
      expect(l.photoHeight).toBeLessThanOrEqual(460);
      // as large as that allows: it touches the width, or the head reaches up to the greeting
      const nameHeight = l.nameFont * 0.86 * l.nameStretch;
      const widthFull = Math.abs(l.photoHeight * aspect - 390) < 0.01;
      const heightFull = Math.abs(460 - l.photoHeight * (1 - anchor.top) - 8 - nameHeight * 0.7) < 0.01;
      expect(widthFull || heightFull).toBe(true);
    });
  }
  test("its own size makes it smaller on the ground, or larger with the head kept in view", () => {
    expect(at(1, 0.6).photoHeight).toBeCloseTo(at(1).photoHeight * 0.6, 3);
    expect(at(1, 0.6).photoBottom).toBe(0);
    const big = at(0.6, 1.5);
    expect(big.photoHeight).toBeCloseTo(at(0.6).photoHeight * 1.5, 3);
    const headTop = 460 - big.photoBottom - big.photoHeight * (1 - anchor.top);
    expect(headTop).toBeGreaterThan(big.nameTop);
    expect(big.nameTop).toBeGreaterThanOrEqual(8);
  });
});

describe("layoutIntro photo reaching under the job title", () => {
  const input = { width: 390, height: 400, narrow: true, nameWidthAt100: 640, capHeight: 0.86, anchor: { top: 0.145, centerX: 0.5 }, imageAspect: 0.7 };
  test("stands that much below its area and grows by that room, leaving the name's shape alone", () => {
    const plain = layoutIntro(input);
    const l = layoutIntro({ ...input, overlap: 60 });
    expect(l.photoBottom).toBeCloseTo(-60, 3);
    expect(l.photoHeight).toBeCloseTo(plain.photoHeight + 60 / (1 - 0.145), 3);
    expect([l.nameFont, l.nameStretch, l.nameTop]).toEqual([plain.nameFont, plain.nameStretch, plain.nameTop]);
  });
  test("is for phones only", () => {
    expect(layoutIntro({ ...input, narrow: false, overlap: 60 })).toEqual(layoutIntro({ ...input, narrow: false }));
  });
});
