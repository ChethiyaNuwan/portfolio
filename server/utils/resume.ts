import { buildResume, resumeBody } from "../lib/resume";
import type { H3Event } from "h3";

const KEY = "resume.json";

/** the stored résumé, and whether the content has changed since it was built */
export function resumeStatus(event: H3Event) {
  const stored = useStore().getDocument(KEY);
  if (!stored) return { built: false as const, upToDate: false, builtAt: null };
  const { settings: _s, ...content } = usePublicContent();
  const fresh = buildResume(content, siteUrlFor(event));
  return { built: true as const, upToDate: resumeBody(fresh) === resumeBody(JSON.parse(stored.value)), builtAt: stored.builtAt };
}

export function rebuildResume(event: H3Event) {
  const { settings: _s, ...content } = usePublicContent();
  const resume = buildResume(content, siteUrlFor(event));
  const value = JSON.stringify({ ...resume, meta: { ...resume.meta, lastModified: new Date().toISOString() } }, null, 2);
  useStore().saveDocument(KEY, value);
}

export const storedResume = () => useStore().getDocument(KEY);
