import { canMorph, morph, until } from "~/utils/morph";

/**
 * A project picture grows into the project popup, and goes back to its place when the popup closes. Browsers without
 * view transitions (and visitors who prefer reduced motion) get the popup's ordinary opening and closing.
 */
export function useProjectMorph() {
  /** true: the popup must not animate by itself */
  const morphs = ref(false);
  onMounted(() => (morphs.value = canMorph()));
  /** true while a picture travels: whatever moves by itself behind it should hold still */
  const moving = ref(false);
  let source: HTMLElement | null = null; // the picture the popup came from
  const shot = () => document.querySelector<HTMLImageElement>("[data-project-shot]");

  async function travel(from: HTMLElement | null, change: () => Promise<HTMLElement | null>) {
    moving.value = true;
    await morph(from, change);
    moving.value = false;
  }

  /** `from` is the picture that was clicked; `show` opens the popup */
  function open(from: HTMLElement | null, show: () => void) {
    if (!morphs.value) return show();
    if (moving.value) return;
    source = from;
    travel(from, async () => {
      show();
      const img = await until(shot);
      await img?.decode().catch(() => {}); // its height is known only once it has loaded
      return img;
    });
  }

  /** `hide` closes the popup */
  function close(hide: () => void) {
    if (!morphs.value) return hide();
    travel(shot(), async () => {
      hide();
      await until(() => (shot() ? null : true));
      return source;
    });
  }

  return { morphs, moving, open, close };
}
