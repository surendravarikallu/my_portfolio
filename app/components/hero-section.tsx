import { ArrowDown, Download } from "lucide-react";

/** On wide screens the name runs along the bottom, over the foot of the portrait. */
export default function HeroSection() {
  return (
    <section
      id="home"
      data-world="portrait"
      aria-label="Introduction"
      className="relative mx-auto flex min-h-[100svh] w-full max-w-[1400px] flex-col px-5 pt-20 sm:px-8 sm:pt-28 lg:px-12 lg:pb-10 lg:pt-28"
    >
      <div data-hero-text className="flex max-w-[44rem] flex-col lg:max-w-none lg:flex-1">
        <h1 className="hero-name lg:order-last lg:mt-auto">
          Surendra <span className="block">Varikallu</span>
        </h1>
        <p className="mt-5 max-w-[34rem] lg:max-w-[min(34rem,42vw)] text-balance font-display text-[clamp(1.375rem,2.3vw,2.125rem)] font-semibold leading-tight tracking-[-0.02em] lg:mt-0">
          Full-stack and backend engineer who builds software people rely on.
        </p>
        <p className="mt-3 max-w-[32rem] lg:max-w-[min(32rem,40vw)] text-pretty leading-relaxed text-muted-foreground sm:text-lg lg:mt-5">
          Final-year computer science student in Guntur, India. Open to full-time roles.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3 lg:mt-8">
          <a href="/resume.pdf?v=2026-12" download="Surendra-Varikallu-Resume.pdf" className="button-primary">
            Download resume
            <Download className="h-4 w-4" aria-hidden="true" />
          </a>
          <a href="#work" className="text-link">
            See my work
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
