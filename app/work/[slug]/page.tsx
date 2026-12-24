import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BackLink } from "../../components/back-link";
import Footer from "@/app/components/footer";
import Navbar from "@/app/components/navbar";
import { ClipPlayer } from "@/components/clip-player";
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
    openGraph: { title, description: project.summary, url: `/work/${slug}`, type: "article", images: ["/preview.png"] },
    twitter: { card: "summary_large_image", title, description: project.summary, images: ["/preview.png"] },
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
      <main id="main-content" className="mx-auto max-w-[1400px] px-5 pb-24 pt-24 sm:px-8 lg:px-12 lg:pt-28">
        <BackLink href="/#work">Back to all work</BackLink>
        <header className="mt-10 grid gap-x-16 gap-y-8 lg:grid-cols-[1.6fr_1fr] lg:items-end">
          <div>
            <p className="text-lg font-medium text-signal">{project.title}</p>
            <h1 className="mt-4 text-balance font-display text-[clamp(2.5rem,5.6vw,5.25rem)] font-semibold leading-[0.98] tracking-[-0.035em]">
              {project.headline}
            </h1>
          </div>
          <div>
            <p className="text-pretty text-lg leading-relaxed text-muted-foreground">{project.summary}</p>
            <a href={project.url} target="_blank" rel="noopener noreferrer" className="text-link mt-3">
              Visit {project.url.replace("https://", "")}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </header>

        <Image
          src={project.cover.src}
          alt={project.cover.alt}
          width={1600}
          height={1000}
          priority
          sizes="(max-width: 1400px) 100vw, 1300px"
          className="mt-14 w-full rounded-xl border border-border"
        />

        <dl className="mt-12 grid gap-8 sm:grid-cols-3">
          {project.stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse justify-end">
              <dt className="mt-2 text-muted-foreground">{stat.label}</dt>
              <dd className="font-display text-[clamp(2.75rem,5vw,4.5rem)] font-semibold leading-none tracking-[-0.04em]">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-24 grid gap-x-16 gap-y-12 lg:grid-cols-[1.6fr_1fr]">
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

        <section className="mt-24">
          <h2 className="case-title">What it does</h2>
          <ul className="mt-6 max-w-[52rem] border-t border-border">
            {project.built.map((item) => (
              <li key={item} className="border-b border-border py-4 text-pretty text-lg leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </section>

        {clips[project.slug].length > 0 && (
          <section className="mt-24">
            <h2 className="case-title">See it running</h2>
            <div className="mt-8 grid gap-12">
              {clips[project.slug].map((clip) => (
                <ClipPlayer key={clip.name} clip={clip} />
              ))}
            </div>
          </section>
        )}

        {gallery.length > 0 && (
          <section className="mt-12" aria-label="Screenshots">
            <div className="grid gap-10 lg:grid-cols-2">
              {gallery.map((shot, i) => (
                <figure key={shot.src} className={i % 3 === 0 ? "lg:col-span-2" : ""}>
                  <Image
                    src={shot.src}
                    alt={shot.caption || `${project.title} screenshot ${i + 1}`}
                    width={shot.width}
                    height={shot.height}
                    sizes={i % 3 === 0 ? "(max-width: 1400px) 100vw, 1300px" : "(max-width: 1024px) 100vw, 640px"}
                    className="w-full rounded-xl border border-border"
                  />
                  {shot.caption && <figcaption className="mt-3 text-sm text-muted-foreground">{shot.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className="mt-24">
          <h2 className="case-title">How a request travels</h2>
          <ol className="mt-8 grid gap-x-6 lg:grid-cols-4">
            {project.path.map((stop, i) => (
              <li key={stop.name} className="relative border-l border-border pb-8 pl-6 lg:border-l-0 lg:border-t lg:pb-0 lg:pl-0 lg:pt-6">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[5px] top-2 h-2.5 w-2.5 rounded-full lg:-top-[5px] lg:left-0 ${i === project.path.length - 1 ? "bg-signal" : "bg-foreground"}`}
                />
                <h3 className="font-display text-xl font-semibold tracking-tight">{stop.name}</h3>
                <p className="mt-1.5 max-w-[17rem] text-pretty leading-relaxed text-muted-foreground">{stop.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-24">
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
          <section className="mt-24">
            <h2 className="case-title">{project.results.title}</h2>
            <div className="mt-8 overflow-x-auto" tabIndex={0} role="region" aria-label={project.results.title}>
              <table className="w-full border-collapse text-left text-sm sm:text-base">
                <thead>
                  <tr className="border-b border-border text-sm text-muted-foreground">
                    <th scope="col" className="py-3 pr-6 font-medium">
                      <span className="sr-only">Measure</span>
                    </th>
                    {project.results.columns.map((column) => (
                      <th key={column} scope="col" className="py-3 pl-3 text-right font-medium">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {project.results.rows.map((row) => (
                    <tr key={row.metric} className="border-b border-border">
                      <th scope="row" className="py-5 pr-3 font-normal sm:pr-6">
                        {row.metric}
                      </th>
                      {row.values.map((value, i) => (
                        <td
                          key={i}
                          className={`whitespace-nowrap py-5 pl-3 text-right font-mono tabular-nums ${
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
            <p className="mt-5 max-w-[52rem] text-pretty text-sm leading-relaxed text-muted-foreground">{project.results.note}</p>
          </section>
        )}

        <nav aria-label="Next case study" className="mt-28 border-t border-border pt-10">
          <Link href={`/work/${next.slug}`} className="group block">
            <span className="text-muted-foreground">Next: {next.title}</span>
            <span className="mt-3 flex items-center justify-between gap-6 text-balance font-display text-[clamp(1.9rem,4vw,3.5rem)] font-semibold leading-tight tracking-[-0.03em] transition-colors group-hover:text-signal">
              {next.headline}
              <ArrowRight className="h-8 w-8 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
            </span>
          </Link>
        </nav>
        <div className="mt-14">
          <BackLink href="/#work">Back to all work</BackLink>
        </div>
      </main>
      <Footer />
    </>
  );
}
