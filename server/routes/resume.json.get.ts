// The JSON résumé as it was last built in the admin (CV). Not built yet: not found.
export default defineEventHandler((event) => {
  const doc = storedResume();
  if (!doc) throw createError({ statusCode: 404, statusMessage: "The JSON résumé has not been published yet" });
  setHeaders(event, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300",
    "Last-Modified": new Date(doc.builtAt).toUTCString(),
    "Access-Control-Allow-Origin": "*",
  });
  return doc.value;
});
