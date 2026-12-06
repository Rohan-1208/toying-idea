const SCRIPT_ID = "ti-google-maps";

type MapsPlaces = {
  AutocompleteService: new () => {
    getPlacePredictions: (
      request: {
        input: string;
        componentRestrictions?: { country: string | string[] };
        types?: string[];
      },
      callback: (
        predictions: Array<{ description: string; place_id: string }> | null,
        status: string
      ) => void
    ) => void;
  };
  PlacesService: new (attrContainer: HTMLDivElement) => {
    getDetails: (
      request: { placeId: string; fields: string[] },
      callback: (place: PlacesPlaceResult | null, status: string) => void
    ) => void;
  };
  PlacesServiceStatus: { OK: string };
};

type MapsApi = {
  maps: {
    places: MapsPlaces;
  };
};

declare global {
  interface Window {
    google?: MapsApi;
    tiGoogleMapsReady?: Promise<MapsApi | null>;
  }
}

export type PlacesPlaceResult = {
  name?: string;
  formatted_address?: string;
  address_components?: Array<{
    long_name: string;
    short_name: string;
    types: string[];
  }>;
};

export function googleMapsApiKey(): string {
  return String(import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "").trim();
}

export function loadGoogleMaps(): Promise<MapsApi | null> {
  const key = googleMapsApiKey();
  if (!key) return Promise.resolve(null);
  if (window.google?.maps?.places) return Promise.resolve(window.google);
  if (window.tiGoogleMapsReady) return window.tiGoogleMapsReady;

  window.tiGoogleMapsReady = new Promise((resolve) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    const done = () => resolve(window.google?.maps?.places ? window.google : null);
    if (existing) {
      if (window.google?.maps?.places) {
        done();
        return;
      }
      existing.addEventListener("load", done);
      existing.addEventListener("error", () => resolve(null));
      return;
    }
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places&loading=async`;
    script.onload = done;
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  return window.tiGoogleMapsReady;
}

export type ParsedIndianAddress = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  label: string;
};

function component(
  parts: NonNullable<PlacesPlaceResult["address_components"]>,
  type: string
): string {
  const hit = parts.find((c) => c.types.includes(type));
  return hit?.long_name || "";
}

export function parsePlaceResult(place: PlacesPlaceResult): ParsedIndianAddress {
  const parts = place.address_components || [];
  const streetNumber = component(parts, "street_number");
  const route = component(parts, "route");
  const premise = component(parts, "premise") || component(parts, "subpremise");
  const neighborhood =
    component(parts, "sublocality_level_1") ||
    component(parts, "sublocality") ||
    component(parts, "neighborhood");
  const line1 =
    [streetNumber, route].filter(Boolean).join(" ") ||
    premise ||
    place.name ||
    place.formatted_address?.split(",")[0] ||
    "";
  const city =
    component(parts, "locality") ||
    component(parts, "postal_town") ||
    component(parts, "administrative_area_level_2") ||
    component(parts, "sublocality_level_1");

  return {
    line1: line1.trim(),
    line2: neighborhood.trim(),
    city: city.trim(),
    state: component(parts, "administrative_area_level_1").trim(),
    pincode: component(parts, "postal_code").trim(),
    label: place.formatted_address || place.name || line1,
  };
}
