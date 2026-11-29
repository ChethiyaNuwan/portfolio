/** Seconds for one loop of the scrolling words at a speed in percent (100 = normal, 0 = still). */
export const marqueeSeconds = (words: number, speed: number) => (speed > 0 ? (22 * Math.max(1, words / 10) * 100) / speed : 0);
