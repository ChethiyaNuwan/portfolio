import { describe, expect, test } from "bun:test";
import { drumColumns, turnTo, wallImages } from "./wall";

describe("wallImages", () => {
  test("lists every project's cover and extra images, covers first, without blanks or repeats", () => {
    const out = wallImages([
      { id: "a", title: "A", image: "/a.png", gallery: ["/a2.png", "", "/a.png"] },
      { id: "b", title: "B", image: "/b.png", gallery: [] },
    ]);
    expect(out.map((i) => [i.project, i.src, i.cover])).toEqual([["a", "/a.png", true], ["b", "/b.png", true], ["a", "/a2.png", false]]);
  });
});

describe("drumColumns", () => {
  const names = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

  test("a few pictures are repeated to go all the way round, the repeats marked", () => {
    const [col, ...rest] = drumColumns(names(3));
    expect(rest).toHaveLength(0);
    expect(col!.map((s) => s.item)).toEqual(["p0", "p1", "p2", "p0", "p1", "p2", "p0", "p1", "p2"]);
    expect(col!.map((s) => s.repeat)).toEqual([false, false, false, true, true, true, true, true, true]);
  });
  test("many pictures share two or three columns, each shown once", () => {
    expect(drumColumns(names(20))).toHaveLength(2);
    const three = drumColumns(names(30));
    expect(three).toHaveLength(3);
    expect(three.flat().filter((s) => !s.repeat)).toHaveLength(30);
    expect(three.every((c) => c.length >= 8)).toBe(true);
  });
  test("no pictures, no columns", () => {
    expect(drumColumns([])).toEqual([]);
  });
});

describe("turnTo", () => {
  test("brings a place to the front the shorter way round", () => {
    // 9 places, 40 degrees apart: place 1 is a step on, place 8 a step back
    expect(turnTo(0, 1, 9)).toBeCloseTo(-40, 5);
    expect(turnTo(0, 8, 9)).toBeCloseTo(40, 5);
    expect(turnTo(-720, 1, 9)).toBeCloseTo(-760, 5);
  });
});
