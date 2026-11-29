/** The lines of the pretend build on the splash screen, made from the site's own content. */
export function buildSteps(name: string, projects: number, technologies: number): string[] {
  const slug = name.trim().toLowerCase().split(/\s+/).join("-");
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return [
    `Compiling ${slug}`,
    ...(projects ? [`Bundled ${count(projects, "project", "projects")}`] : []),
    ...(technologies ? [`Linked ${count(technologies, "technology", "technologies")}`] : []),
    "Optimised assets",
  ];
}
