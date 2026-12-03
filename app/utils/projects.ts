/** The pictures of a project in the order they take turns: the cover first, then the gallery. */
export const projectPictures = (p: { image: string; gallery: string[] }): string[] => [...new Set([p.image, ...p.gallery].filter(Boolean))];

/** The dates shown on the site: empty when none are picked or they are switched off in the admin. */
export const projectPeriod = (p: { period?: string; showPeriod?: boolean }): string => (p.showPeriod === false ? "" : (p.period ?? ""));
