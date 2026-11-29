import { describe, expect, test } from "bun:test";
import { bootLog, programName } from "./splash";

describe("programName", () => {
  test("is the first name, in lower case", () => {
    expect(programName("  Chethiya  Nuwan ")).toBe("chethiya");
    expect(programName("")).toBe("portfolio");
  });
});

describe("bootLog", () => {
  const text = (projects: number, technologies: number) => bootLog("Chethiya Nuwan", projects, technologies).map((l) => l.text);

  test("starts and ends with the program, and counts the real content", () => {
    const lines = text(3, 12);
    expect(lines[0]).toBe("Starting chethiya");
    expect(lines).toContain("Loading chethiya.config");
    expect(lines).toContain("Resolved 3 projects");
    expect(lines).toContain("Linked 12 technologies");
    expect(lines.at(-1)).toMatch(/^Started chethiya in \d+\.\d{3} seconds$/);
  });
  test("uses the singular for one and leaves out empty lists", () => {
    expect(text(1, 0)).toContain("Resolved 1 project");
    expect(text(1, 0).join()).not.toContain("technolog");
  });
  test("times rise from line to line", () => {
    const times = bootLog("Ann", 1, 1).map((l) => Number(l.time));
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(times).size).toBe(times.length);
  });
});
