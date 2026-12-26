import { STOPS, type Stop } from "@/lib/world-path";
import { portraitPlace } from "../portrait-place";

/** Height of the hall's floor. The portrait's middle is at 0. */
export const FLOOR = -2.75;

interface View {
  /** What the camera looks at. */
  target: [number, number, number];
  /** Where the camera stands: turned around the target, and raised above it, in radians. */
  turn: number;
  rise: number;
  /** Size of the scene in world units. It is fitted to the space the page leaves for it. */
  size: [number, number];
  /** How far the world is dimmed behind the text. */
  dim: number;
  /** How far the camera walks down the hall while the section is read. */
  walk?: number;
  /** How far it circles the target meanwhile, in radians. */
  swing?: number;
}

interface Place extends View {
  light: string;
  /** Strength of the light. */
  glow: number;
}

export const places: Record<Stop, Place> = {
  portrait: { target: [0, 0, 0], turn: 0, rise: 0, size: [4.9, 4.9], light: "#ff6a3d", glow: 0.7, dim: 0 },
  "skillnox-ai": { target: [2.6, 0.1, -30], turn: -0.26, rise: 0.12, size: [8.6, 5.4], light: "#7f6bff", glow: 1.5, dim: 0, swing: 0.4 },
  skillnox: { target: [-2.2, -1, -59.4], turn: 0.32, rise: 0.3, size: [10, 6.6], light: "#35d08c", glow: 1.4, dim: 0, swing: -0.36 },
  kitaghire: { target: [2.4, -0.4, -90], turn: -0.36, rise: 0.26, size: [10.6, 6], light: "#ffb23f", glow: 1.4, dim: 0, swing: 0.4 },
  more: { target: [0, 0.4, -132], turn: 0, rise: 0.02, size: [9, 7], light: "#ff6a3d", glow: 0.8, dim: 0.2, walk: 24 },
  skills: { target: [0, 0.6, -170], turn: 0.1, rise: 0.1, size: [6.4, 6], light: "#ff6a3d", glow: 1.1, dim: 0, swing: 0.5 },
  experience: { target: [0, 0.6, -206], turn: 0, rise: 0.04, size: [9, 7], light: "#ffdcb8", glow: 0.7, dim: 0.3, walk: 26 },
  credentials: { target: [0, 0.6, -246], turn: 0.1, rise: 0.04, size: [6, 8], light: "#ff8a5c", glow: 1.2, dim: 0.15, swing: 0.6 },
  about: { target: [0, 0.4, -274], turn: -0.1, rise: 0.05, size: [9, 7], light: "#ffdcb8", glow: 0.9, dim: 0.6, walk: 8 },
  contact: { target: [0, 0.8, -304], turn: 0, rise: 0.03, size: [9, 7], light: "#ff6a3d", glow: 1.1, dim: 0.1 },
};

/** One camera position along a page. */
export interface Shot extends View {
  /** The part of the page it belongs to. */
  section: string;
  /** Where the page leaves room for the scene. It must be inside a `data-pin`. */
  box?: string;
  /** Which shape the dots take, counted in stops on the home page. */
  form: number;
  /** Part of a pinned section: the camera holds for the first half of it, then moves on. */
  slice?: boolean;
  /** The interview's sound settles into a scorecard. */
  score?: boolean;
  /** Which step of a case study the scene acts out, from 1 to 4. See `tales` in shaders.ts. */
  step?: number;
}

const home: Shot[] = STOPS.map((stop, form) => ({
  ...places[stop],
  form,
  section: `[data-world="${stop}"]`,
  box: `[data-world="${stop}"] [data-scene-box]`,
}));

type Angle = Partial<View> & Pick<Shot, "score">;

/** The film of one project: a wide view, one shot for each step of its story, then a slow circle behind the text. */
function film(stop: Stop, steps: Angle[]): Shot[] {
  const { target, turn, rise, size, swing } = places[stop];
  const base = { target, turn, rise, size, dim: 0, form: STOPS.indexOf(stop) };
  return [
    { ...base, swing, section: '[data-shot="open"]', box: '[data-shot="open"] [data-scene-box]' },
    ...steps.map((step, i) => ({ ...base, ...step, step: i + 1, section: `[data-shot="step-${i}"]`, box: ".journey [data-scene-box]", slice: true })),
    { ...base, turn: 0, rise: 0.36, size: [12, 8], swing: 1.5, dim: 0.86, section: '[data-shot="rest"]' },
  ];
}

const routes: Record<string, Shot[]> = {
  "/": home,
  "/work/skillnox-ai": film("skillnox-ai", [
    { turn: 0.16, rise: 0.06, size: [8, 5.2] },
    { turn: -0.12, rise: 0.04, size: [5.2, 5.2] },
    { turn: 0.14, rise: 0.03, size: [5.2, 5.2] },
    { turn: 0, rise: 0.03, size: [5.4, 5.2], score: true },
  ]),
  "/work/skillnox": film("skillnox", [
    { target: [-2.2, -1.8, -57.4], turn: -0.16, rise: 0.36, size: [10, 6] },
    { target: [-2.2, -0.7, -62], turn: 0.1, rise: 0.14, size: [9.4, 5] },
    { target: [-2.2, -1.5, -58.6], turn: 0.12, rise: 0.42, size: [9.4, 6] },
    { target: [-2.2, 0.4, -61], turn: 0.2, rise: 0.1, size: [10, 6.8] },
  ]),
  "/work/kitaghire": film("kitaghire", [
    { target: [2.4, -1.2, -89.8], turn: 0, rise: 0.08, size: [6.4, 4] },
    { target: [2.4, -1.5, -89], turn: 0.16, rise: 0.3, size: [7.4, 5] },
    { target: [2.4, -1.1, -91], turn: -0.3, rise: 0.3, size: [8.4, 5.4] },
    { turn: 0.3, rise: 0.46, size: [12, 8] },
  ]),
};

/** The shots for an address, or none where the page has no hall. */
export const shotsFor = (path: string): Shot[] | undefined => routes[path];

/** The middle of the space for a scene, and how many pixels one world unit covers there. */
export interface Frame {
  x: number;
  y: number;
  unit: number;
}

/** Whether the shots belong to the home page, where scrolling plays the scenes. */
export const isHome = (shots: Shot[]) => shots === home;

/** Reads from the page where each scene goes, so the page's own layout decides, at every screen size. */
export function frames(shots: Shot[], width: number, height: number): Frame[] {
  return shots.map(({ size: [wide, tall], section, box: selector }) => {
    if (section.includes('"portrait"')) {
      const { side, x, y } = portraitPlace(width, height);
      return { x, y, unit: side / wide };
    }
    // The sun comes up low, below the words.
    if (section.includes('"contact"')) {
      const footer = document.querySelector<HTMLElement>("[data-footer]")?.offsetHeight ?? 0;
      return { x: width * (width >= 1024 ? 0.3 : 0.5), y: window.innerHeight - footer - height * 0.1, unit: Math.max(width / wide, height / tall) };
    }
    const box = selector ? document.querySelector<HTMLElement>(selector) : null;
    const pin = box?.closest<HTMLElement>("[data-pin]");
    if (!box || !pin || !box.offsetHeight) return { x: width / 2, y: height / 2, unit: Math.max(width / wide, height / tall) };
    const a = box.getBoundingClientRect();
    const b = pin.getBoundingClientRect();
    return { x: a.left + a.width / 2, y: a.top - b.top + a.height / 2, unit: Math.min(a.width / wide, a.height / tall) };
  });
}
