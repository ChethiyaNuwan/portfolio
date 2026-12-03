import { flushStorage, initServerState } from "../utils/store";

// Fail fast: refuse to boot without valid admin credentials or a reachable bucket.
export default defineNitroPlugin(async (nitroApp) => {
  try {
    await initServerState();
  } catch (err) {
    console.error(`\n[startup] ${(err as Error).message}\n`);
    process.exit(1);
  }
  // Upload the last database changes before the process goes away.
  nitroApp.hooks.hook("close", () => flushStorage());
  if (import.meta.dev) return; // the dev server reloads the server itself; the "close" hook covers it
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => void flushStorage().finally(() => process.exit(0)));
  }
});
