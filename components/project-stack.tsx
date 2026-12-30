"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Shown } from "@/components/motion";
import { scrollToProgress, useProgress } from "@/lib/use-progress";
import { HOLD, glide, isFling, nextStop, previousStop, tourStops } from "@/lib/tour";

interface Item {
  slug: string;
  title: string;
  content: ReactNode;
}

interface Scroller {
  stop(): void;
  start(): void;
}

const TRAVEL = 1150;
/** A wheel or trackpad has come to rest after this long without turning. */
const QUIET = 180;
/** How long a wheel that keeps turning at full strength is held back after arriving. */
const SETTLE = 900;

/**
 * The main projects share one pinned screen. Their words fade in place, so nothing slides over the 3D scene, and
 * between two projects only the hall is seen. One strong scroll goes to the next project, or back to the one before, and stops there.
 */
export function ProjectStack({ items }: { items: Item[] }) {
  const root = useRef<HTMLDivElement>(null);
  // Which project's words are shown. None while travelling between two, and all where nothing pins.
  const [active, setActive] = useState<number | null>(0);

  // The project nearest to the reader, also while travelling. None before the first and after the last.
  const [nearest, setNearest] = useState(-1);

  useProgress(root, (progress) => {
    if (progress === null) {
      setNearest(-1);
      return setActive(null);
    }
    // Nothing is shown until the screen has all but arrived, so the words do not cross the flight through the portrait.
    if (root.current!.getBoundingClientRect().top > window.innerHeight * 0.25) {
      setNearest(-1);
      return setActive(-1);
    }
    const at = progress * items.length;
    const near = Math.round(at - HOLD / 2);
    const off = at - near;
    setNearest(near < items.length && at < items.length - 1 + HOLD + 0.12 ? near : -1);
    setActive(near < items.length && off > -0.14 && off < HOLD + 0.12 ? near : -1);
  });

  useEffect(() => {
    let frame = 0;
    let timer = 0;
    let touring = false;
    // Which way it goes: 1 is down the page, -1 is back up.
    let way = 1;
    let arrived = 0;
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
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      delete page.dataset.touring;
      scroller()?.start();
    };

    const start = (direction: number, origin = window.scrollY) => {
      const goal = direction > 0 ? nextStop(stops(), origin) : previousStop(stops(), origin);
      // Only from the intro or a project, never further down the page.
      if (goal === undefined) return false;
      touring = true;
      way = direction;
      arrived = 0;
      page.dataset.touring = "";
      scroller()?.stop();
      const from = window.scrollY;
      const began = performance.now();
      const step = (now: number) => {
        const t = Math.min(Math.max((now - began) / TRAVEL, 0), 1);
        window.scrollTo({ top: from + (goal - from) * glide(t), behavior: "instant" });
        if (t < 1) frame = requestAnimationFrame(step);
        else {
          arrived = now;
          timer = window.setTimeout(finish, QUIET);
        }
      };
      frame = requestAnimationFrame(step);
      return true;
    };

    // A finger: judged by its speed as it leaves the screen.
    let marks: { y: number; time: number }[] = [];
    // Where the page was as the finger landed, because the drag itself already moves it.
    let origin = 0;
    const onTouchStart = (event: TouchEvent) => {
      finish();
      origin = window.scrollY;
      marks = event.touches.length === 1 ? [{ y: event.touches[0].clientY, time: event.timeStamp }] : [];
    };
    const onTouchMove = (event: TouchEvent) => {
      if (marks.length && event.touches.length === 1) marks = [...marks.slice(-5), { y: event.touches[0].clientY, time: event.timeStamp }];
      else marks = [];
    };
    const onTouchEnd = (event: TouchEvent) => {
      const lifted = event.changedTouches[0];
      const direction = lifted ? isFling(marks, { y: lifted.clientY, time: event.timeStamp }) : 0;
      if (direction) start(direction, origin);
      marks = [];
    };

    // A wheel or trackpad: judged by how much it turns within a moment.
    let turned: { by: number; time: number }[] = [];
    let peak = 0;
    let low = 0;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      const turn = event.deltaMode === 1 ? event.deltaY * 33 : event.deltaY;
      if (touring) {
        event.preventDefault();
        const by = turn * way;
        peak = Math.max(peak, by);
        // A trackpad keeps sending ever smaller turns after a push. They must not carry on past the project,
        // but a new push, which grows again, or a wheel still turning at full strength may.
        const pushed = by > low * 1.5 + 10 || (by > peak * 0.8 && event.timeStamp - arrived > SETTLE);
        // Scrolling the other way takes over at once.
        if (by < 0 || (arrived && pushed)) finish();
        else if (arrived) {
          low = Math.min(low, by);
          window.clearTimeout(timer);
          timer = window.setTimeout(finish, QUIET);
        }
        return;
      }
      turned = [...turned.filter(({ time }) => event.timeStamp - time < 260), { by: turn, time: event.timeStamp }];
      const sum = turned.reduce((total, { by }) => total + by, 0);
      if (turned.length < 3 || Math.abs(sum) < 450) return;
      peak = Math.abs(turn);
      low = Infinity;
      turned = [];
      if (start(Math.sign(sum))) event.preventDefault();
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
        <li className="projects-index" data-shown={nearest >= 0}>
          <nav aria-label="Main projects">
            {items.map(({ slug, title }, i) => (
              <a key={slug} href={`#${slug}`} data-zone={slug} aria-current={nearest === i ? "true" : undefined}>
                {title}
              </a>
            ))}
          </nav>
        </li>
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
