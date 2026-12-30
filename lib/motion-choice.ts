const KEY = "motion";
const listeners = new Set<() => void>();
const query = () => window.matchMedia("(prefers-reduced-motion: reduce)");

/** Whether the visitor paused the motion with the button in the header. The script in layout.tsx reads it before the first paint. */
export const isPaused = () => document.documentElement.dataset.paused !== undefined;

/** True when the visitor, or their system, asked for less motion. */
export const prefersLessMotion = () => isPaused() || query().matches;

export function setPaused(next: boolean) {
  const { dataset } = document.documentElement;
  if (next) dataset.paused = "";
  else delete dataset.paused;
  try {
    if (next) localStorage.setItem(KEY, "paused");
    else localStorage.removeItem(KEY);
  } catch {
    // Without storage the choice lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

export function watchMotion(listener: () => void) {
  const system = query();
  listeners.add(listener);
  system.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    system.removeEventListener("change", listener);
  };
}
