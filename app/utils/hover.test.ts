import { describe, expect, test } from "bun:test";
import { createHover } from "./hover";

const setup = () => {
  const sent: string[] = [];
  let pending: (() => void) | null = null;
  const hover = createHover({
    send: (p) => sent.push(`${p.kind}:${p.name}`),
    wait: (fn, ms) => {
      expect(ms).toBe(1000);
      pending = fn;
      return () => (pending = null);
    },
  });
  return { sent, hover, tick: () => pending?.() };
};

describe("held hovers", () => {
  test("counts a hover only once it has been held, and once per item", () => {
    const { sent, hover, tick } = setup();
    hover.over({ kind: "stack", name: "Vue" });
    expect(sent).toEqual([]);
    tick();
    hover.over(null);
    hover.over({ kind: "stack", name: "Vue" });
    tick();
    expect(sent).toEqual(["stack:Vue"]);
  });

  test("passing over does not count, and moving inside the same item does not restart it", () => {
    const { sent, hover, tick } = setup();
    hover.over({ kind: "project", name: "A" });
    hover.over(null);
    tick();
    expect(sent).toEqual([]);
    hover.over({ kind: "project", name: "B" });
    hover.over({ kind: "project", name: "B" });
    tick();
    expect(sent).toEqual(["project:B"]);
  });
});
