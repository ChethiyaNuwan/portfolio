// The owner's own site icon (Appearance), drawn at the sizes browsers and phones ask for. Without one the files in
// public/ are used.

export const ICON_SIZES = [32, 180, 192, 512];

/** the icon links of the page head */
export function siteIconLinks(favicon: string) {
  const own = (size: number) => `/site-icon?size=${size}&v=${encodeURIComponent(favicon)}`;
  return [
    { key: "icon", rel: "icon", href: favicon ? own(32) : "/favicon.ico", sizes: favicon ? "32x32" : "any" },
    { key: "apple-touch-icon", rel: "apple-touch-icon", href: favicon ? own(180) : "/icons/apple-touch-icon.png" },
  ];
}

/** A square PNG with the whole picture in it. A maskable one has a black ground and keeps inside the safe middle. */
export async function renderIcon(data: Uint8Array, size: number, maskable: boolean): Promise<Uint8Array> {
  const { default: sharp } = await import("sharp");
  const inner = maskable ? Math.round(size * 0.7) : size;
  const background = maskable ? "#000000" : { r: 0, g: 0, b: 0, alpha: 0 };
  const art = await sharp(data, { limitInputPixels: 50_000_000 }).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const out = await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: art }])
    .png()
    .toBuffer();
  return new Uint8Array(out);
}
