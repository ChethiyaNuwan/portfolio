import { describe, expect, test } from "bun:test";
import { seedContent } from "../../server/lib/seed";
import { sectionSchemas } from "../../server/lib/schemas";
import { bootLog, fillSplash, programName, splashSchedule } from "./splash";

describe("programName", () => {
  test("is the first name, in lower case", () => {
    expect(programName("  Chethiya  Nuwan ")).toBe("chethiya");
    expect(programName("")).toBe("portfolio");
  });
});

describe("fillSplash", () => {
  test("puts the program name in and leaves unknown braces alone", () => {
    expect(fillSplash("./{name}.sh {x}", "Chethiya Nuwan")).toBe("./chethiya.sh {x}");
  });
});

describe("bootLog", () => {
  const log = (lines: string, projects = 3, technologies = 12) => bootLog(lines, "Chethiya Nuwan", projects, technologies);

  test("splits each line into source and message, skipping blank lines", () => {
    expect(log("Config | Loading {name}.config\n\n  Just a message  ").map((l) => [l.source, l.text])).toEqual([
      ["Config", "Loading chethiya.config"],
      ["", "Just a message"],
    ]);
  });
  test("keeps colons and later bars in the message", () => {
    expect(log("Net | at 10:00 | ok")[0]!.text).toBe("at 10:00 | ok");
  });
  test("counts the real content, singular for one, and drops a line whose count is zero", () => {
    expect(log("Resolved {projects}\nLinked {technologies}").map((l) => l.text)).toEqual(["Resolved 3 projects", "Linked 12 technologies"]);
    expect(log("Resolved {projects}\nLinked {technologies}", 1, 0).map((l) => l.text)).toEqual(["Resolved 1 project"]);
  });
  test("times rise, and {time} is the time of its own line", () => {
    const lines = log("one\ntwo\nStarted in {time} seconds");
    expect(Number(lines[1]!.time)).toBeGreaterThan(Number(lines[0]!.time));
    expect(lines[2]!.text).toBe(`Started in ${lines[2]!.time} seconds`);
  });
});

describe("splash section", () => {
  test("the starting text is valid and ends with the program started", () => {
    const splash = sectionSchemas.splash.parse(seedContent.splash);
    expect(bootLog(splash.lines, "Chethiya Nuwan", 3, 12).at(-1)!.text).toMatch(/^Started chethiya in \d+\.\d{3} seconds$/);
  });
  test("refuses more lines than the window holds", () => {
    const lines = Array.from({ length: 17 }, (_, i) => `line ${i}`).join("\n");
    expect(sectionSchemas.splash.safeParse({ ...seedContent.splash, lines }).success).toBe(false);
  });
});

describe("splashSchedule", () => {
  test("computes monotonically increasing delays for characters, log lines, and completion", () => {
    const s = splashSchedule(13, 5, 100);
    expect(s.charAt).toHaveLength(13);
    expect(s.charAt[0]).toBe(0);
    expect(s.logAt).toBeGreaterThan(s.charAt.at(-1)!);
    expect(s.lineAt[0]).toBe(s.logAt);
    expect(s.successAt).toBeGreaterThan(s.lineAt.at(-1)!);
    expect(s.totalMs).toBeGreaterThan(s.successAt);
  });
  test("scales inversely with splashSpeed", () => {
    const normal = splashSchedule(10, 4, 100);
    const fast = splashSchedule(10, 4, 200);
    expect(fast.totalMs).toBeCloseTo(normal.totalMs / 2, -1);
  });
});
