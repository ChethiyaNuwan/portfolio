/** The rotating gallery of the Projects section: pictures round upright wheels that turn up and down. */
export interface WallImage {
  project: string; // id
  title: string;
  src: string;
  cover: boolean;
}

export function wallImages(projects: { id: string; title: string; image: string; gallery: string[] }[]): WallImage[] {
  const seen = new Set<string>();
  const all = [
    ...projects.map((p) => ({ project: p.id, title: p.title, src: p.image, cover: true })),
    ...projects.flatMap((p) => p.gallery.map((src) => ({ project: p.id, title: p.title, src, cover: false }))),
  ];
  return all.filter((i) => i.src && !seen.has(i.src) && !!seen.add(i.src));
}

const ROUND = 8; // the fewest places that look like a wheel

export interface Slot<T> {
  item: T;
  /** shown again only to fill the wheel */
  repeat: boolean;
}

/** One wheel for a few pictures, up to three for many; each is filled all the way round. */
export function drumColumns<T>(items: T[]): Slot<T>[][] {
  if (!items.length) return [];
  const count = items.length > 24 ? 3 : items.length > 12 ? 2 : 1;
  return Array.from({ length: count }, (_, c) => {
    const own = items.filter((_, i) => i % count === c);
    const places = own.length * Math.ceil(ROUND / own.length);
    return Array.from({ length: places }, (_, i) => ({ item: own[i % own.length]!, repeat: i >= own.length }));
  });
}

/** The wheel's rotation (degrees) that brings place `i` of `places` to the front, nearest to where it is now. */
export function turnTo(now: number, i: number, places: number) {
  const target = (-i * 360) / places;
  return target + Math.round((now - target) / 360) * 360;
}
