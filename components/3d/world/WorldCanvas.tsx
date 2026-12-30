"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { prefersLessMotion } from "@/lib/motion-choice";
import { checkGraphics, isLowPower } from "@/lib/device";
import type { World } from "./create-world";
import { shotsFor } from "./places";
import { StillPortrait } from "./StillPortrait";
import { PORTRAIT } from "@/lib/portrait";

const loadWorld = () => import("./create-world");

// The 3D code starts loading with the page instead of after it, so the opening starts sooner.
if (typeof window !== "undefined" && shotsFor(window.location.pathname) && !prefersLessMotion() && !isLowPower()) loadWorld().catch(() => {});

/**
 * The 3D hall behind the home page and the case studies. It stays when the page changes, so the camera can fly
 * from one to the other. It loads only after the text has painted. Without WebGL, on weak devices and with reduced
 * motion, the pages show a still portrait and flat artwork instead.
 */
export function WorldCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const path = usePathname();
  const shots = shotsFor(path);
  const current = useRef(shots);
  current.current = shots;
  const wanted = Boolean(shots);
  const reduced = useReducedMotion();
  const [portrait, setPortrait] = useState<Uint16Array | null>(null);
  const [flat, setFlat] = useState(false);
  const failed = useRef(false);

  useEffect(() => {
    if (!wanted || portrait) return;
    let stopped = false;
    const start = async () => {
      try {
        const response = await fetch(PORTRAIT);
        if (!response.ok) return;
        const data = await response.arrayBuffer();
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
    const graphics = reduced || failed.current || isLowPower() ? "none" : checkGraphics();
    if (graphics === "none") {
      setFlat(true);
      return;
    }
    // The canvas has to be back on the page first. This runs again once it is.
    if (flat) {
      setFlat(false);
      return;
    }
    let stopped = false;
    const root = document.documentElement;
    const end = () => {
      delete root.dataset.hall;
      world.current?.dispose();
      world.current = null;
    };
    loadWorld()
      .then(({ createWorld }) => {
        if (stopped || !canvas.current || !shade.current || !words.current) return;
        root.dataset.hall = "on";
        world.current = createWorld({
          canvas: canvas.current,
          shade: shade.current,
          words: words.current,
          portrait,
          startLevel: graphics === "software" ? 2 : 0,
          onLost: () => {
            failed.current = true;
            end();
            setFlat(true);
          },
        });
        world.current.show(current.current);
      })
      .catch(() => {
        failed.current = true;
        end();
        setFlat(true);
      });
    return () => {
      stopped = true;
      end();
    };
  }, [portrait, reduced, flat]);

  // The new page is in place by now, so the camera can read its layout.
  useEffect(() => world.current?.show(shots), [shots]);

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (flat) {
      delete dataset.hall;
      dataset.flat = "";
    } else if (portrait && !reduced) delete dataset.flat;
  }, [flat, portrait, reduced]);

  if (flat) {
    if (!portrait || path !== "/") return null;
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[100svh]" aria-hidden="true">
        <StillPortrait portrait={portrait} />
      </div>
    );
  }
  return (
    <div className="hall pointer-events-none fixed inset-x-0 top-0 h-[100lvh]" aria-hidden="true">
      <canvas ref={canvas} className="h-full w-full opacity-0 transition-opacity duration-300" />
      <div ref={words} />
      <div ref={shade} className="absolute inset-0 bg-background opacity-0" />
    </div>
  );
}
