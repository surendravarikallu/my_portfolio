"use client";

import { type CSSProperties, useRef } from "react";
import { useArrival } from "@/components/motion";

/** The stops a request makes. When it scrolls into view, a request runs through them once. */
export function RequestPath({ path }: { path: { name: string; detail: string }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  useArrival(
    ref,
    () => (ref.current!.dataset.path = "waiting"),
    () => (ref.current!.dataset.path = "run"),
    0.5
  );

  return (
    <ol ref={ref} className="request-path mt-8 grid lg:grid-cols-4">
      {path.map((stop, i) => (
        <li key={stop.name} style={{ "--i": i } as CSSProperties} className="relative pb-8 pl-7 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-8 lg:pt-8">
          {i < path.length - 1 && (
            <span aria-hidden="true" className="absolute bottom-0 left-[5px] top-3 w-px bg-border lg:bottom-auto lg:left-0 lg:right-0 lg:top-[5px] lg:h-px lg:w-auto">
              <span data-trail className="absolute inset-0 origin-top bg-signal lg:origin-left" />
            </span>
          )}
          <span aria-hidden="true" data-stop className="absolute left-0 top-2 h-[11px] w-[11px] rounded-full bg-signal lg:top-0" />
          <h3 className="font-display text-xl font-semibold tracking-tight">{stop.name}</h3>
          <p className="mt-1.5 max-w-[17rem] text-pretty leading-relaxed text-muted-foreground">{stop.detail}</p>
        </li>
      ))}
    </ol>
  );
}
