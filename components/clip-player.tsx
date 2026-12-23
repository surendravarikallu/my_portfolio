"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { type Clip, clipSize } from "@/content/clips";

/** A short silent loop that plays only while on screen and can always be paused. */
export function ClipPlayer({ clip }: { clip: Clip }) {
  const ref = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // With reduced motion the clip waits for the play button.
    stopped.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) video.pause();
        else if (!stopped.current) video.play().catch(() => {});
      },
      { threshold: 0.4 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    stopped.current = !video.paused;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <figure>
      <div className="relative overflow-hidden rounded-xl border border-border bg-card">
        <video
          ref={ref}
          src={`/clips/${clip.name}.mp4`}
          poster={`/clips/${clip.name}.webp`}
          width={clipSize.width}
          height={clipSize.height}
          aria-label={clip.caption}
          muted
          loop
          playsInline
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="h-auto w-full"
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={`${playing ? "Pause" : "Play"} clip: ${clip.caption}`}
          className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full border border-border bg-background text-foreground transition-colors hover:text-signal"
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
      <figcaption className="mt-3 text-sm text-muted-foreground">{clip.caption}</figcaption>
    </figure>
  );
}
