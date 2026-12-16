import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, type Store } from "./db";
import { localFiles } from "./files";
import { handleMcp, type McpDeps } from "./mcpServer";

let dir: string;
let store: Store;
let deps: McpDeps;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "mcp-"));
  store = openStore(dir);
  // a 1x1 PNG
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWwVfwAAAABJRU5ErkJggg==", "base64");
  deps = { store, files: localFiles(dir), fetchImage: async () => new Uint8Array(png) };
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
  test("tells Claude to ask before saving", async () => {
    const r = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } });
    expect(r.instructions).toContain("wait for a yes");
  });

  test("lists its tools", async () => {
    const { tools } = await rpc("tools/list");
    expect(tools.map((t: { name: string }) => t.name)).toEqual(["get_content", "get_schema", "save_entry", "delete_entry", "update_section", "reorder", "add_image", "list_history", "restore"]);
  });

  test("saves, reads back, and reports a bad value with its field", async () => {
    expect((await call("save_entry", { section: "faq", entry: { question: "Q?", answer: "A" } })).isError).toBe(false);
    expect(JSON.parse((await call("get_content", { sections: ["faq"] })).text).faq.at(-1).question).toBe("Q?");
    const bad = await call("save_entry", { section: "faq", entry: { question: 5, answer: "A" } });
    expect(bad.isError).toBe(true);
    expect(bad.text).toContain("question");
  });

  test("describes every section, transforms included", async () => {
    for (const section of ["profile", "projects", "experience", "education", "achievements", "sections", "employers"]) {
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

  test("stores an image and answers its address", async () => {
    const r = await call("add_image", { url: "https://example.com/a.png" });
    expect(r.isError).toBe(false);
    const { url } = JSON.parse(r.text);
    expect(await deps.files.has(url.replace("/uploads/", ""))).toBe(true);
  });
});
