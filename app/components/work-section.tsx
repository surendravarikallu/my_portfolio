import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { caseStudies, otherProjects, type CaseStudy } from "@/content/projects";

/** Phones and tablets: a tall card that pins while the next one slides over it. */
function PhoneCard({ project }: { project: CaseStudy }) {
  return (
    <li>
      <Link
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
              {project.highlight.value}
            </span>{" "}
            <span className="max-w-[11rem] text-sm leading-snug sm:mt-2 sm:block">{project.highlight.label}</span>
          </p>
        </div>
        <div className="relative mx-auto min-h-0 w-[68%] max-w-[19rem] flex-1 overflow-hidden rounded-t-[1.75rem] border-[6px] border-b-0 border-foreground/20 sm:mt-9 sm:flex-none">
          <Image src={project.phone.src} alt={project.phone.alt} fill sizes="304px" className="object-cover object-top" />
        </div>
      </Link>
    </li>
  );
}

function WorkCard({ project }: { project: CaseStudy }) {
  return (
    <Link href={`/work/${project.slug}`} className="reveal reveal-card group block">
      <div className="overflow-hidden rounded-xl border border-border bg-card transition-[transform,border-color] duration-500 ease-out group-hover:-translate-y-1.5 group-hover:border-foreground/40">
        <Image
          src={project.cover.src}
          alt={project.cover.alt}
          width={1600}
          height={1000}
          sizes="(max-width: 1024px) 100vw, 430px"
          className="aspect-[16/10] w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      </div>
      <h3 className="mt-5 flex items-center gap-2 font-display text-2xl font-semibold tracking-tight transition-colors group-hover:text-signal">
        {project.title}
        <ArrowUpRight className="h-5 w-5 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
      </h3>
      <p className="mt-2 text-pretty leading-relaxed text-muted-foreground">{project.summary}</p>
    </Link>
  );
}

export default function WorkSection() {
  return (
    <section id="work" aria-labelledby="work-title" className="section">
      <h2 id="work-title" className="section-title">
        Selected work
      </h2>
      <p className="mt-5 max-w-[38rem] text-pretty text-lg leading-relaxed text-muted-foreground">
        I designed and built these three on my own, guided by my college&apos;s placement officer and system
        administrators. Each case study explains the problem and the choices I made.
      </p>

      <ul className="work-stack mt-9 space-y-5 lg:hidden">
        {caseStudies.map((project) => (
          <PhoneCard key={project.slug} project={project} />
        ))}
      </ul>

      <div className="mt-12 hidden gap-x-8 lg:grid lg:grid-cols-3">
        {caseStudies.map((project) => (
          <WorkCard key={project.slug} project={project} />
        ))}
      </div>

      <h3 className="mt-16 font-display text-3xl lg:mt-20 font-semibold tracking-[-0.02em]">More projects</h3>
      <ul className="mt-8 border-t border-border">
        {otherProjects.map((project) => (
          <li
            key={project.title}
            className="reveal grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-b border-border py-4 lg:py-6 lg:grid-cols-[13rem_1fr_15rem_9rem] lg:items-baseline"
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
