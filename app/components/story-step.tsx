"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface StoryStepProps {
  title: string;
  body: string;
  link?: { href: string; label: string };
}

export function StoryStep({ title, body, link }: StoryStepProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Text shows while its step crosses the middle of the screen, so it never
  // competes with the dots mid-move. Without JavaScript it is always visible.
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "-45% 0px -45% 0px",
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="mx-auto flex min-h-[100svh] w-full max-w-[1400px] items-start px-5 pt-28 sm:px-8 lg:items-center lg:px-12 lg:pt-0"
    >
      <div
        className={`max-w-[34rem] transition-opacity duration-500 ease-out focus-within:opacity-100 motion-reduce:opacity-100 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        <h2 className="text-balance font-display text-[clamp(2.25rem,4.6vw,4.25rem)] font-semibold leading-none tracking-[-0.03em]">
          {title}
        </h2>
        <p className="mt-5 max-w-[30rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">{body}</p>
        {link && (
          <Link href={link.href} className="text-link mt-4">
            {link.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
