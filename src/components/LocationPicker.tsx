"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { env } from "@/lib/env";
import { countryOf, loadMaps } from "@/lib/maps";

export interface PickedPlace {
  lat: number;
  lng: number;
  country: string | null;
  /** The address Google found for the pin. The customer can edit it. */
  suggestedAddress: string | null;
}

interface Props {
  value: { lat: number; lng: number } | null;
  onPick: (place: PickedPlace) => void;
  error?: string;
}

// Abuja, where the company is based. Used until the customer picks a spot.
const START = { lat: 9.0765, lng: 7.3986 };

/** A marker position can be a LatLng object (lat and lng are methods) or a plain literal (they are numbers). */
function readPoint(position: unknown): google.maps.LatLngLiteral | null {
  if (!position || typeof position !== "object") return null;
  const { lat, lng } = position as { lat?: number | (() => number); lng?: number | (() => number) };
  const toNumber = (value: number | (() => number) | undefined): number =>
    typeof value === "function" ? value() : (value ?? Number.NaN);
  const point = { lat: toNumber(lat), lng: toNumber(lng) };
  return Number.isFinite(point.lat) && Number.isFinite(point.lng) ? point : null;
}

/**
 * Lets the customer choose the job location on a Google map:
 * use the phone's location (the browser asks permission), search an address, or tap the map and drag the pin.
 */
export function LocationPicker({ value, onPick, error }: Props) {
  const mapElement = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const marker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const geocoder = useRef<google.maps.Geocoder | null>(null);
  const onPickRef = useRef(onPick);
  const place = useRef<(point: google.maps.LatLngLiteral, zoom?: number) => void>(() => undefined);

  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [manualLat, setManualLat] = useState("");
  const [manualLng, setManualLng] = useState("");

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    let cancelled = false;
    loadMaps()
      .then(async (maps) => {
        const mapsLib = (await maps.importLibrary("maps")) as google.maps.MapsLibrary;
        const markerLib = (await maps.importLibrary("marker")) as google.maps.MarkerLibrary;
        const geocodingLib = (await maps.importLibrary("geocoding")) as google.maps.GeocodingLibrary;
        if (cancelled || !mapElement.current) return;

        geocoder.current = new geocodingLib.Geocoder();
        const created = new mapsLib.Map(mapElement.current, {
          center: value ?? START,
          zoom: value ? 17 : 11,
          mapId: env.googleMapId,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "greedy",
        });
        map.current = created;

        const pin = new markerLib.PinElement({ background: "#FF6A13", borderColor: "#B34400", glyphColor: "#0C2730" });
        const dropped = new markerLib.AdvancedMarkerElement({
          map: value ? created : null,
          position: value ?? START,
          title: "Job location",
          content: pin.element,
          gmpDraggable: true,
        });
        marker.current = dropped;

        place.current = (point, zoom) => {
          dropped.position = point;
          dropped.map = created;
          if (zoom) created.setZoom(zoom);
          created.panTo(point);
          void geocoder.current
            ?.geocode({ location: point })
            .then(({ results }) => {
              onPickRef.current({
                lat: point.lat,
                lng: point.lng,
                country: countryOf(results[0]),
                suggestedAddress: results[0]?.formatted_address ?? null,
              });
            })
            .catch(() => {
              // The pin is still valid even when the address lookup fails.
              onPickRef.current({ lat: point.lat, lng: point.lng, country: null, suggestedAddress: null });
            });
        };

        created.addListener("click", (event: google.maps.MapMouseEvent) => {
          const point = event.latLng?.toJSON();
          if (point) place.current(point);
        });
        dropped.addListener("dragend", () => {
          const point = readPoint(dropped.position);
          if (point) place.current(point);
        });
        setReady(true);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setMapError(reason instanceof Error ? reason.message : "The map could not be shown.");
      });
    return () => {
      cancelled = true;
    };
    // The map is created once. Later changes to `value` come from the picker itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function locateMe() {
    setNote(null);
    if (!("geolocation" in navigator)) {
      setNote("Your browser cannot share your location. Search the address or tap the map instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        place.current({ lat: position.coords.latitude, lng: position.coords.longitude }, 17);
      },
      (failure) => {
        setLocating(false);
        setNote(
          failure.code === failure.PERMISSION_DENIED
            ? "Location permission was refused. Allow it in your browser settings, or search the address instead."
            : "We could not find your location. Search the address or tap the map instead.",
        );
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  }

  // Used only when Google Maps could not load. The pin is kept without an address lookup.
  function locateFallback() {
    setNote(null);
    if (!("geolocation" in navigator)) {
      setNote("Your browser cannot share your location. Type the coordinates instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        onPickRef.current({ lat: position.coords.latitude, lng: position.coords.longitude, country: null, suggestedAddress: null });
      },
      () => {
        setLocating(false);
        setNote("We could not get your location. Allow it in your browser settings, or type the coordinates.");
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  function submitCoordinates(event: FormEvent) {
    event.preventDefault();
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (manualLat.trim() === "" || manualLng.trim() === "" || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setNote("Enter a latitude between -90 and 90 and a longitude between -180 and 180.");
      return;
    }
    setNote(null);
    onPickRef.current({ lat, lng, country: null, suggestedAddress: null });
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    const text = query.trim();
    if (text === "" || !geocoder.current) return;
    setNote(null);
    setSearching(true);
    try {
      const { results } = await geocoder.current.geocode({ address: text });
      const location = results[0]?.geometry.location.toJSON();
      if (!location) {
        setNote("We could not find that address. Try adding the town or state, or tap the map.");
      } else {
        place.current(location, 17);
      }
    } catch {
      setNote("Address search is not available right now. Tap the map to place the pin.");
    } finally {
      setSearching(false);
    }
  }

  if (mapError) {
    return (
      <div className="stack">
        <p className="map-fallback">
          {mapError} You can still place your order: use your phone's location, or type the coordinates.
        </p>
        <div className="cluster">
          <button type="button" className="btn btn-quiet" onClick={locateFallback} disabled={locating}>
            {locating ? "Finding you..." : "Use my current location"}
          </button>
        </div>
        <form className="location-search" onSubmit={submitCoordinates}>
          <label className="visually-hidden" htmlFor="manual-lat">
            Latitude
          </label>
          <input id="manual-lat" value={manualLat} onChange={(e) => setManualLat(e.target.value)} inputMode="decimal" placeholder="Latitude, e.g. 9.0765" />
          <label className="visually-hidden" htmlFor="manual-lng">
            Longitude
          </label>
          <input id="manual-lng" value={manualLng} onChange={(e) => setManualLng(e.target.value)} inputMode="decimal" placeholder="Longitude, e.g. 7.3986" />
          <button type="submit" className="btn btn-quiet">
            Use these
          </button>
        </form>
        {note ? (
          <p role="status" className="form-error">
            {note}
          </p>
        ) : null}
        {value ? <p className="form-ok">Location saved. Please check the address below.</p> : null}
        {error ? (
          <p role="alert" className="form-error">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="cluster">
        <button type="button" className="btn btn-quiet" onClick={locateMe} disabled={!ready || locating}>
          {locating ? "Finding you..." : "Use my current location"}
        </button>
      </div>
      <form className="location-search" onSubmit={search} role="search">
        <label className="visually-hidden" htmlFor="location-query">
          Search for an address
        </label>
        <input
          id="location-query"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search the address, area or town"
          disabled={!ready}
        />
        <button type="submit" className="btn btn-quiet" disabled={!ready || searching || query.trim() === ""}>
          {searching ? "Searching..." : "Search"}
        </button>
      </form>
      <div ref={mapElement} className="map-box map-box-tall" role="application" aria-label="Map. Tap to place the job pin." />
      <p className="hint">Tap the map or drag the pin to the exact spot. You can zoom in for accuracy.</p>
      {note ? (
        <p role="status" className="form-error">
          {note}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
