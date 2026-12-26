"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { checkGraphics, isLowPower } from "@/lib/device";
import { useSimple } from "@/lib/view";
import { StillPortrait } from "./StillPortrait";

/**
 * The 3D hall behind the home page. It loads only after the text has painted.
 * Without WebGL, on weak devices and with reduced motion, the page shows a still portrait and flat artwork instead.
 */
export function WorldCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const simple = useSimple();
  const [portrait, setPortrait] = useState<Uint16Array | null>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const stop = new AbortController();
    const start = async () => {
      try {
        const response = await fetch("/portrait.bin", { signal: stop.signal });
        if (!response.ok) return;
        const dots = new Uint16Array(await response.arrayBuffer());
        await document.fonts.ready;
        if (!stop.signal.aborted) setPortrait(dots);
      } catch {
        // The page is complete without the visual.
      }
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true, signal: stop.signal });
    return () => stop.abort();
  }, []);

  useEffect(() => {
    if (!portrait) return;
    const graphics = checkGraphics();
    if (reduced || simple || isLowPower() || graphics === "none") {
      setFlat(true);
      return;
    }
    setFlat(false);
    let world: { dispose(): void } | undefined;
    let stopped = false;
    const root = document.documentElement;
    import("./create-world")
      .then(({ createWorld }) => {
        if (stopped || !canvas.current || !shade.current) return;
        root.dataset.hall = "on";
        world = createWorld({
          canvas: canvas.current,
          shade: shade.current,
          portrait,
          startLevel: graphics === "software" ? 2 : 0,
          onLost: () => {
            world?.dispose();
            world = undefined;
            setFlat(true);
          },
        });
      })
      .catch(() => {
        delete root.dataset.hall;
        setFlat(true);
      });
    return () => {
      stopped = true;
      delete root.dataset.hall;
      world?.dispose();
    };
  }, [portrait, reduced, simple]);

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (flat) {
      delete dataset.hall;
      dataset.flat = "";
    } else if (portrait) delete dataset.flat;
  }, [flat, portrait]);

  if (flat && portrait) {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[100svh]" aria-hidden="true">
        <StillPortrait portrait={portrait} />
      </div>
    );
  }
  return (
    <div className="hall pointer-events-none fixed inset-x-0 top-0 h-[100lvh]" aria-hidden="true">
      <canvas ref={canvas} className="h-full w-full" />
      <div ref={shade} className="absolute inset-0 bg-background opacity-0" />
    </div>
  );
}
