"use client";

import { type ReactNode, useEffect } from "react";
import type Lenis from "lenis";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { isLowPower } from "@/lib/device";

export default function SmoothScroll({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    // The browser's own scrolling is smoothest on weak devices.
    if (prefersReducedMotion || isLowPower()) return;

    let lenis: Lenis | undefined;
    let frame = 0;
    let disposed = false;

    // Native scrolling works until this arrives, so it can load after the page.
    const start = async () => {
      const { default: LenisScroll } = await import("lenis");
      if (disposed) return;
      const instance = new LenisScroll({
        duration: 0.9,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        anchors: true,
      });
      lenis = instance;
      (window as any).lenis = instance;
      frame = requestAnimationFrame(function raf(time) {
        instance.raf(time);
        frame = requestAnimationFrame(raf);
      });
    };

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      disposed = true;
      window.removeEventListener("load", start);
      cancelAnimationFrame(frame);
      lenis?.destroy();
      delete (window as any).lenis;
    };
  }, [prefersReducedMotion]);

  return <>{children}</>;
}
