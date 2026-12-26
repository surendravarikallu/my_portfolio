"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { checkGraphics, isLowPower } from "@/lib/device";
import type { World } from "./create-world";
import { shotsFor } from "./places";
import { StillPortrait } from "./StillPortrait";

/**
 * The 3D hall behind the home page and the case studies. It stays when the page changes, so the camera can fly
 * from one to the other. It loads only after the text has painted. Without WebGL, on weak devices and with reduced
 * motion, the pages show a still portrait and flat artwork instead.
 */
export function WorldCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const path = usePathname();
  const shots = shotsFor(path);
  const current = useRef(shots);
  current.current = shots;
  const wanted = Boolean(shots);
  const reduced = useReducedMotion();
  const [portrait, setPortrait] = useState<Uint16Array | null>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    if (!wanted || portrait) return;
    let stopped = false;
    const start = async () => {
      try {
        // Usually the page has the dots already. See components/early-portrait.tsx.
        const early = (window as { __portrait?: Promise<ArrayBuffer> }).__portrait;
        const data = await (early ?? fetch("/portrait.bin?v=1").then((response) => (response.ok ? response.arrayBuffer() : Promise.reject())));
        await document.fonts.ready;
        if (!stopped) setPortrait(new Uint16Array(data));
      } catch {
        // The page is complete without the visual.
      }
    };
    start();
    return () => void (stopped = true);
  }, [wanted, portrait]);

  useEffect(() => {
    if (!portrait) return;
    const graphics = checkGraphics();
    if (reduced || isLowPower() || graphics === "none") {
      setFlat(true);
      return;
    }
    setFlat(false);
    let stopped = false;
    // The page draws the opening itself (components/early-portrait.tsx). Building the hall takes the computer a moment,
    // so it waits until the dots have settled, or until the visitor scrolls on.
    const early = document.querySelector("[data-early]") ? (window as { __early?: { done: boolean } }).__early : undefined;
    const waiting = new AbortController();
    const settled = new Promise<void>((resolve) => {
      const go = () => {
        waiting.abort();
        resolve();
      };
      if (!early || early.done || window.scrollY > 40) return go();
      const once = { signal: waiting.signal, passive: true };
      window.addEventListener("portrait-ready", go, once);
      window.addEventListener("scroll", () => window.scrollY > 40 && go(), once);
      const timer = window.setTimeout(go, 6000);
      waiting.signal.addEventListener("abort", () => window.clearTimeout(timer));
    });
    const root = document.documentElement;
    const end = () => {
      delete root.dataset.hall;
      delete root.dataset.drawn;
      world.current?.dispose();
      world.current = null;
    };
    Promise.all([import("./create-world"), settled])
      .then(([{ createWorld }]) => {
        if (stopped || !canvas.current || !shade.current) return;
        root.dataset.hall = "on";
        world.current = createWorld({
          canvas: canvas.current,
          shade: shade.current,
          portrait,
          startLevel: graphics === "software" ? 2 : 0,
          settled: early && root.dataset.drawn === undefined ? () => early.done : null,
          onTakeOver: () => (root.dataset.drawn = ""),
          onLost: () => {
            end();
            setFlat(true);
          },
        });
        world.current.show(current.current);
      })
      .catch(() => {
        end();
        setFlat(true);
      });
    return () => {
      stopped = true;
      waiting.abort();
      end();
    };
  }, [portrait, reduced]);

  // The new page is in place by now, so the camera can read its layout.
  useEffect(() => world.current?.show(shots), [shots]);

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (flat) {
      delete dataset.hall;
      dataset.flat = "";
    } else if (portrait) delete dataset.flat;
  }, [flat, portrait]);

  if (flat) {
    // The page's own portrait stays where there is one.
    if (!portrait || path !== "/" || document.querySelector("[data-early]")?.getAttribute("width")) return null;
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[100svh]" aria-hidden="true">
        <StillPortrait portrait={portrait} />
      </div>
    );
  }
  return (
    <div className="hall pointer-events-none fixed inset-x-0 top-0 h-[100lvh]" aria-hidden="true">
      <canvas ref={canvas} className="h-full w-full opacity-0 transition-opacity duration-[600ms]" />
      <div ref={shade} className="absolute inset-0 bg-background opacity-0" />
    </div>
  );
}
