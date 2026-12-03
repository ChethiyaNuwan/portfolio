import { homeCard, loadFont, projectCard, type ImageLoader, type OgFonts } from "../../lib/og";
import { isUploadName } from "../../lib/uploads";

// Link previews: /og/home.png and /og/work/<slug>.png (see lib/og.ts). Made on first request and kept until the content
// changes.
let fonts: Promise<OgFonts> | undefined;
const cache = new Map<string, { version: number; png: Buffer }>();
const MAX_BYTES = 8 * 1024 * 1024;

async function readFont(name: string) {
  const raw = await useStorage("assets:server").getItemRaw<Uint8Array>(`fonts/${name}`);
  if (!raw) throw new Error(`font ${name} is missing`);
  return loadFont(raw);
}

export default defineEventHandler(async (event) => {
  const path = getRouterParam(event, "path") ?? "";
  const slug = /^work\/([a-z0-9-]+)\.png$/.exec(path)?.[1];
  if (path !== "home.png" && !slug) throw createError({ statusCode: 404, statusMessage: "Not found" });

  const store = useStore();
  const { settings: _s, ...content } = usePublicContent();
  const project = slug ? content.projects.find((p) => p.slug === slug) : undefined;
  if (slug && !project) throw createError({ statusCode: 404, statusMessage: "No such project" });

  const version = store.version();
  let hit = cache.get(path);
  if (!hit || hit.version !== version) {
    fonts ??= Promise.all([readFont("Anton-Regular.ttf"), readFont("SpaceGrotesk-Medium.ttf"), readFont("SpaceGrotesk-Bold.ttf")]).then(([display, medium, bold]) => ({ display, medium, bold }));
    const site = siteUrlFor(event);
    const origin = getRequestURL(event).origin;
    const load: ImageLoader = async (src) => {
      try {
        if (src.startsWith("/uploads/")) {
          const name = src.slice("/uploads/".length);
          return isUploadName(name) ? await useFiles().get(name) : null;
        }
        const res = await fetch(new URL(src, origin), { signal: AbortSignal.timeout(5000) });
        if (!res.ok || Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return null;
        const bytes = new Uint8Array(await res.arrayBuffer());
        return bytes.byteLength > MAX_BYTES ? null : bytes;
      } catch {
        return null;
      }
    };
    const png = project ? await projectCard(content, project, site, await fonts, load) : await homeCard(content, site, await fonts, load);
    hit = { version, png };
    cache.set(path, hit);
  }
  setHeaders(event, { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" });
  return hit.png;
});
