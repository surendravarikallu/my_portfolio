import Image from "next/image";
import { Headline } from "@/components/motion";
import { skills, strengths } from "@/content/profile";

export default function AboutSection() {
  return (
    <section id="about" data-world="about" aria-labelledby="about-title" className="section">
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <div className="relative aspect-square max-w-md lg:sticky lg:top-24 lg:aspect-[4/5] reveal-photo overflow-hidden rounded-xl bg-card">
          <Image
            src="/surendra-varikallu.webp"
            alt="Surendra Varikallu in a navy suit, outdoors on campus"
            fill
            quality={90}
            sizes="(max-width: 500px) 92vw, 448px"
            className="object-cover object-top"
          />
        </div>

        <div>
          <Headline id="about-title">I learn by building things people use</Headline>
          <div className="mt-7 max-w-[40rem] space-y-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            <p>
              I study computer science at KITS Akshar Institute of Technology and graduate in 2027. In 2025 I started
              building software for my own college. Students and staff now use it for exams, interview practice and
              placements, and over 3,000 candidates have registered on the exam platform alone.
            </p>
            <p>
              I built it on my own, with guidance from the college&apos;s Training and Placement Officer and its system
              administrators.
            </p>
          </div>

          <ul className="mt-10 border-t border-border sm:mt-12">
            {strengths.map(({ title, body }) => (
              <li key={title} className="grid gap-x-8 gap-y-2 border-b border-border py-5 sm:grid-cols-[1fr_1.35fr] sm:py-6">
                <h3 className="text-balance font-display text-xl font-bold leading-tight tracking-tight">{title}</h3>
                <p className="text-pretty leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-7 lg:mt-20 lg:grid-cols-4">
        {skills.map((skill) => (
          <div key={skill.group}>
            <dt className="font-medium">{skill.group}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-base">{skill.items}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
