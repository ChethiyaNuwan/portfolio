// The icon of a company's website, for an employer's logo. It comes from Google's favicon service, which knows the icons
// of most sites at a good size; the server never opens the address itself, so a link cannot make it reach inside the
// network it runs in.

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
