import { describe, expect, test } from "bun:test";
import { greetingLines, keyDelay, typedLines } from "./greeting";

describe("greetingLines", () => {
  test("greets with the first name, on two lines", () => {
    expect(greetingLines("  Chethiya  Nuwan ")).toEqual(["Hi I’m", "Chethiya"]);
  });
});

describe("typedLines", () => {
  const lines = ["Hi", "Ann"];
  test("types one line after the other, the caret on the line being typed", () => {
    expect(typedLines(lines, 0)).toEqual([{ done: "", rest: "Hi", caret: true }, { done: "", rest: "Ann", caret: false }]);
    expect(typedLines(lines, 3)).toEqual([{ done: "Hi", rest: "", caret: false }, { done: "A", rest: "nn", caret: true }]);
  });
  test("shows everything, without a caret, once typed or when not typing", () => {
    const full = [{ done: "Hi", rest: "", caret: false }, { done: "Ann", rest: "", caret: false }];
    expect(typedLines(lines, 5)).toEqual(full);
    expect(typedLines(lines, null)).toEqual(full);
  });
});

describe("keyDelay", () => {
  test("waits a moment after Hi, then types on", () => {
    expect(keyDelay(2)).toBeGreaterThan(keyDelay(1) * 5);
    expect(keyDelay(3)).toBe(keyDelay(1));
  });
});

describe("an edited greeting", () => {
  test("replaces the words before the name, or leaves the name alone when empty", () => {
    expect(greetingLines("Ann Lee", "Hello from")).toEqual(["Hello from", "Ann"]);
    expect(greetingLines("Ann Lee", "  ")).toEqual(["Ann"]);
  });
  test("pauses after its first word, and types faster at a higher speed", () => {
    expect(keyDelay(5, 5)).toBeGreaterThan(keyDelay(4, 5) * 5);
    expect(keyDelay(1, 5, 200)).toBe(keyDelay(1, 5) / 2);
  });
});
