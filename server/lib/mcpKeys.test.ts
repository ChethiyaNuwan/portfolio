import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, type Store } from "./db";
import { createKey, verifyKey } from "./mcpKeys";

let dir: string;
let store: Store;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "mcp-"));
  store = openStore(dir);
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("access keys", () => {
  test("only the created key, sent as a bearer token, opens the door", () => {
    const { key } = createKey(store, "Claude");
    expect(key).toStartWith("pf_");
    expect(verifyKey(store, `Bearer ${key}`)).toBe(true);
    for (const bad of [undefined, "", key, "Bearer nope", `Bearer ${key}x`]) expect(verifyKey(store, bad)).toBe(false);
  });

  test("a revoked key stops working", () => {
    const { id, key } = createKey(store, "Claude");
    expect(store.deleteKey(id)).toBe(true);
    expect(verifyKey(store, `Bearer ${key}`)).toBe(false);
    expect(store.deleteKey(id)).toBe(false);
  });

  test("listing shows last use and nothing secret", () => {
    const { key } = createKey(store, "Claude");
    expect(store.listKeys()[0]!.lastUsedAt).toBeNull();
    verifyKey(store, `Bearer ${key}`);
    expect(Object.keys(store.listKeys()[0]!).sort()).toEqual(["createdAt", "id", "lastUsedAt", "name"]);
    expect(store.listKeys()[0]!.lastUsedAt).toBeGreaterThan(0);
  });
});

describe("change history", () => {
  test("keeps the last 50, newest first", () => {
    for (let i = 1; i <= 51; i++) store.addChange({ section: "faq", summary: `c${i}`, before: "[]", after: "[]" });
    const list = store.listChanges();
    expect(list.length).toBe(50);
    expect(list[0]!.summary).toBe("c51");
    expect(list.at(-1)!.summary).toBe("c2");
  });
});
