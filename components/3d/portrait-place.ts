/** Whether shapes go beside the text: on wide screens, and on phones held sideways (see globals.css). */
export const isBeside = (width: number, height: number) => width >= 1024 || (width >= 560 && height <= 480 && width > height);

/** Where the portrait goes, in CSS pixels: beside the hero text, or above it on narrow screens. */
export function portraitPlace(width: number, screenHeight: number) {
  const content = document.querySelector("[data-hero-text]");
  const height = Math.min(content?.closest("section")?.offsetHeight ?? screenHeight, screenHeight);
  if (isBeside(width, screenHeight)) {
    const side = Math.min(width * 0.5, height * 0.86);
    return { side, x: width * 0.72, y: height * 0.5 };
  }
  // Phones: the portrait hangs above the name, which covers only the foot of it. So the face is always
  // on the first screen, clear of the browser's own bars.
  const name = content?.querySelector("h1")?.getBoundingClientRect();
  const top = 60;
  const room = (name ? name.top + window.scrollY : height * 0.5) - top;
  const side = Math.min(width * 1.12, Math.max(room / 0.76, 150));
  return { side, x: width / 2, y: top + Math.max(room / 0.76 - side, 0) * 0.35 + side / 2 };
}
