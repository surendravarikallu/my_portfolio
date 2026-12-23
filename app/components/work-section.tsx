import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { caseStudies, otherProjects, type CaseStudy } from "@/content/projects";

function WorkCard({ project, large = false }: { project: CaseStudy; large?: boolean }) {
  const stat = project.stats[0];
  return (
    <Link href={`/work/${project.slug}`} className="group block">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Image
          src={project.cover.src}
          alt={project.cover.alt}
          width={1600}
          height={1000}
          sizes={large ? "(max-width: 1400px) 100vw, 1300px" : "(max-width: 1024px) 100vw, 640px"}
          className={`w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.02] ${
            large ? "aspect-[16/10] lg:aspect-[16/8]" : "aspect-[16/10]"
          }`}
        />
      </div>
      <div className={`mt-6 grid gap-x-12 gap-y-4 ${large ? "lg:grid-cols-[1.4fr_1fr]" : ""}`}>
        <div>
          <h3 className="flex items-center gap-2 text-base font-medium text-muted-foreground transition-colors group-hover:text-signal">
            {project.title}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </h3>
          <p
            className={`mt-2 text-balance font-display font-semibold leading-[1.05] tracking-[-0.025em] ${
              large ? "text-[clamp(1.9rem,3.6vw,3.25rem)]" : "text-[clamp(1.75rem,2.5vw,2.25rem)]"
            }`}
          >
            {project.headline}
          </p>
        </div>
        <div className={large ? "lg:pt-8" : ""}>
          <p className="max-w-[34rem] text-pretty leading-relaxed text-muted-foreground">{project.summary}</p>
          <p className="mt-4 text-sm">
            <span className="font-mono font-medium">{stat.value}</span>{" "}
            <span className="text-muted-foreground">{stat.label}</span>
          </p>
        </div>
      </div>
    </Link>
  );
}

export default function WorkSection() {
  const [first, ...rest] = caseStudies;

  return (
    <section id="work" aria-labelledby="work-title" className="section">
      <h2 id="work-title" className="section-title">
        Three platforms, one campus
      </h2>
      <p className="mt-5 max-w-[38rem] text-pretty text-lg leading-relaxed text-muted-foreground">
        I designed and built all three on my own, guided by the college&apos;s placement officer and system
        administrators. They are live today.
      </p>

      <div className="mt-14 lg:mt-20">
        <WorkCard project={first} large />
      </div>
      <div className="mt-16 grid gap-x-10 gap-y-16 lg:mt-24 lg:grid-cols-2">
        {rest.map((project) => (
          <WorkCard key={project.slug} project={project} />
        ))}
      </div>

      <h3 className="mt-28 font-display text-3xl font-semibold tracking-[-0.02em]">More projects</h3>
      <ul className="mt-8 border-t border-border">
        {otherProjects.map((project) => (
          <li
            key={project.title}
            className="grid gap-x-10 gap-y-2 border-b border-border py-6 lg:grid-cols-[13rem_1fr_15rem_9rem] lg:items-baseline"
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
