"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { describeAge } from "@/domain/geo";
import { createClient } from "@/lib/supabase/client";

const SEND_EVERY_MS = 8_000;

type WakeLockSentinelLike = { release: () => Promise<void> };
type WakeLockApi = { request: (type: "screen") => Promise<WakeLockSentinelLike> };

/** Not every browser has the screen wake lock, and older type definitions lack it. */
function wakeLockApi(): WakeLockApi | null {
  return (navigator as unknown as { wakeLock?: WakeLockApi }).wakeLock ?? null;
}

/**
 * Shares the staff member's position with the customer of this job, only while it is on.
 * The phone must keep this page open. A screen wake lock is requested where the browser allows it.
 */
export function LocationSharer({ jobId }: { jobId: string }) {
  const [sharing, setSharing] = useState(false);
  const [lastSentAt, setLastSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);

  const watchId = useRef<number | null>(null);
  const lastSent = useRef(0);
  const latest = useRef<GeolocationPosition | null>(null);
  const wakeLock = useRef<WakeLockSentinelLike | null>(null);
  const timer = useRef<number | null>(null);
  const starting = useRef(false);

  const send = useCallback(async () => {
    const position = latest.current;
    if (!position) return;
    lastSent.current = Date.now();
    const { error: rpcError } = await createClient().rpc("update_location", {
      p_job: jobId,
      p_lat: position.coords.latitude,
      p_lng: position.coords.longitude,
    });
    if (rpcError) {
      setError(rpcError.message);
    } else {
      setError(null);
      setLastSentAt(Date.now());
    }
  }, [jobId]);

  const stop = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    if (timer.current !== null) window.clearInterval(timer.current);
    watchId.current = null;
    timer.current = null;
    latest.current = null;
    void wakeLock.current?.release().catch(() => undefined);
    wakeLock.current = null;
    starting.current = false;
    setSharing(false);
  }, []);

  const start = useCallback(async () => {
    // A double tap must not start two watchers.
    if (starting.current) return;
    starting.current = true;
    setError(null);
    if (!("geolocation" in navigator)) {
      starting.current = false;
      setError("This phone or browser cannot share location.");
      return;
    }
    try {
      wakeLock.current = (await wakeLockApi()?.request("screen")) ?? null;
    } catch {
      // Not every browser allows it. Sharing still works while the screen is on.
    }

    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        latest.current = position;
        if (Date.now() - lastSent.current >= SEND_EVERY_MS) void send();
      },
      (failure) => {
        setError(
          failure.code === failure.PERMISSION_DENIED
            ? "Location permission was refused. Allow it in your browser settings and try again."
            : "Waiting for a GPS signal. Move to an open area if this continues.",
        );
        if (failure.code === failure.PERMISSION_DENIED) stop();
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
    );
    // Also send on a steady beat, so the customer still sees fresh times when the phone is standing still.
    timer.current = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() - lastSent.current >= SEND_EVERY_MS) void send();
    }, 2_000);
    setSharing(true);
  }, [send, stop]);

  // Browsers drop the wake lock when the tab is hidden. Ask for it again when the person comes back.
  useEffect(() => {
    if (!sharing) return;
    const onVisible = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        wakeLock.current = (await wakeLockApi()?.request("screen")) ?? wakeLock.current;
      } catch {
        // Ignored on purpose.
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [sharing]);

  useEffect(() => stop, [stop]);

  return (
    <div className="stack">
      {sharing ? (
        <>
          <p role="status" className="form-ok">
            Sharing your location with the customer.
            {lastSentAt ? ` Last sent ${describeAge(now - lastSentAt)}.` : " Getting your position..."}
          </p>
          <p className="hint">Keep this page open. Locking the phone or closing the page stops sharing.</p>
          <div>
            <button type="button" className="btn btn-quiet" onClick={stop}>
              Stop sharing
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="muted">The customer sees where you are while you travel to the job. Sharing ends when the job ends.</p>
          <div>
            <button type="button" className="btn btn-primary" onClick={() => void start()}>
              Share my location
            </button>
          </div>
        </>
      )}
      {error ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
