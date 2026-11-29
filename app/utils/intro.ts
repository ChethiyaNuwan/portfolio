// Geometry of the home intro: a cut-out photo in the centre with the name behind the head.

/** Where the head is inside the photo, as fractions of its height and width. */
export interface Anchor {
  top: number;
  centerX: number;
}

export const DEFAULT_ANCHOR: Anchor = { top: 0.15, centerX: 0.5 };

/** Reads the head position from the transparency of a cut-out. Falls back when there is nothing to read. */
export function headAnchor(rgba: Uint8ClampedArray, width: number, height: number): Anchor {
  const solid = (x: number, y: number) => rgba[(y * width + x) * 4 + 3]! > 127;
  let top = -1;
  for (let y = 0; y < height && top < 0; y++) for (let x = 0; x < width; x++) if (solid(x, y)) { top = y; break; }
  // no subject, or a photo without transparency (its very first row is solid from edge to edge)
  if (top < 0 || (top === 0 && Array.from({ length: width }, (_, x) => x).every((x) => solid(x, 0)))) return { ...DEFAULT_ANCHOR };
  let sum = 0;
  let count = 0;
  const end = Math.min(height, top + Math.ceil(height * 0.25));
  for (let y = top; y < end; y++) for (let x = 0; x < width; x++) if (solid(x, y)) { sum += x + 0.5; count++; }
  return { top: top / height, centerX: sum / count / width };
}

export interface IntroInput {
  width: number;
  height: number;
  /** two-line name, phone layout */
  narrow: boolean;
  /** width of the name (widest line) at a 100px font size */
  nameWidthAt100: number;
  /** height of one line of capitals as a fraction of the font size */
  capHeight: number;
  anchor: Anchor;
  /** photo width / height */
  imageAspect: number;
}

export function layoutIntro({ width, height, narrow, nameWidthAt100, capHeight, anchor, imageAspect }: IntroInput) {
  const lines = narrow ? 2 : 1;
  const nameFont = Math.min((100 * width * (narrow ? 0.9 : 0.94)) / nameWidthAt100, height * (narrow ? 0.16 : 0.36));
  const nameStretch = narrow ? 1.1 : Math.min(1.5, Math.max(1, (height * 0.34) / (nameFont * capHeight)));
  const nameHeight = nameFont * capHeight * lines * nameStretch;
  const below = 1 - anchor.top; // share of the photo from the top of the head downwards
  let photoHeight: number;
  let photoBottom = 0;
  let nameTop: number;
  if (narrow) {
    nameTop = 8;
    const headTop = nameTop + nameHeight * 0.8;
    photoHeight = Math.max(Math.min(height * 0.9, width * 1.35), (height - headTop) / below);
    photoBottom = height - headTop - photoHeight * below;
  } else {
    photoHeight = Math.min(height * 0.93, width * 0.8);
    nameTop = height - photoHeight * below - nameHeight * 0.7;
    if (nameTop < 16) {
      nameTop = 16;
      photoHeight = (height - nameTop - nameHeight * 0.7) / below;
    }
  }
  const photoLeft = width / 2 - photoHeight * imageAspect * anchor.centerX;
  return { photoHeight, photoLeft, photoBottom, nameFont, nameStretch, nameTop };
}
