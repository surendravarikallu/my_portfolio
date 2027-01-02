import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { BackLink } from "../components/back-link";
import Footer from "../components/footer";
import Navbar from "../components/navbar";
import { mainCredentials } from "@/content/credentials";
import { awards, contact, education, experience, skills } from "@/content/profile";
import { caseStudies } from "@/content/projects";

const title = "Resume | Surendra Varikallu";
const description = "View or download the resume of Surendra Varikallu, full-stack and backend software engineer.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/resume" },
  openGraph: { title, description, url: "/resume", type: "profile", images: ["/preview.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/preview.png"] },
};

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="border-b border-border pb-3 font-display text-2xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-5 space-y-6">{children}</div>
    </section>
  );
}

function Entry({ title, meta, children }: { title: string; meta: string; children?: ReactNode }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      <p className="mt-0.5 text-sm text-muted-foreground">{meta}</p>
      {children && <p className="mt-2 text-pretty leading-relaxed text-muted-foreground">{children}</p>}
    </div>
  );
}

/** A PDF page is unreadable on a phone, so small screens get the same facts as text. */
function PhoneResume() {
  return (
    <div className="md:hidden">
      <p className="mt-6 text-pretty text-lg leading-relaxed">
        Full-stack and backend engineer, graduating in 2027. {contact.location}.
      </p>
      <Part title="Experience">
        {experience.map((job) => (
          <Entry key={job.role} title={job.role} meta={`${job.organization}. ${job.period}`}>
            {job.summary}
          </Entry>
        ))}
      </Part>
      <Part title="Projects">
        {caseStudies.map((project) => (
          <Entry key={project.slug} title={project.title} meta={project.stack.join(", ")}>
            {project.summary}{" "}
            <Link href={`/work/${project.slug}`} className="inline-link -mb-2 flex min-h-11 w-fit items-center text-foreground">
              Read the {project.title} case study
            </Link>
          </Entry>
        ))}
      </Part>
      <Part title="Education">
        <Entry title={education.degree} meta={`${education.school}. ${education.period}`}>
          {education.summary}
        </Entry>
      </Part>
      <Part title="Hackathons">
        {awards.map((award) => (
          <Entry key={award.title} title={`${award.place} place, ${award.title}`} meta={award.date}>
            {award.detail}
          </Entry>
        ))}
      </Part>
      <Part title="Certifications">
        {mainCredentials.map((item) => (
          <Entry key={item.title} title={item.title} meta={`${item.issuer}, ${item.year}`} />
        ))}
      </Part>
      <Part title="Skills">
        {skills.map((skill) => (
          <Entry key={skill.group} title={skill.group} meta={skill.items} />
        ))}
      </Part>
    </div>
  );
}

export default function ResumePage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="mx-auto max-w-4xl px-5 pb-20 pt-24 sm:px-8 lg:pt-28">
        <BackLink href="/">Back to home</BackLink>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-6">
          <h1 className="section-title">Resume</h1>
          <div className="flex flex-wrap items-center gap-4">
            <a href="/resume.pdf?v=2026-12-26" target="_blank" rel="noopener noreferrer" className="text-link">
              Open PDF
            </a>
            <a href="/resume.pdf?v=2026-12-26" download="Surendra-Varikallu-Resume.pdf" className="button-primary">
              Download PDF
              <Download className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
        <iframe
          src="/resume.pdf?v=2026-12-26#toolbar=0&navpanes=0"
          title="Resume of Surendra Varikallu"
          className="mt-10 hidden aspect-[210/297] w-full rounded-xl border border-border bg-white md:block"
        />
        <PhoneResume />
      </main>
      <Footer />
    </>
  );
}
