import type { CaseStudy } from "./projects";

export interface Clip {
  /** File name in public/clips, without extension. Each has an .mp4 and a .webp poster. */
  name: string;
  caption: string;
  /** What phones centre on, from 0 (left) to 100 (right), because they show only part of the width. */
  focus: number;
}

export const clipSize = { width: 1440, height: 700 };

/** Recorded on 23 December 2026. Sign-in screens and student records are left out. */
export const clips: Record<CaseStudy["slug"], Clip[]> = {
  "skillnox-ai": [
    { name: "skillnox-ai-jobs", caption: "Job openings, ranked by how well they fit the student's resume", focus: 37 },
    { name: "skillnox-ai-agents", caption: "The public site, introducing each part of the platform", focus: 4 },
  ],
  // The dashboard recording is not shown: its totals do not match the figures quoted on this site.
  skillnox: [],
  kitaghire: [
    { name: "kitaghire-admin", caption: "The placement office's overview, then drives grouped by company, on 23 December 2026", focus: 0 },
    { name: "kitaghire-home", caption: "What students see first: notices, placement results and resources", focus: 50 },
  ],
};

/** The clip behind each project on the home page. A project without one shows its cover. */
export const homeClips: Partial<Record<CaseStudy["slug"], Clip>> = {
  "skillnox-ai": clips["skillnox-ai"][0],
  kitaghire: clips.kitaghire[0],
};
