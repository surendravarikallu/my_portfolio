import { STORY_STEPS, storyChanges, storyStep } from "./scroll-stage";

const story = { top: 500, step: 400, end: 500 + 400 * 3.4, screen: 760 };

describe("story", () => {
  it("hides its text until it is nearly pinned", () => {
    expect(storyStep(story, 0)).toBe(-1);
    expect(storyStep(story, 500)).toBe(0);
  });

  it("shows every step in order and keeps the last one", () => {
    const seen = new Set<number>();
    for (let scroll = 500; scroll < 4000; scroll += 10) seen.add(storyStep(story, scroll));
    expect([...seen]).toEqual(Array.from({ length: STORY_STEPS }, (_, i) => i));
  });

  it("changes the text while the dots are on the move", () => {
    const changes = storyChanges(story);
    for (let i = 1; i < STORY_STEPS; i++) {
      const [start, end] = changes[i];
      expect(storyStep(story, start)).toBe(i - 1);
      expect(storyStep(story, end)).toBe(i);
    }
  });

  it("never starts a change before the last one has ended", () => {
    const changes = storyChanges(story);
    changes.slice(1).forEach(([start], i) => expect(start).toBeGreaterThanOrEqual(changes[i][1]));
  });
});
