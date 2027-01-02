/// <reference types="google.maps" />
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AdvancedMarker,
  APIProvider,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from "@vis.gl/react-google-maps";
import type { Locale } from "../types/bible";
import { CANON_66 } from "../data/canon";
import { PLACES_DATA, type PlaceData } from "../data/encyclopedia";
import { createPersistentAiCache } from "../lib/ai-study-cache";
import { VoiceMicButton } from "./VoiceMicButton";
import {
  Compass,
  ExternalLink,
  Globe,
  Loader2,
  LocateFixed,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface Props {
  locale: Locale;
  selectedPlaceId?: string;
  onSelectPlaceId?: (id: string) => void;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
  onOpenCharacterProfile?: (charId: string) => void;
  onOpenStudyMentor?: (refOrTopic: string) => void;
}

interface MapsGroundingLink {
  title: string;
  uri: string;
  placeId?: string;
  reviewSnippets?: string[];
}

interface MapsGroundingResponse {
  summary: string;
  mapsLinks: MapsGroundingLink[];
  fallback?: boolean;
}

const atlasGroundingCache = createPersistentAiCache<MapsGroundingResponse>("atlas-grounding", {
  maxEntries: 50,
});

// Equirectangular projection tuned for Eastern Mediterranean, Levant, & Mesopotamia (lon 10..50.0, lat 27..43)
function projectPoint(lat: number, lon: number) {
  const minLon = 10;
  const maxLon = 50.0;
  const minLat = 27.0;
  const maxLat = 43.0;
  const x = ((lon - minLon) / (maxLon - minLon)) * 860 + 20;
  const y = ((maxLat - lat) / (maxLat - minLat)) * 480 + 20;
  return { x, y };
}

function MapCameraSync({ selected }: { selected: PlaceData }) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: selected.lat, lng: selected.lon });
  }, [map, selected.id, selected.lat, selected.lon]);

  return null;
}

function PaulRoutePolyline({
  enabled,
  path,
}: {
  enabled: boolean;
  path: google.maps.LatLngLiteral[];
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !enabled || path.length < 2 || !globalThis.google?.maps?.Polyline) {
      return;
    }

    const line = new globalThis.google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: "#d4af63",
      strokeOpacity: 0.9,
      strokeWeight: 3,
      icons: [
        {
          icon: {
            path: "M 0,-1 0,1",
            strokeOpacity: 1,
            scale: 3,
          },
          offset: "0",
          repeat: "16px",
        },
      ],
    });
    line.setMap(map);

    return () => {
      line.setMap(null);
    };
  }, [map, enabled, path]);

  return null;
}

function PlaceAdvancedMarker({
  place,
  locale,
  isSelected,
  onSelect,
}: {
  place: PlaceData;
  locale: Locale;
  isSelected: boolean;
  onSelect: (place: PlaceData, marker: google.maps.marker.AdvancedMarkerElement | null) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: place.lat, lng: place.lon }}
      title={locale === "ml" ? place.ancientNameMl : place.ancientNameEn}
      zIndex={isSelected ? 50 : 10}
      onClick={() => onSelect(place, marker)}
    >
      <Pin
        background={isSelected ? "#2563eb" : "#b8933c"}
        borderColor={isSelected ? "#ffffff" : "#422c07"}
        glyphColor="#ffffff"
        scale={isSelected ? 1.25 : 0.95}
      />
    </AdvancedMarker>
  );
}

function GoogleMapsStatusWatcher() {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
    }
  }, [status]);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="border-t border-amber-300/60 bg-amber-50/90 dark:bg-amber-950/35 px-4 py-2 text-xs text-amber-900 dark:text-amber-200">
        Google Maps could not initialize. Check your network connection or API key quota, or switch to the Historical Schematic view above.
      </div>
    );
  }
  return null;
}

export function BibleAtlasView({
  locale,
  selectedPlaceId,
  onSelectPlaceId,
  onOpenBibleRef,
  onOpenCharacterProfile,
  onOpenStudyMentor,
}: Props) {
  const [query, setQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [contextMode, setContextMode] = useState<"ancient" | "modern">("ancient");
  const [mapEngine, setMapEngine] = useState<"google" | "schematic">("google");
  const [googleMapType, setGoogleMapType] = useState<"terrain" | "hybrid" | "roadmap">("terrain");
  const [showPaulRoute, setShowPaulRoute] = useState(true);
  const [localSelectedId, setLocalSelectedId] = useState<string>(PLACES_DATA[1].id);
  const [zoom, setZoom] = useState(1);

  // Google Maps Platform API key & marker info window state
  const envMapsKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || "";
  const [mapsApiKey, setMapsApiKey] = useState<string>(envMapsKey);
  const [mapsConfigLoaded, setMapsConfigLoaded] = useState<boolean>(Boolean(envMapsKey));
  const [infoAnchor, setInfoAnchor] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [showInfoWindow, setShowInfoWindow] = useState(false);

  // Maps Grounding state (gemini-4-hydrogen with googleMaps tool)
  const [groundingQuery, setGroundingQuery] = useState("");
  const [groundingBias, setGroundingBias] = useState<"site" | "user">("site");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [groundingLoading, setGroundingLoading] = useState(false);
  const [groundingError, setGroundingError] = useState<string | null>(null);
  const [groundingResult, setGroundingResult] = useState<MapsGroundingResponse | null>(null);

  useEffect(() => {
    if (envMapsKey) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMapsConfigLoaded(true);
      return;
    }
    let cancelled = false;
    fetch("/api/maps/config")
      .then((r) => r.json())
      .then((data: { apiKey?: string }) => {
        if (!cancelled && data.apiKey) {
          setMapsApiKey(data.apiKey);
        }
      })
      .catch(() => {
        // Handled cleanly by schematic fallback
      })
      .finally(() => {
        if (!cancelled) setMapsConfigLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [envMapsKey]);

  const activePlaceId = selectedPlaceId || localSelectedId;
  const selected = useMemo(
    () => PLACES_DATA.find((p) => p.id === activePlaceId) || PLACES_DATA[1],
    [activePlaceId]
  );

  // Reset grounding output when switching to a different biblical site
  useEffect(() => {
    setGroundingResult(null);
    setGroundingError(null);
  }, [selected.id]);

  function handleSelectPlace(
    place: PlaceData,
    marker?: google.maps.marker.AdvancedMarkerElement | null
  ) {
    setLocalSelectedId(place.id);
    onSelectPlaceId?.(place.id);
    if (marker) {
      setInfoAnchor(marker);
      setShowInfoWindow(true);
    } else {
      setShowInfoWindow(false);
    }
  }

  const filtered = useMemo(() => {
    return PLACES_DATA.filter((p) => {
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        p.ancientNameEn.toLowerCase().includes(q) ||
        p.ancientNameMl.includes(query.trim()) ||
        p.modernName.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q);
      const matchesRegion = regionFilter === "all" || p.region === regionFilter;
      return matchesQ && matchesRegion;
    });
  }, [query, regionFilter]);

  const paulJourneyLatLng = useMemo<google.maps.LatLngLiteral[]>(() => {
    const stops = ["antioch", "ephesus", "corinth", "rome"];
    return stops
      .map((id) => PLACES_DATA.find((p) => p.id === id))
      .filter((p): p is PlaceData => Boolean(p))
      .map((p) => ({ lat: p.lat, lng: p.lon }));
  }, []);

  const paulJourneyCoords = useMemo(() => {
    return paulJourneyLatLng.map((pt) => projectPoint(pt.lat, pt.lng));
  }, [paulJourneyLatLng]);

  // Projected hydrographic anchors for Sea of Galilee & Dead Sea so water markers stay aligned with pins
  const galileeSeaPt = useMemo(() => projectPoint(32.82, 35.58), []);
  const deadSeaPt = useMemo(() => projectPoint(31.52, 35.48), []);

  function jumpToVerseKey(verseKey: string) {
    const [bId, chStr, vStr] = verseKey.split(".");
    const book = CANON_66.find((b) => b.id === bId);
    onOpenBibleRef(book?.slug || "john", parseInt(chStr, 10) || 1, vStr ? parseInt(vStr, 10) : undefined);
  }

  const requestUserLocation = useCallback((): Promise<{ lat: number; lng: number } | null> => {
    if (userCoords) return Promise.resolve(userCoords);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserCoords(coords);
          resolve(coords);
        },
        () => resolve(null),
        { timeout: 6000 }
      );
    });
  }, [userCoords]);

  async function runMapsGrounding(customPrompt?: string) {
    const promptToSend = (customPrompt ?? groundingQuery).trim();
    const cacheKey = `${selected.id}|${promptToSend.toLowerCase()}|${groundingBias}|${locale}`;
    const cached = atlasGroundingCache.get(cacheKey);
    if (cached) {
      setGroundingError(null);
      setGroundingResult(cached);
      return;
    }

    setGroundingLoading(true);
    setGroundingError(null);

    let lat = selected.lat;
    let lng = selected.lon;
    if (groundingBias === "user") {
      const geo = await requestUserLocation();
      if (geo) {
        lat = geo.lat;
        lng = geo.lng;
      }
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 28000);

    try {
      const resp = await fetch("/api/maps/grounding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          query: promptToSend,
          placeName: `${selected.ancientNameEn} (${selected.modernName}, ${selected.country})`,
          lat,
          lng,
          language: locale,
        }),
      });
      const data = (await resp.json()) as MapsGroundingResponse & {
        error?: string;
        status?: string;
      };
      if (!resp.ok) {
        throw new Error(data.error || "Unable to retrieve Google Maps Grounding data.");
      }
      const nextResult: MapsGroundingResponse = {
        summary: data.summary || "",
        mapsLinks: Array.isArray(data.mapsLinks) ? data.mapsLinks : [],
        fallback: Boolean(data.fallback),
      };
      if (!nextResult.fallback) {
        atlasGroundingCache.set(cacheKey, nextResult);
      }
      setGroundingResult(nextResult);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setGroundingError(
          locale === "ml"
            ? "മാപ്‌സ് വിവരങ്ങൾ ലഭിക്കാൻ കൂടുതൽ സമയം എടുത്തു. വീണ്ടും ശ്രമിക്കുക."
            : "Maps Grounding timed out. Please tap Retry."
        );
      } else {
        setGroundingError(err instanceof Error ? err.message : "Maps Grounding failed.");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setGroundingLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] px-3 sm:px-5 lg:px-6 py-4 sm:py-5 space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3">
        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2563eb] dark:text-[#60a5fa]">
            {locale === "ml"
              ? "ഗൂഗിൾ മാപ്‌സും ബൈബിൾ ഭൂമിശാസ്ത്രവും"
              : "Google Maps Platform · Biblical Cartography & Site Profiles"}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white">
            {locale === "ml" ? "ഇന്ററാക്ടീവ് ബൈബിൾ അറ്റ്ലസ്" : "Interactive Bible Atlas"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
          {/* Map Renderer Switch: Live Google Maps vs Schematic */}
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-0.5 rounded-full border border-slate-200/80 dark:border-white/10 bg-slate-200/55 dark:bg-[#11151e]/90 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMapEngine("google")}
              className={`rounded-full px-3 py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                mapEngine === "google"
                  ? "bg-white dark:bg-[#1b2232] text-slate-950 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              Google Maps
            </button>
            <button
              type="button"
              onClick={() => setMapEngine("schematic")}
              className={`rounded-full px-3 py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                mapEngine === "schematic"
                  ? "bg-white dark:bg-[#1b2232] text-slate-950 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              {locale === "ml" ? "ചരിത്ര ഭൂപടം" : "Historical Schematic"}
            </button>
          </div>

          {/* Interactive Context Mode Switch */}
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-0.5 rounded-full border border-slate-200/80 dark:border-white/10 bg-slate-200/55 dark:bg-[#11151e]/90 p-0.5 text-xs font-semibold">
            {(
              [
                { id: "ancient", label: locale === "ml" ? "പ്രാചീന പശ്ചാത്തലം" : "Ancient Context" },
                { id: "modern", label: locale === "ml" ? "പുരാവസ്തുശാസ്ത്രം" : "Archaeology & Modern" },
              ] as const
            ).map((mode) => {
              const active = contextMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setContextMode(mode.id)}
                  className={`relative rounded-full px-3 py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? "text-slate-950 dark:text-white"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="atlasContextTab"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-full bg-white dark:bg-[#1b2232] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-12 items-start">
        {/* Search & Site Directory */}
        <aside className="lg:col-span-3 surface-panel rounded-2xl p-3 space-y-2.5 max-h-[250px] lg:max-h-[680px] flex flex-col shadow-sm">
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={locale === "ml" ? "സ്ഥലം തിരയുക..." : `Filter ${PLACES_DATA.length} biblical sites...`}
                className="w-full rounded-xl border border-slate-300/80 dark:border-white/12 bg-[#f6f7fa] dark:bg-[#090b10] pl-9 pr-3 py-2 text-sm focus:border-[#3b82f6] focus:outline-none"
              />
            </div>
            <VoiceMicButton
              locale={locale}
              compact
              onTranscript={(text) => setQuery(text)}
              className="shrink-0"
            />
          </div>

          <select
            aria-label="Filter region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300/80 dark:border-white/12 bg-[#f6f7fa] dark:bg-[#090b10] px-3 py-2 text-xs font-medium focus:border-[#3b82f6] focus:outline-none"
          >
            <option value="all">All Regions ({PLACES_DATA.length})</option>
            <option value="judea">Judea &amp; Dead Sea</option>
            <option value="samaria">Samaria</option>
            <option value="galilee">Galilee</option>
            <option value="mediterranean">Mediterranean / Apostolic</option>
            <option value="sinai">Sinai Peninsula</option>
            <option value="mesopotamia">Mesopotamia (Ur, Babylon, Nineveh &amp; Susa)</option>
          </select>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showPaulRoute}
              onChange={(e) => setShowPaulRoute(e.target.checked)}
              className="accent-[#3b82f6]"
            />
            <span>Show Paul’s Mediterranean Route</span>
          </label>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {filtered.map((p) => {
              const active = selected.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPlace(p)}
                  className={`w-full rounded-xl p-2.5 text-left text-sm cursor-pointer transition-all ${
                    active
                      ? "bg-[#3b82f6]/12 border border-[#3b82f6]/40 font-semibold text-[#2563eb] dark:text-[#60a5fa]"
                      : "border border-transparent hover:bg-slate-100/80 dark:hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{locale === "ml" ? p.ancientNameMl : p.ancientNameEn}</span>
                  </div>
                  <p className="pl-5 text-xs text-slate-500 dark:text-slate-400 font-normal truncate">
                    {p.modernName}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Map Column + Live Google Maps Grounding Panel */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-[#e8eff7] dark:bg-[#0c111a] relative overflow-hidden flex flex-col shadow-sm">
            {mapEngine === "google" ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#11151e]/90 backdrop-blur-md px-4 py-2.5 text-xs">
                  <span className="font-mono-tabular tabular-nums text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-[#2563eb] dark:text-[#60a5fa]" />
                    <span>
                      {selected.lat.toFixed(3)}°N, {selected.lon.toFixed(3)}°E
                    </span>
                  </span>
                  <div className="flex items-center gap-1">
                    {(["terrain", "hybrid", "roadmap"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setGoogleMapType(t)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize cursor-pointer transition-colors ${
                          googleMapType === t
                            ? "bg-[#2563eb] text-white"
                            : "bg-slate-100 dark:bg-white/6 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/12"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {!mapsConfigLoaded ? (
                  <div className="h-[340px] sm:h-[480px] flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <Loader2 className="h-5 w-5 animate-spin text-[#3b82f6]" />
                    <span>Loading Google Maps Platform...</span>
                  </div>
                ) : mapsApiKey ? (
                  <div data-testid="atlas-map-container" className="h-[340px] sm:h-[480px] w-full relative">
                    <APIProvider
                      apiKey={mapsApiKey}
                      language={locale === "ml" ? "ml" : "en"}
                      region="US"
                    >
                      <GoogleMap
                        mapId="DEMO_MAP_ID"
                        internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                        defaultCenter={{ lat: selected.lat, lng: selected.lon }}
                        defaultZoom={6}
                        mapTypeId={googleMapType}
                        gestureHandling="greedy"
                        streetViewControl={false}
                        mapTypeControl={false}
                        style={{ width: "100%", height: "100%" }}
                        onClick={() => setShowInfoWindow(false)}
                      >
                        <MapCameraSync selected={selected} />
                        <PaulRoutePolyline enabled={showPaulRoute} path={paulJourneyLatLng} />

                        {filtered.map((place) => (
                          <PlaceAdvancedMarker
                            key={place.id}
                            place={place}
                            locale={locale}
                            isSelected={selected.id === place.id}
                            onSelect={handleSelectPlace}
                          />
                        ))}

                        {showInfoWindow && infoAnchor && (
                          <InfoWindow
                            anchor={infoAnchor}
                            maxWidth={240}
                            onCloseClick={() => setShowInfoWindow(false)}
                          >
                            <div className="p-1 text-slate-900 space-y-1">
                              <p className="text-xs font-bold">
                                {locale === "ml" ? selected.ancientNameMl : selected.ancientNameEn}
                              </p>
                              <p className="text-[11px] text-slate-600">
                                {selected.modernName} · {selected.country}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {selected.elevation}
                              </p>
                            </div>
                          </InfoWindow>
                        )}
                      </GoogleMap>
                      <GoogleMapsStatusWatcher />
                    </APIProvider>
                  </div>
                ) : (
                  <div className="h-[340px] sm:h-[480px] flex flex-col items-center justify-center p-5 sm:p-6 text-center space-y-3">
                    <Compass className="h-8 w-8 text-[#2563eb] dark:text-[#60a5fa]" />
                    <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      Google Maps Platform Ready to Connect
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm leading-relaxed">
                      Ensure your Google Maps API key is active in the environment and reload the dev server, or switch to the Historical Schematic map to inspect all {PLACES_DATA.length} sites offline.
                    </p>
                    <button
                      type="button"
                      onClick={() => setMapEngine("schematic")}
                      className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Open Historical Schematic
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#11151e]/85 backdrop-blur-md px-4 py-2.5 text-xs">
                  <span className="font-mono-tabular tabular-nums text-slate-600 dark:text-slate-300">
                    Mediterranean to Mesopotamia · {Math.round(zoom * 100)}%
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(0.9, z - 0.25))}
                      aria-label="Zoom out"
                      className="rounded-lg border border-slate-300/80 dark:border-white/12 p-1.5 hover:border-[#3b82f6] cursor-pointer transition-colors"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(2.75, z + 0.25))}
                      aria-label="Zoom in"
                      className="rounded-lg border border-slate-300/80 dark:border-white/12 p-1.5 hover:border-[#3b82f6] cursor-pointer transition-colors"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      aria-label="Reset zoom"
                      className="rounded-lg border border-slate-300/80 dark:border-white/12 p-1.5 hover:border-[#3b82f6] cursor-pointer transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-auto p-2 flex items-center justify-center min-h-[320px] sm:min-h-[460px]">
                  <svg
                    viewBox="0 0 900 520"
                    style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
                    className="w-full h-auto transition-transform duration-200"
                    role="img"
                    aria-label="Interactive Biblical Atlas Map"
                  >
                    <rect width="900" height="520" fill="transparent" />
                    <path
                      d="M 40 25 L 115 45 L 125 110 L 95 130 L 65 80 Z"
                      className="fill-[#dce3ea] dark:fill-[#1b2332] stroke-slate-400/50 dark:stroke-white/15"
                      strokeWidth="1"
                    />
                    <path
                      d="M 225 90 L 325 78 L 335 160 L 295 205 L 265 170 L 245 125 Z"
                      className="fill-[#dce3ea] dark:fill-[#1b2332] stroke-slate-400/50 dark:stroke-white/15"
                      strokeWidth="1"
                    />
                    <path
                      d="M 365 110 L 650 90 L 875 130 L 885 450 L 790 460 L 720 420 L 635 450 L 585 495 L 470 495 L 500 410 L 575 375 L 585 265 L 405 215 L 365 170 Z"
                      className="fill-[#dce3ea] dark:fill-[#1b2332] stroke-slate-400/50 dark:stroke-white/15"
                      strokeWidth="1"
                    />
                    <path
                      d="M 675 180 Q 755 280 860 405"
                      fill="none"
                      className="stroke-[#60a5fa]/45 dark:stroke-[#3b82f6]/45"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M 730 165 Q 800 265 865 405"
                      fill="none"
                      className="stroke-[#60a5fa]/45 dark:stroke-[#3b82f6]/45"
                      strokeWidth="1.5"
                    />
                    <ellipse
                      cx={galileeSeaPt.x}
                      cy={galileeSeaPt.y}
                      rx="3.5"
                      ry="6"
                      className="fill-[#60a5fa]/70 dark:fill-[#2563eb]/75"
                    />
                    <ellipse
                      cx={deadSeaPt.x}
                      cy={deadSeaPt.y}
                      rx="4"
                      ry="11"
                      className="fill-[#60a5fa]/70 dark:fill-[#2563eb]/75"
                    />
                    <line
                      x1={galileeSeaPt.x}
                      y1={galileeSeaPt.y + 6}
                      x2={deadSeaPt.x}
                      y2={deadSeaPt.y - 11}
                      className="stroke-[#60a5fa]/70 dark:stroke-[#2563eb]/75"
                      strokeWidth="1.4"
                    />
                    <g className="stroke-slate-400/20 dark:stroke-white/8" strokeWidth="0.75">
                      {[120, 240, 360].map((y) => (
                        <line key={y} x1="0" y1={y} x2="900" y2={y} />
                      ))}
                      {[200, 450, 700].map((x) => (
                        <line key={x} x1={x} y1="0" x2={x} y2="520" />
                      ))}
                    </g>
                    <text
                      x="275"
                      y="340"
                      fontSize="12"
                      letterSpacing="4"
                      className="fill-slate-500/60 dark:fill-slate-400/40 italic font-display"
                    >
                      MEDITERRANEAN SEA
                    </text>
                    <text
                      x="720"
                      y="255"
                      fontSize="10"
                      letterSpacing="2"
                      className="fill-slate-500/60 dark:fill-slate-400/40 font-display"
                    >
                      MESOPOTAMIA
                    </text>
                    {showPaulRoute && paulJourneyCoords.length > 1 && (
                      <polyline
                        points={paulJourneyCoords.map((pt) => `${pt.x},${pt.y}`).join(" ")}
                        fill="none"
                        stroke="#d4af63"
                        strokeWidth="2.2"
                        strokeDasharray="5 4"
                      />
                    )}
                    {filtered.map((place) => {
                      const { x, y } = projectPoint(place.lat, place.lon);
                      const isActive = selected.id === place.id;
                      return (
                        <g
                          key={place.id}
                          onClick={() => handleSelectPlace(place)}
                          className="cursor-pointer"
                        >
                          {isActive && (
                            <circle
                              cx={x}
                              cy={y}
                              r={12}
                              className="fill-[#3b82f6]/20 dark:fill-[#60a5fa]/25"
                            />
                          )}
                          <circle
                            cx={x}
                            cy={y}
                            r={isActive ? 7 : 4.5}
                            className={
                              isActive
                                ? "fill-[#2563eb] dark:fill-[#60a5fa] stroke-white"
                                : "fill-[#9a7623] dark:fill-[#d4af63] stroke-white dark:stroke-[#090b10]"
                            }
                            strokeWidth="1.6"
                          />
                          <text
                            x={x + 8}
                            y={y + 3}
                            fontSize={isActive ? "10.5" : "9.2"}
                            fontWeight={isActive ? "700" : "500"}
                            className="fill-slate-800 dark:fill-slate-100 select-none"
                          >
                            {locale === "ml" ? place.ancientNameMl : place.ancientNameEn}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </>
            )}
          </div>

          {/* Live Google Maps Grounding Panel (gemini-4-hydrogen + googleMaps tool) */}
          <section className="surface-panel rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/10 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563eb] dark:text-[#60a5fa]">
                  {locale === "ml" ? "ഗൂഗിൾ മാപ്‌സ് തത്സമയ വിവരങ്ങൾ" : "Google Maps Grounding · Live Geographic Data"}
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {locale === "ml"
                    ? `${selected.ancientNameMl} — ആധുനിക സ്ഥലവിവരങ്ങൾ`
                    : `Explore ${selected.ancientNameEn} & Nearby Sites Today`}
                </h3>
              </div>

              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f6f7fa] dark:bg-[#090b10] p-1 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setGroundingBias("site")}
                  className={`rounded-lg px-2.5 py-1 cursor-pointer transition-colors ${
                    groundingBias === "site"
                      ? "bg-white dark:bg-[#19202e] text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {locale === "ml" ? "ബൈബിൾ സ്ഥലം" : "Site Coords"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGroundingBias("user");
                    requestUserLocation();
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 cursor-pointer transition-colors ${
                    groundingBias === "user"
                      ? "bg-white dark:bg-[#19202e] text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <LocateFixed className="h-3 w-3" />
                  <span>{locale === "ml" ? "എന്റെ സ്ഥാനം" : "My Location"}</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runMapsGrounding();
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={groundingQuery}
                onChange={(e) => setGroundingQuery(e.target.value)}
                placeholder={
                  locale === "ml"
                    ? `${selected.ancientNameMl} സമീപമുള്ള ചരിത്ര സ്മാരകങ്ങളോ സ്ഥലങ്ങളോ ചോദിക്കുക...`
                    : `Ask Maps about ${selected.modernName}, museums, or nearby landmarks...`
                }
                className="flex-1 min-w-0 w-full sm:min-w-[200px] rounded-xl border border-slate-300/80 dark:border-white/12 bg-[#f6f7fa] dark:bg-[#090b10] px-3 py-2 text-sm focus:border-[#3b82f6] focus:outline-none"
              />
              <VoiceMicButton
                locale={locale}
                compact
                onTranscript={(text) => {
                  setGroundingQuery(text);
                  runMapsGrounding(text);
                }}
                onError={(msg) => setGroundingError(msg)}
              />
              <button
                type="submit"
                disabled={groundingLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer transition-colors"
              >
                {groundingLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>
                  {groundingQuery.trim()
                    ? locale === "ml"
                      ? "അന്വേഷിക്കുക"
                      : "Ask Maps"
                    : locale === "ml"
                      ? "തത്സമയ വിവരങ്ങൾ നേടുക"
                      : `Inspect ${selected.ancientNameEn}`}
                </span>
              </button>
            </form>

            {groundingError && (
              <div className="rounded-xl border border-rose-300 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-200">
                <span className="flex-1 min-w-[180px] leading-relaxed">{groundingError}</span>
                <button
                  type="button"
                  disabled={groundingLoading}
                  onClick={() => void runMapsGrounding()}
                  className="rounded-lg border border-rose-400/50 bg-rose-600/10 hover:bg-rose-600/20 px-2.5 py-1 text-[11px] font-semibold cursor-pointer shrink-0 transition-colors"
                >
                  {locale === "ml" ? "വീണ്ടും ശ്രമിക്കുക" : "Retry"}
                </button>
              </div>
            )}

            {groundingResult && (
              <div className="space-y-3 border-t border-slate-200/80 dark:border-white/10 pt-3 text-sm">
                <div className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line text-xs sm:text-sm">
                  {groundingResult.summary}
                </div>

                {groundingResult.mapsLinks.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      {groundingResult.fallback
                        ? locale === "ml"
                          ? "ഗൂഗിൾ മാപ്‌സിൽ കാണുക"
                          : "Open in Google Maps"
                        : locale === "ml"
                          ? "ഗൂഗിൾ മാപ്‌സ് ലിങ്കുകൾ"
                          : "Verified Google Maps Sources"}
                    </p>
                    <ul className="space-y-2">
                      {groundingResult.mapsLinks.map((link, idx) => (
                        <li
                          key={`${link.uri}-${idx}`}
                          className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f6f7fa]/80 dark:bg-[#090b10]/70 p-2.5 space-y-1"
                        >
                          <a
                            href={link.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:underline"
                          >
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span>{link.title}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                          {link.reviewSnippets && link.reviewSnippets.length > 0 && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                              “{link.reviewSnippets[0]}”
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Complete Place Profile Dossier */}
        <section className="lg:col-span-4 surface-panel rounded-2xl overflow-hidden shadow-sm">
          <div className="relative h-44 overflow-hidden border-b border-slate-200/80 dark:border-white/10">
            <img
              src={selected.imageUrl}
              alt={selected.imageAltEn}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#090b10]/95 via-[#090b10]/35 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white space-y-0.5">
              <p className="text-[11px] font-semibold text-[#d4af63]">
                {selected.confidence} · {selected.country} · {selected.imageClassification}
              </p>
              <h2 className="font-display text-2xl font-semibold">
                {locale === "ml" ? selected.ancientNameMl : selected.ancientNameEn}
              </h2>
              <p className="text-xs text-slate-200">{selected.modernName}</p>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-4 lg:max-h-[540px] lg:overflow-y-auto">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f6f7fa]/80 dark:bg-[#090b10]/70 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {locale === "ml" ? "സ്ഥാനം" : "Coordinates"}
                </p>
                <p className="font-mono-tabular tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                  {selected.lat.toFixed(3)}° N, {selected.lon.toFixed(3)}° E
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f6f7fa]/80 dark:bg-[#090b10]/70 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {locale === "ml" ? "ഉയരം" : "Elevation"}
                </p>
                <p className="font-mono-tabular tabular-nums font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                  {selected.elevation}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              <strong className="text-slate-800 dark:text-slate-200">
                {locale === "ml" ? "മറ്റു പേരുകൾ: " : "Also Known As: "}
              </strong>
              {selected.alternateNames.join(" · ")}
            </p>

            <div className="border-t border-slate-200/80 dark:border-white/10 pt-3.5 space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                {contextMode === "ancient"
                  ? locale === "ml" ? "ബൈബിൾ ചരിത്ര പശ്ചാത്തലം" : "Biblical Context"
                  : locale === "ml" ? "പുരാവസ്തുശാസ്ത്ര തെളിവുകൾ" : "Archaeology & Modern Site"}
              </h3>
              <p>
                {contextMode === "ancient"
                  ? locale === "ml" ? selected.contextMl : selected.contextEn
                  : locale === "ml" ? selected.archaeologyMl : selected.archaeologyEn}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {contextMode === "ancient"
                  ? locale === "ml" ? selected.significanceMl : selected.significanceEn
                  : locale === "ml" ? selected.modernStatusMl : selected.modernStatusEn}
              </p>
            </div>

            {/* Key Events */}
            <div className="border-t border-slate-200/80 dark:border-white/10 pt-3.5 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                {locale === "ml" ? "പ്രധാന സംഭവങ്ങൾ" : "Key Biblical Events"}
              </h3>
              <div className="space-y-1.5">
                {selected.keyEvents.map((ev, idx) => (
                  <div key={idx} className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-slate-700 dark:text-slate-300">
                      {locale === "ml" ? ev.titleMl : ev.titleEn}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenBibleRef(ev.bookSlug, ev.chapter, ev.verse)}
                      className="font-mono-tabular font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:underline shrink-0 cursor-pointer"
                    >
                      {ev.ref}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Associated Biblical Figures */}
            {selected.associatedPeople.length > 0 && (
              <div className="border-t border-slate-200/80 dark:border-white/10 pt-3.5 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  {locale === "ml" ? "ബന്ധപ്പെട്ട വ്യക്തികൾ" : "Associated Biblical Figures"}
                </h3>
                <div className="space-y-1.5">
                  {selected.associatedPeople.map((person, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={!person.characterId || !onOpenCharacterProfile}
                      onClick={() => person.characterId && onOpenCharacterProfile?.(person.characterId)}
                      className="w-full rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f6f7fa]/70 dark:bg-[#090b10]/60 px-3 py-2 text-left flex items-center justify-between gap-2 hover:border-[#3b82f6] disabled:hover:border-slate-200/80 cursor-pointer disabled:cursor-default transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="h-3.5 w-3.5 text-[#9a7623] dark:text-[#d4af63] shrink-0" />
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {locale === "ml" ? person.nameMl : person.nameEn}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          · {locale === "ml" ? person.roleMl : person.roleEn}
                        </span>
                      </div>
                      {person.characterId && onOpenCharacterProfile && (
                        <span className="text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] shrink-0">→</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Key Scripture References & Deep Study */}
            <div className="border-t border-slate-200/80 dark:border-white/10 pt-3.5 space-y-3">
              <div className="flex flex-wrap gap-2.5">
                {selected.keyVerses.map((vk) => (
                  <button
                    key={vk}
                    type="button"
                    onClick={() => jumpToVerseKey(vk)}
                    className="font-mono-tabular text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:underline cursor-pointer"
                  >
                    {vk}
                  </button>
                ))}
              </div>
              {onOpenStudyMentor && (
                <button
                  type="button"
                  onClick={() => onOpenStudyMentor(selected.ancientNameEn)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#b8933c] dark:bg-[#d4af63] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#090b10] hover:brightness-110 cursor-pointer transition-all"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{locale === "ml" ? "ആഴത്തിലുള്ള സ്ഥലപഠനം" : "Study Place in Mentor"} →</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
