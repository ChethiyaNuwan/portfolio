import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, type Store } from "./db";
import { cvFile } from "./cvFile";
import { localFiles } from "./files";
import { handleMcp, type McpDeps } from "./mcpServer";

let dir: string;
let store: Store;
let deps: McpDeps;
let published = false;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "mcp-"));
  store = openStore(dir);
  // a 1x1 PNG
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWwVfwAAAABJRU5ErkJggg==", "base64");
  published = false;
  deps = {
    store,
    files: localFiles(dir),
    // the icon service answers a picture; a .pdf address answers a PDF
    fetchFile: async (url) => (url.endsWith(".pdf") ? new TextEncoder().encode("%PDF-1.4 cv") : new Uint8Array(png)),
    cv: () => cvFile(store, localFiles(dir)),
    cvUrl: "https://me.example/cv",
    analytics: async (days) => ({ configured: false as const, missing: [`days=${days}`] }),
    resume: {
      status: () => ({ built: published, upToDate: published, builtAt: published ? 1 : null }),
      publish: () => void (published = true),
    },
  };
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

async function rpc(method: string, params: object = {}) {
  const res = await handleMcp(
    new Request("http://localhost/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
    deps,
  );
  expect(res.status).toBe(200);
  return ((await res.json()) as { result: any }).result;
}

const call = async (name: string, args: object = {}) => {
  const r = await rpc("tools/call", { name, arguments: args });
  return { isError: !!r.isError, text: r.content[0].text as string };
};

describe("MCP server", () => {
  test("a project's platforms can be read about and saved", async () => {
    expect((await call("get_schema", { section: "projects" })).text).toContain("platforms");
    const project = { title: "Tool", description: "", link: "", type: "Utility", theme: "", pages: 0, image: "", platforms: ["Android", "Windows"] };
    expect((await call("save_entry", { section: "projects", entry: project })).isError).toBe(false);
    const { projects } = JSON.parse((await call("get_content", { sections: ["projects"] })).text);
    expect(projects.find((p: { title: string }) => p.title === "Tool")).toMatchObject({ type: "Utility", platforms: ["Android", "Windows"] });
  });

  test("tells Claude to ask before saving", async () => {
    const r = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } });
    expect(r.instructions).toContain("wait for a yes");
  });

  test("lists its tools", async () => {
    const { tools } = await rpc("tools/list");
    expect(tools.map((t: { name: string }) => t.name)).toEqual(["get_content", "get_schema", "save_entry", "delete_entry", "update_section", "reorder", "add_image", "add_pdf", "add_website_icon", "resume_status", "publish_resume", "get_analytics", "get_cv", "list_history", "restore"]);
  });

  test("saves, reads back, and reports a bad value with its field", async () => {
    expect((await call("save_entry", { section: "faq", entry: { question: "Q?", answer: "A" } })).isError).toBe(false);
    expect(JSON.parse((await call("get_content", { sections: ["faq"] })).text).faq.at(-1).question).toBe("Q?");
    const bad = await call("save_entry", { section: "faq", entry: { question: 5, answer: "A" } });
    expect(bad.isError).toBe(true);
    expect(bad.text).toContain("question");
  });

  test("tips can be added and read through the same tools as every other list", async () => {
    expect((await call("save_entry", { section: "tips", entry: { title: "Try it first", body: "b", takeaway: "so test it", tags: ["Liquibase"] } })).isError).toBe(false);
    expect(JSON.parse((await call("get_content", { sections: ["tips"] })).text).tips.at(-1).takeaway).toBe("so test it");
    expect((await call("save_entry", { section: "tips", entry: { title: "" } })).isError).toBe(true);
  });

  test("describes every section, transforms included", async () => {
    for (const section of ["profile", "projects", "experience", "education", "achievements", "tips", "sections", "employers"]) {
      const r = await call("get_schema", { section });
      expect([section, r.isError]).toEqual([section, false]);
    }
    expect((await call("get_schema", { section: "projects" })).text).toContain("gallery");
  });

  test("the CV must be a PDF that was uploaded", async () => {
    const r = await call("update_section", { section: "settings", fields: { cvUploadUrl: "/uploads/00000000-0000-0000-0000-000000000000.pdf" } });
    expect(r.isError).toBe(true);
    expect(store.getSection("settings").cvUploadUrl).toBeNull();
  });

  test("uploads a CV from an address and switches to it", async () => {
    const { url } = JSON.parse((await call("add_pdf", { url: "https://example.com/cv.pdf" })).text);
    expect(url).toEndWith(".pdf");
    expect((await call("update_section", { section: "settings", fields: { cvMode: "uploaded", cvUploadUrl: url } })).isError).toBe(false);
    expect(store.getSection("settings")).toEqual({ cvMode: "uploaded", cvUploadUrl: url });
    expect((await call("add_pdf", { url: "https://example.com/a.png" })).isError).toBe(true);
  });

  test("stores the icon of a website", async () => {
    const r = await call("add_website_icon", { site: "example.com" });
    expect(JSON.parse(r.text).url).toStartWith("/uploads/");
    expect((await call("add_website_icon", { site: "not a site" })).isError).toBe(true);
  });

  test("publishes the JSON résumé and says whether it is current", async () => {
    expect(JSON.parse((await call("resume_status")).text).built).toBe(false);
    expect(JSON.parse((await call("publish_resume")).text)).toMatchObject({ built: true, upToDate: true });
  });

  test("reads the site's numbers, 30 days unless told otherwise", async () => {
    expect((await call("get_analytics")).text).toContain("days=30");
    expect((await call("get_analytics", { days: 7 })).text).toContain("days=7");
  });

  test("reads the CV visitors get, and hands over the file when asked", async () => {
    const plain = await rpc("tools/call", { name: "get_cv", arguments: {} });
    const info = JSON.parse(plain.content[0].text);
    expect(info).toMatchObject({ url: "https://me.example/cv", source: "generated" });
    expect(info.text).toContain(store.getSection("profile").name);
    expect(plain.content.length).toBe(1);

    const withFile = await rpc("tools/call", { name: "get_cv", arguments: { include_file: true } });
    expect(withFile.content[1].resource.mimeType).toBe("application/pdf");
    expect(Buffer.from(withFile.content[1].resource.blob, "base64").subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("says when the CV is the uploaded PDF", async () => {
    const { url } = JSON.parse((await call("add_pdf", { url: "https://example.com/cv.pdf" })).text);
    await call("update_section", { section: "settings", fields: { cvMode: "uploaded", cvUploadUrl: url } });
    // this stand-in PDF has no readable text: the link and source still come back
    expect(JSON.parse((await call("get_cv")).text)).toMatchObject({ source: "uploaded", text: "" });
  });

  test("stores an image and answers its address", async () => {
    const r = await call("add_image", { url: "https://example.com/a.png" });
    expect(r.isError).toBe(false);
    const { url } = JSON.parse(r.text);
    expect(await deps.files.has(url.replace("/uploads/", ""))).toBe(true);
  });
});
