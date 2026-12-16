// The site's own numbers, read from PostHog for the admin's Analytics page and for Claude. Needs a personal API key
// (scope "query:read") and the project id; the key never leaves the server.

export class AnalyticsError extends Error {}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;
type Row = (string | number | null)[];

const KEPT_MS = 5 * 60_000;
const CONTACTS = "'contact_click', 'email_click', 'email_copy', 'phone_click'";
// cv_download is what opening the CV was called before
const CV = "'cv_open', 'cv_download'";

const count = (v: string | number | null | undefined) => Math.round(Number(v ?? 0));
const named = (rows: Row[]) => rows.map(([name, n]) => ({ name: String(name || "Unknown"), count: count(n) }));

async function build(days: number, host: string, ask: (select: string, where?: string, tail?: string) => Promise<Row[]>) {
  const pageview = "event = '$pageview'";
  const top = "ORDER BY 2 DESC LIMIT 10";
  const jobs = [
    () => ask(`uniqIf(distinct_id, ${pageview}) AS visitors_total, countIf(${pageview}), countIf(event IN (${CV})), countIf(event IN (${CONTACTS}))`),
    () => ask(`toDate(timestamp) AS day, uniq(distinct_id), count()`, pageview, "GROUP BY day ORDER BY day"),
    () => ask(`properties.section AS s, countIf(event = 'section_view'), sumIf(toFloat(properties.seconds), event = 'section_dwell')`, "event IN ('section_view', 'section_dwell')", "GROUP BY s ORDER BY 3 DESC LIMIT 20"),
    () => ask(`properties.project AS p, count()`, "event IN ('project_open', 'project_page')", `GROUP BY p ${top}`),
    () => ask(`properties.kind AS k, properties.name AS n, count() AS c`, "event = 'item_hover'", "GROUP BY k, n ORDER BY c DESC LIMIT 30"),
    () => ask(`properties.$referring_domain AS r, uniq(distinct_id)`, pageview, `GROUP BY r ${top}`),
    () => ask(`properties.$geoip_country_name AS c, uniq(distinct_id)`, pageview, `GROUP BY c ${top}`),
    () => ask(`properties.$device_type AS d, uniq(distinct_id)`, pageview, `GROUP BY d ${top}`),
    () => ask(`event, count()`, `event IN (${CONTACTS}, ${CV}, 'outbound_click', 'source_click', 'post_open', 'experience_open', 'achievement_open')`, "GROUP BY event ORDER BY 2 DESC"),
  ];
  // PostHog runs only a few queries at a time for one project
  const out: Row[][] = [];
  for (let i = 0; i < jobs.length; i += 3) out.push(...(await Promise.all(jobs.slice(i, i + 3).map((j) => j()))));
  const [totals, daily, sections, projects, hovers, referrers, countries, devices, actions] = out as [Row[], Row[], Row[], Row[], Row[], Row[], Row[], Row[], Row[]];
  const t = totals[0] ?? [];
  return {
    configured: true as const,
    days,
    site: host,
    totals: { visitors: count(t[0]), views: count(t[1]), cvOpens: count(t[2]), contacts: count(t[3]) },
    daily: daily.map(([date, visitors, views]) => ({ date: String(date), visitors: count(visitors), views: count(views) })),
    sections: sections.map(([name, views, seconds]) => ({ name: String(name || "Unknown"), views: count(views), seconds: count(seconds) })),
    projects: named(projects),
    hovers: hovers.map(([kind, name, n]) => ({ kind: String(kind), name: String(name), count: count(n) })),
    referrers: named(referrers),
    countries: named(countries),
    devices: named(devices),
    actions: named(actions),
  };
}

export type Analytics = { configured: false; missing: string[] } | Awaited<ReturnType<typeof build>>;

export function createAnalytics(env: Record<string, string | undefined>, fetcher: Fetch = (url, init) => fetch(url, init), now: () => number = Date.now) {
  const kept = new Map<number, { at: number; value: Analytics }>();

  return {
    async load(wanted: number): Promise<Analytics> {
      const missing = ["POSTHOG_PERSONAL_API_KEY", "POSTHOG_PROJECT_ID"].filter((k) => !env[k]);
      if (missing.length) return { configured: false, missing };

      const days = Math.min(365, Math.max(1, Math.round(wanted) || 30));
      const hit = kept.get(days);
      if (hit && now() - hit.at < KEPT_MS) return hit.value;

      // events are sent to <region>.i.posthog.com, and queries are asked at <region>.posthog.com
      const api = new URL(env.NUXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com");
      api.hostname = api.hostname.replace(".i.posthog.com", ".posthog.com");
      const url = `${api.origin}/api/projects/${encodeURIComponent(env.POSTHOG_PROJECT_ID!)}/query/`;
      // other apps may send to the same PostHog project: keep to this site's address when it is known
      const host = URL.canParse(env.NUXT_PUBLIC_SITE_URL ?? "") ? new URL(env.NUXT_PUBLIC_SITE_URL!).host.replace(/[^a-z0-9.:-]/gi, "") : "";
      const base = [`timestamp > now() - INTERVAL ${days} DAY`, "properties.environment = 'production'", ...(host ? [`properties.$host = '${host}'`] : [])];

      const ask = async (select: string, where?: string, tail = ""): Promise<Row[]> => {
        const query = `SELECT ${select} FROM events WHERE ${[...base, ...(where ? [where] : [])].join(" AND ")} ${tail}`.trim();
        const res = await fetcher(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${env.POSTHOG_PERSONAL_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
          signal: AbortSignal.timeout(20_000),
        }).catch(() => null);
        if (!res) throw new AnalyticsError("PostHog could not be reached");
        const body = (await res.json().catch(() => ({}))) as { results?: Row[]; detail?: string };
        if (!res.ok) throw new AnalyticsError(`PostHog answered ${res.status}: ${body.detail ?? "request refused"}`);
        return body.results ?? [];
      };

      const value = await build(days, host, ask);
      kept.set(days, { at: now(), value });
      return value;
    },
  };
}
