"use client";

import { useRef } from "react";
import { DotMotif } from "@/components/dot-motif";
import { otherProjects } from "@/content/projects";
import { live } from "@/lib/live";
import { scrollToProgress, useProgress } from "@/lib/use-progress";

const REST = 0.08;

/** The smaller projects. The section pins while its cards swing past, as the camera flies through gates of light. */
export function ProjectRail() {
  const section = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const front = useRef(0);

  useProgress(section, (progress) => {
    const list = track.current;
    if (!list) return;
    const cards = [...list.children] as HTMLElement[];
    if (progress === null) {
      list.style.transform = "";
      for (const card of cards) {
        card.style.transform = "";
        card.querySelector("canvas")!.style.transform = "";
      }
      return;
    }
    // The first and last cards rest a moment before the page moves on.
    const eased = Math.min(Math.max((progress - REST) / (1 - 2 * REST), 0), 1);
    const card = Math.round(eased * (cards.length - 1));
    if (card !== front.current) live.play?.("card", card);
    front.current = card;
    const screen = window.innerWidth;
    const from = cards[0].offsetLeft + cards[0].offsetWidth / 2;
    const to = cards.at(-1)!.offsetLeft + cards.at(-1)!.offsetWidth / 2;
    const middle = from + (to - from) * eased;
    list.style.transform = `translate3d(${screen / 2 - middle}px,0,0)`;
    for (const card of cards) {
      const off = Math.min(Math.max((card.offsetLeft + card.offsetWidth / 2 - middle) / screen, -1.2), 1.2);
      card.style.transform = `perspective(1100px) translateZ(${-Math.abs(off) * 260}px) rotateY(${-off * 42}deg)`;
      // The drawing sits deeper than its card, so it moves less.
      card.querySelector("canvas")!.style.transform = `translateX(${-off * 12}%) scale(1.2)`;
    }
  });

  return (
    <div ref={section} data-world="more" className="rail">
      <div data-pin className="rail-pin">
        <div className="rail-head mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <h3 className="section-title">More projects</h3>
          <p className="mt-3 max-w-[38rem] text-pretty leading-relaxed text-muted-foreground lg:mt-4 lg:text-lg">
            I designed and built the three above on my own, guided by my college&rsquo;s placement officer and system
            administrators. These are smaller projects and hackathon entries.
          </p>
        </div>
        <ul ref={track} className="rail-track">
          {otherProjects.map((project, i) => (
            <li
              key={project.title}
              onFocus={() => {
                const pinned = track.current?.style.transform;
                if (pinned) scrollToProgress(section.current, REST + (1 - 2 * REST) * (i / (otherProjects.length - 1)));
              }}
              className="rail-card"
            >
              <div className="rail-art border-b border-foreground/10">
                <DotMotif name={project.title} />
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-7">
                <h4 className="font-display text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">{project.title}</h4>
                <p className="mt-2 text-pretty leading-relaxed text-foreground/80 sm:mt-3">{project.description}</p>
                <p className="mt-3 text-sm text-muted-foreground">{project.stack}</p>
                <p className="mt-auto flex gap-6 pt-3 text-sm font-medium">
                  {project.demo && (
                    <a href={project.demo} target="_blank" rel="noopener noreferrer" className="inline-link inline-flex h-11 items-center" aria-label={`${project.title} demo`}>
                      Demo
                    </a>
                  )}
                  <a href={project.code} target="_blank" rel="noopener noreferrer" className="inline-link inline-flex h-11 items-center" aria-label={`${project.title} code`}>
                    Code
                  </a>
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mx-auto w-full max-w-[1400px] px-5 text-sm text-muted-foreground sm:px-8 lg:px-12">
          <span className="rounded bg-background/85 box-decoration-clone py-1">Some demos sleep when unused and take up to a minute to open.</span>
        </p>
      </div>
    </div>
  );
}
