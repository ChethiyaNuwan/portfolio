/** The sections the home page shows: switched on in the admin (Sections), and not empty. */
export function shownSections<T extends { id: string; visible: boolean }>(sections: T[], content: { testimonials: unknown[]; achievements: unknown[]; tips: unknown[] }, posts: number): T[] {
  const empty: Record<string, boolean> = { testimonials: !content.testimonials.length, achievements: !content.achievements.length, tips: !content.tips.length, blog: !posts };
  return sections.filter((s) => s.visible && !empty[s.id]);
}

/** Where a section's link in the bottom bar leads from another page. Contact has a page of its own, with the FAQ. */
export const sectionLink = (id: string) => (id === "intro" ? "/" : id === "contact" ? "/contact" : `/#${id}`);
