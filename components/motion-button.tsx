"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Pause, Play } from "lucide-react";
import { shotsFor } from "@/components/3d/world/places";
import { isPaused, setPaused, watchMotion } from "@/lib/motion-choice";
import { setSound } from "@/lib/sound";

/** The part of the page being read: the project on screen, or the last section that has reached the middle. */
function reading() {
  const shown = [...document.querySelectorAll<HTMLElement>("[data-world], [data-shot]")].filter((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    const middle = window.innerHeight / 2;
    return element.dataset.on !== "false" && top <= middle && bottom > middle;
  });
  const place = shown.at(-1);
  // The main projects share one place on the page, so each has a mark to return to. See project-stack.tsx.
  const slug = place?.dataset.world;
  return (slug && document.querySelector<HTMLElement>(`.projects-mark[id="${slug}"]`)) || place;
}

/** Pausing shows the still version of the page, which is shorter, so the reader is kept at the same section. */
export function MotionButton() {
  const paused = useSyncExternalStore(watchMotion, isPaused, () => false);
  if (!shotsFor(usePathname())) return null;
  const Icon = paused ? Play : Pause;
  const label = paused ? "Play motion" : "Pause motion";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        // Keeps the button, and the keyboard focus on it, while the hall starts again.
        event.currentTarget.dataset.used = "";
        const place = window.scrollY > window.innerHeight / 2 ? reading() : undefined;
        if (!paused) setSound(false);
        setPaused(!paused);
        // The layout changes once React has drawn the other version.
        if (place) setTimeout(() => place.scrollIntoView({ behavior: "instant" }), 120);
      }}
      className="motion-button h-11 w-11 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
