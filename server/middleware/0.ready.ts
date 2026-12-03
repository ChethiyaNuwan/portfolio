import { serverReady } from "../utils/store";

// Requests that arrive while the database is still being restored from the bucket wait for it.
export default defineEventHandler(() => serverReady);
