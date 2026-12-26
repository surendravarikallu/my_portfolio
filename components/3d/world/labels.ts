import { type PerspectiveCamera, type Vector2, Vector3, type Vector4 } from "three";
import { FLOOR, places } from "./places";

/** What the labels need to know about the scene in this frame. */
interface Moment {
  /** Seconds since the step came into view. */
  clock: number;
  /** Place and height of each ranking block. */
  blocks: Vector2[];
}

interface Label {
  /** The project, counted in stops, and the step of its case study. */
  scene: 1 | 2 | 3;
  step: 1 | 2 | 3 | 4;
  /** The middle of the words, measured from the scene's own middle. For words set to the left, their left edge. */
  at: [number, number, number] | ((now: Moment) => [number, number, number]);
  /** A word between asterisks stands out. */
  text: string | ((now: Moment) => string);
  /** Height of the letters and width of the lines, in world units. */
  size: number;
  wide?: number;
  left?: boolean;
  /** Seconds at which it appears and goes, and how often that repeats. */
  from?: number;
  until?: number;
  every?: number;
  /** Set on a dark plate, for words with dots flying behind them. */
  plate?: boolean;
  /** Fades it while the scene has no room for it. */
  seen?: (now: Moment) => number;
  /** Written out word by word, at this many words a second. */
  typed?: number;
}

const QUESTION = "How did you make the leaderboard faster?";
const REQUESTS = 146045;
const CRITERIA = ["Understanding", "Depth", "Examples", "Structure", "Clarity"];

/**
 * The words in the case study scenes. They are part of the page, so they stay sharp at every size. The times match
 * `tales` in shaders.ts. The interview and its scorecard are made up, and nothing here comes from a real student.
 */
const labels: Label[] = [
  { scene: 1, step: 1, at: [0, -2.05, 0.9], text: `“${QUESTION}”`, size: 0.31, wide: 5.6, from: 0.4, typed: 4 },
  { scene: 1, step: 2, at: [-2.05, -0.36, 0.9], text: "Live transcript", size: 0.17, left: true, from: 0.2 },
  {
    scene: 1,
    step: 2,
    at: [-2.05, -1.2, 0.9],
    text: "It was slow when everyone opened it at once. I added a *cache,* so most requests skip the database.",
    size: 0.225,
    wide: 4.2,
    left: true,
    from: 0.6,
    typed: 5,
  },
  { scene: 1, step: 3, at: [0.35, 0.5, 0.9], text: QUESTION, size: 0.22, wide: 3.6, from: 0.3 },
  { scene: 1, step: 3, at: [-0.35, -0.62, 0.9], text: "I added a *cache,* so most requests skip the database.", size: 0.22, wide: 3.6, from: 1.6 },
  { scene: 1, step: 3, at: [0.35, -1.74, 0.9], text: "What happens when the *cache* is out of date?", size: 0.22, wide: 3.6, from: 3.4 },
  ...CRITERIA.map((text, i): Label => ({ scene: 1, step: 4, at: [-2, 0.85 - i * 0.6, 0.9], text, size: 0.19, left: true, from: i * 0.15 })),
  { scene: 1, step: 4, at: [0, -2.2, 0.9], text: "An example scorecard", size: 0.16, wide: 4, from: 0.8 },

  { scene: 2, step: 1, at: [0, 2.5, -0.4], text: "The exam starts", size: 0.36, from: 2.64, until: 5.6, every: 6 },
  ...[0, 1, 2, 3, 4].map(
    (i): Label => ({
      scene: 2,
      step: 2,
      at: ({ blocks }) => [blocks[i].x, blocks[i].y + 0.42, -2.2],
      text: ({ blocks }) => `${blocks.filter((block) => block.x < blocks[i].x - 0.01).length + 1}. ${"ABCDE"[i]}`,
      size: 0.34,
      plate: true,
      // Two blocks that are changing places would write over each other.
      seen: ({ blocks }) => Math.min(...blocks.map((block, k) => (k === i ? 9 : Math.abs(block.x - blocks[i].x)))) * 2.5 - 2.4,
    })
  ),
  { scene: 2, step: 3, at: [0, 4.7, -2.6], text: "A score changes", size: 0.34, from: 0, until: 1.5, every: 3.6 },
  { scene: 2, step: 3, at: [0, 4.7, -2.6], text: "Every screen has it", size: 0.34, from: 1.8, until: 3.4, every: 3.6 },
  {
    scene: 2,
    step: 4,
    at: [0, 6.3, -2.6],
    text: ({ clock }) => `*${Math.round(REQUESTS * Math.min(clock / 7.2, 1)).toLocaleString("en-US")}* answered, *0* failed`,
    size: 0.38,
    wide: 9,
  },

  { scene: 3, step: 1, at: [-2.3, 3.25, 0.3], text: "Grades", size: 0.27 },
  { scene: 3, step: 1, at: [2.3, 3.25, 0.3], text: "Backlogs", size: 0.27 },
  { scene: 3, step: 1, at: [0, 0.12, 1.4], text: "Record ready", size: 0.3, from: 5 },
  { scene: 3, step: 2, at: [0, -0.3, 4], text: "Checking the rules", size: 0.32, from: 0.4, until: 6, every: 10 },
  { scene: 3, step: 2, at: [0, -0.3, 4], text: "*Gold:* *qualified*", size: 0.32, from: 6.3, until: 9.4, every: 10 },
  { scene: 3, step: 3, at: [0, 0, 1.3], text: "Students who qualify", size: 0.32 },
  { scene: 3, step: 3, at: [0, 4.2, -2.5], text: "Companies", size: 0.32 },
  { scene: 3, step: 4, at: [0, 0.15, 1.6], text: "The college", size: 0.36 },
  { scene: 3, step: 4, at: [0, 5.4, 0], text: "*Alumni* *network*", size: 0.36 },
];

const origins = {
  1: new Vector3(...places["skillnox-ai"].target),
  2: new Vector3(places.skillnox.target[0], FLOOR, places.skillnox.target[2]),
  3: new Vector3(places.kitaghire.target[0], FLOOR, places.kitaghire.target[2]),
};

/** Splits a text into words, each its own element, so they can be written out one by one. */
function write(element: HTMLElement, text: string) {
  element.replaceChildren(
    ...text.split(" ").flatMap((word) => {
      const span = document.createElement(word.startsWith("*") ? "mark" : "span");
      span.textContent = word.replaceAll("*", "");
      return [span, " "];
    })
  );
}

export function createLabels(holder: HTMLElement) {
  const items = labels.map((label) => {
    const element = document.createElement("p");
    element.className = "hall-label";
    element.hidden = true;
    if (label.left) element.dataset.left = "";
    if (label.plate) element.dataset.plate = "";
    holder.append(element);
    return { label, element, text: "", size: 0, half: 0 };
  });
  const spot = new Vector3();

  return {
    /** Puts the words of the step being read where they belong. It runs in the same frame as the picture. */
    draw(camera: PerspectiveCamera, form: number, tale: Vector4, clocks: Vector4, blocks: Vector2[], lens: number, width: number, height: number) {
      for (const item of items) {
        const { label, element } = item;
        const share = Math.abs(form - label.scene) < 0.05 ? Math.min(Math.max(tale.getComponent(label.step - 1) * 2 - 1, 0), 1) : 0;
        const clock = clocks.getComponent(label.step - 1);
        const time = label.every ? clock % label.every : clock;
        const from = label.from ?? 0;
        const fade = Math.min((time - from) * 3, ((label.until ?? Infinity) - time) * 3, 1);
        const now = { clock, blocks };
        const opacity = share * Math.max(fade, 0) * Math.min(Math.max(label.seen?.(now) ?? 1, 0), 1);
        element.hidden = opacity <= 0;
        if (element.hidden) continue;

        const text = typeof label.text === "string" ? label.text : label.text(now);
        if (text !== item.text) {
          write(element, text);
          item.text = text;
          item.half = 0;
        }
        spot.set(...(typeof label.at === "function" ? label.at(now) : label.at)).add(origins[label.scene]);
        const unit = lens / Math.max(spot.distanceTo(camera.position), 1);
        spot.project(camera);
        // Never smaller than can be read on a phone.
        const size = Math.round(Math.min(Math.max(label.size * unit, 13), 34) * 2) / 2;
        if (size !== item.size) {
          element.style.fontSize = `${size}px`;
          item.size = size;
          item.half = 0;
        }
        if (label.wide) element.style.width = `${Math.round(label.wide * unit)}px`;
        element.style.opacity = opacity.toFixed(2);
        let x = ((spot.x + 1) / 2) * width;
        // Clear of the bar at the top, which is 65 px high.
        const y = Math.max(((1 - spot.y) / 2) * height, 84);
        if (!label.wide && !label.left) {
          // Short words stay inside narrow screens. The width is only measured when the words or their size change.
          item.half ||= element.offsetWidth / 2 + 8;
          x = Math.min(Math.max(x, item.half), width - item.half);
        }
        element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${label.left ? "0" : "-50%"}, -50%)`;
        if (label.typed) {
          const written = (time - from) * label.typed;
          [...element.children].forEach((word, i) => ((word as HTMLElement).style.opacity = written > i ? "1" : "0"));
        }
      }
    },
    dispose: () => items.forEach(({ element }) => element.remove()),
  };
}
