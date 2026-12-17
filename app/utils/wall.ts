import { projectPictures } from "./projects";

/** The rotating gallery of the Projects section: the projects round upright wheels that turn up and down. */
export interface WallProject {
  project: string; // id
  title: string;
  /** the ones that load, cover first; they take turns in the project's one place on the wheel */
  pictures: string[];
}

export function wallProjects(projects: { id: string; title: string; image: string; gallery: string[] }[], broken: ReadonlySet<string> = new Set()): WallProject[] {
  return projects.map((p) => ({ project: p.id, title: p.title, pictures: projectPictures(p).filter((src) => !broken.has(src)) })).filter((p) => p.pictures.length);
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
