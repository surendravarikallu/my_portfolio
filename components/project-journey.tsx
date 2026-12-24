"use client";

import { useEffect, useRef, useState } from "react";
import type { CaseStudy } from "@/content/projects";
import { journeyStep } from "@/lib/journey";
import { ProjectArt } from "./project-art";

/**
 * The opening scene of a case study. It pins to the screen while the project's artwork
 * acts out each step. On very short screens it is a plain picture with the steps below.
 */
export function ProjectJourney({ project }: { project: Pick<CaseStudy, "slug" | "title" | "journey"> }) {
  const root = useRef<HTMLElement>(null);
  const step = useRef<number | null>(0);
  const [active, setActive] = useState(0);
  const count = project.journey.length;

  useEffect(() => {
    const update = () => {
      const section = root.current;
      const stage = section?.firstElementChild as HTMLElement | null;
      if (!section || !stage) return;
      const room = section.offsetHeight - stage.offsetHeight;
      if (room < 50) {
        step.current = null;
        return;
      }
      const pinnedAt = parseFloat(getComputedStyle(stage).top) || 0;
      step.current = journeyStep((pinnedAt - section.getBoundingClientRect().top) / room, count);
      setActive(Math.round(step.current));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [count]);

  return (
    <section ref={root} data-journey aria-label={`How ${project.title} works, step by step`} className="journey mt-9 sm:mt-14">
      <div data-case-cover className="journey-stage overflow-hidden rounded-3xl border border-foreground/15 bg-background">
        <div className="journey-art relative">
          <ProjectArt slug={project.slug} step={step} active={active} />
        </div>
        <ol className="journey-steps">
          {project.journey.map(({ title, body }, i) => (
            <li key={title} data-state={i === active ? "current" : i < active ? "past" : "next"}>
              <h2 className="text-balance font-display text-[1.75rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-4xl xl:text-5xl">{title}</h2>
              <p className="mt-2.5 text-pretty leading-snug text-muted-foreground sm:mt-4 sm:text-lg sm:leading-relaxed">{body}</p>
            </li>
          ))}
        </ol>
        <div aria-hidden="true" className="journey-marks">
          {project.journey.map(({ title }, i) => (
            <span key={title} className={i <= active ? "bg-signal" : "bg-foreground/20"} />
          ))}
        </div>
      </div>
    </section>
  );
}
