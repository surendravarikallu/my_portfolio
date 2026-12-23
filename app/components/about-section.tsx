import Image from "next/image";
import { skills } from "@/content/profile";

export default function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title" className="section">
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <div className="relative aspect-[4/5] max-w-md overflow-hidden rounded-xl bg-card">
          <Image
            src="/image.webp"
            alt="Surendra Varikallu in a navy suit, outdoors on campus"
            fill
            sizes="(max-width: 1024px) 90vw, 440px"
            className="scale-[1.28] object-cover object-center"
          />
        </div>

        <div>
          <h2 id="about-title" className="section-title">
            Final-year student, production mindset
          </h2>
          <div className="mt-7 max-w-[40rem] space-y-5 text-pretty text-lg leading-relaxed text-muted-foreground">
            <p>
              I study computer science at KITS Akshar Institute of Technology, graduating in 2027. In 2025 I
              started building software for the college itself, and it turned into three systems that students and staff
              rely on.
            </p>
            <p>
              Running them taught me the parts tutorials skip: finding why a page stalls at 5,000 users, keeping student
              records safe, and shipping a fix during a placement season. I am looking for software, full-stack or
              backend roles, and I can relocate anywhere in India.
            </p>
          </div>

          <dl className="mt-12 border-t border-border">
            {skills.map((skill) => (
              <div key={skill.group} className="grid gap-1 border-b border-border py-4 sm:grid-cols-[9rem_1fr]">
                <dt className="font-medium">{skill.group}</dt>
                <dd className="text-muted-foreground">{skill.items}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
