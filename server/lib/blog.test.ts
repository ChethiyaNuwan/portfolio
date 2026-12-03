import { beforeEach, describe, expect, test } from "bun:test";
import { feedUrl, forgetPosts, latestPosts, parseFeed } from "./blog";

const FEED = `<?xml version="1.0"?><rss><channel><title>x</title>
<item><title><![CDATA[Building a POS & more]]></title><link>https://medium.com/@me/pos-123?source=rss-abc------2</link>
<category><![CDATA[react]]></category><category><![CDATA[node]]></category>
<pubDate>Tue, 02 Sep 2025 10:00:00 GMT</pubDate>
<content:encoded><![CDATA[<figure><img alt="" src="https://cdn-images-1.medium.com/max/1024/a.png" /><figcaption>cap</figcaption></figure><p>First &amp; second paragraph of the post.</p>]]></content:encoded></item>
<item><title>Second</title><link>https://medium.com/@me/second</link><description>Plain &lt;b&gt;text&lt;/b&gt;</description></item>
</channel></rss>`;

describe("blog feed", () => {
  test("a Medium name or profile address becomes its feed; other addresses are used as they are", () => {
    expect(feedUrl("@me")).toBe("https://medium.com/feed/@me");
    expect(feedUrl("me")).toBe("https://medium.com/feed/@me");
    expect(feedUrl("https://medium.com/@me")).toBe("https://medium.com/feed/@me");
    expect(feedUrl("me.medium.com")).toBe("https://medium.com/feed/@me");
    expect(feedUrl("https://dev.to/feed/me")).toBe("https://dev.to/feed/me");
    expect(feedUrl(" ")).toBe("");
  });

  test("posts are read with their picture, date, tags and a plain excerpt", () => {
    const [a, b] = parseFeed(FEED, 6);
    expect(a).toEqual({
      title: "Building a POS & more",
      link: "https://medium.com/@me/pos-123",
      date: "2025-09-02T10:00:00.000Z",
      image: "https://cdn-images-1.medium.com/max/1024/a.png",
      excerpt: "First & second paragraph of the post.",
      tags: ["react", "node"],
    });
    expect(b).toMatchObject({ title: "Second", image: "", excerpt: "Plain text" });
    expect(parseFeed(FEED, 1)).toHaveLength(1);
  });

  describe("reading", () => {
    beforeEach(forgetPosts);
    const ok = (async () => new Response(FEED)) as unknown as typeof fetch;
    const down = (async () => new Response("", { status: 503 })) as unknown as typeof fetch;

    test("is done at most once an hour", async () => {
      let calls = 0;
      const counting = (async () => (calls++, new Response(FEED))) as unknown as typeof fetch;
      await latestPosts("@me", 6, counting, 0);
      await latestPosts("@me", 6, counting, 30 * 60 * 1000);
      expect(calls).toBe(1);
      await latestPosts("@me", 6, counting, 61 * 60 * 1000);
      expect(calls).toBe(2);
    });
    test("when the feed is down, the last posts read are kept", async () => {
      await latestPosts("@me", 6, ok, 0);
      expect(await latestPosts("@me", 6, down, 2 * 60 * 60 * 1000)).toHaveLength(2);
      forgetPosts();
      expect(await latestPosts("@me", 6, down, 0)).toEqual([]);
    });
  });
});
