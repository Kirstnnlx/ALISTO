import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";

import "leaflet/dist/leaflet.css";

type FarmerFarmMapProps = {
  barangay?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

// CUSTOM FARM LOCATION MARKER

const farmMarkerIcon = L.divIcon({
  className: "alisto-map-marker",
  html: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="40"
      height="50"
      viewBox="0 0 40 50"
      fill="none"
      style="
        display: block;
        overflow: visible;
        filter: drop-shadow(1px 3px 3px rgba(60, 32, 32, 0.30));
      "
    >
      <defs>
        <linearGradient
          id="alistoRedPin"
          x1="4"
          y1="3"
          x2="36"
          y2="44"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stop-color="#FF5145"/>
          <stop offset="50%" stop-color="#E52F2B"/>
          <stop offset="100%" stop-color="#A91822"/>
        </linearGradient>
      </defs>

      <!-- Main pin body -->
      <path
        d="M20 48C15 41 3 31 3 18A17 17 0 0 1 37 18C37 31 25 41 20 48Z"
        fill="url(#alistoRedPin)"
        stroke="#FFFFFF"
        stroke-width="1.8"
        stroke-linejoin="round"
      />

      <!-- Natural side shading -->
      <path
        d="M20 45Q34 27 34 18Q34 6 25 3Q31 13 28 25Z"
        fill="#961924"
        opacity="0.25"
      />

      <!-- Glossy highlight -->
      <path
        d="M9 15Q11 7 20 6"
        stroke="#FFB9AD"
        stroke-width="3"
        stroke-linecap="round"
      />

      <!-- Recessed center -->
      <circle
        cx="20"
        cy="18"
        r="8"
        fill="#AE2024"
      />

      <!-- White center -->
      <circle
        cx="20"
        cy="17"
        r="6.5"
        fill="#FFFFFF"
      />
    </svg>
  `,
  iconSize: [40, 50],
  iconAnchor: [20, 48],
  popupAnchor: [0, -46],
});

// SCOPED LEAFLET STYLING
const mapStyles = `
  .alisto-farm-map .leaflet-container {
    background: #F1EFEA;
    font-family: inherit;
  }

  .alisto-farm-map .leaflet-control-zoom {
    overflow: hidden;
    border: 1px solid #D6C8B9;
    border-radius: 8px;
    box-shadow: none;
  }

  .alisto-farm-map .leaflet-control-zoom a {
    width: 32px;
    height: 32px;
    line-height: 32px;
    background: #FFFFFF;
    color: #493548;
    font-size: 21px;
    font-weight: 500;
    transition: background-color 150ms ease;
  }

  .alisto-farm-map .leaflet-control-zoom a:first-child {
    border-bottom: 1px solid #E5DCD0;
  }

  .alisto-farm-map .leaflet-control-zoom a:hover {
    background: #F2EDF2;
  }

  .alisto-farm-map .leaflet-control-zoom a:focus-visible {
    outline: 2px solid #493548;
    outline-offset: -3px;
  }

  .alisto-farm-map .leaflet-control-zoom a.leaflet-disabled {
    color: #B8AFB7;
    background: #F8F6F5;
  }

  .alisto-farm-map .alisto-farm-marker {
    background: transparent;
    border: none;
    filter: drop-shadow(0 2px 3px rgba(57, 44, 61, 0.18));
  }

  .alisto-farm-map .leaflet-popup-content-wrapper {
    border: 1px solid #D6C8B9;
    border-radius: 10px;
    background: #FFFFFF;
    color: #392C3D;
    box-shadow: 0 3px 12px rgba(57, 44, 61, 0.10);
  }

  .alisto-farm-map .leaflet-popup-content {
    margin: 12px 28px 12px 14px;
    line-height: 1.5;
  }

  .alisto-farm-map .leaflet-popup-content p {
    margin: 0;
  }

  .alisto-farm-map .leaflet-popup-tip {
    background: #FFFFFF;
    box-shadow: none;
  }

  .alisto-farm-map .leaflet-popup-close-button {
    color: #796078;
  }
`;

// KEEP MAP RESPONSIVE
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

// UPDATE MAP WHEN FARM COORDINATES CHANGE
function MapPositionUpdater({
  position,
  zoom,
}: {
  position: [number, number];
  zoom: number;
}) {
  const map = useMap();
  const [latitude, longitude] = position;

  useEffect(() => {
    map.setView([latitude, longitude], zoom, {
      animate: false,
    });
  }, [map, latitude, longitude, zoom]);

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

  const location = barangay?.trim() || "Hindi pa nakatala";

  const position: [number, number] = hasCoordinates
    ? [latitude, longitude]
    : [12.8797, 121.774];

  const zoom = hasCoordinates ? 15 : 5;

  return (
    <div
      className="
        alisto-farm-map
        relative h-full min-h-[180px]
        w-full overflow-hidden
        bg-[#F1EFEA]
      "
    >
      <style>{mapStyles}</style>

      {/* INTERACTIVE MAP */}
      <MapContainer
        center={position}
        zoom={zoom}
        scrollWheelZoom={false}
        zoomControl={true}
        className="z-0 h-full min-h-[180px] w-full"
      >
        {/* OPENSTREETMAP TILES */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapResizeHandler />

        <MapPositionUpdater position={position} zoom={zoom} />

        {/* REGISTERED FARM LOCATION */}
        {hasCoordinates && (
          <Marker
            position={position}
            icon={farmMarkerIcon}
            title="Lokasyon ng Sakahan"
          >
            <Popup>
              <div>
                <p className="text-[11px] font-medium text-[#756353]">
                  Aking Sakahan
                </p>

                <p className="text-[14px] font-bold text-[#493548]">
                  {location}
                </p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* MISSING LOCATION NOTICE */}
      {!hasCoordinates && (
        <div
          className="
            pointer-events-none
            absolute bottom-7 left-3 right-3
            z-[400]
            rounded-[10px]
            border border-[#D6C8B9]
            bg-white/95
            px-3 py-2.5
          "
        >
          <p className="text-[12px] font-semibold text-[#493548]">
            Wala pang lokasyon ng sakahan
          </p>

          <p className="mt-1 text-[11px] leading-snug text-[#756353]">
            Hindi pa nakatala ang lokasyon ng iyong sakahan.
          </p>
        </div>
      )}
    </div>
  );
}
