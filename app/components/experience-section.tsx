import { ExperienceItem } from "./experience-item";
import { Headline } from "@/components/motion";
import { awards, education, experience } from "@/content/profile";

export default function ExperienceSection() {
  return (
    <section id="experience" data-veil data-world="experience" aria-labelledby="experience-title" className="section">
      <Headline id="experience-title">Experience and education</Headline>
      <ol className="mt-9 lg:mt-12">
        {[...experience, { ...education, role: education.degree, organization: education.school }].map((job, i) => (
          <ExperienceItem key={job.role} job={job} startOpen={i === 0} />
        ))}
      </ol>

      <h3 className="mt-16 font-display text-3xl font-semibold tracking-[-0.02em] lg:mt-20">Hackathons</h3>
      <ul className="mt-8 grid gap-5 lg:grid-cols-2">
        {awards.map((award) => (
          <li key={award.title} className="rise flex flex-col items-start gap-5 rounded-3xl sm:flex-row sm:gap-6 border border-foreground/15 bg-background/60 p-6 lg:p-9">
            <span className="font-display text-7xl font-black leading-[0.8] lg:text-8xl tracking-[-0.04em] text-signal">{award.place}</span>
            <div>
              <h4 className="font-medium">
                <a href={award.href} target="_blank" rel="noopener noreferrer" className="inline-link max-lg:-my-2.5 max-lg:inline-block max-lg:py-2.5">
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
