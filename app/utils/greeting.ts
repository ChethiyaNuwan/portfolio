/** The big text on the home page, in two parts shown side by side. */
export const greetingLines = (name: string, greeting = "Hi I’m") => [greeting.trim(), name.trim().split(/\s+/)[0]!].filter(Boolean);

export interface TypedLine {
  done: string;
  rest: string; // not typed yet: laid out but unseen, so nothing moves while typing
  caret: boolean;
}

/** The lines after `count` characters have been typed; null means not typing (all shown). */
export function typedLines(lines: string[], count: number | null): TypedLine[] {
  let left = count ?? Infinity;
  const total = lines.join("").length;
  return lines.map((line) => {
    const n = Math.max(0, Math.min(line.length, left));
    // the caret sits in the first line that still has characters to come
    const caret = count !== null && count < total && left >= 0 && left < line.length;
    left -= line.length;
    return { done: line.slice(0, n), rest: line.slice(n), caret };
  });
}

/** Milliseconds before the next character, given how many are typed: a breath after the first word ("Hi"). */
export const keyDelay = (typed: number, pauseAt = 2, speed = 100) => ((typed === pauseAt ? 700 : 75) * 100) / speed;
