import { describe, expect, test } from "bun:test";
import { layoutRow, parsePeriod } from "./timeline";

const now = new Date(2026, 11, 1);
const entry = (id: string, text: string) => ({ id, period: parsePeriod(text, now) });
const O = { width: 1200, maxCardWidth: 420, cardGap: 24, minBranch: 64, padX: 40 };
const roles = [entry("intern", "Jan 2024 - Jun 2024"), entry("free", "Mar 2022 - Present"), entry("eng", "Nov 2024 - Present")];

describe("layoutRow (the experience tree on its side)", () => {
  const l = layoutRow(roles, now, O);
  const by = Object.fromEntries(l.items.map((i) => [i.id, i]));

  test("time runs from left to right, and current roles reach the right end", () => {
    expect(by.free!.xStart).toBeLessThan(by.intern!.xStart);
    expect(by.intern!.xStart).toBeLessThan(by.eng!.xStart);
    expect(by.eng!.xEnd).toBe(O.width - O.padX);
    expect(by.free!.xEnd).toBe(O.width - O.padX);
    expect(l.years.map((y) => y.label)).toEqual(["2023", "2024", "2025", "2026"]);
    expect(l.years[0]!.x).toBeLessThan(l.years[1]!.x);
  });

  test("roles alternate above and below, newest first", () => {
    expect([by.eng!.side, by.free!.side, by.intern!.side]).toEqual(["top", "bottom", "top"]);
  });

  test("cards stay inside the width and never overlap on a side, however many there are", () => {
    for (const width of [760, 1200, 1900]) {
      for (const count of [1, 3, 8]) {
        const many = Array.from({ length: count }, (_, i) => entry(`r${i}`, "Jan 2024 - Mar 2024"));
        const r = layoutRow(many, now, { ...O, width });
        for (const side of ["top", "bottom"]) {
          const cards = r.items.filter((i) => i.side === side).sort((a, b) => a.cardLeft - b.cardLeft);
          let edge = -O.cardGap;
          for (const c of cards) {
            expect(c.cardLeft).toBeGreaterThanOrEqual(edge + O.cardGap - 0.01);
            edge = c.cardLeft + r.cardWidth;
          }
          expect(edge).toBeLessThanOrEqual(width + 0.01);
        }
      }
    }
  });

  test("a very short role still has a visible branch inside the width", () => {
    const r = layoutRow([entry("long", "2000 - Present"), entry("short", "Dec 2026 - Dec 2026")], now, O);
    for (const i of r.items) {
      expect(i.xEnd - i.xStart).toBeGreaterThanOrEqual(O.minBranch);
      expect(i.xStart).toBeGreaterThanOrEqual(0);
      expect(i.xEnd).toBeLessThanOrEqual(O.width);
    }
  });

  test("no roles gives an empty tree", () => {
    expect(layoutRow([], now, O)).toEqual({ cardWidth: O.maxCardWidth, items: [], years: [] });
  });
});
