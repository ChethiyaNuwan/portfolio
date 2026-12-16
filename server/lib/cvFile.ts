// The CV visitors get: the uploaded PDF when that is chosen, else one generated from the content (kept until it changes).
import { buildCvPdf, safeFileName } from "./cv";
import type { Store } from "./db";
import { withEmployers } from "./employers";
import type { FileStore } from "./files";
import { isUploadName } from "./uploads";

const cache = new WeakMap<Store, { version: number; bytes: Uint8Array }>();

export async function cvFile(store: Store, files: Pick<FileStore, "get">): Promise<{ bytes: Uint8Array; source: "uploaded" | "generated"; fileName: string }> {
  const { settings, profile } = store.getContent();
  const fileName = `${safeFileName(profile.name)}_Resume.pdf`;

  if (settings.cvMode === "uploaded" && settings.cvUploadUrl) {
    const name = settings.cvUploadUrl.replace(/^\/uploads\//, "");
    const bytes = isUploadName(name) ? await files.get(name) : null;
    if (bytes) return { bytes, source: "uploaded", fileName };
  }

  const version = store.version();
  let made = cache.get(store);
  if (!made || made.version !== version) cache.set(store, (made = { version, bytes: await buildCvPdf(withEmployers(store.getContent())) }));
  return { bytes: made.bytes, source: "generated", fileName };
}
