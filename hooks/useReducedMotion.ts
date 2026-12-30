"use client";

import { useSyncExternalStore } from "react";
import { prefersLessMotion, watchMotion } from "@/lib/device";

/** Follows the system's reduced-motion setting, also when it changes while the page is open. */
export function useReducedMotion() {
  return useSyncExternalStore(watchMotion, prefersLessMotion, () => false);
}
