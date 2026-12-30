"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Volume2, VolumeX } from "lucide-react";
import { shotsFor } from "@/components/3d/world/places";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { setSound, soundOn } from "@/lib/sound";

/** Sound is always off until this is pressed. It is hidden where the 3D hall does not run. */
export function SoundButton() {
  const [on, setOn] = useState(false);
  const reduced = useReducedMotion();
  // The hall stops when the system asks for less motion, and its sound stops with it.
  useEffect(() => {
    if (reduced && soundOn()) setSound(false);
    setOn(soundOn());
  }, [reduced]);
  const path = usePathname();
  if (!shotsFor(path)) return null;
  const Icon = on ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Sound"
      title={on ? "Turn sound off" : "Turn sound on"}
      onClick={() => {
        setSound(!on);
        setOn(!on);
      }}
      className={`sound-button h-11 w-11 place-items-center rounded-full transition-colors hover:text-foreground ${on ? "text-signal" : "text-muted-foreground"}`}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
