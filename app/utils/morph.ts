// A picture that travels from one place on the screen to another while the page changes around it (View Transitions
// API). The look of the journey is in main.css, under "is-morphing".
const NAME = "project-shot";

type Transition = { finished: Promise<void> };
type Doc = Document & { startViewTransition?: (change: () => Promise<void>) => Transition };

export const canMorph = () => !!(document as Doc).startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Waits for something the page change brings about. Timers, not frames: no frames are drawn while the page is held. */
export async function until<T>(find: () => T | null, tries = 40): Promise<T | null> {
  for (let i = 0; i < tries; i++) {
    const found = find();
    if (found) return found;
    await new Promise((r) => setTimeout(r, 10));
  }
  return null;
}

/** Whether any of it is on screen: a picture scrolled out of sight is not worth flying in from there. */
const inSight = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
};

/** Makes the change; the picture moves from `from` to the element the change resolves to. */
export async function morph(from: HTMLElement | null, change: () => Promise<HTMLElement | null>) {
  const root = document.documentElement;
  const named: HTMLElement[] = [];
  const name = (el: HTMLElement | null) => {
    if (!el?.isConnected || !inSight(el)) return;
    el.style.setProperty("view-transition-name", NAME);
    named.push(el);
  };
  const unname = () => named.splice(0).forEach((el) => el.style.removeProperty("view-transition-name"));
  root.classList.add("is-morphing");
  name(from);
  try {
    await (document as Doc).startViewTransition!(async () => {
      unname(); // a name may be on one element only
      name(await change());
    }).finished;
  } catch {
    // the browser gave the transition up (a hidden tab, say): the change has still been made
  } finally {
    unname();
    root.classList.remove("is-morphing");
  }
}
