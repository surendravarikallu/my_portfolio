"use client";

import { Component, type ReactNode, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { checkGraphics, isLowPower } from "@/lib/device";
import { portraitPlace } from "./portrait-place";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Shown when WebGL is unavailable: the portrait drawn once on a plain canvas. */
function StillPortrait({ portrait }: { portrait: Uint16Array }) {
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

/** Loads the portrait and the 3D scene only after the hero text has painted and the page has loaded. */
export function HeroVisual() {
  const [portrait, setPortrait] = useState<Uint16Array | null>(null);
  // The quality level to start from, or null for a still portrait.
  const [level, setLevel] = useState<number | null>(null);

  useEffect(() => {
    const stop = new AbortController();
    const start = async () => {
      try {
        const response = await fetch("/portrait.bin", { signal: stop.signal });
        if (!response.ok) return;
        const dots = new Uint16Array(await response.arrayBuffer());
        await document.fonts.ready;
        if (stop.signal.aborted) return;
        const graphics = checkGraphics();
        setLevel(graphics === "none" ? null : graphics === "software" || isLowPower() ? 2 : 0);
        setPortrait(dots);
      } catch {
        // The page is complete without the visual.
      }
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      stop.abort();
      window.removeEventListener("load", start);
    };
  }, []);

  if (!portrait) return null;
  // The still portrait stays beside the whole story, then scrolls away with it.
  const still = (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="sticky top-0 h-[100svh]">
        <StillPortrait portrait={portrait} />
      </div>
    </div>
  );
  if (level === null) return still;
  return (
    <SceneBoundary fallback={still}>
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[100lvh]" aria-hidden="true">
        <HeroScene portrait={portrait} startLevel={level} onLost={() => setLevel(null)} />
      </div>
    </SceneBoundary>
  );
}
