import { awards, experience } from "@/content/profile";

export default function ExperienceSection() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="section">
      <h2 id="experience-title" className="section-title">
        Experience
      </h2>
      <ol className="mt-12 border-t border-border">
        {experience.map((job) => (
          <li key={job.role} className="grid gap-x-10 gap-y-3 border-b border-border py-8 lg:grid-cols-[13rem_1fr_1.2fr]">
            <p className="text-sm text-muted-foreground lg:pt-1.5">{job.period}</p>
            <div>
              <h3 className="font-display text-2xl font-semibold leading-tight tracking-tight">{job.role}</h3>
              <p className="mt-1 text-muted-foreground">{job.organization}</p>
            </div>
            <p className="max-w-[38rem] text-pretty leading-relaxed text-muted-foreground">{job.summary}</p>
          </li>
        ))}
      </ol>

      <h3 className="mt-20 font-display text-3xl font-semibold tracking-[-0.02em]">Hackathons</h3>
      <ul className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-2">
        {awards.map((award) => (
          <li key={award.title} className="flex items-start gap-6">
            <span className="font-display text-6xl font-semibold leading-[0.8] tracking-[-0.04em] text-signal">{award.place}</span>
            <div>
              <h4 className="font-medium">
                <a href={award.href} target="_blank" rel="noopener noreferrer" className="inline-link">
                  {award.title}
                </a>
              </h4>
              <p className="mt-2 max-w-[28rem] text-pretty leading-relaxed text-muted-foreground">
                {award.detail} {award.date}.
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
