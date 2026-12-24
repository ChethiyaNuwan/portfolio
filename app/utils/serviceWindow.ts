/**
 * Where the window of service names starts. Only a few names show at a time on wide screens; the window stays put while
 * the chosen one is inside it and moves one step when the choice walks out of it (or jumps when it wraps around).
 */
export function windowStart(start: number, chosen: number, total: number, size = 3): number {
  if (total <= size) return 0;
  if (chosen < start) return chosen;
  if (chosen >= start + size) return chosen - size + 1;
  return Math.min(start, total - size);
}
