/** The share of a project's scroll distance during which the camera stays with it. The rest is travel. */
export const HOLD = 0.5;

/** Scroll positions where a strong scroll stops: the middle of each project's hold, then the section after them. */
export function tourStops(top: number, room: number, count: number, end: number) {
  return [...Array.from({ length: count }, (_, i) => top + (room * (i + HOLD / 2)) / count), end];
}

/** Where a strong scroll goes from here: the next stop, passing over a project that is already on screen. */
export function nextStop(stops: number[], from: number) {
  return stops.find((stop) => stop > from + (stops[1] - stops[0]) * 0.35);
}

/**
 * Where a strong scroll back goes: the project before this one, or the top of the page from the first.
 * Further down than the start of the section after the projects it goes nowhere, so that section scrolls freely.
 */
export function previousStop(stops: number[], from: number) {
  if (!stops.length) return undefined;
  const near = (stops[1] - stops[0]) * 0.35;
  if (from <= near || from > stops[stops.length - 1] + near) return undefined;
  return [0, ...stops].filter((stop) => stop < from - near).at(-1);
}

/** Starts and ends at rest, with no sudden change of speed. */
export const glide = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

interface Mark {
  y: number;
  time: number;
}

/**
 * Whether a finger left the screen fast enough to mean "take me further": 1 for down the page, -1 for back up, 0 for no.
 * Browsers report few positions while a page scrolls, so the point where it lifted matters most.
 */
export function isFling(marks: Mark[], end: Mark) {
  const from = marks.find((mark) => end.time - mark.time < 280);
  if (!from || end.time <= from.time) return 0;
  const moved = from.y - end.y;
  return Math.abs(moved) > 60 && Math.abs(moved) / (end.time - from.time) > 1.1 ? Math.sign(moved) : 0;
}
