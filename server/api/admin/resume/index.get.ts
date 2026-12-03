// Whether /resume.json has been built, when, and whether the content has changed since (admin only, see guard.ts).
export default defineEventHandler((event) => resumeStatus(event));
