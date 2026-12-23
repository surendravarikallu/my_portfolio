/** Shapes the dots take, in page order. */
export const STAGES = ["portrait", "product", "lanes", "community", "year", "field", "waves"] as const;

const ease = (value: number, start: number, end: number) => {
  const t = Math.min(Math.max((value - start) / (end - start || 1), 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * Measures the page once and returns a function from scroll position to stage (0 to 6).
 * `tallest` is the screen height with the browser's bars hidden, so the last stage is always reached.
 */
export function measureStages(tallest: number) {
  const first = document.querySelector<HTMLElement>("[data-story-step]");
  const screen = first?.offsetHeight ?? window.innerHeight;
  const top = (element: Element) => element.getBoundingClientRect().top + window.scrollY;
  const steps = [...document.querySelectorAll("[data-story-step]")].map(top);
  const contact = document.getElementById("contact");
  const bottom = document.documentElement.scrollHeight - Math.max(tallest, window.innerHeight);

  // Each shape holds while its text is centred, then changes on the way to the next.
  const changes = [0, ...steps].map((start) => [start + screen * 0.2, start + screen * 0.85]);
  if (contact) {
    const end = Math.min(top(contact) - screen * 0.1, bottom);
    changes.push([end - screen * 0.8, end]);
  }
  return (scroll: number) => changes.reduce((stage, [start, end]) => stage + ease(scroll, start, end), 0);
}
