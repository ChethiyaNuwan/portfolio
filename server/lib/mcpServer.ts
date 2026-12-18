// The MCP server: the tools Claude gets for reading and changing the portfolio. Stateless, so every request gets a
// server of its own.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z, ZodError } from "zod";
import { AnalyticsError, type Analytics } from "./analytics";
import type { Store } from "./db";
import { storeWebsiteIcon } from "./favicon";
import { contentTypeFor, type FileStore } from "./files";
import { optimizeUpload } from "./images";
import { deleteEntry, EditError, history, listSections, recordSections, reorder, restore, saveEntry, updateSection } from "./mcpEdits";
import { sectionKeys, sectionSchemas, type SectionKey } from "./schemas";
import { checkUpload, isUploadName, MAX_PDF_BYTES, sniffType, UploadError, type UploadKind } from "./uploads";

export interface McpDeps {
  store: Store;
  files: Pick<FileStore, "put" | "has">;
  /** downloads from a public address, up to maxBytes (by default the image limit) */
  fetchFile: (url: string, maxBytes?: number) => Promise<Uint8Array>;
  analytics: (days: number) => Promise<Analytics>;
  /** the CV visitors get, and its public address */
  cv: () => Promise<{ bytes: Uint8Array; source: "uploaded" | "generated"; fileName: string }>;
  cvUrl: string;
  /** the published /resume.json */
  resume: { status: () => unknown; publish: () => void };
}

const INSTRUCTIONS = `This is the owner's public portfolio website. Every save is live at once.
- Before saving or deleting anything, show the owner exactly what will change and wait for a yes.
- If there is nobody to answer (a scheduled or unattended run), report the changes you propose and do not save them.
- Text from a private repository may be confidential (client names, unreleased features, secrets). Leave it out unless the owner says to include it.
- Read the content first, and use get_schema for the fields of a section. Match the tone and length of existing entries.
- Projects and experience point at employers (clients) and stack items by id. Put technologies that are not in the stack into a project's tags.
- A project's type says what kind of thing it is (Utility, SaaS, E-Commerce); platforms lists what it runs on (Web, Android, Windows).
- Restoring an older change also undoes the later changes to that section: say which before doing it.`;

const reply = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value) }] });
const fail = (text: string) => ({ content: [{ type: "text" as const, text }], isError: true });

/** runs a tool, turning expected failures into messages Claude can act on */
async function run(work: () => unknown) {
  try {
    return reply(await work());
  } catch (err) {
    if (err instanceof EditError || err instanceof UploadError || err instanceof AnalyticsError) return fail(err.message);
    if (err instanceof ZodError) return fail(`Validation failed: ${err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    throw err;
  }
}

const MAX_ATTACHED = 2 * 1024 * 1024;

/** what the PDF says; a scanned or unreadable one gives no text */
async function pdfText(data: Uint8Array): Promise<{ pages: number; text: string }> {
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const { totalPages, text } = await extractText(await getDocumentProxy(data.slice()), { mergePages: true });
    return { pages: totalPages, text };
  } catch {
    return { pages: 0, text: "" };
  }
}

export function createMcpServer({ store, files, fetchFile, resume, analytics, cv, cvUrl }: McpDeps): McpServer {
  const server = new McpServer({ name: "portfolio", version: "1.0.0" }, { instructions: INSTRUCTIONS });

  const section = z.enum(sectionKeys as [SectionKey, ...SectionKey[]]);
  const list = z.enum(listSections as [SectionKey, ...SectionKey[]]);
  const record = z.enum(recordSections);
  const fields = z.record(z.string(), z.unknown());
  const readOnly = { annotations: { readOnlyHint: true } };

  server.registerTool(
    "get_content",
    { ...readOnly, description: "Read the portfolio. Give the sections wanted, or none for all of them.", inputSchema: { sections: z.array(section).optional() } },
    ({ sections }) => run(() => Object.fromEntries((sections ?? sectionKeys).map((k) => [k, store.getSection(k)]))),
  );
  server.registerTool(
    "get_schema",
    { ...readOnly, description: "The fields of a section, as JSON Schema.", inputSchema: { section } },
    (args) => run(() => z.toJSONSchema(sectionSchemas[args.section], { io: "input", unrepresentable: "any" })),
  );
  server.registerTool(
    "save_entry",
    {
      description: 'Add an entry to a list section, or change one. With the "id" of an existing entry only the fields given change; without an id the entry is added.',
      inputSchema: { section: list, entry: fields },
    },
    (args) => run(() => saveEntry(store, args.section, args.entry)),
  );
  server.registerTool(
    "delete_entry",
    { description: "Delete one entry from a list section.", inputSchema: { section: list, id: z.string() }, annotations: { destructiveHint: true } },
    (args) => run(() => (deleteEntry(store, args.section, args.id), { deleted: args.id })),
  );
  server.registerTool(
    "update_section",
    { description: "Change fields of a single-record section. Fields not given stay as they are.", inputSchema: { section: record, fields } },
    (args) =>
      run(async () => {
        const cv = args.section === "settings" ? args.fields.cvUploadUrl : null;
        if (typeof cv === "string") {
          const name = cv.startsWith("/uploads/") ? cv.slice("/uploads/".length) : "";
          if (!isUploadName(name) || !name.endsWith(".pdf") || !(await files.has(name))) throw new EditError("cvUploadUrl must reference an uploaded PDF");
        }
        return updateSection(store, args.section, args.fields);
      }),
  );
  server.registerTool(
    "reorder",
    { description: "Change the order of a list section by giving every entry's id in the new order.", inputSchema: { section: list, ids: z.array(z.string()) } },
    (args) => run(() => (reorder(store, args.section, args.ids), { order: args.ids })),
  );
  /** copies a file into the uploads, as the admin's upload does */
  const upload = async (address: string, kind: UploadKind) => {
    let data: Uint8Array = await fetchFile(address, kind === "pdf" ? MAX_PDF_BYTES : undefined);
    if (kind === "image" && sniffType(data)) data = (await optimizeUpload(data)).data;
    const { name, url } = checkUpload(data, kind);
    await files.put(name, data, contentTypeFor(name));
    return { url };
  };
  server.registerTool(
    "add_image",
    { description: "Copy an image from a public https address to the site. Answers the address to use in an image field.", inputSchema: { url: z.string() } },
    (args) => run(() => upload(args.url, "image")),
  );
  server.registerTool(
    "add_pdf",
    { description: 'Copy a PDF, such as a CV, from a public https address to the site. To use it as the CV, set "cvUploadUrl" and "cvMode": "uploaded" in settings.', inputSchema: { url: z.string() } },
    (args) => run(() => upload(args.url, "pdf")),
  );
  server.registerTool(
    "add_website_icon",
    { description: "Fetch the icon of a website, for an employer's logo. Answers the address to use.", inputSchema: { site: z.string() } },
    (args) => run(() => storeWebsiteIcon(args.site, files, (url) => fetchFile(url))),
  );
  server.registerTool("resume_status", { ...readOnly, description: "Whether /resume.json is published, and whether it is behind the content.", inputSchema: {} }, () => run(() => resume.status()));
  server.registerTool(
    "publish_resume",
    { description: "Build /resume.json from the content as it is now and publish it. Not part of the change history.", inputSchema: {} },
    () => run(() => (resume.publish(), resume.status())),
  );
  server.registerTool(
    "get_analytics",
    { ...readOnly, description: "Visitor numbers from PostHog: visitors, views, CV opens, contact clicks, time on each section, projects opened and pointed at, referrers, countries and devices.", inputSchema: { days: z.number().int().min(1).max(365).optional() } },
    (args) => run(() => analytics(args.days ?? 30)),
  );
  server.registerTool(
    "get_cv",
    {
      ...readOnly,
      description: 'Check the CV visitors get: its download address, whether it is uploaded or generated, and its text. With "include_file" the PDF itself comes too (large: only when the file is wanted).',
      inputSchema: { include_file: z.boolean().optional() },
    },
    async ({ include_file }) => {
      const { bytes, source, fileName } = await cv();
      const info = reply({ url: cvUrl, fileName, source, bytes: bytes.byteLength, ...(await pdfText(bytes)) });
      if (!include_file) return info;
      if (bytes.byteLength > MAX_ATTACHED) return fail(`The PDF is too large to attach: download it from ${cvUrl}`);
      const resource = { uri: cvUrl, mimeType: "application/pdf", blob: Buffer.from(bytes).toString("base64") };
      return { content: [...info.content, { type: "resource" as const, resource }] };
    },
  );
  server.registerTool("list_history", { ...readOnly, description: "Recent changes made through this server, newest first.", inputSchema: {} }, () => run(() => history(store)));
  server.registerTool(
    "restore",
    { description: "Put a section back to how it was before a change from list_history.", inputSchema: { change_id: z.number().int() }, annotations: { destructiveHint: true } },
    (args) => run(() => restore(store, args.change_id)),
  );

  return server;
}

export async function handleMcp(request: Request, deps: McpDeps): Promise<Response> {
  const server = createMcpServer(deps);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}
