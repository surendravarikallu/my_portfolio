import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { caseStudies, otherProjects, type CaseStudy } from "@/content/projects";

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

      <div className="mt-12 grid gap-x-8 gap-y-14 lg:grid-cols-3">
        {caseStudies.map((project) => (
          <WorkCard key={project.slug} project={project} />
        ))}
      </div>

      <h3 className="mt-20 font-display text-3xl font-semibold tracking-[-0.02em]">More projects</h3>
      <ul className="mt-8 border-t border-border">
        {otherProjects.map((project) => (
          <li
            key={project.title}
            className="reveal grid gap-x-10 gap-y-2 border-b border-border py-6 lg:grid-cols-[13rem_1fr_15rem_9rem] lg:items-baseline"
          >
            <h4 className="font-display text-xl font-semibold tracking-tight">{project.title}</h4>
            <p className="max-w-[38rem] text-pretty leading-relaxed text-muted-foreground">{project.description}</p>
            <p className="text-sm text-muted-foreground">{project.stack}</p>
            <p className="flex gap-5 text-sm font-medium lg:justify-end">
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
