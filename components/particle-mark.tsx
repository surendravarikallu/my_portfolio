"use client";

import { useEffect, useRef } from "react";

const COUNT = 1400;

/** The dots return one last time and settle into the SV mark. */
export function ParticleMark({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots: { x: number; y: number; fromX: number; fromY: number; delay: number; hot: boolean }[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let started = 0;
    let disposed = false;

    const layout = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const mask = document.createElement("canvas");
      mask.width = width;
      mask.height = height;
      const pen = mask.getContext("2d", { willReadFrequently: true });
      if (!pen || !width || !height) return;
      const family = getComputedStyle(canvas).fontFamily;
      pen.font = `700 ${Math.min(height * 1.05, width * 0.62)}px ${family}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillText("SV", width / 2, height / 2);
      const pixels = pen.getImageData(0, 0, width, height).data;
      const filled: number[] = [];
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 128) filled.push((i - 3) / 4);

      dots = Array.from({ length: filled.length ? COUNT : 0 }, (_, i) => {
        const pixel = filled[Math.floor(((i * 0.61803398875) % 1) * filled.length)];
        const angle = i * 2.39996;
        const reach = Math.max(width, height) * (0.35 + (i % 97) / 160);
        return {
          x: pixel % width,
          y: Math.floor(pixel / width),
          fromX: width / 2 + Math.cos(angle) * reach,
          fromY: height / 2 + Math.sin(angle) * reach * 0.5,
          delay: (i % 53) / 53,
          hot: i % 6 === 0,
        };
      });
    };

    const paint = (progress: number) => {
      context.clearRect(0, 0, width, height);
      for (const dot of dots) {
        const t = Math.min(Math.max(progress * 1.5 - dot.delay * 0.5, 0), 1);
        const ease = 1 - Math.pow(1 - t, 4);
        context.globalAlpha = 0.15 + ease * 0.8;
        context.fillStyle = dot.hot ? "#ff6a3d" : "#f4efe6";
        context.fillRect(dot.fromX + (dot.x - dot.fromX) * ease, dot.fromY + (dot.y - dot.fromY) * ease, 2, 2);
      }
    };

    const tick = (now: number) => {
      started ||= now;
      const progress = Math.min((now - started) / 1800, 1);
      paint(progress);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.35 }
    );

    const onResize = () => {
      layout();
      paint(started || reduced ? 1 : 0);
    };

    document.fonts.ready.then(() => {
      if (disposed) return;
      layout();
      paint(reduced ? 1 : 0);
      if (!reduced) observer.observe(canvas);
      window.addEventListener("resize", onResize);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} className={`font-display ${className}`} aria-hidden="true" />;
}
