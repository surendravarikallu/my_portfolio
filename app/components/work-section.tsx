import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CountUp } from "@/components/motion";
import { ProjectRail } from "@/components/project-rail";
import { ProjectArt } from "@/components/project-art";
import { caseStudies, type CaseStudy } from "@/content/projects";

/** One project per screen. It pins while its scene plays in the hall behind it. See components/3d/world. */
function Project({ project }: { project: CaseStudy }) {
  return (
    <li data-world={project.slug} data-zone={project.slug} className="project">
      <div data-pin className="project-pin">
        <div data-scene-box className="project-scene">
          {/* Shown where the hall is not: weak devices, reduced motion and browsers without WebGL. */}
          <div className="project-flat">
            <ProjectArt slug={project.slug} />
          </div>
        </div>
        <div className="project-text">
          <h3 className="font-display text-[clamp(2.75rem,12.5vw,4.5rem)] font-black leading-[0.9] tracking-[-0.05em] lg:text-[clamp(4rem,6.6vw,7rem)]">
            {project.title}
          </h3>
          <p className="mt-3 max-w-[30rem] text-pretty leading-snug text-foreground/80 sm:text-lg sm:leading-relaxed lg:mt-6">
            {project.summary}
          </p>
          <p className="mt-4 flex items-center gap-4 lg:mt-8 lg:gap-5">
            <span className="font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-zone lg:text-7xl">
              <CountUp value={project.highlight.value} />
            </span>{" "}
            <span className="max-w-[11rem] text-sm leading-snug sm:text-base">{project.highlight.label}</span>
          </p>
          <Link href={`/work/${project.slug}`} className="button-primary mt-5 lg:mt-9">
            Read the case study
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </li>
  );
}

export default function WorkSection() {
  return (
    <section id="work" aria-labelledby="work-title">
      <h2 id="work-title" className="sr-only">
        Selected work
      </h2>
      <ul>
        {caseStudies.map((project) => (
          <Project key={project.slug} project={project} />
        ))}
      </ul>

      <ProjectRail />
    </section>
  );
}
