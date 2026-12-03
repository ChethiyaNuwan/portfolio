// The pictures shown when a link to the site is shared (LinkedIn, Slack, X, messages): one for the home page and one
// for each project page, 1200×630. Text is drawn as shapes from the bundled fonts (fontkit), so the picture is the same
// on every server and needs no fonts installed.
import * as fontkit from "fontkit";
import sharp from "sharp";
import { onColor } from "../../app/utils/accent";
import { employerOf } from "./employers";
import type { PublicContent } from "./schemas";

type Content = PublicContent;
export interface OgFonts {
  display: fontkit.Font;
  medium: fontkit.Font;
  bold: fontkit.Font;
}
/** reads a picture of the site (or of another site) as bytes; null when it cannot be had */
export type ImageLoader = (src: string) => Promise<Uint8Array | null>;

export const OG = { width: 1200, height: 630 };
const PAD = 72;
const BG = "#0c0d10";
const INK = "#f5f6f8";
const MUTED = "#a1a6b0";
const LINE = "#2a2d35";
/** the footer line (name and address) sits on the bottom; everything else has to end above this */
const FOOT = OG.height - PAD + 10;
const CONTENT_END = FOOT - 62;

export const loadFont = (data: Uint8Array) => fontkit.create(Buffer.from(data)) as fontkit.Font;

interface Run {
  d: string;
  width: number;
}

/** a line of text as one SVG path, its left end at x and its baseline at y. Characters the font lacks are left out. */
function run(font: fontkit.Font, text: string, x: number, y: number, size: number): Run {
  const layout = font.layout(text);
  const scale = size / font.unitsPerEm;
  let pen = 0;
  let d = "";
  layout.glyphs.forEach((g, i) => {
    const pos = layout.positions[i]!;
    if (g.id !== 0) d += g.path.scale(scale, -scale).translate(x + (pen + pos.xOffset) * scale, y - pos.yOffset * scale).toSVG();
    pen += pos.xAdvance;
  });
  return { d, width: pen * scale };
}

const widthOf = (font: fontkit.Font, text: string, size: number) => run(font, text, 0, 0, size).width;

/** the largest size (down to `min`) at which the text fits the width */
function fit(font: fontkit.Font, text: string, width: number, max: number, min: number): number {
  let size = max;
  while (size > min && widthOf(font, text, size) > width) size -= 2;
  return size;
}

/** words wrapped into at most `lines` lines of the width; the last is cut short with an ellipsis */
function wrap(font: fontkit.Font, text: string, width: number, size: number, lines: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (widthOf(font, next, size) <= width || !line) line = next;
    else {
      out.push(line);
      line = word;
    }
  }
  if (line) out.push(line);
  if (out.length <= lines) return out;
  const kept = out.slice(0, lines);
  let last = kept[lines - 1]!;
  while (last && widthOf(font, `${last}…`, size) > width) last = last.slice(0, -1).trimEnd();
  kept[lines - 1] = `${last}…`;
  return kept;
}

const path = (r: Run, fill: string) => (r.d ? `<path d="${r.d}" fill="${fill}"/>` : "");

/** a rounded label: accent fill, text in whichever of black or white reads on it */
function pill(fonts: OgFonts, text: string, x: number, y: number, accent: string): { svg: string; width: number } {
  const size = 24;
  const t = run(fonts.bold, text.toUpperCase(), x + 22, y + 34, size);
  const width = t.width + 44;
  return { svg: `<rect x="${x}" y="${y}" width="${width}" height="50" rx="25" fill="${accent}"/>${path(t, onColor(accent))}`, width };
}

function frame(accent: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG.width}" height="${OG.height}" viewBox="0 0 ${OG.width} ${OG.height}">
<defs><radialGradient id="glow" cx="85%" cy="15%" r="70%"><stop offset="0" stop-color="${accent}" stop-opacity="0.30"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient></defs>
<rect width="100%" height="100%" fill="${BG}"/><rect width="100%" height="100%" fill="url(#glow)"/>
<rect x="0" y="${OG.height - 10}" width="${OG.width}" height="10" fill="${accent}"/>${body}</svg>`;
}

const domainOf = (site: string) => site.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** a picture made to cover a box, with rounded corners and a hairline edge */
async function framedShot(bytes: Uint8Array, w: number, h: number, radius: number): Promise<Buffer> {
  const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${radius}" fill="#fff"/></svg>`);
  const edge = Buffer.from(`<svg width="${w}" height="${h}"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${radius - 1}" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="2"/></svg>`);
  return sharp(bytes).resize(w, h, { fit: "cover", position: "top" }).composite([{ input: mask, blend: "dest-in" }, { input: edge }]).png().toBuffer();
}

async function encode(svg: string, layers: sharp.OverlayOptions[]): Promise<Buffer> {
  return sharp(Buffer.from(svg)).composite(layers).png({ compressionLevel: 9 }).toBuffer();
}

/** The home page: the name, the job title, availability, top skills, and the photo. */
export async function homeCard(c: Content, site: string, fonts: OgFonts, load: ImageLoader): Promise<Buffer> {
  const accent = c.theme.accentDark;
  const p = c.profile;
  const photoSrc = p.avatarCutout || p.avatar;
  const photo = photoSrc ? await load(photoSrc) : null;
  const cutout = !!p.avatarCutout && !!photo;
  const textWidth = photo ? 640 : OG.width - PAD * 2;

  let body = "";
  let y = PAD;
  if (p.available && p.availability) {
    const tag = pill(fonts, p.availability, PAD, y, accent);
    body += tag.svg;
    y += 50;
  }
  const name = p.name.toUpperCase();
  const words = name.split(/\s+/);
  // two lines when the name has two words or more, so it can be larger
  const lines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : [name];
  const skills = c.stack.slice(0, 6).map((s) => s.title);
  const top = y + 30;
  // the largest name that fits the width and leaves room below for the title and skills
  let size = Math.min(...lines.map((l) => fit(fonts.display, l, textWidth, 150, 56)));
  const below = 56 + (skills.length ? 50 : 0);
  while (size > 56 && top + lines.length * size * 0.95 + below > CONTENT_END) size -= 2;
  y = top;
  for (const l of lines) {
    y += size * 0.95;
    body += path(run(fonts.display, l, PAD, y, size), INK);
  }
  y += 56;
  const titleSize = fit(fonts.bold, p.title, textWidth, 40, 26);
  body += path(run(fonts.bold, p.title, PAD, y, titleSize), accent);
  if (skills.length) {
    const line = wrap(fonts.medium, skills.join("  ·  "), textWidth, 28, 1)[0]!;
    body += path(run(fonts.medium, line, PAD, y + 50, 28), MUTED);
  }
  body += path(run(fonts.medium, domainOf(site), PAD, FOOT, 26), MUTED);

  const layers: sharp.OverlayOptions[] = [];
  if (photo) {
    try {
      if (cutout) {
        // the person stands on the bottom edge, at the right
        const img = await sharp(photo).resize({ height: OG.height - 30, width: 520, fit: "inside" }).png().toBuffer({ resolveWithObject: true });
        layers.push({ input: img.data, left: OG.width - img.info.width - 30, top: OG.height - 10 - img.info.height });
      } else {
        const size = 380;
        layers.push({ input: await framedShot(photo, size, size, size / 2), left: OG.width - size - PAD, top: (OG.height - size) / 2 });
      }
    } catch {
      // a picture that cannot be read is left out
    }
  }
  return encode(frame(accent, body), layers);
}

/** One project's page: its screenshot, title, who it was for, when, and what it was built with. */
export async function projectCard(c: Content, pr: Content["projects"][number], site: string, fonts: OgFonts, load: ImageLoader): Promise<Buffer> {
  const accent = c.theme.accentDark;
  const shot = pr.image ? await load(pr.image) : null;
  const textWidth = shot ? 520 : OG.width - PAD * 2;
  const em = employerOf(c, pr.employer);

  let body = "";
  let y = PAD;
  const tag = pill(fonts, em ? `For ${em.name}` : pr.type || "Project", PAD, y, accent);
  body += tag.svg;
  y += 50 + 24;

  const title = pr.title.toUpperCase();
  const meta = [pr.showPeriod ? pr.period : "", pr.type && em ? pr.type : ""].filter(Boolean).join("  ·  ");
  const stack = pr.stack.map((id) => c.stack.find((s) => s.id === id)?.title).filter(Boolean) as string[];
  const below = 50 + (meta ? 46 : 0) + (stack.length ? 0 : -46);
  // the largest title, in up to three lines, that fits the width and leaves room for what goes under it
  let size = 96;
  let lines = wrap(fonts.display, title, textWidth, size, 3);
  const fits = () => lines.every((l) => widthOf(fonts.display, l, size) <= textWidth) && y + lines.length * size + below <= CONTENT_END;
  while (size > 44 && !fits()) {
    size -= 4;
    lines = wrap(fonts.display, title, textWidth, size, 3);
  }
  for (const l of lines) {
    y += size;
    body += path(run(fonts.display, l, PAD, y, size), INK);
  }
  y += 50;
  if (meta) {
    body += path(run(fonts.bold, meta, PAD, y, 30), accent);
    y += 46;
  }
  if (stack.length) body += path(run(fonts.medium, wrap(fonts.medium, stack.join("  ·  "), textWidth, 26, 1)[0]!, PAD, y, 26), MUTED);
  body += path(run(fonts.medium, `${c.profile.name}  ·  ${domainOf(site)}`, PAD, FOOT, 26), MUTED);

  const layers: sharp.OverlayOptions[] = [];
  if (shot) {
    try {
      const w = 520;
      const h = 420;
      body = `<rect x="${OG.width - w - PAD + 18}" y="${(OG.height - h) / 2 + 18}" width="${w}" height="${h}" rx="22" fill="${accent}" fill-opacity="0.35"/>` + body;
      layers.push({ input: await framedShot(shot, w, h, 22), left: OG.width - w - PAD, top: (OG.height - h) / 2 });
    } catch {
      // a screenshot that cannot be read is left out
    }
  }
  body = `<line x1="${PAD}" y1="${FOOT - 40}" x2="${shot ? 560 : OG.width - PAD}" y2="${FOOT - 40}" stroke="${LINE}" stroke-width="2"/>` + body;
  return encode(frame(accent, body), layers);
}
