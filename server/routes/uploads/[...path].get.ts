import { contentTypeFor } from "../../lib/files";
import { isUploadName } from "../../lib/uploads";

export default defineEventHandler(async (event) => {
  const requested = decodeURIComponent(getRouterParam(event, "path") ?? "");
  if (!isUploadName(requested)) throw createError({ statusCode: 404, statusMessage: "Not found" });

  const data = await useFiles().get(requested);
  if (!data) throw createError({ statusCode: 404, statusMessage: "Not found" });

  setHeaders(event, {
    "Content-Type": contentTypeFor(requested),
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });
  return data;
});
