import { createKey } from "../../../lib/mcpKeys";

// Makes an access key; it is answered once and cannot be read again (admin only, see guard.ts).
export default defineEventHandler(async (event) => {
  const body = (await readBody<{ name?: unknown }>(event).catch(() => undefined)) ?? {};
  const name = (typeof body.name === "string" ? body.name.trim().slice(0, 60) : "") || "Claude";
  return createKey(useStore(), name);
});
