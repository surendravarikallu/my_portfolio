"use client";

import { type RefObject, useEffect, useRef } from "react";
import type { CaseStudy } from "@/content/projects";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { isLowPower } from "@/lib/device";
import { drawings } from "./project-art-draw";

interface Props {
  slug: CaseStudy["slug"];
  wide?: boolean;
  /** On a case study: the step the page is scrolled to, or null to let the drawing run on its own. */
  step?: RefObject<number | null>;
  /** The whole step, which redraws the picture when it is not moving. */
  active?: number;
}

/** Draws a project's artwork, only while it is on screen and not covered by the next project. */
export function ProjectArt({ slug, wide: wideCard = false, step, active }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const redraw = useRef(() => {});

  useEffect(() => redraw.current(), [active]);

  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const { draw, still } = drawings[slug];
    const calm = isLowPower() || reduced;
    const font = getComputedStyle(canvas).fontFamily;
    let width = 0;
    let height = 0;
    let frame = 0;
    let time = still;
    let last = 0;
    let shown = step?.current ?? undefined;
    let pointer: { x: number; y: number } | null = null;

    const paint = () => {
      if (!width) return;
      const wide = step ? width >= 900 : wideCard;
      pen.clearRect(0, 0, width, height);
      draw({ pen, width, height, time, pointer, wide, font, step: shown, limit: step && wide ? width * 0.6 : undefined, bold: step && wide ? 1.35 : 1 });
      pen.globalAlpha = 1;
    };
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      // Phones draw every other frame, which looks the same at this pace and saves battery.
      if (width < 900 && !wideCard && now - last < 24) return;
      const passed = Math.min((now - last) / 1000, 0.05);
      time += passed;
      // Follows the scroll with a little weight, so a mouse wheel does not make it jump.
      const goal = step?.current ?? undefined;
      shown = goal === undefined || shown === undefined ? goal : shown + (goal - shown) * (1 - Math.exp(-passed * 9));
      last = now;
      paint();
    };

    const fit = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    };
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(canvas);
    redraw.current = () => {
      if (!calm) return;
      shown = step?.current === null || step?.current === undefined ? undefined : Math.round(step.current);
      paint();
    };
    redraw.current();

    const card = canvas.closest<HTMLElement>("li, [data-journey]");
    const next = step ? null : card?.nextElementSibling;
    let visible = false;
    let covered = false;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === canvas) visible = entry.isIntersecting;
          else covered = entry.boundingClientRect.top < window.innerHeight * 0.3;
        }
        cancelAnimationFrame(frame);
        if (visible && !covered && !calm) frame = requestAnimationFrame(loop);
      },
      { threshold: [0, 0.25, 0.5, 0.7, 0.8, 0.9, 1] }
    );
    watch.observe(canvas);
    if (next) watch.observe(next);

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const leave = () => (pointer = null);
    if (!calm) {
      card?.addEventListener("pointermove", move);
      card?.addEventListener("pointerleave", leave);
    }
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      watch.disconnect();
      card?.removeEventListener("pointermove", move);
      card?.removeEventListener("pointerleave", leave);
    };
  }, [slug, wideCard, step, reduced]);

  return <canvas ref={ref} role="img" aria-label={drawings[slug].description} className="absolute inset-0 h-full w-full" />;
}
