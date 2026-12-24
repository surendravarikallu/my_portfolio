"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { type Clip, clipSize } from "@/content/clips";

interface ClipVideoProps {
  clip: Clip;
  sizes: string;
  /** Shape and crop of the picture. The video always covers the poster. */
  className: string;
}

/** A short silent loop that plays only while on screen and can always be paused. Needs a positioned parent. */
export function ClipVideo({ clip, sizes, className }: ClipVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // With reduced motion the clip waits for the play button.
    stopped.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // On the home page the next project slides over this one, which should then stop too.
    const next = video.closest("[data-scene]")?.nextElementSibling;
    let visible = false;
    let covered = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === video) visible = entry.intersectionRatio >= 0.4;
          else covered = entry.boundingClientRect.top < window.innerHeight * 0.55;
        }
        if (!visible || covered) video.pause();
        else if (!stopped.current) video.play().catch(() => {});
      },
      { threshold: [0, 0.4, 0.6] }
    );
    observer.observe(video);
    if (next) observer.observe(next);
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
    <>
      {/* A separate poster, because browsers load a video's own poster even when it is hidden. */}
      <Image
        src={`/clips/${clip.name}.webp`}
        alt=""
        width={clipSize.width}
        height={clipSize.height}
        sizes={sizes}
        className={className}
      />
      <video
        ref={ref}
        src={`/clips/${clip.name}.mp4`}
        width={clipSize.width}
        height={clipSize.height}
        aria-label={clip.caption}
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className={`${className} absolute inset-0`}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={`${playing ? "Pause" : "Play"} clip: ${clip.caption}`}
        className="absolute bottom-3 right-3 z-10 grid h-11 w-11 place-items-center rounded-full border border-border bg-background text-foreground transition-colors hover:text-signal"
      >
        {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
      </button>
    </>
  );
}

/** A clip with its caption, for the case studies. Phones get a tall crop, so its text stays readable. */
export function ClipPlayer({ clip }: { clip: Clip }) {
  return (
    <figure>
      <div
        style={{ "--focus": `${clip.focus}%` } as CSSProperties}
        className="relative overflow-hidden rounded-xl border border-border bg-card"
      >
        <ClipVideo
          clip={clip}
          sizes="(max-width: 639px) 900px, (max-width: 1400px) 100vw, 1300px"
          className="aspect-[4/5] h-auto w-full object-cover object-[var(--focus)_0] sm:aspect-[72/35]"
        />
      </div>
      <figcaption className="mt-3 text-sm text-muted-foreground">{clip.caption}</figcaption>
    </figure>
  );
}
