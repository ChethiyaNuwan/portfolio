/** The geometry of cropping an image in the admin. Areas are fractions of the image (0 to 1). */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Corner = "nw" | "ne" | "sw" | "se";

export const FULL: Rect = { x: 0, y: 0, w: 1, h: 1 };
const MIN = 0.05;
const MAX_SIDE = 2000; // the server stores nothing larger
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const moveRect = (r: Rect, dx: number, dy: number): Rect => ({ ...r, x: clamp(r.x + dx, 0, 1 - r.w), y: clamp(r.y + dy, 0, 1 - r.h) });

/** Drags one corner; the opposite corner stays. `ratio` (width / height, in fractions) fixes the shape. */
export function resizeRect(r: Rect, corner: Corner, dx: number, dy: number, ratio?: number): Rect {
  const west = corner.endsWith("w");
  const north = corner.startsWith("n");
  const fixedX = west ? r.x + r.w : r.x;
  const fixedY = north ? r.y + r.h : r.y;
  const roomW = west ? fixedX : 1 - fixedX;
  const roomH = north ? fixedY : 1 - fixedY;
  let w = clamp(r.w + (west ? -dx : dx), MIN, roomW);
  let h = clamp(r.h + (north ? -dy : dy), MIN, roomH);
  if (ratio) {
    // follow the pointer on whichever side it moved further, then keep within the image
    if (Math.abs(dx) >= Math.abs(dy * ratio)) h = w / ratio;
    else w = h * ratio;
    const fit = Math.min(1, roomW / w, roomH / h);
    w *= fit;
    h *= fit;
  }
  return { x: west ? fixedX - w : fixedX, y: north ? fixedY - h : fixedY, w, h };
}

/** The largest centred area with that shape (width / height, in fractions). */
export function fitRatio(ratio: number): Rect {
  const w = Math.min(1, ratio);
  const h = w / ratio;
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

/** Which source pixels to copy, and the size of the picture to save. */
export function toPixels(r: Rect, imageWidth: number, imageHeight: number) {
  const sw = Math.max(1, Math.round(r.w * imageWidth));
  const sh = Math.max(1, Math.round(r.h * imageHeight));
  const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  return { sx: Math.round(r.x * imageWidth), sy: Math.round(r.y * imageHeight), sw, sh, width: Math.round(sw * scale), height: Math.round(sh * scale) };
}
