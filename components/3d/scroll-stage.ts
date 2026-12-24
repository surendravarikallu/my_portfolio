/** Shapes the dots take, in page order. */
export const STAGES = ["portrait", "product", "lanes", "community", "year", "field", "waves"] as const;

/** Steps in the pinned story, and how long the last one holds compared with the others. */
export const STORY_STEPS = 4;
const LAST_HOLD = 0.4;

const ease = (value: number, start: number, end: number) => {
  const t = Math.min(Math.max((value - start) / (end - start || 1), 0), 1);
  return t * t * (3 - 2 * t);
};

export interface Story {
  /** Scroll position where the story pins. */
  top: number;
  /** Scroll distance from one step to the next. */
  step: number;
  /** Scroll position where the story lets go. */
  end: number;
  screen: number;
}

/** Measures the pinned story. The text and the dots both follow it, so they always change together. */
export function measureStory(): Story | null {
  const section = document.querySelector<HTMLElement>("[data-story]");
  const stage = document.querySelector<HTMLElement>("[data-story-stage]");
  if (!section || !stage) return null;
  const top = section.getBoundingClientRect().top + window.scrollY;
  const length = section.offsetHeight - stage.offsetHeight;
  return { top, step: length / (STORY_STEPS - 1 + LAST_HOLD), end: top + length, screen: stage.offsetHeight };
}

/** Which step's text shows at a scroll position, or -1 before the story starts. */
export function storyStep({ top, step, screen }: Story, scroll: number) {
  if (scroll < top - screen * 0.08) return -1;
  return Math.min(Math.max(Math.floor((scroll - top) / step + 0.28), 0), STORY_STEPS - 1);
}

/** Start and end of each change of shape during the story, beginning with the portrait's. */
export function storyChanges({ top, step, end, screen }: Story) {
  const changes = [[screen * 0.12, top]];
  for (let i = 0; i < STORY_STEPS - 1; i++) changes.push([top + step * (i + 0.45), top + step * (i + 1)]);
  changes.push([end - step * 0.1, end + screen * 0.5]);
  return changes;
}

/**
 * Measures the page once and returns a function from scroll position to stage (0 to 6).
 * `tallest` is the screen height with the browser's bars hidden, so the last stage is always reached.
 */
export function measureStages(tallest: number) {
  const story = measureStory();
  const contact = document.getElementById("contact");
  const bottom = document.documentElement.scrollHeight - Math.max(tallest, window.innerHeight);
  const changes = story ? storyChanges(story) : [];
  if (story && contact) {
    const end = Math.min(contact.getBoundingClientRect().top + window.scrollY - story.screen * 0.1, bottom);
    changes.push([end - story.screen * 0.8, end]);
  }
  return (scroll: number) => changes.reduce((stage, [start, end]) => stage + ease(scroll, start, end), 0);
}
