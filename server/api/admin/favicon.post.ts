import { storeWebsiteIcon } from "../../lib/favicon";
import { UploadError } from "../../lib/uploads";

// Fetches the icon of a website and stores it as an upload; answers its address (admin only, see guard.ts).
export default defineEventHandler(async (event) => {
  const body = await readBody<{ link?: string }>(event).catch(() => undefined);
  const get = async (url: string) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  };
  try {
    return await storeWebsiteIcon(String(body?.link ?? ""), useFiles(), get);
  } catch (err) {
    if (err instanceof UploadError) throw createError({ statusCode: err.status, statusMessage: err.message });
    throw err;
  }
});
