"use client";

import { type CSSProperties, useRef, useState } from "react";
import type { CaseStudy } from "@/content/projects";
import { live } from "@/lib/live";
import { useProgress } from "@/lib/use-progress";
import { ProjectArt } from "./project-art";

/**
 * The story of a project in four steps. It pins to the screen while the camera films the scene from a new place
 * for each one (see `film` in components/3d/world/places.ts). Without the hall it is a picture with the steps below.
 */
export function ProjectJourney({ project }: { project: Pick<CaseStudy, "slug" | "title" | "journey"> }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const count = project.journey.length;

  // The text changes halfway through each camera move.
  useProgress(root, (progress) => {
    if (progress === null) return;
    const next = Math.min(Math.floor(progress * count + 0.25), count - 1);
    if (next !== active) live.play?.("step", next);
    setActive(next);
  });

  return (
    <section ref={root} aria-label={`How ${project.title} works, step by step`} className="journey">
      {project.journey.map(({ title }, i) => (
        <span key={title} aria-hidden="true" data-shot={`step-${i}`} className="journey-slice" style={{ "--i": i } as CSSProperties} />
      ))}
      <div data-pin className="journey-pin">
        <div data-scene-box className="journey-scene">
          <div className="project-flat">
            <ProjectArt slug={project.slug} />
          </div>
        </div>
        <div className="journey-text">
          <ol className="journey-steps">
            {project.journey.map(({ title, body }, i) => (
              <li key={title} data-state={i === active ? "current" : i < active ? "past" : "next"}>
                <h2 className="text-balance font-display text-[2.25rem] font-black leading-[0.95] tracking-[-0.045em] sm:text-5xl lg:text-[clamp(3rem,4.8vw,5rem)]">{title}</h2>
                <p className="mt-3 max-w-[30rem] text-pretty leading-snug text-foreground/80 sm:text-lg sm:leading-relaxed lg:mt-6 lg:text-xl">{body}</p>
              </li>
            ))}
          </ol>
          <div aria-hidden="true" className="journey-marks">
            {project.journey.map(({ title }, i) => (
              <span key={title} data-on={i <= active} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
