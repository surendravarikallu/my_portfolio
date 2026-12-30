"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { isLowPower } from "@/lib/device";

type Field = (x: number, y: number, t: number) => number;
const near = (distance: number, width: number) => Math.exp(-((distance / width) ** 2));

/** How large each dot is at a place (x from -1 to 1, y from -0.5 to 0.5) and time. One idea per project. */
const fields: Record<string, Field> = {
  // A smile that widens and rests.
  "Global Smile": (x, y, t) => near(y - (0.24 - x * x * (0.55 + 0.2 * Math.sin(t))), 0.09) * (Math.abs(x) < 0.78 ? 1 : 0),
  // A student and a client meet.
  "Student Connect": (x, y, t) => {
    const d = 0.42 + 0.2 * Math.sin(t * 0.9);
    return Math.min(near(Math.hypot(x - d, y), 0.25) + near(Math.hypot(x + d, y), 0.25) + near(y, 0.05) * (Math.abs(x) < d ? 0.5 : 0), 1);
  },
  // A scan finds something.
  "Bug Bounty": (x, y, t) => {
    const sweep = ((t * 0.35) % 1) * 2.6 - 1.3;
    const spot = near(Math.hypot(x - 0.3, y + 0.08), 0.13);
    return Math.max(near(x - sweep, 0.07), spot * (sweep > 0.3 ? 1 : 0.25), x < sweep ? 0.14 : 0);
  },
  // Blocks join a chain.
  "Algo Assistant": (x, y, t) => {
    const s = (x + t * 0.14 + 8) % 0.5;
    const box = Math.max(Math.abs(s - 0.25) / 0.17, Math.abs(y) / 0.24);
    return box < 1 ? (box > 0.62 ? 1 : 0.22) : Math.abs(y) < 0.04 ? 0.8 : 0;
  },
  // A road with someone walking it.
  LumoraEd: (x, y, t) => {
    const road = near(y - 0.24 * Math.sin(x * 3.6), 0.07);
    return road * (0.35 + 0.65 * near(x - (((t * 0.3) % 1) * 2.4 - 1.2), 0.22));
  },
  // Weather fronts on a map.
  SkySense: (x, y, t) => 0.5 + 0.5 * Math.sin(9 * Math.hypot(x + 0.45, y * 1.3) - t * 1.3 + Math.sin(x * 4 + t * 0.4)),
};

export function DotMotif({ name }: { name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    const field = fields[name];
    if (!canvas || !pen || !field) return;
    const calm = isLowPower() || reduced;
    let frame = 0;
    let last = 0;
    const paint = (time: number) => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width) return;
      const ratio = Math.min(window.devicePixelRatio, 2);
      if (canvas.width !== Math.round(width * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, width, height);
      const gap = 11;
      for (let y = gap / 2; y < height; y += gap) {
        for (let x = gap / 2; x < width; x += gap) {
          const value = Math.min(Math.max(field((x / width) * 2 - 1, (y - height / 2) / width * 2, time), 0), 1);
          pen.fillStyle = value > 0.55 ? "#ff6a3d" : "#efe9dd";
          pen.globalAlpha = 0.14 + value * 0.86;
          pen.beginPath();
          pen.arc(x, y, 0.9 + value * 3.1, 0, 6.283);
          pen.fill();
        }
      }
    };
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 32) return;
      last = now;
      paint(now / 1000);
    };
    paint(2);
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !calm) frame = requestAnimationFrame(loop);
    });
    watch.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [name, reduced]);

  return <canvas ref={ref} aria-hidden="true" className="h-full w-full" />;
}
