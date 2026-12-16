import { AnalyticsError } from "../../lib/analytics";

// The numbers for the admin's Analytics page (admin only, see guard.ts).
export default defineEventHandler(async (event) => {
  try {
    return await analytics.load(Number(getQuery(event).days ?? 30));
  } catch (err) {
    if (err instanceof AnalyticsError) throw createError({ statusCode: 502, statusMessage: err.message });
    throw err;
  }
});
