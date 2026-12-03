// Builds /resume.json from the content as it is now, and publishes it (admin only; session and CSRF in guard.ts).
export default defineEventHandler((event) => {
  rebuildResume(event);
  return resumeStatus(event);
});
