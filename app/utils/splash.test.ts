import { describe, expect, test } from "bun:test";
import { buildSteps } from "./splash";

describe("buildSteps", () => {
  test("names the project and counts the real content", () => {
    expect(buildSteps("Chethiya  Nuwan", 3, 12)).toEqual(["Compiling chethiya-nuwan", "Bundled 3 projects", "Linked 12 technologies", "Optimised assets"]);
  });
  test("uses the singular for one and leaves out empty lists", () => {
    expect(buildSteps("Ann", 1, 0)).toEqual(["Compiling ann", "Bundled 1 project", "Optimised assets"]);
  });
});
