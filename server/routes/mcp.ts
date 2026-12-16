// The MCP endpoint Claude connects to. Needs an access key made in the admin (Security tab).
import { clientKey } from "../lib/clientKey";
import { cvFile } from "../lib/cvFile";
import { verifyKey } from "../lib/mcpKeys";
import { handleMcp } from "../lib/mcpServer";
import { fetchImage } from "../lib/remoteImage";

export default defineEventHandler(async (event) => {
  // stateless: there is no stream to open with GET and no session to end with DELETE
  if (event.method !== "POST") {
    setHeader(event, "Allow", "POST");
    throw createError({ statusCode: 405, statusMessage: "Method not allowed" });
  }

  const key = clientKey({
    forwardedFor: getHeader(event, "x-forwarded-for"),
    socketIp: getRequestIP(event),
    trustProxy: process.env.TRUST_PROXY === "true",
  });
  const gate = mcpLimiter.check(key);
  if (!gate.allowed) {
    setHeader(event, "Retry-After", Math.ceil(gate.retryAfterMs / 1000));
    throw createError({ statusCode: 429, statusMessage: "Too many attempts. Try again later." });
  }
  if (!verifyKey(useStore(), getHeader(event, "authorization"))) {
    mcpLimiter.fail(key);
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  return handleMcp(toWebRequest(event), {
    store: useStore(),
    analytics: (days) => analytics.load(days),
    cv: () => cvFile(useStore(), useFiles()),
    cvUrl: `${siteUrlFor(event)}/cv`,
    files: useFiles(),
    fetchFile: (url, maxBytes) => fetchImage(url, undefined, maxBytes),
    resume: { status: () => resumeStatus(event), publish: () => rebuildResume(event) },
  });
});
