// The blog section: the latest posts of a Medium account (or any RSS feed), read from its feed on the server.
// Medium does not let its articles be shown inside other sites, so each post is a card that opens it on Medium.

export interface Post {
  title: string;
  link: string;
  /** ISO date */
  date: string;
  image: string;
  excerpt: string;
  tags: string[];
}

/** "@name", "name", a medium.com profile address, or the address of any RSS feed */
export function feedUrl(setting: string): string {
  const s = setting.trim();
  if (!s) return "";
  const profile = /^(?:https?:\/\/)?(?:www\.)?medium\.com\/(@[\w.-]+)\/?$/i.exec(s);
  if (profile) return `https://medium.com/feed/${profile[1]}`;
  const sub = /^(?:https?:\/\/)?([\w-]+)\.medium\.com\/?$/i.exec(s);
  if (sub) return `https://medium.com/feed/@${sub[1]}`;
  if (/^https?:\/\//i.test(s)) return s;
  return `https://medium.com/feed/@${s.replace(/^@/, "")}`;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => (e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? m)));
/** the text of an element: CDATA as it is, anything else with its entities (escaped HTML included) decoded */
const unwrap = (s: string) => {
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(s);
  return cdata ? cdata[1]!.trim() : decode(s).trim();
};
const tag = (xml: string, name: string) => {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(xml);
  return m ? unwrap(m[1]!) : "";
};
const plain = (html: string) => decode(html.replace(/<(script|style|figure|figcaption)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function excerptOf(text: string, max = 180): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "")}…`;
}

/** Reads the posts out of an RSS feed (Medium's, or any other). */
export function parseFeed(xml: string, count: number): Post[] {
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  return items.slice(0, count).map((item) => {
    const body = tag(item, "content:encoded") || tag(item, "description");
    const image = /<img[^>]+src="([^"]+)"/i.exec(body)?.[1] ?? /<media:content[^>]+url="([^"]+)"/i.exec(item)?.[1] ?? "";
    const date = tag(item, "pubDate");
    const link = decode(tag(item, "link")).replace(/\?source=rss[^#]*$/, "");
    return {
      title: decode(tag(item, "title")),
      link,
      date: date && !Number.isNaN(Date.parse(date)) ? new Date(date).toISOString() : "",
      image: /^https:\/\//i.test(image) ? decode(image) : "",
      excerpt: excerptOf(plain(body)),
      tags: (item.match(/<category[^>]*>[\s\S]*?<\/category>/gi) ?? []).map((c) => decode(unwrap(c.replace(/<\/?category[^>]*>/gi, "")))).filter(Boolean).slice(0, 4),
    };
  }).filter((p) => p.title && /^https?:\/\//i.test(p.link));
}

const FRESH_MS = 60 * 60 * 1000;
let cache: { url: string; count: number; at: number; posts: Post[] } | undefined;

/** The latest posts, read again at most once an hour; when the feed cannot be reached, the last ones read. */
export async function latestPosts(setting: string, count: number, fetcher: typeof fetch = fetch, now = Date.now()): Promise<Post[]> {
  const url = feedUrl(setting);
  if (!url) return [];
  if (cache && cache.url === url && cache.count === count && now - cache.at < FRESH_MS) return cache.posts;
  try {
    const res = await fetcher(url, { headers: { Accept: "application/rss+xml, application/xml, text/xml" }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`feed answered ${res.status}`);
    const posts = parseFeed(await res.text(), count);
    cache = { url, count, at: now, posts };
    return posts;
  } catch (err) {
    console.warn(`[blog] could not read ${url}: ${(err as Error).message}`);
    if (cache?.url === url) return cache.posts.slice(0, count);
    return [];
  }
}

export const forgetPosts = () => (cache = undefined);
