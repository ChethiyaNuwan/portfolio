import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore } from "./db";
import { mergePlans } from "./plans";
import { seedContent } from "./seed";

const service = (title: string, extra: { completedWorks?: string; experience?: string } = {}) => ({ id: title, title, description: "", icon: "", link: "", projects: [], ...extra });
const plan = (name: string, completedWorks: string, experience: string) => ({ service: name, completedWorks, experience });

describe("mergePlans", () => {
  test("gives each service the figures of the plan with the matching name, shortened names included", () => {
    const out = mergePlans([service("Web Design"), service("Web Development"), service("Mobile App Development")], [plan("Mobile Dev", "3+", "2+"), plan("Web Dev", "20+", "4+")]);
    expect(out.map((s) => [s.title, s.completedWorks, s.experience])).toEqual([["Web Design", undefined, undefined], ["Web Development", "20+", "4+"], ["Mobile App Development", "3+", "2+"]]);
  });
  test("never replaces figures a service already has, and ignores unnamed plans", () => {
    expect(mergePlans([service("Web Development", { completedWorks: "9", experience: "1" })], [plan("Web Dev", "20+", "4+")])[0]).toMatchObject({ completedWorks: "9", experience: "1" });
    expect(mergePlans([service("Web Design")], [plan("", "1", "1")])[0]!.completedWorks).toBeUndefined();
  });
});

describe("moving the plans into the services", () => {
  let dir = "";
  beforeEach(() => (dir = mkdtempSync(join(tmpdir(), "store-"))));
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  test("happens once for an existing site", () => {
    openStore(dir).close();
    const raw = new Database(join(dir, "portfolio.db"));
    const old = seedContent.services.map(({ completedWorks: _c, experience: _e, ...s }) => s);
    raw.run("UPDATE sections SET value = ? WHERE key = 'services'", [JSON.stringify(old)]);
    raw.run("INSERT OR REPLACE INTO sections (key, value, updated_at) VALUES ('plans', ?, 0)", [JSON.stringify([plan("Web Dev", "20+", "4+")])]);
    raw.run("DELETE FROM meta WHERE key = 'plans'");
    raw.close();

    let store = openStore(dir);
    const web = () => store.getSection("services").find((s) => s.title === "Web Development")!;
    expect(web()).toMatchObject({ completedWorks: "20+", experience: "4+" });
    store.saveSection("services", store.getSection("services").map((s) => ({ ...s, completedWorks: "" })));
    store.close();
    store = openStore(dir);
    expect(web().completedWorks).toBe("");
    store.close();
  });
});
