"use client";

import { setSimple, useSimple } from "@/lib/view";

/** Turns the 3D world on the home page off and on. */
export function ViewSwitch({ className }: { className?: string }) {
  const simple = useSimple();
  return (
    <button type="button" aria-pressed={simple} onClick={() => setSimple(!simple)} className={className}>
      Simple view: {simple ? "on" : "off"}
    </button>
  );
}
