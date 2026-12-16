// The owner's site icon as a PNG: /site-icon?size=192[&maskable=1]. Falls back to the built-in icon.
import { fetchImage } from "../lib/remoteImage";
import { ICON_SIZES, renderIcon } from "../lib/siteIcon";
import { isUploadName } from "../lib/uploads";

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const size = Number(query.size);
  if (!ICON_SIZES.includes(size)) throw createError({ statusCode: 404, statusMessage: "Not found" });

  const address = useStore().getSection("theme").favicon;
  const upload = address.startsWith("/uploads/") ? address.slice("/uploads/".length) : "";
  const data = isUploadName(upload) ? await useFiles().get(upload) : address.startsWith("https://") ? await fetchImage(address).catch(() => null) : null;
  const icon = data ? await renderIcon(data, size, query.maskable === "1").catch(() => null) : null;
  if (!icon) return sendRedirect(event, size === 512 ? "/icons/icon-512.png" : size === 192 ? "/icons/icon-192.png" : "/icons/apple-touch-icon.png", 302);

  setHeaders(event, { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" });
  return icon;
});
