/** The pictures of a project in the order they take turns: the cover first, then the gallery. */
export const projectPictures = (p: { image: string; gallery: string[] }): string[] => [...new Set([p.image, ...p.gallery].filter(Boolean))];

/** The dates shown on the site: empty when none are picked or they are switched off in the admin. */
export const projectPeriod = (p: { period?: string; showPeriod?: boolean }): string => (p.showPeriod === false ? "" : (p.period ?? ""));

export type SourceHost = "github" | "gitlab" | "bitbucket" | "other";
export interface SourceLink {
  href: string;
  label: string;
  host: SourceHost;
}

/** A project's source links as buttons: one is just "Source"; several are told apart by their repository names. */
export function sourceLinks(urls: string[]): SourceLink[] {
  const list = urls.map((u) => u.trim()).filter(Boolean);
  return list.map((u) => {
    const href = /^https?:\/\//i.test(u) ? u : `https://${u}`;
    let host: SourceHost = "other";
    let name = u;
    try {
      const url = new URL(href);
      const h = url.hostname.replace(/^www\./, "");
      host = h === "github.com" ? "github" : h.includes("gitlab") ? "gitlab" : h === "bitbucket.org" ? "bitbucket" : "other";
      const parts = url.pathname.split("/").filter(Boolean);
      name = (parts[1] ?? parts[0] ?? h).replace(/\.git$/, "");
    } catch {
      // not a valid address: its text is the name
    }
    return { href, host, label: list.length === 1 ? "Source" : name };
  });
}
