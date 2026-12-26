import { PORTRAIT } from "@/lib/portrait";
import { ArrowDown, Download } from "lucide-react";
import ProfileLinks from "./profile-links";

/**
 * On wide screens the name runs along the bottom, over the foot of the portrait. On phones the portrait hangs at the
 * top and all the text sits below it, so nothing important is behind the browser's own bars.
 */
export default function HeroSection() {
  return (
    <section
      id="home"
      data-world="portrait"
      aria-label="Introduction"
      className="hero relative mx-auto flex min-h-[100svh] w-full max-w-[1400px] flex-col px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-20 sm:px-8 lg:px-12 lg:pb-10 lg:pt-28"
    >
      <div data-hero-text className="relative mt-auto flex max-w-[44rem] flex-col lg:mt-0 lg:max-w-none lg:flex-1">
        <h1 className="hero-name lg:order-last lg:mt-auto">
          Surendra <span className="block">Varikallu</span>
        </h1>
        <p className="mt-4 max-w-[34rem] text-balance font-display text-[clamp(1.25rem,2.3vw,2.125rem)] font-semibold leading-tight tracking-[-0.02em] lg:mt-0 lg:max-w-[min(34rem,42vw)]">
          Full-stack and backend engineer who builds software people rely on.
        </p>
        <p className="mt-2 max-w-[32rem] text-pretty leading-snug text-muted-foreground sm:text-lg sm:leading-relaxed lg:mt-5 lg:max-w-[min(32rem,40vw)]">
          Final-year computer science student in Guntur, India. Open to full-time roles.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 lg:mt-8 lg:gap-x-7">
          <a href="/resume.pdf?v=2026-12-26" download="Surendra-Varikallu-Resume.pdf" className="button-primary max-sm:px-5">
            Download resume
            <Download className="h-4 w-4" aria-hidden="true" />
          </a>
          <a href="#work" className="text-link">
            See my work
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
          {/* Beside the buttons on short, wide screens, so the name keeps its room. */}
          <ProfileLinks className="basis-full lg:mt-1 [@media(min-width:1200px)_and_(max-height:780px)]:mt-0 [@media(min-width:1200px)_and_(max-height:780px)]:basis-auto" />
        </div>
      </div>
      <link rel="preload" href={PORTRAIT} as="fetch" crossOrigin="anonymous" />
    </section>
  );
}
