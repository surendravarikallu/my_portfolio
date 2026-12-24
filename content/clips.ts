import type { CaseStudy } from "./projects";

export interface Clip {
  /** File name in public/clips, without extension. Each has an .mp4 and a .webp poster. */
  name: string;
  caption: string;
}

export const clipSize = { width: 1440, height: 700 };

/** Public pages only. Never record a signed-in screen: it can show real student details. */
export const clips: Record<CaseStudy["slug"], Clip[]> = {
  "skillnox-ai": [{ name: "skillnox-ai-agents", caption: "The public site, introducing each part of the platform" }],
  skillnox: [],
  kitaghire: [],
};
