/**
 * The start-up log on the splash screen. Its text is edited in the admin (Splash screen) and may use
 * {name} (the owner's first name), {projects}, {technologies} (counted from the content) and {time}.
 */
export interface LogLine {
  time: string; // seconds since the start
  source: string;
  text: string;
}

export const programName = (name: string) => name.trim().split(/\s+/)[0]!.toLowerCase() || "portfolio";

export const fillSplash = (text: string, name: string) => text.replaceAll("{name}", programName(name));

/** One log line per written line, as "Source | message" or just "message". */
export function bootLog(lines: string, name: string, projects: number, technologies: number): LogLine[] {
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const counts: [token: string, n: number, words: string][] = [
    ["{projects}", projects, count(projects, "project", "projects")],
    ["{technologies}", technologies, count(technologies, "technology", "technologies")],
  ];
  return lines
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !counts.some(([token, n]) => !n && l.includes(token))) // nothing to count: leave the line out
    .map((line, i) => {
      const time = (0.012 + i * 0.187).toFixed(3);
      const bar = line.indexOf("|");
      let text = fillSplash(line.slice(bar + 1).trim(), name).replaceAll("{time}", time);
      for (const [token, , words] of counts) text = text.replaceAll(token, words);
      return { time, source: bar < 0 ? "" : line.slice(0, bar).trim(), text };
    });
}
