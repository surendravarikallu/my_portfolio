"use client";

import { useEffect, useRef } from "react";
import { portraitPlace } from "../portrait-place";

/** Shown when WebGL is unavailable: the portrait drawn once on a plain canvas. */
export function StillPortrait({ portrait }: { portrait: Uint16Array }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.scale(ratio, ratio);
      const { side, x, y } = portraitPlace(width, height);
      const left = x - side / 2;
      const top = y - side / 2;
      context.fillStyle = "#f4efe6";
      for (let i = 0; i < portrait.length; i += 3) {
        const tone = portrait[i + 2] / 65535;
        const dot = Math.max((0.002 + tone * 0.0035) * side, 0.7);
        context.globalAlpha = 0.3 + tone * 0.7;
        context.fillRect(left + (portrait[i] / 65535) * side, top + (portrait[i + 1] / 65535) * side, dot, dot);
      }
    };
    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [portrait]);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}
