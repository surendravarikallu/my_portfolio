"use client";

import { useRef, useState } from "react";
import { skills } from "@/content/profile";
import { live } from "@/lib/live";
import { useProgress } from "@/lib/use-progress";

/** Every group stays readable. The one being read lights up here and in the rings beside it. */
export default function SkillsSection() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState<number | null>(null);

  useProgress(section, (progress) => {
    if (progress === null) {
      // Where the section does not pin, the row nearest the middle of the screen is the one being read.
      if (document.documentElement.dataset.hall === undefined) return setActive(null);
      const rows = [...section.current!.querySelectorAll(".skill")].map((row) => {
        const box = row.getBoundingClientRect();
        return Math.abs((box.top + box.bottom) / 2 - window.innerHeight * 0.45);
      });
      const nearest = rows.indexOf(Math.min(...rows));
      live.skill = nearest;
      return setActive(nearest);
    }
    const at = Math.min(progress * skills.length, skills.length - 0.01);
    live.skill = Math.floor(at);
    setActive(Math.floor(at));
  });

  return (
    <section ref={section} id="skills" data-world="skills" aria-labelledby="skills-title" className="skills">
      <div data-pin className="skills-pin">
        <div data-scene-box className="skills-scene" />
        <div className="skills-text">
          <h2 id="skills-title" className="section-title">
            What I work with
          </h2>
          <dl className="mt-4 lg:mt-8">
            {skills.map((skill, i) => (
              <div key={skill.group} data-active={active === i} className="skill">
                <dt className="font-display font-bold tracking-tight">{skill.group}</dt>
                <dd>{skill.items}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
