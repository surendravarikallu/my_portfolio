"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Shown } from "@/components/motion";
import { scrollToProgress, useProgress } from "@/lib/use-progress";
import { HOLD, isFling, tourStops } from "@/lib/tour";

interface Item {
  slug: string;
  content: ReactNode;
}

interface Scroller {
  stop(): void;
  start(): void;
}

const TRAVEL = 1000;
const PAUSE = 750;

/**
 * The main projects share one pinned screen. Their words fade in place, so nothing slides over the 3D scene, and
 * between two projects only the hall is seen. One fast scroll tours them all, with a short pause at each.
 */
export function ProjectStack({ items }: { items: Item[] }) {
  const root = useRef<HTMLDivElement>(null);
  // Which project's words are shown. None while travelling between two, and all where nothing pins.
  const [active, setActive] = useState<number | null>(0);

  useProgress(root, (progress) => {
    if (progress === null) return setActive(null);
    // Nothing is shown until the screen has all but arrived, so the words do not cross the flight through the portrait.
    if (root.current!.getBoundingClientRect().top > window.innerHeight * 0.25) return setActive(-1);
    const at = progress * items.length;
    const near = Math.round(at - HOLD / 2);
    const off = at - near;
    setActive(near < items.length && off > -0.14 && off < HOLD + 0.12 ? near : -1);
  });

  useEffect(() => {
    let frame = 0;
    let timer = 0;
    let touring = false;
    let skip: (() => void) | null = null;
    const page = document.documentElement;
    const scroller = () => (window as { lenis?: Scroller }).lenis;

    const stops = () => {
      const box = root.current;
      const pin = box?.querySelector<HTMLElement>("[data-pin]");
      const rail = document.querySelector<HTMLElement>('[data-world="more"]');
      if (!box || !pin || !rail || page.dataset.hall === undefined || getComputedStyle(pin).position !== "sticky") return [];
      const top = box.getBoundingClientRect().top + window.scrollY;
      const end = rail.getBoundingClientRect().top + window.scrollY;
      return tourStops(top, box.offsetHeight - pin.offsetHeight, items.length, end);
    };

    const finish = () => {
      if (!touring) return;
      touring = false;
      skip = null;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      delete page.dataset.touring;
      scroller()?.start();
    };

    const go = (left: number[]) => {
      const [goal, ...rest] = left;
      if (goal === undefined) return finish();
      const from = window.scrollY;
      const began = performance.now();
      const step = (now: number) => {
        const t = Math.min(Math.max((now - began) / TRAVEL, 0), 1);
        window.scrollTo({ top: from + (goal - from) * t * t * (3 - 2 * t), behavior: "instant" });
        if (t < 1) frame = requestAnimationFrame(step);
        else if (!rest.length) finish();
        else {
          const next = () => {
            window.clearTimeout(timer);
            skip = null;
            go(rest);
          };
          skip = next;
          timer = window.setTimeout(next, PAUSE);
        }
      };
      frame = requestAnimationFrame(step);
    };

    const start = () => {
      const left = stops().filter((stop) => stop > window.scrollY + 40);
      // Only from the intro or a project, never further down the page.
      if (!left.length) return false;
      touring = true;
      page.dataset.touring = "";
      scroller()?.stop();
      go(left);
      return true;
    };

    // A finger: judged by its speed as it leaves the screen.
    let marks: { y: number; time: number }[] = [];
    const onTouchStart = (event: TouchEvent) => {
      finish();
      marks = event.touches.length === 1 ? [{ y: event.touches[0].clientY, time: event.timeStamp }] : [];
    };
    const onTouchMove = (event: TouchEvent) => {
      if (marks.length && event.touches.length === 1) marks = [...marks.slice(-5), { y: event.touches[0].clientY, time: event.timeStamp }];
      else marks = [];
    };
    const onTouchEnd = (event: TouchEvent) => {
      const lifted = event.changedTouches[0];
      if (lifted && isFling(marks, { y: lifted.clientY, time: event.timeStamp })) start();
      marks = [];
    };

    // A wheel or trackpad: judged by how much it turns within a moment.
    let turned: { by: number; time: number }[] = [];
    let latest = 0;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      const gap = event.timeStamp - latest;
      latest = event.timeStamp;
      if (touring) {
        event.preventDefault();
        // Scrolling back takes over at once. A fresh push forward ends the pause.
        if (event.deltaY < 0) finish();
        else if (gap > 220) skip?.();
        return;
      }
      const by = event.deltaMode === 1 ? event.deltaY * 33 : event.deltaY;
      turned = [...turned.filter((turn) => event.timeStamp - turn.time < 260), { by, time: event.timeStamp }];
      if (turned.length < 3 || turned.reduce((sum, turn) => sum + turn.by, 0) < 450) return;
      turned = [];
      if (start()) event.preventDefault();
    };

    const listeners = new AbortController();
    const quiet = { passive: true, signal: listeners.signal };
    window.addEventListener("touchstart", onTouchStart, quiet);
    window.addEventListener("touchmove", onTouchMove, quiet);
    window.addEventListener("touchend", onTouchEnd, quiet);
    window.addEventListener("wheel", onWheel, { passive: false, signal: listeners.signal });
    window.addEventListener("keydown", finish, { signal: listeners.signal });
    window.addEventListener("mousedown", finish, { signal: listeners.signal });
    return () => {
      finish();
      listeners.abort();
    };
  }, [items.length]);

  return (
    <div ref={root} data-stack className="projects">
      {/* Where links to one project lead, such as /#skillnox. The projects themselves share one place on the page. */}
      {items.map(({ slug }, i) => (
        <span key={slug} id={slug} aria-hidden="true" className="projects-mark" style={{ "--at": (i + HOLD / 2) / items.length, "--i": i / items.length } as CSSProperties} />
      ))}
      <ul data-pin className="projects-pin">
        {items.map(({ slug, content }, i) => (
          <li
            key={slug}
            data-world={slug}
            data-zone={slug}
            data-on={active === null || active === i}
            onFocus={() => active !== null && active !== i && scrollToProgress(root.current, (i + HOLD / 2) / items.length)}
            className="project"
          >
            <Shown.Provider value={active === null || active === i}>{content}</Shown.Provider>
          </li>
        ))}
      </ul>
    </div>
  );
}
