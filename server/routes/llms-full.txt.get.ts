import { llmsFullTxt } from "../lib/seo";

export default defineEventHandler(async (event) => {
  setHeader(event, "Content-Type", "text/plain; charset=utf-8");
  return llmsFullTxt(usePublicContent(), siteUrlFor(event), await seoExtras());
});
