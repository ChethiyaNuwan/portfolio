import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore } from "../../server/lib/db";
import { sectionSchemas } from "../../server/lib/schemas";
import { seedContent } from "../../server/lib/seed";
import { sectionConfigs } from "./adminFields";

const colours = { accentDark: "#14b8a6", accentLight: "#0f766e" };

describe("appearance settings", () => {
  test("all have a starting value when only the colours were saved", () => {
    expect(sectionSchemas.theme.parse(colours)).toEqual(seedContent.theme);
  });
  test("every setting is offered in the admin, in a group", () => {
    const fields = sectionConfigs.theme!.fields;
    expect(fields.map((f) => f.key).sort()).toEqual(Object.keys(seedContent.theme).sort());
    expect(fields.every((f) => f.group)).toBe(true);
  });
  test("sliders refuse values outside the range they offer", () => {
    for (const f of sectionConfigs.theme!.fields.filter((f) => f.type === "range")) {
      expect(sectionSchemas.theme.safeParse({ ...colours, [f.key]: f.min! - 1 }).success).toBe(false);
      expect(sectionSchemas.theme.safeParse({ ...colours, [f.key]: f.max! + 1 }).success).toBe(false);
      expect(sectionSchemas.theme.safeParse({ ...colours, [f.key]: f.max }).success).toBe(true);
    }
  });
});

describe("sizes and speeds saved under Profile move to Appearance", () => {
  let dir = "";
  beforeEach(() => (dir = mkdtempSync(join(tmpdir(), "store-"))));
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  test("keeping the owner's values, once", () => {
    openStore(dir).close();
    const raw = new Database(join(dir, "portfolio.db"));
    raw.run("UPDATE sections SET value = ? WHERE key = 'profile'", [JSON.stringify({ ...seedContent.profile, avatarSize: 130, avatarSizeMobile: 70, marqueeSpeed: 50 })]);
    raw.run("UPDATE sections SET value = ? WHERE key = 'theme'", [JSON.stringify({ ...colours, gallerySize: 120 })]);
    raw.close();

    let store = openStore(dir);
    expect(store.getSection("theme")).toMatchObject({ avatarSize: 130, avatarSizeMobile: 70, marqueeSpeed: 50, gallerySize: 120 });
    expect(store.getSection("profile")).not.toHaveProperty("marqueeSpeed");
    store.saveSection("theme", { ...store.getSection("theme"), marqueeSpeed: 200 });
    store.close();
    store = openStore(dir);
    expect(store.getSection("theme").marqueeSpeed).toBe(200);
    store.close();
  });
});
