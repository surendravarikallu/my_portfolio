import { type RefObject, useEffect, useRef } from "react";

/**
 * Calls back with how far a pinned section has been scrolled, from 0 to 1.
 * It gives null where the section is not pinned: short screens, reduced motion and devices without the 3D hall.
 */
export function useProgress(ref: RefObject<HTMLElement | null>, onChange: (progress: number | null) => void) {
  const latest = useRef(onChange);
  latest.current = onChange;

  useEffect(() => {
    const update = () => {
      const section = ref.current;
      const pin = section?.querySelector<HTMLElement>("[data-pin]");
      if (!section || !pin) return;
      const room = section.offsetHeight - pin.offsetHeight;
      const pinned = getComputedStyle(pin).position === "sticky" && room > 50;
      latest.current(pinned ? Math.min(Math.max(-section.getBoundingClientRect().top / room, 0), 1) : null);
    };
    update();
    const sizes = new ResizeObserver(update);
    if (ref.current) sizes.observe(ref.current);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      sizes.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ref]);
}

/** Scrolls so that a pinned section shows the given point of its progress. */
export function scrollToProgress(section: HTMLElement | null, progress: number) {
  const pin = section?.querySelector<HTMLElement>("[data-pin]");
  if (!section || !pin) return;
  const top = section.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: top + (section.offsetHeight - pin.offsetHeight) * progress });
}
