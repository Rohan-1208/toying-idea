import { useEffect, useId, useRef, useState } from "react";
import { normalizeIndianState } from "../data/indian-states";
import {
  googleMapsApiKey,
  loadGoogleMaps,
  parsePlaceResult,
  type ParsedIndianAddress,
} from "../lib/google-maps";

type Prediction = { description: string; place_id: string };

type Props = {
  onSelect: (address: ParsedIndianAddress) => void;
  className?: string;
};

export function AddressAutocomplete({ onSelect, className = "" }: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const detailsHost = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [active, setActive] = useState(-1);
  const [hint, setHint] = useState("");

  useEffect(() => {
    if (!googleMapsApiKey()) {
      setUnavailable(true);
      return;
    }
    let cancelled = false;
    loadGoogleMaps().then((g) => {
      if (cancelled) return;
      if (!g?.maps?.places) {
        setUnavailable(true);
        return;
      }
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready || query.trim().length < 3) {
      setPredictions([]);
      setOpen(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const g = await loadGoogleMaps();
      if (!g?.maps?.places || cancelled) return;
      setLoading(true);
      const service = new g.maps.places.AutocompleteService();
      service.getPlacePredictions(
        {
          input: query.trim(),
          componentRestrictions: { country: "in" },
        },
        (results, status) => {
          if (cancelled) return;
          setLoading(false);
          if (status !== "OK" || !results?.length) {
            setPredictions([]);
            setOpen(true);
            setHint(status === "ZERO_RESULTS" ? "No matching addresses" : "");
            return;
          }
          setHint("");
          setPredictions(results.map((r) => ({ description: r.description, place_id: r.place_id })));
          setActive(-1);
          setOpen(true);
        }
      );
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, ready]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const pick = async (prediction: Prediction) => {
    const g = await loadGoogleMaps();
    if (!g?.maps?.places) return;
    if (!detailsHost.current) detailsHost.current = document.createElement("div");
    const service = new g.maps.places.PlacesService(detailsHost.current);
    setLoading(true);
    service.getDetails(
      {
        placeId: prediction.place_id,
        fields: ["address_components", "formatted_address", "name"],
      },
      (place, status) => {
        setLoading(false);
        if (status !== "OK" || !place) {
          setHint("Could not load that address. Try another.");
          return;
        }
        const parsed = parsePlaceResult(place);
        parsed.state = normalizeIndianState(parsed.state);
        setQuery(parsed.label);
        setOpen(false);
        setPredictions([]);
        onSelect(parsed);
      }
    );
  };

  if (unavailable) {
    return (
      <p className="rounded-2xl border border-dashed border-line bg-ink/5 px-4 py-3 text-sm text-muted">
        Address search needs <code className="text-ink">VITE_GOOGLE_MAPS_API_KEY</code> (Places API enabled). You can
        still fill the fields below by hand.
      </p>
    );
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-muted">Search address</span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => predictions.length && setOpen(true)}
          onKeyDown={(e) => {
            if (!open || !predictions.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => (i + 1) % predictions.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => (i <= 0 ? predictions.length - 1 : i - 1));
            } else if (e.key === "Enter" && active >= 0) {
              e.preventDefault();
              void pick(predictions[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          placeholder={ready ? "Start typing your delivery address" : "Loading Google Maps…"}
          disabled={!ready}
          autoComplete="off"
          className="w-full rounded-2xl border border-line bg-elevated px-4 py-3 text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-clay disabled:opacity-60"
        />
      </label>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-line bg-elevated py-1 shadow-lg shadow-black/20"
        >
          {loading && !predictions.length ? (
            <li className="px-4 py-3 text-sm text-muted">Searching…</li>
          ) : null}
          {!loading && !predictions.length ? (
            <li className="px-4 py-3 text-sm text-muted">{hint || "Keep typing…"}</li>
          ) : null}
          {predictions.map((p, i) => (
            <li key={p.place_id} role="option" aria-selected={i === active} id={`${listId}-${i}`}>
              <button
                type="button"
                className={`w-full px-4 py-2.5 text-left text-sm leading-snug ${
                  i === active ? "bg-clay/15 text-ink" : "text-ink hover:bg-ink/5"
                }`}
                onMouseEnter={() => setActive(i)}
                onClick={() => void pick(p)}
              >
                {p.description}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
