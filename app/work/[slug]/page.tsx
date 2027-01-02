import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BackLink } from "@/app/components/back-link";
import { RequestPath } from "@/app/components/request-path";
import Footer from "@/app/components/footer";
import Navbar from "@/app/components/navbar";
import { ClipPlayer } from "@/components/clip-player";
import { ProjectArt } from "@/components/project-art";
import { CountUp } from "@/components/motion";
import { ProjectJourney } from "@/components/project-journey";
import { clips } from "@/content/clips";
import { caseStudies, role } from "@/content/projects";
import shots from "@/content/shots.json";

interface Shot {
  src: string;
  width: number;
  height: number;
  caption: string;
}

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = caseStudies.find((item) => item.slug === slug);
  if (!project) return {};
  const title = `${project.title} case study | Surendra Varikallu`;
  return {
    title,
    description: project.summary,
    alternates: { canonical: `/work/${slug}` },
    openGraph: { title, description: project.summary, url: `/work/${slug}`, type: "article", images: [project.cover.src] },
    twitter: { card: "summary_large_image", title, description: project.summary, images: [project.cover.src] },
  };
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const index = caseStudies.findIndex((item) => item.slug === slug);
  if (index < 0) notFound();
  const project = caseStudies[index];
  const next = caseStudies[(index + 1) % caseStudies.length];
  const gallery = (shots as Record<string, Shot[]>)[project.slug] ?? [];

  return (
    <>
      <Navbar />
      <main id="main-content" data-zone={project.slug} data-case={`/work/${project.slug}`} className="case">
        <header data-shot="open" className="case-open">
          <div data-pin className="project-pin">
            <div data-scene-box className="project-scene">
              {/* Only where the hall is not coming. The steps below then leave out the same picture. */}
              <div className="project-flat case-flat">
                <ProjectArt slug={project.slug} />
              </div>
            </div>
            <div data-enter className="project-text">
              <BackLink href={`/#${project.slug}`}>Back to all work</BackLink>
              <p className="mt-6 text-lg font-medium text-signal lg:mt-10">{project.title}</p>
              <h1 className="mt-2 text-balance font-display text-[clamp(2.25rem,9.6vw,3.75rem)] font-black leading-[0.95] tracking-[-0.045em] lg:text-[clamp(2.75rem,4.3vw,4.75rem)]">
                {project.headline}
              </h1>
              <p className="mt-4 max-w-[32rem] text-pretty leading-snug text-foreground/80 sm:text-lg sm:leading-relaxed lg:mt-6">{project.summary}</p>
              <a href={project.url} target="_blank" rel="noopener noreferrer" className="text-link mt-2 lg:mt-4">
                Visit {project.url.replace("https://", "")}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </header>

        <ProjectJourney project={{ slug: project.slug, title: project.title, journey: project.journey }} />

        <div data-shot="rest" className="mx-auto max-w-[1400px] px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-16 lg:px-12">
        <dl className="mt-8 border-t border-border sm:mt-12 sm:grid sm:grid-cols-3 sm:gap-8 sm:border-t-0">
          {project.stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-row-reverse items-center justify-end gap-4 border-b border-border py-3.5 sm:flex-col-reverse sm:items-start sm:gap-0 sm:border-b-0 sm:py-0"
            >
              <dt className="text-pretty leading-snug text-muted-foreground sm:mt-2">{stat.label}</dt>
              <dd className="w-[7.5rem] shrink-0 font-display text-4xl font-black leading-none tracking-[-0.05em] text-signal sm:w-auto sm:text-[clamp(3rem,6vw,6rem)]">
                <CountUp value={stat.value} />
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 sm:mt-24 grid gap-x-16 gap-y-12 lg:grid-cols-[1.6fr_1fr]">
          <section>
            <h2 className="case-title">The problem</h2>
            <p className="case-body mt-5">{project.problem}</p>
          </section>
          <aside className="space-y-7 lg:pt-2">
            <div>
              <h2 className="font-medium">My role</h2>
              <p className="mt-2 text-pretty leading-relaxed text-muted-foreground">
                {role} {project.since}.
              </p>
            </div>
            <div>
              <h2 className="font-medium">Built with</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{project.stack.join(", ")}</p>
            </div>
          </aside>
        </div>

        <section className="mt-16 sm:mt-24">
          <h2 className="case-title">What it does</h2>
          <ul className="mt-6 max-w-[52rem] border-t border-border">
            {project.built.map((item) => (
              <li key={item} className="border-b border-border py-4 text-pretty text-lg leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </section>

        {/* Phones get the app as it looks on a phone. A desktop page would be too small to read. */}
        <div className="relative mt-12 h-[26rem] overflow-hidden rounded-3xl border border-foreground/15 bg-card sm:hidden">
          <div className="absolute inset-x-0 bottom-0 top-8 mx-auto w-[72%] overflow-hidden rounded-t-[1.75rem] border-[6px] border-b-0 border-foreground/20">
            <Image src={project.phone.src} alt={project.phone.alt} fill sizes="(max-width: 639px) 72vw, 1px" className="object-cover object-top" />
          </div>
        </div>
        <div className="reveal-photo mt-14 hidden overflow-hidden rounded-xl border border-border sm:block">
          <Image
            src={project.cover.src}
            alt={project.cover.alt}
            width={1600}
            height={1000}
           
            sizes="(max-width: 639px) 1px, (max-width: 1400px) 100vw, 1300px"
            className="w-full"
          />
        </div>

        {clips[project.slug].length > 0 && (
          <section className="mt-16 sm:mt-24">
            <h2 className="case-title">See it running</h2>
            <div className="mt-6 grid gap-8 sm:mt-8 sm:gap-12">
              {clips[project.slug].map((clip) => (
                <ClipPlayer key={clip.name} clip={clip} />
              ))}
            </div>
          </section>
        )}

        {gallery.length > 0 && (
          <section className="mt-12 sm:mt-16" aria-label="Screenshots">
            <div className="grid gap-10 lg:grid-cols-2">
              {gallery.map((shot, i) => (
                <figure key={shot.src} className={i % 3 === 0 ? "lg:col-span-2" : ""}>
                  <Image
                    src={shot.src}
                    alt={shot.caption || `${project.title} screenshot ${i + 1}`}
                    width={shot.width}
                    height={shot.height}
                    sizes={i % 3 === 0 ? "(max-width: 1400px) 100vw, 1300px" : "(max-width: 1024px) 100vw, 640px"}
                    className="w-full rounded-xl border border-border max-sm:aspect-[4/3] max-sm:object-cover max-sm:object-left"
                  />
                  {shot.caption && <figcaption className="mt-3 text-sm text-muted-foreground">{shot.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className="mt-16 sm:mt-24">
          <h2 className="case-title">How a request travels</h2>
          <RequestPath path={project.path} />
        </section>

        <section className="mt-16 sm:mt-24">
          <h2 className="case-title">Decisions that mattered</h2>
          <div className="mt-4">
            {project.decisions.map((decision) => (
              <div key={decision.title} className="grid gap-x-16 gap-y-3 border-b border-border py-8 lg:grid-cols-[1fr_1.6fr]">
                <h3 className="text-balance font-display text-2xl font-semibold leading-tight tracking-tight">{decision.title}</h3>
                <p className="case-body">{decision.body}</p>
              </div>
            ))}
          </div>
        </section>

        {project.results && (
          <section className="mt-16 sm:mt-24">
            <h2 className="case-title">{project.results.title}</h2>
            <div className="mt-5 overflow-x-auto sm:mt-8" tabIndex={0} role="region" aria-label={project.results.title}>
              <table className="w-full border-collapse text-left text-[0.8125rem] leading-snug sm:text-base">
                <thead>
                  <tr className="border-b border-border text-muted-foreground sm:text-sm">
                    <th scope="col" className="py-3 pr-6 font-medium">
                      <span className="sr-only">Measure</span>
                    </th>
                    {project.results.columns.map((column) => (
                      <th key={column} scope="col" className="whitespace-nowrap py-3 pl-3 text-right font-medium last:text-foreground">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {project.results.rows.map((row) => (
                    <tr key={row.metric} className="border-b border-border">
                      <th scope="row" className="py-4 pr-2 font-normal sm:py-5 sm:pr-6">
                        {row.metric}
                      </th>
                      {row.values.map((value, i) => (
                        <td
                          key={i}
                          className={`whitespace-nowrap py-4 pl-3 sm:py-5 text-right font-mono tabular-nums ${
                            i === row.values.length - 1 ? "font-medium text-signal" : "text-muted-foreground"
                          }`}
                        >
                          {value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-5 max-w-[34rem] text-pretty text-sm leading-relaxed text-muted-foreground">{project.results.note}</p>
          </section>
        )}

        <nav aria-label="Next case study" className="mt-16 border-t border-border pt-10 sm:mt-28">
          <Link href={`/work/${next.slug}`} className="group block">
            <span className="text-muted-foreground">Next: {next.title}</span>
            <span className="mt-3 flex items-center justify-between gap-6 text-balance font-display text-[clamp(2.25rem,5.6vw,5.5rem)] font-black leading-[0.95] tracking-[-0.03em] transition-colors group-hover:text-signal">
              {next.headline}
              <ArrowRight className="h-8 w-8 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
            </span>
          </Link>
        </nav>
        <div className="mt-14">
          <BackLink href={`/#${project.slug}`}>Back to all work</BackLink>
        </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
