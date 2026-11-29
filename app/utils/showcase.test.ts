import { describe, expect, test } from "bun:test";
import { reelCards, reelSlides } from "./showcase";

const projects = [
  { id: "a", image: "/a.png", gallery: ["/a2.png", ""] },
  { id: "b", image: "/b.png", gallery: [] },
  { id: "c", image: "/c.png", gallery: [] },
];
const slides = reelSlides(projects);

describe("reelSlides", () => {
  test("is one slide a project, showing its cover", () => {
    expect(slides.map((s) => [s.project, s.src])).toEqual([[0, "/a.png"], [1, "/b.png"], [2, "/c.png"]]);
  });
});

describe("reelCards", () => {
  test("shows the previous, current and next picture, going round at both ends", () => {
    expect(reelCards(slides, 0).map((c) => [c.place, c.slide.src])).toEqual([["prev", "/c.png"], ["current", "/a.png"], ["next", "/b.png"]]);
    expect(reelCards(slides, 7).map((c) => c.slide.src)).toEqual(["/a.png", "/b.png", "/c.png"]);
  });
  test("keeps a card's key as it moves from next to current, so it travels", () => {
    expect(reelCards(slides, 1)[1]!.key).toBe(reelCards(slides, 0)[2]!.key);
  });
  test("one picture stands alone; none shows nothing", () => {
    expect(reelCards(slides.slice(0, 1), 3).map((c) => c.place)).toEqual(["current"]);
    expect(reelCards([], 0)).toEqual([]);
  });
});
