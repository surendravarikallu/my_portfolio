"use client";

import { Component, type ReactNode, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <StaticSwarm /> : this.props.children;
  }
}

/** Shown when WebGL is unavailable: 5,000 dots drawn once on a plain canvas. */
function StaticSwarm() {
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
      const wide = window.innerWidth >= 1024;
      const reach = wide ? Math.min(width * 0.24, height * 0.42) : width * 0.42;
      for (let i = 0; i < 5000; i++) {
        const t = i / 5000;
        const radius = reach * Math.pow(1 - t, 0.75) + 3;
        const angle = i * 2.39996 + t * 5;
        context.fillStyle = t > 0.84 ? "#ff6a3d" : "#f4efe6";
        context.globalAlpha = 0.25 + t * 0.7;
        context.fillRect(
          width * (wide ? 0.75 : 0.5) + Math.cos(angle) * radius,
          height * (wide ? 0.48 : 0.75) + Math.sin(angle) * radius * 0.6,
          1.5,
          1.5
        );
      }
    };
    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}

/** Loads the 3D scene only after the hero text has painted and the page has loaded. */
export function HeroVisual() {
  const [mode, setMode] = useState<"waiting" | "scene" | "static">("waiting");

  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const start = () => {
      id = setTimeout(() => setMode(hasWebGL() ? "scene" : "static"), 150);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      clearTimeout(id);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {mode === "scene" && (
        <SceneBoundary>
          <HeroScene />
        </SceneBoundary>
      )}
      {mode === "static" && <StaticSwarm />}
    </div>
  );
}
