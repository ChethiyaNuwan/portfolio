/** A little longer than the lift's transitions in the CSS (--settle), which start a frame or more after this clock. */
const SETTLE_MS = 600;

/**
 * One experience card at a time lifted out of the tree to show everything. Another click on it or on any other card, a
 * click away from the cards (`cards` selects them), Escape or leaving the section puts it back. The card going back keeps its whole content
 * until it has settled (`closingId`), so its text does not snap short at the start.
 */
export function useCardLift(cards: string) {
  const openId = ref<string | null>(null);
  const closingId = ref<string | null>(null);
  const full = (id: string) => openId.value === id || closingId.value === id;
  let settle: ReturnType<typeof setTimeout> | undefined;

  function release() {
    if (!openId.value) return;
    closingId.value = openId.value;
    clearTimeout(settle);
    settle = setTimeout(() => (closingId.value = null), SETTLE_MS);
  }
  function close() {
    release();
    openId.value = null;
  }
  /** a click on a card; true when that card is now the lifted one */
  function toggle(id: string): boolean {
    if (window.getSelection()?.toString()) return false; // selecting its text is not a click
    // while one is lifted the others lie blurred behind it: a click on one of them only puts the lifted one back
    if (openId.value) {
      close();
      return false;
    }
    if (closingId.value === id) closingId.value = null;
    openId.value = id;
    return true;
  }

  const { activeId } = useStageState();
  watch(activeId, (id) => id !== "experience" && close());
  const onOutside = (e: PointerEvent) => !(e.target as Element).closest?.(cards) && close();
  const onEscape = (e: KeyboardEvent) => e.key === "Escape" && close();
  onMounted(() => {
    window.addEventListener("pointerdown", onOutside);
    window.addEventListener("keydown", onEscape);
  });
  onBeforeUnmount(() => {
    clearTimeout(settle);
    window.removeEventListener("pointerdown", onOutside);
    window.removeEventListener("keydown", onEscape);
  });

  return { openId, closingId, full, toggle, close };
}
