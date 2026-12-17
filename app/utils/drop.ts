/**
 * When each tile of a column layout drops in, in the steps of the drop-in animation: by how far down it sits, with a
 * slight lead for the ones further left, so the grid fills from the top to the bottom.
 */
export function dropOrder(boxes: { top: number; left: number }[]): number[] {
  if (!boxes.length) return [];
  const top = Math.min(...boxes.map((b) => b.top));
  const left = Math.min(...boxes.map((b) => b.left));
  const width = Math.max(1, ...boxes.map((b) => b.left - left));
  return boxes.map((b) => Math.round(((b.top - top) / 60 + (b.left - left) / width) * 100) / 100);
}
