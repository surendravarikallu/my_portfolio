import Image from "next/image";
import { skills } from "@/content/profile";

export default function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title" className="section">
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
          <h2 id="about-title" className="section-title">
            I learn by building things people use
          </h2>
          <div className="reveal mt-7 max-w-[40rem] space-y-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            <p>
              I study computer science at KITS Akshar Institute of Technology and graduate in 2027. In 2025 I started
              building software for my own college. Students and staff now use it for exams, interview practice and
              placements, and over 3,000 candidates have registered on the exam platform alone.
            </p>
            <p>
              I built it on my own, with guidance from the college&apos;s Training and Placement Officer and its system
              administrators. I am now looking for a software, full-stack or backend role.
            </p>
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-border pt-7 sm:mt-12 sm:block sm:pt-0">
            {skills.map((skill) => (
              <div key={skill.group} className="reveal sm:grid sm:grid-cols-[9rem_1fr] sm:gap-1 sm:border-b sm:border-border sm:py-4">
                <dt className="font-medium">{skill.group}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground sm:mt-0 sm:text-base">{skill.items}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
