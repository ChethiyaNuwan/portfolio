/** A comma separated admin field: spaces inside an entry are part of it, spaces around it are not. */
export const parseTags = (text: string): string[] => text.split(",").map((s) => s.trim()).filter(Boolean);

/**
 * The text to show in the field. What the user is typing stays as it is (including a trailing space or comma) for as
 * long as it means the same list; otherwise the list changed elsewhere and is shown afresh.
 */
export function draftFor(draft: string, list: string[]): string {
  const typed = parseTags(draft);
  return typed.length === list.length && typed.every((t, i) => t === list[i]) ? draft : list.join(", ");
}
