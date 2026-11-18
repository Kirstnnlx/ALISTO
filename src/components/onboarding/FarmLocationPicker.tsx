import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Check, LocateFixed, MapPin, MapPinned, Navigation } from "lucide-react";

export type Coords = { latitude: number; longitude: number } | null;

type FarmLocationPickerProps = {
  value: Coords;
  onChange: (coords: { latitude: number; longitude: number }) => void;
  error?: string;
};

const BATANGAS_CITY_CENTER: [number, number] = [13.7565, 121.0583];
const DEFAULT_ZOOM = 13;

const farmPinIcon = L.divIcon({
  className: "alisto-farm-pin",
  html: `
    <div style="display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); cursor: grab;">
      <div style="background-color: #A66F66; color: white; padding: 7px; border-radius: 9999px; box-shadow: 0 6px 16px rgba(73,61,80,0.35); border: 2.5px solid white;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      </div>
      <div style="margin-top: 4px; background: rgba(255,255,255,0.96); font-size: 11px; font-weight: 800; color: #493D50; padding: 2px 8px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.14); white-space: nowrap; border: 1px solid #E8E2D9;">
        Aking Sakahan
      </div>
    </div>
  `,
  iconSize: [0, 0],
  iconAnchor: [0, 0],
});

export default function FarmLocationPicker({
  value,
  onChange,
  error,
}: FarmLocationPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  // initialize Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialCenter: [number, number] = value
      ? [value.latitude, value.longitude]
      : BATANGAS_CITY_CENTER;

    const initialZoom = value ? 15 : DEFAULT_ZOOM;

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    L.control
      .zoom({
        position: "bottomright",
      })
      .addTo(map);

    if (value) {
      const marker = L.marker([value.latitude, value.longitude], {
        icon: farmPinIcon,
        draggable: true,
      }).addTo(map);

      marker.on("dragend", (e) => {
        const pos = (e.target as L.Marker).getLatLng();
        onChange({ latitude: pos.lat, longitude: pos.lng });
      });

      markerRef.current = marker;
    }

    map.on("click", (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      onChange({ latitude: lat, longitude: lng });

      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        const newMarker = L.marker([lat, lng], {
          icon: farmPinIcon,
          draggable: true,
        }).addTo(map);

        newMarker.on("dragend", (dragEvent) => {
          const pos = (dragEvent.target as L.Marker).getLatLng();
          onChange({ latitude: pos.lat, longitude: pos.lng });
        });

        markerRef.current = newMarker;
      }
    });

    mapInstanceRef.current = map;

    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !value) return;

    const map = mapInstanceRef.current;
    const targetLatLng: [number, number] = [value.latitude, value.longitude];

    if (markerRef.current) {
      markerRef.current.setLatLng(targetLatLng);
    } else {
      const newMarker = L.marker(targetLatLng, {
        icon: farmPinIcon,
        draggable: true,
      }).addTo(map);

      newMarker.on("dragend", (e) => {
        const pos = (e.target as L.Marker).getLatLng();
        onChange({ latitude: pos.lat, longitude: pos.lng });
      });

      markerRef.current = newMarker;
    }

    map.flyTo(targetLatLng, 16, { duration: 1.2 });
  }, [value]);

  function handleUseGps() {
    if (!navigator.geolocation) {
      setGeoError("Hindi sinusuportahan ng iyong device ang GPS.");
      return;
    }

    setIsLocating(true);
    setGeoError("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        onChange(coords);
        setIsLocating(false);
      },
      (err) => {
        console.warn("Geolocation error:", err);
        setGeoError(
          "Hindi makuha ang lokasyon gamit ang GPS. I-click o i-tap nang direkta sa mapa upang maglagay ng pin."
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  return (
    <div className="space-y-3">
      {/* top action bar: GPS auto-detect + instructions */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-alisto-earth">
          Gamitin ang GPS o <strong>i-click ang mapa</strong> upang ituro ang eksaktong sakahan.
        </p>

        <button
          type="button"
          onClick={handleUseGps}
          disabled={isLocating}
          className="inline-flex items-center justify-center gap-2 rounded-xl border 
          border-alisto-primary bg-white px-3.5 py-2 text-xs font-bold text-alisto-primary 
          shadow-xs transition hover:bg-alisto-primary hover:text-white disabled:opacity-60"
        >
          {isLocating ? (
            <LocateFixed size={16} className="animate-spin text-alisto-terracotta" />
          ) : (
            <Navigation size={15} />
          )}
          <span>{isLocating ? "Hinahanap ang lokasyon..." : "Gamitin ang GPS Ko"}</span>
        </button>
      </div>

      {/* interactive map canvas */}
      <div
        className={`relative overflow-hidden rounded-2xl border-2 transition-colors ${error
          ? "border-alisto-danger"
          : value
            ? "border-alisto-leaf"
            : "border-alisto-stepper-line"
          } bg-[#EAE5DE] shadow-inner`}
      >
        <div
          ref={mapContainerRef}
          className="h-64 w-full sm:h-72 lg:h-80"
          style={{ minHeight: "260px" }}
        />

        {/* map overlay hint */}
        <div className="pointer-events-none absolute left-3 top-3 z-[400] flex items-center gap-2 rounded-xl bg-white/92 px-3 py-1.5 text-[11px] font-bold text-alisto-primary shadow-xs backdrop-blur-xs">
          <MapPin size={14} className="text-alisto-terracotta" />
          <span>I-tap o i-drag ang pin sa iyong bukid</span>
        </div>
      </div>

      {/* confirmed coordinates status bar */}
      {value ? (
        <div className="flex items-center justify-between rounded-xl bg-[#EBF2DD] px-3.5 py-2.5 text-xs text-alisto-primary">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-alisto-leaf text-white">
              <Check size={13} strokeWidth={3} />
            </span>
            <span className="font-semibold text-alisto-leaf">
              Lokasyon ng Sakahan:
            </span>
            <span className="font-mono text-xs font-medium text-alisto-earth">
              {value.latitude.toFixed(5)}° N, {value.longitude.toFixed(5)}° E
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl bg-alisto-bubble-bg border border-alisto-bubble-border px-3.5 py-2 text-xs text-alisto-earth">
          <MapPinned size={16} className="text-alisto-terracotta shrink-0" />
          <span>Wala pang napipiling lokasyon sa mapa.</span>
        </div>
      )}

      {/* geolocation error */}
      {geoError && (
        <p role="alert" className="text-xs font-medium text-alisto-danger">
          {geoError}
        </p>
      )}

      {/* field validation error */}
      {error && (
        <p role="alert" className="text-xs font-medium text-alisto-danger">
          {error}
        </p>
      )}
    </div>
  );
}
