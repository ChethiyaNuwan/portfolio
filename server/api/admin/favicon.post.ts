import { contentTypeFor } from "../../lib/files";
import { faviconSource, hostOf } from "../../lib/favicon";
import { checkUpload, sniffType } from "../../lib/uploads";

// Fetches the icon of a website and stores it as an upload; answers its address (admin only, see guard.ts).
export default defineEventHandler(async (event) => {
  const { link } = (await readBody<{ link?: string }>(event).catch(() => ({}))) ?? {};
  const host = hostOf(String(link ?? ""));
  if (!host) throw createError({ statusCode: 400, statusMessage: "That is not a website address" });

  const res = await fetch(faviconSource(host), { signal: AbortSignal.timeout(6000) }).catch(() => null);
  // the service answers 404, with a plain globe, for sites it has no icon for
  if (!res?.ok) throw createError({ statusCode: 404, statusMessage: `No icon found for ${host}` });
  const data = new Uint8Array(await res.arrayBuffer());
  if (!sniffType(data) || data.byteLength > 512 * 1024) throw createError({ statusCode: 502, statusMessage: "The icon could not be read" });

  const { name, url } = checkUpload(data, "image");
  await useFiles().put(name, data, contentTypeFor(name));
  return { url };
});
