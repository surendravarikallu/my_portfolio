export interface Quality {
  /** Highest number of canvas pixels per CSS pixel. */
  dpr: number;
  /** Share of the dots that are drawn. */
  dots: number;
  /** Shortest time between drawn frames, in milliseconds. */
  interval: number;
  /** The floor reflects the hall. */
  mirror?: boolean;
  /** Draw only when the page scrolls. */
  still?: boolean;
}

/** Best first. The scene moves down this list whenever it cannot keep up. */
export const qualities: Quality[] = [
  { dpr: 2, dots: 1, interval: 0, mirror: true },
  { dpr: 1, dots: 1, interval: 0, mirror: true },
  { dpr: 1, dots: 0.5, interval: 0 },
  { dpr: 0.8, dots: 0.5, interval: 30 },
  { dpr: 0.8, dots: 0.5, interval: 30, still: true },
];

const SAMPLE = 40;

/** Watches the time between frames and reports when the current quality is too much for the device. */
export function createSpeedCheck(onSlow: (average: number) => void) {
  let last = 0;
  let total = 0;
  let frames = 0;
  let ignoreUntil = 0;
  return (now: number) => {
    if (!ignoreUntil) ignoreUntil = now + 1200;
    const gap = now - last;
    last = now;
    // Long gaps mean the tab was hidden, not that the device is slow.
    if (now < ignoreUntil || gap > 400) return;
    total += gap;
    frames++;
    if (frames < SAMPLE) return;
    const average = total / frames;
    total = 0;
    frames = 0;
    if (average > 22) {
      ignoreUntil = now + 800;
      onSlow(average);
    }
  };
}
