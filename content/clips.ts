import type { CaseStudy } from "./projects";

export interface Clip {
  /** File name in public/clips, without extension. Each has an .mp4 and a .webp poster. */
  name: string;
  caption: string;
  /** What phones centre on, from 0 (left) to 100 (right), because they show only part of the width. */
  focus: number;
}

export const clipSize = { width: 1440, height: 700 };

/**
 * Public pages only. Never record a signed-in screen: these apps hold real student and placement data,
 * and every file in public/clips can be opened by anyone, even if it is not listed here.
 */
export const clips: Record<CaseStudy["slug"], Clip[]> = {
  "skillnox-ai": [
    { name: "skillnox-ai-agents", caption: "The public site, introducing each part of the platform", focus: 4 },
  ],
  skillnox: [],
  kitaghire: [],
};
