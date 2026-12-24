import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { ClipVideo } from "@/components/clip-player";
import { CountUp, Headline } from "@/components/motion";
import { ProjectLink } from "@/components/project-link";
import { homeClips } from "@/content/clips";
import { caseStudies, otherProjects, type CaseStudy } from "@/content/projects";

/** Phones and tablets: a tall card that pins while the next one slides over it. */
function PhoneCard({ project }: { project: CaseStudy }) {
  return (
    <li>
      <ProjectLink
        href={`/work/${project.slug}`}
        className="flex h-[min(calc(100svh-10.5rem),38rem)] min-h-[29rem] flex-col overflow-hidden rounded-3xl border border-foreground/15 bg-card transition-transform duration-200 active:scale-[0.985] sm:flex-row"
      >
        <div className="p-6 pb-5 sm:flex sm:w-1/2 sm:flex-col sm:p-9">
          <h3 className="flex items-center justify-between font-display text-3xl font-semibold tracking-tight">
            {project.title}
            <ArrowUpRight className="h-6 w-6 shrink-0 text-signal" aria-hidden="true" />
          </h3>
          <p className="mt-2 text-pretty leading-snug text-muted-foreground sm:text-lg">{project.summary}</p>
          <p className="mt-4 flex items-center gap-3 sm:mt-auto sm:block">
            <span className="font-display text-5xl font-semibold leading-none tracking-[-0.04em] text-signal sm:text-7xl">
              <CountUp value={project.highlight.value} />
            </span>{" "}
            <span className="max-w-[11rem] text-sm leading-snug sm:mt-2 sm:block">{project.highlight.label}</span>
          </p>
        </div>
        <div data-project-image className="relative mx-auto min-h-0 w-[68%] max-w-[19rem] flex-1 overflow-hidden rounded-t-[1.75rem] border-[6px] border-b-0 border-foreground/20 sm:mt-9 sm:flex-none">
          <Image src={project.phone.src} alt={project.phone.alt} fill sizes="304px" className="object-cover object-top" />
        </div>
      </ProjectLink>
    </li>
  );
}

/** Wide screens: one project fills the screen, then the next slides over it. */
function Scene({ project }: { project: CaseStudy }) {
  const clip = homeClips[project.slug];
  const sizes = "(max-width: 1400px) 92vw, 1240px";
  return (
    <li
      data-scene
      className="group relative flex h-[calc(100svh-7rem)] max-h-[49rem] min-h-[34rem] flex-col overflow-hidden rounded-3xl border border-foreground/15 bg-card transition-colors duration-300 hover:border-foreground/35"
    >
      <div className="grid grid-cols-[1.15fr_1fr_auto] items-start gap-x-12 px-10 pb-8 pt-9">
        <h3 className="font-display text-[clamp(3rem,5vw,4.75rem)] font-semibold leading-[0.95] tracking-[-0.04em]">
          {/* The link covers the whole scene. The clip's pause button sits above it. */}
          <ProjectLink
            href={`/work/${project.slug}`}
            className="transition-colors duration-300 after:absolute after:inset-0 after:z-[5] after:rounded-3xl focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-ring group-hover:text-signal"
          >
            {project.title}
          </ProjectLink>
        </h3>
        <div>
          <p className="max-w-[28rem] text-pretty leading-relaxed text-muted-foreground">{project.summary}</p>
          <p className="mt-3 flex items-center gap-1.5 text-sm font-medium" aria-hidden="true">
            Read the case study
            <ArrowUpRight className="h-4 w-4 text-signal transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </p>
        </div>
        <p className="w-40">
          <span className="block font-display text-6xl font-semibold leading-none tracking-[-0.04em] text-signal">
            <CountUp value={project.highlight.value} />
          </span>{" "}
          <span className="mt-2 block text-sm leading-snug">{project.highlight.label}</span>
        </p>
      </div>
      <div data-project-image className="relative mx-10 min-h-0 flex-1 overflow-hidden rounded-t-2xl border border-b-0 border-foreground/15 bg-background">
        {clip ? (
          <ClipVideo clip={clip} sizes={sizes} className="h-full w-full object-cover object-left-top" />
        ) : (
          <Image src={project.cover.src} alt={project.cover.alt} fill sizes={sizes} className="object-cover object-top" />
        )}
      </div>
    </li>
  );
}

export default function WorkSection() {
  return (
    <section id="work" aria-labelledby="work-title" className="section">
      <div className="lg:grid lg:grid-cols-2 lg:items-end lg:gap-x-12">
        <Headline id="work-title">Selected work</Headline>
        <p className="mt-5 max-w-[38rem] lg:mt-0 text-pretty text-lg leading-relaxed text-muted-foreground">
          I designed and built these three on my own, guided by my college&apos;s placement officer and system
          administrators. Each case study explains the problem and the choices I made.
        </p>
      </div>

      <ul className="work-stack mt-9 space-y-5 lg:hidden">
        {caseStudies.map((project) => (
          <PhoneCard key={project.slug} project={project} />
        ))}
      </ul>

      <ul className="work-stack mt-12 hidden space-y-8 lg:block">
        {caseStudies.map((project) => (
          <Scene key={project.slug} project={project} />
        ))}
      </ul>

      <h3 className="mt-16 font-display text-3xl lg:mt-20 font-semibold tracking-[-0.02em]">More projects</h3>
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
    </section>
  );
}
