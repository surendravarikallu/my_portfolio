/** Small facts shared between the page, the 3D world and the sound, read once per frame. */
export const live = {
  /** The group of skills being read, which can be between two. */
  skill: 0,
  /** Where the camera is along the hall, counted in stops. */
  form: 0,
  /** How fast it is moving, from 0 to 1. */
  rush: 0,
  /** Counts the taps on the hall. */
  taps: 0,
};
