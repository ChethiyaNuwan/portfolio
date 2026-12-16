import { describe, expect, test } from "bun:test";
import sharp from "sharp";
import { renderIcon, siteIconLinks } from "./siteIcon";
import { sectionSchemas } from "./schemas";
import { seedContent } from "./seed";

const red = () => sharp({ create: { width: 100, height: 50, channels: 4, background: "#ff0000" } }).webp().toBuffer();
const pixel = async (png: Uint8Array, x: number, y: number) => {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return [...data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4)];
};

test("the hero glow is on unless switched off", () => {
  const { heroGlow: _g, ...old } = seedContent.theme;
  expect(sectionSchemas.theme.parse(old).heroGlow).toBe(true);
});

test("the glow pulses at normal speed unless told otherwise, and can be still", () => {
  const { glowSpeed: _s, ...old } = seedContent.theme;
  expect(sectionSchemas.theme.parse(old).glowSpeed).toBe(100);
  expect(sectionSchemas.theme.parse({ ...old, glowSpeed: 0 }).glowSpeed).toBe(0);
  expect(() => sectionSchemas.theme.parse({ ...old, glowSpeed: 301 })).toThrow();
});

describe("site icon", () => {
  test("is a square PNG of the size asked, with the whole picture in it", async () => {
    const out = await renderIcon(await red(), 180, false);
    const meta = await sharp(out).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["png", 180, 180]);
    expect((await pixel(out, 90, 90))[0]).toBeGreaterThan(200);
    expect((await pixel(out, 90, 2))[3]).toBe(0);
  });

  test("a maskable icon is padded and solid", async () => {
    const out = await renderIcon(await red(), 512, true);
    expect(await pixel(out, 2, 256)).toEqual([0, 0, 0, 255]);
  });

  test("the links change only when an icon is set", () => {
    expect(siteIconLinks("").map((l) => l.href)).toEqual(["/favicon.ico", "/icons/apple-touch-icon.png"]);
    expect(siteIconLinks("/uploads/a.webp").map((l) => l.href)).toEqual(["/site-icon?size=32&v=%2Fuploads%2Fa.webp", "/site-icon?size=180&v=%2Fuploads%2Fa.webp"]);
  });

  test("icon and logo default to none, also for settings saved before them", () => {
    const { favicon: _f, logo: _l, ...old } = seedContent.theme;
    const theme = sectionSchemas.theme.parse(old);
    expect([theme.favicon, theme.logo]).toEqual(["", ""]);
  });
});
