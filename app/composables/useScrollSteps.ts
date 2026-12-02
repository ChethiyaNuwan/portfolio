import { KEYMAP, matchesAny } from "~/utils/keybindings";

/**
 * Turns up and down movement anywhere on the screen into steps (one project, one service...) while a home page section
 * is the one in view: scroll wheel and trackpad, vertical swipes, arrow and page keys, J and K. Where the section's
 * content is taller than the screen, it scrolls as usual and only a push past its top or bottom takes a step.
 * Sideways movement still changes section, and nothing happens behind a popup.
 */
export function useScrollSteps(section: string, move: (by: 1 | -1) => void) {
  const { activeId } = useStageState();
  const here = () => activeId.value === section && !document.querySelector('[role="dialog"]');

  const scroller = () => document.getElementById(section)?.querySelector<HTMLElement>(".stage-panel-scroll") ?? null;

  /** whether the section itself still has somewhere to scroll that way */
  function canScroll(by: 1 | -1) {
    const el = scroller();
    if (!el || getComputedStyle(el).overflowY === "hidden") return false;
    return by > 0 ? el.scrollHeight - el.clientHeight - el.scrollTop > 2 : el.scrollTop > 2;
  }

  // one step for each scroll gesture, however many events it sends: a new one starts after a short quiet, or after a
  // while of steady scrolling
  let lastWheel = 0;
  let lastStep = 0;
  let scrolled = 0;
  function onWheel(e: WheelEvent) {
    if (!here() || e.ctrlKey || e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const by = e.deltaY > 0 ? 1 : -1;
    const quiet = e.timeStamp - lastWheel > 180;
    lastWheel = e.timeStamp;
    if (canScroll(by)) return void (scrolled = e.timeStamp);
    if (e.timeStamp - scrolled < 350) return void (scrolled = e.timeStamp); // the same gesture that just reached the end
    e.preventDefault();
    if (Math.abs(e.deltaY) < 4 || e.timeStamp - lastStep < (quiet ? 250 : 900)) return;
    lastStep = e.timeStamp;
    move(by);
  }
  // decided when the finger lands: a swipe that has room to scroll the section (or actually scrolled it) only scrolls
  let touch: { x: number; y: number; up: boolean; down: boolean; scrollTop: number } | null = null;
  function onTouchStart(e: TouchEvent) {
    const t = e.touches[0];
    const el = scroller();
    touch = t && here() ? { x: t.clientX, y: t.clientY, up: canScroll(-1), down: canScroll(1), scrollTop: el?.scrollTop ?? 0 } : null;
  }
  function onTouchEnd(e: TouchEvent) {
    const t = e.changedTouches[0];
    const from = touch;
    touch = null;
    if (!from || !t) return;
    const el = scroller();
    if (el && Math.abs(el.scrollTop - from.scrollTop) > 2) return;
    const dx = t.clientX - from.x;
    const dy = t.clientY - from.y;
    if (Math.abs(dy) <= 40 || Math.abs(dy) <= Math.abs(dx) * 1.2) return;
    const by = dy < 0 ? 1 : -1;
    if (!(by > 0 ? from.down : from.up)) move(by);
  }
  function onKey(e: KeyboardEvent) {
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (!here() || e.altKey || e.ctrlKey || e.metaKey || (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))) return;
    const by = e.key === "ArrowDown" || e.key === "PageDown" || matchesAny(e, KEYMAP.scrollDown) ? 1 : e.key === "ArrowUp" || e.key === "PageUp" || matchesAny(e, KEYMAP.scrollUp) ? -1 : 0;
    if (!by || canScroll(by)) return;
    e.preventDefault();
    move(by);
  }

  onMounted(() => {
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
  });
  onBeforeUnmount(() => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("keydown", onKey);
  });
}
