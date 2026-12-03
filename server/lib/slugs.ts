// Addresses of the project pages: /work/<slug>. A slug is kept once it is set, so links stay working when a title
// changes; an empty one is made from the title. Two projects never share one.

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}

export function assignSlugs<T extends { id: string; title: string; slug: string }>(list: T[]): T[] {
  const used = new Set<string>();
  return list.map((p) => {
    const base = p.slug || slugify(p.title) || `project-${slugify(p.id) || "1"}`;
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    used.add(slug);
    return slug === p.slug ? p : { ...p, slug };
  });
}
