import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, type Store } from "./db";
import { deleteEntry, history, reorder, restore, saveEntry, updateSection } from "./mcpEdits";

let dir: string;
let store: Store;
const faq = () => store.getSection("faq");

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "mcp-"));
  store = openStore(dir);
  store.saveSection("faq", [
    { id: "a", question: "A?", answer: "1" },
    { id: "b", question: "B?", answer: "2" },
  ]);
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("entries", () => {
  test("a partial save changes only the fields given", () => {
    saveEntry(store, "faq", { id: "a", answer: "new" });
    expect(faq()).toEqual([
      { id: "a", question: "A?", answer: "new" },
      { id: "b", question: "B?", answer: "2" },
    ]);
  });

  test("without a known id the entry is added and given one", () => {
    const saved = saveEntry(store, "faq", { question: "C?", answer: "3" });
    expect(saved.id).toBeTruthy();
    expect(faq().length).toBe(3);
  });

  test("a new project gets its page address", () => {
    const saved = saveEntry(store, "projects", { title: "My New Thing", description: "", link: "", type: "", theme: "", pages: 0, image: "" });
    expect(saved.slug).toBe("my-new-thing");
  });

  test("a misspelled field is an error and nothing changes", () => {
    expect(() => saveEntry(store, "faq", { id: "a", anser: "x" })).toThrow("anser");
    expect(faq()[0]!.answer).toBe("1");
    expect(history(store)).toEqual([]);
  });

  test("an invalid value leaves content and history alone", () => {
    expect(() => saveEntry(store, "faq", { id: "a", answer: 5 })).toThrow();
    expect(faq()[0]!.answer).toBe("1");
    expect(history(store)).toEqual([]);
  });

  test("saving nothing new adds no history", () => {
    saveEntry(store, "faq", { id: "a", answer: "1" });
    expect(history(store)).toEqual([]);
  });

  test("delete, reorder and their refusals", () => {
    reorder(store, "faq", ["b", "a"]);
    expect(faq().map((f) => f.id)).toEqual(["b", "a"]);
    expect(() => reorder(store, "faq", ["b"])).toThrow();
    expect(() => reorder(store, "faq", ["b", "b"])).toThrow();
    deleteEntry(store, "faq", "a");
    expect(faq().map((f) => f.id)).toEqual(["b"]);
    expect(() => deleteEntry(store, "faq", "zzz")).toThrow("zzz");
    expect(() => deleteEntry(store, "nope", "a")).toThrow("nope");
    expect(() => deleteEntry(store, "profile", "a")).toThrow();
  });

  test("a home page section cannot be deleted", () => {
    expect(() => deleteEntry(store, "sections", "work")).toThrow("visible");
  });
});

describe("single-record sections", () => {
  test("only the fields given change", () => {
    const before = store.getSection("profile");
    updateSection(store, "profile", { title: "Engineer" });
    expect(store.getSection("profile")).toEqual({ ...before, title: "Engineer" });
  });

  test("unknown fields and list sections are refused", () => {
    expect(() => updateSection(store, "profile", { nme: "x" })).toThrow("nme");
    expect(() => updateSection(store, "faq", { question: "x" })).toThrow();
  });
});

describe("restore", () => {
  const lastId = () => history(store)[0]!.id;

  test("brings back a deleted entry, and can itself be undone", () => {
    const before = faq();
    deleteEntry(store, "faq", "a");
    restore(store, lastId());
    expect(faq()).toEqual(before);
    restore(store, lastId());
    expect(faq().map((f) => f.id)).toEqual(["b"]);
  });

  test("restoring an older change undoes the later ones too", () => {
    const before = faq();
    saveEntry(store, "faq", { id: "a", answer: "x" });
    const first = lastId();
    saveEntry(store, "faq", { id: "b", answer: "y" });
    expect(restore(store, first)).toEqual({ section: "faq", undone: 2 });
    expect(faq()).toEqual(before);
  });

  test("refuses after an edit made in the admin", () => {
    saveEntry(store, "faq", { id: "a", answer: "x" });
    store.saveSection("faq", []);
    expect(() => restore(store, lastId())).toThrow("admin");
    expect(faq()).toEqual([]);
  });

  test("refuses when the admin edit sits between two changes", () => {
    saveEntry(store, "faq", { id: "a", answer: "x" });
    const first = lastId();
    store.saveSection("faq", [...faq(), { id: "c", question: "C?", answer: "3" }]);
    saveEntry(store, "faq", { id: "b", answer: "y" });
    expect(() => restore(store, first)).toThrow("admin");
    expect(faq().length).toBe(3);
  });

  test("unknown change id", () => {
    expect(() => restore(store, 999)).toThrow("999");
  });
});
