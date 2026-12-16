import { cvFile } from "../lib/cvFile";

// Serves the CV (see lib/cvFile.ts). Inline, so that the browser shows it first and offers the download.
export default defineEventHandler(async (event) => {
  const { bytes, fileName } = await cvFile(useStore(), useFiles());
  setHeaders(event, {
    "Content-Type": "application/pdf",
    "Content-Disposition": `inline; filename="${fileName}"`,
    "Cache-Control": "no-cache",
  });
  return bytes;
});
