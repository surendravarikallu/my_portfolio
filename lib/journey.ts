/** Holds on each step, then moves to the next during the last part of its share of the scroll. */
export function journeyStep(progress: number, count: number) {
  const raw = Math.min(Math.max(progress, 0), 1) * count;
  const index = Math.min(Math.floor(raw), count - 1);
  if (index === count - 1) return index;
  const move = Math.min(Math.max((raw - index - 0.55) / 0.45, 0), 1);
  return index + move * move * (3 - 2 * move);
}
