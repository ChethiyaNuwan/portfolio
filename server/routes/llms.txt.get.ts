import { llmsTxt } from "../lib/seo";

export default defineEventHandler(async (event) => {
  setHeader(event, "Content-Type", "text/plain; charset=utf-8");
  return llmsTxt(usePublicContent(), siteUrlFor(event), await seoExtras());
});
