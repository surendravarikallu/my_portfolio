import { Download } from "lucide-react";
import { HeroVisual } from "@/components/3d/HeroVisual";
import { StoryStep } from "./story-step";

const steps = [
  {
    title: "I build the whole product.",
    body: "The screens people use, the server behind them and the database underneath. I design it, build it, launch it and keep it running.",
  },
  {
    title: "I make sure it holds up.",
    body: "I test my work before people depend on it. One platform I built answered every request in a load test with 5,000 virtual users.",
    links: [{ href: "/work/skillnox", label: "See how I tested it" }],
  },
  {
    title: "I bring people along.",
    body: "As a Google Student Ambassador I ran more than seven workshops, mentored over 300 students and grew a campus developer community from zero to over 150 members.",
  },
  {
    title: "I graduate in 2027.",
    body: "I am looking for a full-time software, full-stack or backend role, and I can relocate anywhere in India.",
    links: [
      { href: "/#contact", label: "Contact me" },
      { href: "/resume", label: "View resume" },
    ],
  },
];

export default function HeroSection() {
  return (
    <div id="home" className="relative">
      <HeroVisual />

      <div className="relative">
        <section
          aria-label="Introduction"
          className="mx-auto flex min-h-[100svh] w-full max-w-[1400px] flex-col px-5 pt-24 sm:px-8 sm:pt-28 lg:justify-center lg:px-12 lg:pt-16"
        >
          <div data-hero-text className="max-w-[44rem] lg:max-w-[min(46rem,52vw)]">
            <h1 className="font-display text-[clamp(3.25rem,8vw,7.5rem)] font-semibold leading-[0.9] tracking-[-0.045em]">
              Surendra <span className="block">Varikallu</span>
            </h1>
            <p className="mt-5 text-balance font-display text-[clamp(1.375rem,2.3vw,2rem)] font-medium leading-tight tracking-[-0.02em] lg:mt-8">
              Full-stack and backend engineer who builds software people rely on.
            </p>
            <p className="mt-3 max-w-[32rem] text-pretty leading-relaxed text-muted-foreground sm:text-lg lg:mt-5">
              Final-year computer science student in Guntur, India. Open to full-time roles.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3 lg:mt-10">
              <a href="/resume.pdf?v=2026-12" download="Surendra-Varikallu-Resume.pdf" className="button-primary">
                Download resume
                <Download className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="#contact" className="text-link">
                Contact me
              </a>
            </div>
          </div>
        </section>

        <section aria-label="What I bring">
          {steps.map((step) => (
            <StoryStep key={step.title} {...step} />
          ))}
        </section>
      </div>
    </div>
  );
}
