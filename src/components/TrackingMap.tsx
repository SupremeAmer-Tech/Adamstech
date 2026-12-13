"use client";

import { useEffect, useRef, useState } from "react";
import { describeAge, formatDistance, haversineKm, pinUrl, type Point } from "@/domain/geo";
import { env } from "@/lib/env";
import { loadMaps } from "@/lib/maps";
import { createClient } from "@/lib/supabase/client";
import type { StaffLocation } from "@/types/database";

type Position = Pick<StaffLocation, "lat" | "lng" | "updated_at">;

interface Props {
  jobId: string;
  /** Where the job is. */
  job: Point;
  staffName?: string | null;
  /** The latest known position, read on the server. */
  initial: Position | null;
}

const STALE_AFTER_MS = 5 * 60_000;

/**
 * Shows the job and the assigned staff member on a Google map, and follows the staff member live.
 * Row-level security decides who gets a position at all: a customer only receives it while
 * the staff member is assigned to the customer's open job.
 */
export function TrackingMap({ jobId, job, staffName, initial }: Props) {
  const [position, setPosition] = useState<Position | null>(initial);
  const [now, setNow] = useState(() => Date.now());
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const mapElement = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const staffMarker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const hasFitted = useRef(false);

  // Follow the staff member: live changes, plus a slow check in case the live channel drops.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`track-${jobId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "staff_locations", filter: `job_id=eq.${jobId}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            setPosition(null);
            return;
          }
          const row = payload.new as StaffLocation;
          setPosition({ lat: row.lat, lng: row.lng, updated_at: row.updated_at });
        },
      )
      .subscribe();

    const poll = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const { data } = await supabase
        .from("staff_locations")
        .select("lat, lng, updated_at")
        .eq("job_id", jobId)
        .maybeSingle();
      setPosition((data as Position | null) ?? null);
    }, 15_000);
    const clock = window.setInterval(() => setNow(Date.now()), 10_000);

    return () => {
      window.clearInterval(poll);
      window.clearInterval(clock);
      void supabase.removeChannel(channel);
    };
  }, [jobId]);

  // Draw the map once, with a pin on the job.
  useEffect(() => {
    let cancelled = false;
    loadMaps()
      .then(async (maps) => {
        const mapsLib = (await maps.importLibrary("maps")) as google.maps.MapsLibrary;
        const markerLib = (await maps.importLibrary("marker")) as google.maps.MarkerLibrary;
        if (cancelled || !mapElement.current) return;

        const created = new mapsLib.Map(mapElement.current, {
          center: job,
          zoom: 15,
          mapId: env.googleMapId,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "cooperative",
        });
        const pin = new markerLib.PinElement({ background: "#0F5C73", borderColor: "#0A3F50", glyphColor: "#FFFFFF" });
        new markerLib.AdvancedMarkerElement({ map: created, position: job, title: "Job location", content: pin.element });
        map.current = created;
        setMapReady(true);
      })
      .catch((error: unknown) => {
        if (!cancelled) setMapError(error instanceof Error ? error.message : "The map could not be shown.");
      });
    return () => {
      cancelled = true;
    };
  }, [job.lat, job.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Move the staff pin when a new position arrives.
  useEffect(() => {
    const current = map.current;
    if (!current || !mapReady) return;

    if (!position) {
      if (staffMarker.current) staffMarker.current.map = null;
      staffMarker.current = null;
      hasFitted.current = false;
      return;
    }

    let cancelled = false;
    (async () => {
      const markerLib = (await google.maps.importLibrary("marker")) as google.maps.MarkerLibrary;
      if (cancelled) return;
      const where = { lat: position.lat, lng: position.lng };
      if (!staffMarker.current) {
        const pin = new markerLib.PinElement({ background: "#FF6A13", borderColor: "#B34400", glyphColor: "#0C2730" });
        staffMarker.current = new markerLib.AdvancedMarkerElement({
          map: current,
          position: where,
          title: staffName ?? "Plumber",
          content: pin.element,
        });
      } else {
        staffMarker.current.position = where;
      }
      if (!hasFitted.current) {
        const bounds = new google.maps.LatLngBounds();
        bounds.extend(job);
        bounds.extend(where);
        current.fitBounds(bounds, 64);
        hasFitted.current = true;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [position, mapReady, staffName, job.lat, job.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const who = staffName ?? "Your plumber";
  const age = position ? now - Date.parse(position.updated_at) : null;

  return (
    <div className="track">
      {mapError ? (
        <p className="map-fallback">{mapError}</p>
      ) : (
        <div ref={mapElement} className="map-box" role="img" aria-label="Map showing the job location and your plumber" />
      )}

      <div className="track-summary" role="status" aria-live="polite">
        {position && age !== null ? (
          <>
            <p>
              <strong>{who}</strong> is about <strong>{formatDistance(haversineKm(job, position))}</strong> away.
              <span className="muted"> Updated {describeAge(age)}.</span>
            </p>
            {age > STALE_AFTER_MS ? (
              <p className="form-error">The location has not updated for a while. They may have lost signal.</p>
            ) : null}
          </>
        ) : (
          <p className="muted">The plumber&apos;s location will appear here once they start sharing it.</p>
        )}
        <a href={pinUrl(job)} target="_blank" rel="noopener noreferrer">
          Open the job location in Google Maps
        </a>
      </div>
    </div>
  );
}
