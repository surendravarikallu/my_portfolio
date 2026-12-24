"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";

interface Job {
  role: string;
  organization: string;
  period: string;
  summary: string;
}

/** One row of the timeline. On phones the summary opens with a tap; on wide screens it always shows. */
export function ExperienceItem({ job, startOpen }: { job: Job; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();

  return (
    <li className="relative grid gap-x-10 py-5 lg:grid-cols-[13rem_1fr_1.2fr] lg:py-9">
      <span aria-hidden="true" className="draw-line absolute inset-x-0 top-0 h-px bg-foreground/35" />
      <p className="reveal text-sm text-muted-foreground lg:pt-1.5">{job.period}</p>
      <div className="reveal relative mt-1 pr-14 lg:mt-0 lg:pr-0">
        <h3 className="font-display text-2xl font-semibold leading-tight tracking-tight">{job.role}</h3>
        <p className="mt-1 text-muted-foreground">{job.organization}</p>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={id}
          aria-label={`About ${job.role}`}
          className="absolute inset-0 flex items-center justify-end lg:hidden"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full border border-foreground/20">
            <Plus className={`h-5 w-5 transition-transform duration-300 ${open ? "rotate-45" : ""}`} aria-hidden="true" />
          </span>
        </button>
      </div>
      <div
        id={id}
        data-summary
        className={`grid transition-[grid-template-rows,visibility] duration-300 ease-out lg:visible lg:grid-rows-[1fr] ${
          open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
        }`}
      >
        <p className="max-w-[38rem] overflow-hidden text-pretty leading-relaxed text-muted-foreground">
          <span className="block pt-3 lg:pt-0">{job.summary}</span>
        </p>
      </div>
      <noscript>
        <style>{`[data-summary]{visibility:visible!important;grid-template-rows:1fr!important}`}</style>
      </noscript>
    </li>
  );
}
