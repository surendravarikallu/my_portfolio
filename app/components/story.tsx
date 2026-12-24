"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { measureStory, storyStep } from "@/components/3d/scroll-stage";

interface Step {
  title: string;
  body: string;
  links?: { href: string; label: string }[];
}

/**
 * The text beside the dots. It pins to the screen and swaps in place while the dots change shape,
 * so there is always something to read and the dots never run behind it.
 */
export function Story({ steps }: { steps: Step[] }) {
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const update = () => {
      const story = measureStory();
      if (story) setActive(storyStep(story, window.scrollY));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Tabbing to a link in a hidden step brings that step into place.
  const show = (index: number) => {
    const story = measureStory();
    if (story && index !== active) window.scrollTo({ top: story.top + story.step * (index + 0.1) });
  };

  return (
    // It starts over the end of the hero, so its text arrives as the hero's leaves.
    <section
      data-story
      aria-label="What I bring"
      className="pointer-events-none relative -mt-[35svh] h-[310svh] lg:-mt-[20svh] lg:h-[350svh]"
    >
      <noscript>
        <style>{`[data-story],[data-story-stage]{height:auto!important;margin:0!important}
[data-story-stage],[data-story-text]{position:static!important}
[data-story-text]{opacity:1!important;transform:none!important;padding:3rem 1.25rem}
[data-story-text]>*{transform:none!important}`}</style>
      </noscript>
      <div data-story-stage className="sticky top-0 mx-auto h-[100svh] w-full max-w-[1400px]">
        {steps.map(({ title, body, links = [] }, i) => (
          <div
            key={title}
            data-story-text
            data-state={i === active ? "current" : i < active ? "past" : "next"}
            onFocus={() => show(i)}
            className={`absolute inset-x-5 top-24 max-w-[34rem] transition-opacity ease-out sm:inset-x-8 lg:inset-x-12 lg:top-1/2 lg:-translate-y-1/2 ${
              i === active ? "pointer-events-auto opacity-100 delay-100 duration-500" : "opacity-0 duration-200"
            }`}
          >
            <h2 className="text-balance font-display text-[clamp(2.25rem,4.6vw,4.25rem)] font-semibold leading-none tracking-[-0.03em]">
              {title}
            </h2>
            <p className="mt-4 max-w-[30rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg lg:mt-5">
              {body}
            </p>
            {links.length > 0 && (
              <p className="mt-2 flex flex-wrap gap-x-7 lg:mt-4">
                {links.map((link) => (
                  <Link key={link.href} href={link.href} className="text-link">
                    {link.label}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ))}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
