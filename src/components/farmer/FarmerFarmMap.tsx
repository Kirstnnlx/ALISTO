
import { useEffect } from "react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import L from "leaflet";

import "leaflet/dist/leaflet.css";

type FarmerFarmMapProps = {
  barangay?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

const farmMarkerIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      display:flex;
      align-items:center;
      justify-content:center;
      width:36px;
      height:36px;
      border:3px solid white;
      border-radius:50%;
      background:#A66F66;
      box-shadow:0 4px 14px rgba(73,61,80,0.25);
    ">
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="white"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/>
        <circle cx="12" cy="10" r="2.5"/>
      </svg>
    </div>
  `,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -20],
});

function MapResizeHandler() {
  const map = useMap();

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });

    observer.observe(map.getContainer());

    const frame = requestAnimationFrame(() => {
      map.invalidateSize();
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [map]);

  return null;
}

function MapPositionUpdater({
  position,
}: {
  position: [number, number];
}) {
  const map = useMap();

  useEffect(() => {
    map.setView(position, 15);
  }, [map, position[0], position[1]]);

  return null;
}

export default function FarmerFarmMap({
  barangay,
  latitude,
  longitude,
}: FarmerFarmMapProps) {
  const hasCoordinates =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  const position: [number, number] = hasCoordinates
    ? [latitude, longitude]
    : [12.8797, 121.774];

  return (
    <div className="relative h-full min-h-[180px] w-full overflow-hidden bg-[#E8EDCE]">
      <MapContainer
        center={position}
        zoom={hasCoordinates ? 15 : 5}
        scrollWheelZoom={false}
        zoomControl={true}
        className="z-0 h-full min-h-[180px] w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapResizeHandler />

        {hasCoordinates && (
          <>
            <MapPositionUpdater position={position} />

            <Marker position={position} icon={farmMarkerIcon}>
              <Popup>
                <strong>Aking Sakahan</strong>
                <div>
                  {barangay?.trim() || "Lokasyon ng sakahan"}
                </div>
              </Popup>
            </Marker>
          </>
        )}
      </MapContainer>

      {!hasCoordinates && (
        <div className="pointer-events-none absolute left-3 top-3 z-[400] max-w-[230px] rounded-xl bg-white/95 px-3 py-2 shadow-sm">
          <p className="text-xs font-bold text-[#493D50]">
            Wala pang lokasyon ng sakahan
          </p>
          <p className="mt-1 text-[11px] leading-snug text-[#665B49]">
            Kailangan ang lokasyon upang maipakita ang iyong sakahan sa mapa.
          </p>
        </div>
      )}
    </div>
  );
}
