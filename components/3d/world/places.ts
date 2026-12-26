import { STOPS, type Stop } from "@/lib/world-path";
import { portraitPlace } from "../portrait-place";

/** Height of the hall's floor. The portrait's middle is at 0. */
export const FLOOR = -2.75;

interface Place {
  /** What the camera looks at. */
  target: [number, number, number];
  /** Where the camera stands: turned around the target, and raised above it, in radians. */
  turn: number;
  rise: number;
  /** Size of the scene in world units. It is fitted to the space the page leaves for it. */
  size: [number, number];
  light: string;
  /** Strength of the light. */
  glow: number;
  /** How far the world is dimmed behind the text. */
  dim: number;
}

export const places: Record<Stop, Place> = {
  portrait: { target: [0, 0, 0], turn: 0, rise: 0, size: [4.9, 4.9], light: "#ff6a3d", glow: 0.7, dim: 0 },
  "skillnox-ai": { target: [2.6, 0.1, -30], turn: -0.26, rise: 0.12, size: [8.6, 5.4], light: "#7f6bff", glow: 1.5, dim: 0 },
  skillnox: { target: [-2.2, -1, -59.4], turn: 0.32, rise: 0.3, size: [10, 6.6], light: "#35d08c", glow: 1.4, dim: 0 },
  kitaghire: { target: [2.4, -0.4, -90], turn: -0.36, rise: 0.26, size: [10.6, 6], light: "#ffb23f", glow: 1.4, dim: 0 },
  more: { target: [0, 0.4, -118], turn: 0.1, rise: 0.05, size: [9, 7], light: "#ff6a3d", glow: 0.6, dim: 0.82 },
  about: { target: [0, 0.4, -142], turn: -0.12, rise: 0.05, size: [9, 7], light: "#ffdcb8", glow: 0.9, dim: 0.78 },
  experience: { target: [0, 0.4, -168], turn: 0.1, rise: 0.05, size: [9, 7], light: "#ff6a3d", glow: 0.6, dim: 0.82 },
  contact: { target: [0, 0.8, -200], turn: 0, rise: 0.03, size: [9, 7], light: "#ff6a3d", glow: 1.1, dim: 0.1 },
};

/** The middle of the space for a scene, and how many pixels one world unit covers there. */
export interface Frame {
  x: number;
  y: number;
  unit: number;
}

/**
 * Reads from the page where each scene goes. The space is marked with `data-scene-box` inside its pinned section,
 * so the page's own layout decides, at every screen size.
 */
export function frames(width: number, height: number): Frame[] {
  return STOPS.map((stop) => {
    const [wide, tall] = places[stop].size;
    if (stop === "portrait") {
      const { side, x, y } = portraitPlace(width, height);
      return { x, y, unit: side / wide };
    }
    // The sun comes up low, below the words.
    if (stop === "contact") {
      const footer = document.querySelector<HTMLElement>("[data-footer]")?.offsetHeight ?? 0;
      return { x: width * (width >= 1024 ? 0.3 : 0.5), y: window.innerHeight - footer - height * 0.1, unit: Math.max(width / wide, height / tall) };
    }
    const box = document.querySelector<HTMLElement>(`[data-world="${stop}"] [data-scene-box]`);
    const pin = box?.closest<HTMLElement>("[data-pin]");
    if (!box || !pin) return { x: width / 2, y: height / 2, unit: Math.max(width / wide, height / tall) };
    const a = box.getBoundingClientRect();
    const b = pin.getBoundingClientRect();
    return { x: a.left + a.width / 2, y: a.top - b.top + a.height / 2, unit: Math.min(a.width / wide, a.height / tall) };
  });
}
