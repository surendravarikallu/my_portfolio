"use client";

import { type ReactNode, useEffect } from "react";
import type Lenis from "lenis";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { isLowPower } from "@/lib/device";
import { glide } from "@/lib/tour";

export default function SmoothScroll({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();

  // Menu links such as #work make history entries without the router's state, and the router ignores those:
  // going back to one from a case study changed the address but not the page. So they get the page's own state.
  useEffect(() => {
    let state: unknown = null;
    const onClick = () => (state = window.history.state ?? state);
    const onHash = () => {
      if (window.history.state === null && state) window.history.replaceState(state, "", window.location.href);
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", onHash);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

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
        // Each frame covers a share of what is left, so turns of the wheel add up instead of starting over.
        lerp: 0.11,
        // Links in the page speed up and slow down gently.
        anchors: { duration: 1.3, easing: glide },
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
