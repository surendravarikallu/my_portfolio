import type { CaseStudy } from "./projects";

export interface Clip {
  /** File name in public/clips, without extension. Each has an .mp4 and a .webp poster. */
  name: string;
  caption: string;
}

export const clipSize = { width: 1440, height: 700 };

/** Recorded on 23 December 2026. Sign-in screens and student records are left out. */
export const clips: Record<CaseStudy["slug"], Clip[]> = {
  "skillnox-ai": [
    { name: "skillnox-ai-jobs", caption: "Job openings, ranked by how well they fit the student's resume" },
    { name: "skillnox-ai-agents", caption: "The public site, introducing each part of the platform" },
  ],
  skillnox: [{ name: "skillnox-admin", caption: "The staff dashboard: past contests, imports, reports and invitations" }],
  kitaghire: [
    { name: "kitaghire-admin", caption: "The placement office's overview, then drives grouped by company, on 23 December 2026" },
    { name: "kitaghire-home", caption: "What students see first: notices, placement results and resources" },
  ],
};

/**
 * The clip behind each project on the home page. A project without one shows its cover:
 * the totals in the Skillnox dashboard clip do not match the figures quoted on this site.
 */
export const homeClips: Partial<Record<CaseStudy["slug"], Clip>> = {
  "skillnox-ai": clips["skillnox-ai"][0],
  kitaghire: clips.kitaghire[0],
};
