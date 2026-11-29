import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, type Store } from "./db";
import { seedContent } from "./seed";

let dir: string;
let store: Store | undefined;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "store-"));
});
afterEach(() => {
  store?.close();
  store = undefined;
  rmSync(dir, { recursive: true, force: true });
});

describe("content store", () => {
  test("fresh store returns seed content and creates uploads dir", () => {
    store = openStore(dir);
    expect(store.getContent()).toEqual(seedContent);
    expect(existsSync(join(dir, "uploads"))).toBe(true);
  });

  test("saved sections persist across re-open without re-seeding", () => {
    store = openStore(dir);
    const faq = [{ id: "x", question: "Q?", answer: "A." }];
    store.saveSection("faq", faq);
    store.close();
    store = openStore(dir);
    expect(store.getSection("faq")).toEqual(faq);
  });

  test("invalid payload throws and leaves value and version unchanged", () => {
    store = openStore(dir);
    const before = store.version();
    expect(() => store!.saveSection("projects", [{ id: "1", pages: "x" }])).toThrow();
    expect(store.getSection("projects")).toEqual(seedContent.projects);
    expect(store.version()).toBe(before);
  });

  test("updatedAt is the time of the latest content write", async () => {
    store = openStore(dir);
    const seeded = store.updatedAt();
    expect(seeded).toBeGreaterThan(0);
    await Bun.sleep(5);
    store.saveSection("faq", []);
    expect(store.updatedAt()).toBeGreaterThan(seeded);
  });

  test("version increments by one per successful save", () => {
    store = openStore(dir);
    const v = store.version();
    store.saveSection("faq", []);
    store.saveSection("faq", []);
    expect(store.version()).toBe(v + 2);
  });
});

describe("opening a database written by the previous version", () => {
  test("adds defaults to stored sections and seeds sections that did not exist", async () => {
    store = openStore(dir);
    store.close();
    store = undefined;

    const { Database } = await import("bun:sqlite");
    const raw = new Database(join(dir, "portfolio.db"));
    const oldProjects = seedContent.projects.map(({ tags: _t, gallery: _g, ...rest }) => rest);
    raw.run("UPDATE sections SET value = ? WHERE key = 'projects'", [JSON.stringify(oldProjects)]);
    raw.run("DELETE FROM sections WHERE key IN ('education')");
    raw.close();

    store = openStore(dir);
    expect(store.getSection("projects")[0]!.tags).toEqual([]);
    expect(store.getSection("projects")[0]!.gallery).toEqual([]);
    expect(store.getSection("education")).toEqual(seedContent.education);
  });
});

describe("passkeys", () => {
  test("add, read, touch and delete", () => {
    store = openStore(dir);
    expect(store.listPasskeys()).toEqual([]);
    store.addPasskey({ id: "abc", name: "Laptop", publicKey: "pk", counter: 0, transports: ["internal"] });
    const p = store.getPasskey("abc")!;
    expect(p.name).toBe("Laptop");
    expect(p.transports).toEqual(["internal"]);
    expect(p.lastUsedAt).toBeNull();
    store.touchPasskey("abc", 5);
    expect(store.getPasskey("abc")!.counter).toBe(5);
    expect(store.getPasskey("abc")!.lastUsedAt).not.toBeNull();
    expect(store.deletePasskey("abc")).toBe(true);
    expect(store.deletePasskey("abc")).toBe(false);
    expect(store.getPasskey("abc")).toBeUndefined();
  });
  test("survive reopening the database", () => {
    store = openStore(dir);
    store.addPasskey({ id: "k1", name: "Phone", publicKey: "pk", counter: 1, transports: [] });
    store.close();
    store = openStore(dir);
    expect(store.listPasskeys().map((p) => p.id)).toEqual(["k1"]);
  });
});

describe("one-time upgrade for the new design", () => {
  // writes the database the way the previous design left it
  const legacy = async (avatar: string, theme: { accentDark: string; accentLight: string }) => {
    openStore(dir).close();
    const { Database } = await import("bun:sqlite");
    const raw = new Database(join(dir, "portfolio.db"));
    const { avatarCutout: _c, ...profile } = { ...seedContent.profile, avatar };
    raw.run("UPDATE sections SET value = ? WHERE key = 'profile'", [JSON.stringify(profile)]);
    raw.run("UPDATE sections SET value = ? WHERE key = 'theme'", [JSON.stringify(theme)]);
    raw.run("DELETE FROM meta WHERE key = 'ui2'");
    raw.close();
  };
  const OLD = { accentDark: "#6f8bff", accentLight: "#2447ff" };

  test("the default photo gets its cut-out and the old default colours become teal", async () => {
    await legacy("/profile.jpg", OLD);
    store = openStore(dir);
    expect(store.getSection("profile").avatarCutout).toBe("/profile-cutout.webp");
    expect(store.getSection("theme")).toMatchObject({ accentDark: "#14b8a6", accentLight: "#0f766e" });
  });

  test("an uploaded photo and custom colours are left alone", async () => {
    const custom = { accentDark: "#ff0000", accentLight: "#2447ff" };
    await legacy("/uploads/me.webp", custom);
    store = openStore(dir);
    expect(store.getSection("profile").avatarCutout).toBe("");
    expect(store.getSection("theme")).toMatchObject(custom);
  });

  test("runs once: choosing the old blue afterwards sticks", async () => {
    await legacy("/profile.jpg", OLD);
    store = openStore(dir);
    store.saveSection("theme", OLD);
    store.saveSection("profile", { ...store.getSection("profile"), avatarCutout: "" });
    store.close();
    store = openStore(dir);
    expect(store.getSection("theme")).toMatchObject(OLD);
    expect(store.getSection("profile").avatarCutout).toBe("");
  });
});
