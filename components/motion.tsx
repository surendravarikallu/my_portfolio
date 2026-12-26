"use client";

import { createContext, type CSSProperties, type RefObject, useContext, useEffect, useRef } from "react";
import { countText } from "@/lib/count";
import { isLowPower } from "@/lib/device";

/**
 * Prepares an element that is still below the screen, then plays it once when it arrives.
 * Everything is complete and visible in the HTML, so nothing depends on this running:
 * it is skipped for reduced motion, weak devices, and elements already on screen.
 */
export function useArrival(ref: RefObject<HTMLElement | null>, arm: () => void, play: () => void, threshold = 0.6) {
  const steps = useRef({ arm, play });
  steps.current = { arm, play };

  useEffect(() => {
    const element = ref.current;
    if (!element || isLowPower() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    steps.current.arm();
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Not there yet. Above the screen counts as arrived, so a fast scroll cannot leave it waiting.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        observer.disconnect();
        steps.current.play();
      },
      { threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, threshold]);
}

/** A section title whose lines rise into place one after the other. */
export function Headline({ id, className = "section-title", children }: { id: string; className?: string; children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useArrival(
    ref,
    () => (ref.current!.dataset.lines = "waiting"),
    () => {
      // Lines depend on the screen width, so they are found at the last moment.
      let line = -1;
      let top = -Infinity;
      for (const word of ref.current!.querySelectorAll<HTMLElement>("[data-word]")) {
        if (word.offsetTop > top + 2) line++;
        top = word.offsetTop;
        word.style.setProperty("--line", String(line));
      }
      ref.current!.dataset.lines = "in";
    },
  );

  return (
    <h2 ref={ref} id={id} className={className}>
      {children.split(" ").flatMap((word, i) => [
        i > 0 ? " " : "",
        <span key={i} data-word className="inline-block">
          <span className="inline-block">{word}</span>
        </span>,
      ])}
    </h2>
  );
}

/** Whether the words around a figure are showing, for places where they share one screen. See project-stack.tsx. */
export const Shown = createContext<boolean | null>(null);

/** A figure that counts up to its value. Its final width is reserved, so nothing beside it moves. */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const shown = useContext(Shown);
  const before = useRef(shown);

  const show = (text: string | null) => {
    const [final, moving] = ref.current!.children as unknown as HTMLElement[];
    final.style.opacity = text === null ? "" : "0";
    moving.textContent = text ?? "";
  };

  const count = () => {
    if (countText(value, 0) === null) return;
    cancelAnimationFrame(frame.current);
    const start = performance.now();
    const step = (now: number) => {
      if (!ref.current) return;
      const t = Math.min(Math.max((now - start) / 1100, 0), 1);
      show(t === 1 ? null : countText(value, 1 - (1 - t) ** 4));
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  useArrival(
    ref,
    () => shown === null && show(countText(value, 0)),
    () => shown === null && count(),
  );
  // It counts as its words fade in, not while they are still hidden.
  useEffect(() => {
    const appeared = shown && before.current === false;
    before.current = shown;
    if (appeared && !isLowPower() && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) count();
  });
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <span ref={ref} className="relative inline-block whitespace-nowrap">
      <span>{value}</span>
      <span aria-hidden="true" className="absolute left-0 top-0" />
    </span>
  );
}

/** A paragraph whose words light up one by one as it scrolls up the screen. See .reading in globals.css. */
export function ReadingText({ children }: { children: string }) {
  const words = children.split(/\s+/).filter(Boolean);
  return (
    <p className="reading">
      {words.flatMap((word, i) => [
        i > 0 ? " " : "",
        <span key={i} style={{ "--at": (i / words.length).toFixed(3) } as CSSProperties}>
          {word}
        </span>,
      ])}
    </p>
  );
}
