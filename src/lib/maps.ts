"use client";

import { env } from "@/lib/env";

type MapsApi = typeof google.maps;

let pending: Promise<MapsApi> | null = null;

/** Google adds itself to `window` when its script loads. Read it without trusting its type. */
function loadedMaps(): MapsApi | null {
  const api = (window as unknown as { google?: { maps?: MapsApi } }).google?.maps;
  return api && typeof api.importLibrary === "function" ? api : null;
}

/**
 * Loads the Google Maps JavaScript API once and returns it.
 * Rejects with a readable message when the key is missing or Google cannot be reached.
 */
export function loadMaps(): Promise<MapsApi> {
  if (typeof window === "undefined") return Promise.reject(new Error("Maps only load in the browser."));
  if (!env.googleMapsKey) return Promise.reject(new Error("The map is not set up yet."));
  const ready = loadedMaps();
  if (ready) return Promise.resolve(ready);
  if (pending) return pending;

  pending = new Promise<MapsApi>((resolve, reject) => {
    const callbackName = "__adamstechMapsReady";
    (window as unknown as Record<string, unknown>)[callbackName] = () => {
      const api = loadedMaps();
      if (api) resolve(api);
      else {
        pending = null;
        reject(new Error("Google Maps loaded but is not usable. Check that the Maps JavaScript API is enabled for your key."));
      }
    };

    const script = document.createElement("script");
    const params = new URLSearchParams({
      key: env.googleMapsKey,
      v: "weekly",
      loading: "async",
      libraries: "marker",
      callback: callbackName,
    });
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.onerror = () => {
      pending = null;
      reject(new Error("Google Maps could not be loaded. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return pending;
}

/** Reads the country name out of a Google geocoder result, if present. */
export function countryOf(result: google.maps.GeocoderResult | undefined): string | null {
  const part = result?.address_components.find((c) => c.types.includes("country"));
  return part ? part.long_name : null;
}
