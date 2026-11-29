import { describe, expect, test } from "bun:test";
import { createDwell } from "./dwell";

function setup() {
  let at = 0;
  let visible = true;
  const events: [string, string, number?][] = [];
  const d = createDwell({ now: () => at, visible: () => visible, send: (event, p) => events.push([event, p.section, p.seconds]) });
  return {
    events,
    d,
    wait: (s: number) => (at += s * 1000),
    hide: () => ((visible = false), d.visibility()),
    show: () => ((visible = true), d.visibility()),
  };
}

describe("section dwell", () => {
  test("reports each view, and the seconds spent when moving on", () => {
    const t = setup();
    t.d.enter("intro");
    t.wait(5);
    t.d.enter("work");
    expect(t.events).toEqual([["section_view", "intro", undefined], ["section_dwell", "intro", 5], ["section_view", "work", undefined]]);
  });
  test("counts only the time the tab is visible, and never twice", () => {
    const t = setup();
    t.d.enter("intro");
    t.wait(2);
    t.hide();
    t.wait(60);
    t.show();
    t.wait(3);
    t.d.flush();
    t.d.flush();
    expect(t.events.filter((e) => e[0] === "section_dwell")).toEqual([["section_dwell", "intro", 2], ["section_dwell", "intro", 3]]);
  });
  test("stops counting on leaving the home page, and sees the section again on return", () => {
    const t = setup();
    t.d.enter("intro");
    t.wait(4);
    t.d.enter(""); // another page
    t.wait(30);
    t.hide();
    t.show();
    t.d.enter("intro");
    expect(t.events).toEqual([["section_view", "intro", undefined], ["section_dwell", "intro", 4], ["section_view", "intro", undefined]]);
    expect(t.d.current()).toBe("intro");
  });
  test("ignores glances under a second", () => {
    const t = setup();
    t.d.enter("intro");
    t.wait(0.4);
    t.d.enter("work");
    expect(t.events.map((e) => e[0])).toEqual(["section_view", "section_view"]);
  });
});
