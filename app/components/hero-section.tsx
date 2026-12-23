import { ArrowDown, Download } from "lucide-react";
import { HeroVisual } from "@/components/3d/HeroVisual";
import { StoryStep } from "./story-step";

const steps = [
  {
    title: "5,000 students press Start.",
    body: "Campus exams begin at a fixed minute. In June 2026 I tested Skillnox with 5,000 virtual users going through an exam on one server.",
  },
  {
    title: "Eight workers share the crowd.",
    body: "A Node.js cluster splits the traffic. Sessions live in Redis, so any worker can pick up any student.",
  },
  {
    title: "Three places to find an answer.",
    body: "Worker memory first, then Redis, then PostgreSQL. When many students ask for the same thing at once, the database is asked once.",
  },
  {
    title: "146,045 requests. None failed.",
    body: "The average response took 3.97 ms over 20 minutes. Code execution was simulated for this run; the case study has the full conditions.",
    link: { href: "/work/skillnox", label: "Read how it got there" },
  },
];

export default function HeroSection() {
  return (
    <div id="home" className="relative">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <HeroVisual />
      </div>

      <div className="relative -mt-[100svh]">
        <section
          aria-label="Introduction"
          className="mx-auto flex min-h-[100svh] w-full max-w-[1400px] flex-col px-5 pb-8 pt-28 sm:px-8 lg:relative lg:justify-center lg:px-12 lg:pt-24"
        >
          <div className="max-w-[44rem] lg:max-w-[min(44rem,49vw)]">
            <p className="text-base text-muted-foreground sm:text-lg">
              <span className="font-medium text-foreground">Surendra Varikallu</span>, full-stack and AI developer
            </p>

            <h1 className="mt-5 text-balance font-display text-[clamp(2.75rem,6.4vw,6rem)] font-semibold leading-[0.96] tracking-[-0.035em]">
              I build systems that stay up when everyone shows up.
            </h1>

            <p className="mt-6 max-w-[34rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg lg:mt-8">
              Creator of three platforms my college runs on, from exams to placements. Open to engineering roles.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4 lg:mt-10">
              <a href="#work" className="button-primary">
                See the work
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="/resume.pdf" download="Surendra-Varikallu-Resume.pdf" className="text-link">
                <Download className="h-4 w-4" aria-hidden="true" />
                Download resume
              </a>
            </div>
          </div>

          <p className="mt-auto max-w-[17rem] pt-60 text-sm leading-snug text-muted-foreground lg:absolute lg:bottom-10 lg:right-12 lg:pt-0 lg:text-right">
            5,000 dots, one for each virtual user in the Skillnox load test.
          </p>
        </section>

        <section aria-label="How Skillnox handled 5,000 virtual users">
          {steps.map((step) => (
            <StoryStep key={step.title} {...step} />
          ))}
        </section>
      </div>
    </div>
  );
}
