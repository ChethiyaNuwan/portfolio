// Badges: coloured pills in the top right corner of a project's picture. The admin picks a text and a colour for each.
import { onColor } from "./accent";

export interface Badge {
  id: string;
  label: string;
  color: string;
}

/** colours offered in the admin, each strong enough to read on a screenshot */
export const BADGE_COLORS = [
  { name: "Green", color: "#16a34a" },
  { name: "Blue", color: "#2563eb" },
  { name: "Violet", color: "#7c3aed" },
  { name: "Pink", color: "#db2777" },
  { name: "Red", color: "#dc2626" },
  { name: "Orange", color: "#ea580c" },
  { name: "Amber", color: "#f59e0b" },
  { name: "Teal", color: "#0d9488" },
  { name: "Slate", color: "#475569" },
  { name: "Black", color: "#111111" },
] as const;

/** ready-made badges, one click each in the admin */
export const BADGE_PRESETS = [
  { label: "Live", color: "#16a34a" },
  { label: "New", color: "#2563eb" },
  { label: "Featured", color: "#7c3aed" },
  { label: "In progress", color: "#f59e0b" },
  { label: "Client work", color: "#0d9488" },
  { label: "Open source", color: "#475569" },
  { label: "Contribution", color: "#2563eb" },
  { label: "Product", color: "#ea580c" },
  { label: "Award", color: "#db2777" },
] as const;

const HEX = /^#[0-9a-f]{6}$/i;

/** the pill's background and text; a colour still being typed falls back to slate */
export function badgeStyle(color: string): { backgroundColor: string; color: string } {
  const bg = HEX.test(color) ? color : "#475569";
  return { backgroundColor: bg, color: onColor(bg) };
}
