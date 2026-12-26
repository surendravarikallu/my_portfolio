/** The share of a project's scroll distance during which the camera stays with it. The rest is travel. */
export const HOLD = 0.5;

/** Scroll positions where a fast scroll pauses: the middle of each project's hold, then the section after them. */
export function tourStops(top: number, room: number, count: number, end: number) {
  return [...Array.from({ length: count }, (_, i) => top + (room * (i + HOLD / 2)) / count), end];
}

interface Mark {
  y: number;
  time: number;
}

/**
 * Whether a finger left the screen fast enough, moving up, to mean "take me further".
 * Browsers report few positions while a page scrolls, so the point where it lifted matters most.
 */
export function isFling(marks: Mark[], end: Mark) {
  const from = marks.find((mark) => end.time - mark.time < 280);
  if (!from || end.time <= from.time) return false;
  const moved = from.y - end.y;
  return moved > 60 && moved / (end.time - from.time) > 1.1;
}
