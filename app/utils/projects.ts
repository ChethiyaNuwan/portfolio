/** The pictures of a project in the order they take turns: the cover first, then the gallery. */
export const projectPictures = (p: { image: string; gallery: string[] }): string[] => [...new Set([p.image, ...p.gallery].filter(Boolean))];

/** What takes turns in a landscape box: a wide picture alone, tall ones (phone screens) side by side, three at most. */
export function pictureFrames(pictures: string[], tall: ReadonlySet<string>): string[][] {
  const frames: string[][] = [];
  let open: string[] | undefined; // the frame of tall pictures still taking more
  for (const src of pictures) {
    if (!tall.has(src)) frames.push([src]);
    else if (open && open.length < 3) open.push(src);
    else frames.push((open = [src]));
  }
  return frames;
}

/** A web address as people write it. */
export const bareAddress = (url: string) => url.replace(/^https?:\/\//i, "").replace(/\/$/, "");

/** The facts beside a project on its own page: when, what kind of thing it is (utility, SaaS), and what it runs on. */
export function projectFacts(p: Parameters<typeof projectPeriod>[0] & { type: string; platforms?: string[] }) {
  return [
    { label: "When", value: projectPeriod(p) },
    { label: "Type", value: p.type },
    { label: "Platforms", value: p.platforms?.join(", ") ?? "" },
  ].filter((f) => f.value);
}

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
