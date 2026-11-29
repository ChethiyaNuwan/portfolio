/** The desktop showcase: a reel of the projects, with the previous and next ones showing above and below. */
export interface ReelSlide {
  project: number; // index in the projects list
  src: string;
}

export const reelSlides = (projects: { image: string }[]): ReelSlide[] => projects.map((p, project) => ({ project, src: p.image }));

const wrap = (k: number, n: number) => ((k % n) + n) % n;

/** The cards in view at position `k` (any whole number: the reel goes round). */
export function reelCards(slides: ReelSlide[], k: number) {
  const n = slides.length;
  if (!n) return [];
  const places = n > 1 ? ([[-1, "prev"], [0, "current"], [1, "next"]] as const) : ([[0, "current"]] as const);
  return places.map(([offset, place]) => ({ key: k + offset, place, slide: slides[wrap(k + offset, n)]! }));
}
