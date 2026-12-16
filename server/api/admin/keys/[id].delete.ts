export default defineEventHandler((event) => {
  const id = getRouterParam(event, "id") ?? "";
  if (!useStore().deleteKey(id)) throw createError({ statusCode: 404, statusMessage: "Key not found" });
  return { ok: true };
});
