// The icon of a company's website, for an employer's logo. It comes from Google's favicon service, which knows the icons
// of most sites at a good size; the server never opens the address itself, so a link cannot make it reach inside the
// network it runs in.

import { contentTypeFor, type FileStore } from "./files";
import { checkUpload, sniffType, UploadError } from "./uploads";

/** the bare host of a website address ("acme.com" from "https://www.acme.com/about"), or "" when it is not one */
export function hostOf(link: string): string {
  const s = link.trim();
  if (!s || s.startsWith("/") || s.startsWith("#")) return "";
  try {
    const host = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`).hostname.toLowerCase().replace(/^www\./, "");
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : "";
  } catch {
    return "";
  }
}

export const faviconSource = (host: string) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;

/** Fetches the icon of a website and stores it as an upload; answers its address. */
export async function storeWebsiteIcon(link: string, files: Pick<FileStore, "put">, get: (url: string) => Promise<Uint8Array | null>): Promise<{ url: string }> {
  const host = hostOf(link);
  if (!host) throw new UploadError("That is not a website address", 400);
  // the service answers 404, with a plain globe, for sites it has no icon for
  const data = await get(faviconSource(host)).catch(() => null);
  if (!data) throw new UploadError(`No icon found for ${host}`, 404);
  if (!sniffType(data) || data.byteLength > 512 * 1024) throw new UploadError("The icon could not be read", 502);
  const { name, url } = checkUpload(data, "image");
  await files.put(name, data, contentTypeFor(name));
  return { url };
}
