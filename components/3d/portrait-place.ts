/** Whether shapes go beside the text: on wide screens, and on phones held sideways (see globals.css). */
export const isBeside = (width: number, height: number) => width >= 1024 || (width >= 560 && height <= 480 && width > height);

/** Where the portrait goes, in CSS pixels: beside the hero text, or below it on narrow screens. */
export function portraitPlace(width: number, screenHeight: number) {
  const content = document.querySelector("[data-hero-text]");
  const height = Math.min(content?.closest("section")?.offsetHeight ?? screenHeight, screenHeight);
  if (isBeside(width, screenHeight)) {
    const side = Math.min(width * 0.52, height * 0.84);
    return { side, x: width * 0.765, y: height * 0.52 };
  }
  const text = content?.getBoundingClientRect();
  const top = (text ? text.bottom + window.scrollY : height * 0.5) + 12;
  // On very short screens the chest may run off the end, but the face never sits behind the text.
  const side = Math.min(width * 1.15, Math.max((height - top) * 1.12, 220));
  return { side, x: width / 2, y: Math.max(height - side / 2, top + side / 2) };
}

/** Room for the bar at the bottom of phone screens, in navbar.tsx. */
const BOTTOM_BAR = 84;

/** Width and height of each story shape, in scene units. */
const SHAPES = [
  [4.7, 4.5], // product
  [4.7, 3.6], // lanes
  [5.2, 3.2], // community
  [4.6, 1.9], // year
];

/**
 * Where each story shape goes on narrow screens, in CSS pixels: right below its own text.
 * The stage is as tall as the screen with the browser's bars showing, so nothing hides behind them.
 */
export function shapePlaces(width: number) {
  const stage = document.querySelector<HTMLElement>("[data-story-stage]");
  const texts = document.querySelectorAll<HTMLElement>("[data-story-text]");
  return SHAPES.map(([wide, tall], i) => {
    const text = texts[i];
    if (!stage || !text) return { zoom: 0, y: 0 };
    const top = text.offsetTop + text.offsetHeight + 24;
    const room = Math.max(stage.offsetHeight - BOTTOM_BAR - top, 150);
    const zoom = Math.min((width * 0.9) / wide, room / tall); // pixels per scene unit
    return { zoom, y: top + (tall * zoom) / 2 + (room - tall * zoom) * 0.3 };
  });
}
