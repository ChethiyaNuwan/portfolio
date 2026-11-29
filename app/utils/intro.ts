// Geometry of the home intro: a cut-out photo in the centre with the name behind the head.

/** Where the head is inside the photo, as fractions of its height and width. */
export interface Anchor {
  top: number;
  centerX: number;
}

export const DEFAULT_ANCHOR: Anchor = { top: 0.15, centerX: 0.5 };

/** How much the photo is blown up about the top of the head; what no longer fits runs off the bottom, where it fades. */
const ENLARGE = 1.12;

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

/** Whether a picture has see-through parts (a cut-out) or is a plain photo. */
export function isSeeThrough(rgba: Uint8ClampedArray): boolean {
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i]! <= 127) return true;
  return false;
}

/** Whether the point (as fractions of the picture) is on the subject, not on see-through ground or outside. */
export function solidAt(rgba: Uint8ClampedArray, width: number, height: number, fx: number, fy: number): boolean {
  if (fx < 0 || fy < 0 || fx >= 1 || fy >= 1) return false;
  return (rgba[(Math.floor(fy * height) * width + Math.floor(fx * width)) * 4 + 3] ?? 0) > 127;
}

export interface IntroInput {
  width: number;
  height: number;
  /** phone and portrait tablet layout */
  narrow: boolean;
  /** width of the name at a 100px font size */
  nameWidthAt100: number;
  /** height of the name as a fraction of the font size */
  capHeight: number;
  anchor: Anchor;
  /** photo width / height */
  imageAspect: number;
  /** the owner's photo size for this layout, 1 = normal */
  size?: number;
  /** phones: how far the photo may reach below its area, behind the job title (px) */
  overlap?: number;
}

export function layoutIntro({ width, height, narrow, nameWidthAt100, capHeight, anchor, imageAspect, size = 1, overlap = 0 }: IntroInput) {
  let nameFont = (100 * width * (narrow ? 0.98 : 0.94)) / nameWidthAt100;
  let nameStretch: number;
  if (narrow) {
    // phones: the one line spans the screen, so the letters are small there; make them taller to keep their presence
    nameStretch = Math.min(2, Math.max(1, (height * 0.24) / (nameFont * capHeight)));
  } else {
    nameFont = Math.min(nameFont, height * 0.36);
    nameStretch = Math.min(1.5, Math.max(1, (height * 0.34) / (nameFont * capHeight)));
  }
  const nameHeight = nameFont * capHeight * nameStretch;
  const below = 1 - anchor.top; // share of the photo from the top of the head downwards
  let photoHeight: number;
  let photoBottom = 0;
  let nameTop: number;
  if (narrow) {
    // phones: the crop decides what is seen. The whole picture, as large as the width and the room under the greeting
    // allow, standing on the bottom. Enlarged beyond that by the setting, it runs off the bottom to keep the head in view.
    const highestHead = 8 + nameHeight * 0.7;
    const ground = height + overlap; // where the picture stands, measured from the top of the area
    photoHeight = Math.min(width / imageAspect, (ground - highestHead) / below) * size;
    const sunk = Math.min(0, ground - highestHead - photoHeight * below);
    photoBottom = sunk - overlap;
    nameTop = Math.max(8, ground - sunk - photoHeight * below - nameHeight * 0.7);
  } else {
    photoHeight = Math.min(height * 0.93, width * 0.8);
    nameTop = height - photoHeight * below - nameHeight * 0.7;
    if (nameTop < 16) {
      nameTop = 16;
      photoHeight = (height - nameTop - nameHeight * 0.7) / below;
    }
    // larger: the head stays where it is against the name and the photo grows downwards.
    // smaller than normal: the photo stays on the ground, and the name comes down with the head.
    const grow = ENLARGE * Math.max(1, size);
    photoBottom -= photoHeight * (grow - 1) * below;
    photoHeight *= grow;
    if (size < 1) {
      nameTop += photoHeight * (1 - size) * below;
      photoHeight *= size;
    }
  }
  const photoLeft = width / 2 - photoHeight * imageAspect * anchor.centerX;
  return { photoHeight, photoLeft, photoBottom, nameFont, nameStretch, nameTop };
}
