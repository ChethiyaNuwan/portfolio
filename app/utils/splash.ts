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

export interface SplashSchedule {
  charAt: number[];
  logAt: number;
  lineAt: number[];
  successAt: number;
  totalMs: number;
}

/** Deterministic reveal delays (in ms) so CSS starts typing on first paint while resources load. */
export function splashSchedule(commandLength: number, logCount: number, speed = 100): SplashSchedule {
  const pace = 100 / Math.max(1, speed);
  const keyMs = 40 * pace;
  const lineMs = 150 * pace;
  const strikeMs = 80 * pace;

  const charAt = Array.from({ length: commandLength }, (_, i) => Math.round(i * keyMs));
  const logAt = commandLength ? Math.round((commandLength - 1) * keyMs + lineMs * 2) : 0;

  const lineAt: number[] = [];
  let cursor = logAt;
  for (let i = 0; i < logCount; i++) {
    lineAt.push(Math.round(cursor));
    // Deterministic uneven spacing between lines (0.7x..1.3x) so SSR and client match
    cursor += lineMs * (0.7 + ((i * 37) % 7) * 0.1);
  }
  const successAt = Math.round(cursor);
  const totalMs = Math.round(successAt + strikeMs);
  return { charAt, logAt, lineAt, successAt, totalMs };
}
