/** The pretend start-up log on the splash screen, named after the site's owner and counting the real content. */
export interface LogLine {
  time: string; // seconds since the start
  source: string;
  text: string;
}

export const programName = (name: string) => name.trim().split(/\s+/)[0]!.toLowerCase() || "portfolio";

export function bootLog(name: string, projects: number, technologies: number): LogLine[] {
  const app = programName(name);
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const lines: [source: string, text: string][] = [
    ["Bootstrap", `Starting ${app}`],
    ["Bootstrap", "No active profile set, using default"],
    ["Config", `Loading ${app}.config`],
    ["Context", "Initialising application context"],
    ...(projects ? [["Registry", `Resolved ${count(projects, "project", "projects")}`] as [string, string]] : []),
    ...(technologies ? [["Registry", `Linked ${count(technologies, "technology", "technologies")}`] as [string, string]] : []),
    ["Compiler", "Compiling sources"],
    ["TestRunner", "All checks passed"],
    ["Packager", `Packaged ${app}.app`],
    ["Server", "Listening for visitors on port 443"],
  ];
  const at = (i: number) => (0.012 + i * 0.187).toFixed(3);
  lines.push(["Bootstrap", `Started ${app} in ${at(lines.length)} seconds`]);
  return lines.map(([source, text], i) => ({ time: at(i), source, text }));
}
