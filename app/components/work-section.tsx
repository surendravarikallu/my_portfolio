import { ArrowUpRight } from "lucide-react";
import { CountUp } from "@/components/motion";
import { ProjectLink } from "@/components/project-link";
import { ProjectArt } from "@/components/project-art";
import { caseStudies, otherProjects, type CaseStudy } from "@/content/projects";

/** One project per screen. It pins while its scene plays in the hall behind it. See components/3d/world. */
function Project({ project }: { project: CaseStudy }) {
  return (
    <li data-world={project.slug} data-zone={project.slug} className="project">
      <div data-pin className="project-pin">
        <div data-scene-box data-project-image className="project-scene">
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
          <ProjectLink href={`/work/${project.slug}`} className="button-primary mt-5 lg:mt-9">
            Read the case study
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </ProjectLink>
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

      <div data-world="more" className="section">
      <h3 className="section-title">More projects</h3>
      <p className="mt-5 max-w-[38rem] text-pretty text-lg leading-relaxed text-muted-foreground">
        I designed and built the three above on my own, guided by my college&apos;s placement officer and system
        administrators. These are smaller projects and hackathon entries.
      </p>
      <ul className="mt-8 border-t border-border">
        {otherProjects.map((project) => (
          <li
            key={project.title}
            className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-b border-border py-4 lg:py-6 lg:grid-cols-[13rem_1fr_15rem_9rem] lg:items-baseline"
          >
            <h4 className="font-display text-xl font-semibold tracking-tight">{project.title}</h4>
            <p className="order-1 col-span-2 max-w-[38rem] text-pretty leading-relaxed text-muted-foreground lg:order-none lg:col-span-1">
              {project.description}
            </p>
            <p className="order-2 col-span-2 text-sm text-muted-foreground lg:order-none lg:col-span-1">{project.stack}</p>
            <p className="flex gap-5 text-sm font-medium max-lg:[&>a]:inline-flex max-lg:[&>a]:h-11 max-lg:[&>a]:items-center lg:justify-end">
              {project.demo && (
                <a href={project.demo} target="_blank" rel="noopener noreferrer" className="inline-link" aria-label={`${project.title} demo`}>
                  Demo
                </a>
              )}
              <a href={project.code} target="_blank" rel="noopener noreferrer" className="inline-link" aria-label={`${project.title} code`}>
                Code
              </a>
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted-foreground">Some demos sleep when unused and take up to a minute to open.</p>
      </div>
    </section>
  );
}
