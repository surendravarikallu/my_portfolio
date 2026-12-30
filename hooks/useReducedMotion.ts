"use client";

import { useSyncExternalStore } from "react";
import { prefersLessMotion, watchMotion } from "@/lib/motion-choice";

/** Follows the system setting and the pause button. */
export function useReducedMotion() {
  return useSyncExternalStore(watchMotion, prefersLessMotion, () => false);
}
