/** Whether shapes go beside the text: on wide screens, and on phones held sideways (see globals.css). */
export const isBeside = (width: number, height: number) => width >= 1024 || (width >= 560 && height <= 480 && width > height);

/** Where the portrait goes, in CSS pixels: beside the hero text, or below it on narrow screens. */
export function portraitPlace(width: number, screenHeight: number) {
  const content = document.querySelector("[data-hero-text]");
  const height = Math.min(content?.closest("section")?.offsetHeight ?? screenHeight, screenHeight);
  if (isBeside(width, screenHeight)) {
    const side = Math.min(width * 0.5, height * 0.86);
    return { side, x: width * 0.72, y: height * 0.5 };
  }
  const text = content?.getBoundingClientRect();
  const top = (text ? text.bottom + window.scrollY : height * 0.5) + 12;
  // On very short screens the chest may run off the end, but the face never sits behind the text.
  const side = Math.min(width * 1.15, Math.max((height - top) * 1.12, 220));
  return { side, x: width / 2, y: Math.max(height - side / 2, top + side / 2) };
}
