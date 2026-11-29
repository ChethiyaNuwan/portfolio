import { describe, expect, test } from "bun:test";
import { sectionSchemas } from "../../server/lib/schemas";
import { seedContent } from "../../server/lib/seed";
import { blankItem, sectionConfigs } from "./adminFields";

describe("services linked to projects", () => {
  test("a saved service without links gets an empty list, and keeps the ones it has", () => {
    const [first] = seedContent.services;
    const { projects: _, ...old } = first!;
    expect(sectionSchemas.services.parse([old])[0]!.projects).toEqual([]);
    expect(sectionSchemas.services.parse([{ ...old, projects: ["1", "2"] }])[0]!.projects).toEqual(["1", "2"]);
  });
  test("the admin offers a project picker, empty for a new service", () => {
    expect(sectionConfigs.services!.fields.find((f) => f.key === "projects")?.type).toBe("projectpick");
    expect(blankItem("services").projects).toEqual([]);
  });
});
