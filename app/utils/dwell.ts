/** Which home page section holds attention, and for how long. Time only counts while the tab is visible. */
export function createDwell({ now, visible, send }: { now: () => number; visible: () => boolean; send: (event: "section_view" | "section_dwell", props: { section: string; seconds?: number }) => void }) {
  let current = ""; // "" = no section: another page
  let counted = 0; // ms of visible time not yet reported
  let since: number | null = visible() ? now() : null; // when the current visible stretch began

  const settle = () => {
    if (since !== null) counted += now() - since;
    since = visible() ? now() : null;
  };
  function flush() {
    settle();
    const seconds = Math.round(counted / 100) / 10;
    if (current && seconds >= 1) send("section_dwell", { section: current, seconds });
    counted = 0;
  }
  return {
    current: () => current,
    flush,
    /** the section now in view, or "" on leaving the home page */
    enter(section: string) {
      if (section === current) return;
      flush();
      current = section;
      if (section) send("section_view", { section });
    },
    /** call when the tab is hidden or shown */
    visibility() {
      if (visible()) since ??= now();
      else flush(); // the visitor may not come back: report now
    },
  };
}
