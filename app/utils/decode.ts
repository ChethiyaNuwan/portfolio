export const GLYPHS = "01<>{}[]()=;/+*#$&|!?";

/** One frame of the "decoding" effect: the first `settled` characters are real, the rest are symbols. */
export function decodeFrame(text: string, settled: number, rand: () => number): string {
  return [...text].map((c, i) => (i < settled || c === " " ? c : GLYPHS[Math.floor(rand() * GLYPHS.length)])).join("");
}

/** The job title as the home page shows it: the last word sits in the accent pill. */
export function splitRole(title: string): { lead: string; pill: string } {
  const words = title.trim().split(/\s+/);
  const pill = words.pop() ?? "";
  return { lead: words.join(" "), pill };
}
