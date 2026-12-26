/** Moments in the scenes that make a sound. */
export type Moment = "gather" | "settle" | "desk" | "tower" | "card" | "skill" | "beam" | "step" | "tap";

/**
 * Facts shared between the page, the 3D world and the sound. The world writes them in the same frame that it draws,
 * and the sound follows the same values, so what is heard always matches what is seen.
 */
export const live = {
  /** The group of skills being read, which can be between two. */
  skill: 0,
  /** Where the camera is along the hall, counted in stops. */
  form: 0,
  /** How fast it is moving, from 0 to 1. */
  rush: 0,
  /** How fast the portrait is bursting open, from 0 to 1. */
  burst: 0,
  /** How strongly the orb is speaking, from 0 to 1. */
  voice: 0,
  /** How far the sun has risen, from 0 to 1. */
  sun: 0,
  /** Set while sound is on. */
  play: null as ((moment: Moment, index: number) => void) | null,
  /** Gathers the dots into the portrait again. Set while the hall runs. */
  replay: null as (() => void) | null,
};
