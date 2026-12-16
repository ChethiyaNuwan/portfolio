import { describe, expect, test } from "bun:test";
import { createAnalytics } from "./analytics";

const env = { POSTHOG_PERSONAL_API_KEY: "phx_secret", POSTHOG_PROJECT_ID: "42", NUXT_PUBLIC_POSTHOG_HOST: "https://eu.i.posthog.com", NUXT_PUBLIC_SITE_URL: "https://me.example/" };

/** answers each query by what it selects */
function posthog(fail = false) {
  const calls: { url: string; auth: string; query: string }[] = [];
  const fetch = async (url: string, init: RequestInit) => {
    const query = JSON.parse(String(init.body)).query.query as string;
    calls.push({ url, auth: (init.headers as Record<string, string>).Authorization!, query });
    if (fail) return new Response('{"detail":"Invalid personal API key."}', { status: 401 });
    const results = query.includes("toDate(") ? [["2026-12-01", 3, 5]] : query.includes("section_dwell") ? [["work", 4, 30.55]] : query.includes("item_hover") ? [["stack", "Vue", 2]] : query.includes("$referring_domain") ? [["google.com", 2]] : query.includes("AS visitors_total") ? [[7, 9, 1, 2]] : [];
    return Response.json({ results });
  };
  return { calls, fetch };
}

describe("analytics", () => {
  test("says what is missing when it is not set up, without calling PostHog", async () => {
    const p = posthog();
    const r = await createAnalytics({}, p.fetch).load(30);
    expect(r).toEqual({ configured: false, missing: ["POSTHOG_PERSONAL_API_KEY", "POSTHOG_PROJECT_ID"] });
    expect(p.calls).toEqual([]);
  });

  test("asks this site's production events and shapes the answers", async () => {
    const p = posthog();
    const r = await createAnalytics(env, p.fetch).load(30);
    if (!r.configured) throw new Error("not configured");
    expect(p.calls[0]!.url).toBe("https://eu.posthog.com/api/projects/42/query/");
    expect(p.calls[0]!.auth).toBe("Bearer phx_secret");
    for (const c of p.calls) {
      expect(c.query).toContain("properties.environment = 'production'");
      expect(c.query).toContain("properties.$host = 'me.example'");
      expect(c.query).toContain("INTERVAL 30 DAY");
    }
    expect(r.totals).toEqual({ visitors: 7, views: 9, cvOpens: 1, contacts: 2 });
    expect(r.daily).toEqual([{ date: "2026-12-01", visitors: 3, views: 5 }]);
    expect(r.sections).toEqual([{ name: "work", views: 4, seconds: 31 }]);
    expect(r.hovers).toEqual([{ kind: "stack", name: "Vue", count: 2 }]);
    expect(r.referrers).toEqual([{ name: "google.com", count: 2 }]);
  });

  test("keeps the days in range, and remembers an answer for a while", async () => {
    const p = posthog();
    let now = 0;
    const a = createAnalytics(env, p.fetch, () => now);
    await a.load(99999);
    expect(p.calls[0]!.query).toContain("INTERVAL 365 DAY");
    const asked = p.calls.length;
    await a.load(365);
    expect(p.calls.length).toBe(asked);
    now = 6 * 60_000;
    await a.load(365);
    expect(p.calls.length).toBe(asked * 2);
  });

  test("passes on PostHog's refusal without the key, and does not remember it", async () => {
    const p = posthog(true);
    const a = createAnalytics(env, p.fetch);
    await expect(a.load(7)).rejects.toThrow("Invalid personal API key");
    const asked = p.calls.length;
    await expect(a.load(7)).rejects.toThrow();
    expect(p.calls.length).toBeGreaterThan(asked);
  });
});
