// Which things visitors stop on: a mouse held over a project, stack item or service for a second. Passing over does not
// count, and each thing counts once per visit, so the numbers say "how many stopped here".
export interface Hovered {
  kind: string;
  name: string;
}

export function createHover({ send, wait }: { send: (item: Hovered) => void; wait: (fn: () => void, ms: number) => () => void }) {
  const done = new Set<string>();
  let on = ""; // what the pointer is over now
  let cancel: (() => void) | undefined;
  return {
    /** the item now under the pointer, or null for none */
    over(item: Hovered | null) {
      const key = item ? `${item.kind}:${item.name}` : "";
      if (key === on) return;
      on = key;
      cancel?.();
      cancel = undefined;
      if (!item || done.has(key)) return;
      cancel = wait(() => {
        done.add(key);
        send(item);
      }, 1000);
    },
  };
}
