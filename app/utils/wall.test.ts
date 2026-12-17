import { describe, expect, test } from "bun:test";
import { pictureFrames } from "./projects";
import { drumColumns, turnTo, wallProjects } from "./wall";

describe("wallProjects", () => {
  const projects = [
    { id: "a", title: "A", image: "/a.png", gallery: ["/a2.png", "", "/a.png"] },
    { id: "b", title: "B", image: "/b.png", gallery: [] },
  ];

  test("one place for each project, with all its pictures and no blanks or repeats", () => {
    expect(wallProjects(projects)).toEqual([
      { project: "a", title: "A", pictures: ["/a.png", "/a2.png"] },
      { project: "b", title: "B", pictures: ["/b.png"] },
    ]);
  });

  test("pictures that do not load are left out, and a project with none left has no place", () => {
    const out = wallProjects([...projects, { id: "c", title: "C", image: "", gallery: [] }], new Set(["/a.png", "/b.png"]));
    expect(out).toEqual([{ project: "a", title: "A", pictures: ["/a2.png"] }]);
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

describe("pictureFrames", () => {
  test("tall pictures share a frame, three at most; wide ones have their own", () => {
    const tall = new Set(["p1", "p2", "p3", "p4"]);
    expect(pictureFrames(["w1", "p1", "w2", "p2", "p3", "p4"], tall)).toEqual([["w1"], ["p1", "p2", "p3"], ["w2"], ["p4"]]);
    expect(pictureFrames(["w1", "w2"], tall)).toEqual([["w1"], ["w2"]]);
    expect(pictureFrames([], tall)).toEqual([]);
  });
});
