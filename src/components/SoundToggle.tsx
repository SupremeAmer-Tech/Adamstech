"use client";

import { useSyncExternalStore } from "react";
import { playDrop, playRush, setSoundEnabled, soundEnabled, subscribeSound } from "@/lib/sound";

/** Switches the water sounds on or off. The choice is remembered on this device. */
export function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, soundEnabled, () => true);

  function toggle() {
    const next = !on;
    setSoundEnabled(next);
    // Turning sound on gives a short taste of it, so the visitor knows it works.
    if (next) {
      playDrop(1.2);
      window.setTimeout(() => playRush(1.2, 0.8), 220);
    }
  }

  return (
    <button
      type="button"
      className="sound-toggle"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Turn sound off" : "Turn sound on"}
      title={on ? "Sound is on" : "Sound is off"}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" strokeLinejoin="round" />
        {on ? (
          <>
            <path d="M15.5 9.5a3.7 3.7 0 0 1 0 5" strokeLinecap="round" />
            <path d="M18 7a7 7 0 0 1 0 10" strokeLinecap="round" />
          </>
        ) : (
          <path d="m16 9.5 5 5m0-5-5 5" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}
