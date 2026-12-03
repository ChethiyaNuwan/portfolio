import { sitemapXml } from "../lib/seo";

export default defineEventHandler((event) => {
  setHeader(event, "Content-Type", "application/xml; charset=utf-8");
  const store = useStore();
  return sitemapXml(siteUrlFor(event), store.updatedAt(), store.getSection("projects"));
});
