import { pictureFrames, projectPictures } from "~/utils/projects";

// Project pictures for the galleries: fetched and decoded ahead of time, so that one fades into the next without a
// gap, and the ones that do not load are left out everywhere.
const asked = new Map<string, HTMLImageElement>(); // held, so the browser keeps them ready

export function useProjectPictures() {
  const broken = useState<string[]>("broken-pictures", () => []);
  const missing = computed(() => new Set(broken.value));
  // taller than wide, such as a phone screen: framed whole rather than cropped
  const tall = useState<string[]>("tall-pictures", () => []);
  const isTall = (src: string) => tall.value.includes(src);
  const picturesOf = (p: { image: string; gallery: string[] }) => projectPictures(p).filter((src) => !missing.value.has(src));

  const framesOf = (p: { image: string; gallery: string[] }) => pictureFrames(picturesOf(p), new Set(tall.value));

  function preload(projects: { image: string; gallery: string[] }[]) {
    if (!import.meta.client) return;
    for (const src of projects.flatMap(projectPictures)) {
      if (asked.has(src)) continue;
      const img = new Image();
      asked.set(src, img);
      img.onerror = () => broken.value.includes(src) || broken.value.push(src);
      img.onload = () => {
        if (img.naturalHeight > img.naturalWidth * 1.1 && !tall.value.includes(src)) tall.value.push(src);
        img.decode().catch(() => {});
      };
      img.src = src;
    }
  }

  return { missing, isTall, picturesOf, framesOf, preload };
}
