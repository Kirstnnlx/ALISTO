
import { MapPin, Maximize2, Minus, Plus } from "lucide-react";
import { useState } from "react";

type FarmerFarmMapProps = {
  barangay?: string | null;
};

export default function FarmerFarmMap({
  barangay,
}: FarmerFarmMapProps) {
  const [zoom, setZoom] = useState(1);

  const zoomIn = () => {
    setZoom((current) => Math.min(current + 0.15, 1.6));
  };

  const zoomOut = () => {
    setZoom((current) => Math.max(current - 0.15, 1));
  };

  return (
    <div
      aria-label="Ilustrasyon ng mapa ng sakahan"
      className="relative h-[260px] overflow-hidden rounded-[24px] border border-[#C9D6BC] bg-[#DCE8CF] sm:h-[310px] lg:h-full lg:min-h-[300px]"
    >
      {/* Decorative map */}
      <div
        aria-hidden="true"
        className="absolute inset-0 origin-center transition-transform duration-300"
        style={{
          transform: `scale(${zoom})`,
        }}
      >
        <svg
          viewBox="0 0 600 420"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          {/* Base */}
          <rect width="600" height="420" fill="#DFE9D3" />

          {/* Agricultural fields */}
          <path
            d="M0 0H245L208 135L0 160Z"
            fill="#B8D5A2"
          />
          <path
            d="M245 0H600V118L405 160L208 135Z"
            fill="#C9DEA9"
          />
          <path
            d="M0 160L208 135L245 280L0 315Z"
            fill="#A9C88D"
          />
          <path
            d="M208 135L405 160L440 305L245 280Z"
            fill="#BFD79F"
          />
          <path
            d="M405 160L600 118V330L440 305Z"
            fill="#A5C68D"
          />
          <path
            d="M0 315L245 280L440 305L600 330V420H0Z"
            fill="#C9DDAE"
          />

          {/* Field lines */}
          <g
            fill="none"
            stroke="#8DB17A"
            strokeWidth="2"
            opacity="0.65"
          >
            <path d="M45 10L5 150" />
            <path d="M95 10L55 145" />
            <path d="M145 10L105 140" />
            <path d="M195 10L155 135" />
            <path d="M270 10L245 140" />
            <path d="M330 10L315 145" />
            <path d="M390 10L385 155" />
            <path d="M455 10L460 145" />
            <path d="M520 10L535 135" />
            <path d="M10 215L210 180" />
            <path d="M10 265L225 230" />
            <path d="M245 190L415 215" />
            <path d="M255 235L425 260" />
            <path d="M450 200L600 165" />
            <path d="M450 255L600 220" />
            <path d="M10 365L230 325" />
            <path d="M270 340L435 355" />
            <path d="M460 370L600 385" />
          </g>

          {/* Roads */}
          <path
            d="M-40 340C90 310 145 260 255 215C370 165 445 120 640 80"
            fill="none"
            stroke="#F9F8ED"
            strokeWidth="30"
          />
          <path
            d="M-40 340C90 310 145 260 255 215C370 165 445 120 640 80"
            fill="none"
            stroke="#E7D8BC"
            strokeWidth="2"
            strokeDasharray="10 12"
          />

          <path
            d="M340 -30C325 75 345 175 390 245C425 305 455 360 485 450"
            fill="none"
            stroke="#F9F8ED"
            strokeWidth="22"
          />

          {/* Waterway */}
          <path
            d="M-20 65C80 95 110 75 175 105C230 130 255 110 305 125"
            fill="none"
            stroke="#9BC9CF"
            strokeWidth="11"
            opacity="0.85"
          />

          {/* Small buildings */}
          <g fill="#E6C6A7" stroke="#FFFFFF" strokeWidth="3">
            <rect x="90" y="180" width="25" height="20" rx="3" />
            <rect x="120" y="195" width="18" height="18" rx="3" />
            <rect x="470" y="170" width="28" height="22" rx="3" />
            <rect x="505" y="180" width="20" height="17" rx="3" />
          </g>
        </svg>
      </div>

      {/* Map heading */}
      <div className="absolute left-4 top-4 z-10 rounded-xl border border-white/80 bg-white/90 px-3 py-2 shadow-sm backdrop-blur-sm">
        <p className="text-xs font-bold text-[#493D50]">
          Mapa ng Sakahan
        </p>
        <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-[#665B49]">
          {barangay?.trim() || "Lokasyon ng sakahan"}
        </p>
      </div>

      {/* Farm marker */}
      <div className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
        <span className="rounded-full border-[3px] border-white bg-[#A66F66] p-3 text-white shadow-[0_6px_18px_rgba(73,61,80,0.25)]">
          <MapPin size={24} strokeWidth={2.2} />
        </span>

        <span className="mt-2 whitespace-nowrap rounded-lg bg-white/95 px-3 py-1.5 text-xs font-bold text-[#493D50] shadow-sm">
          Aking Sakahan
        </span>
      </div>

      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 z-10 flex flex-col overflow-hidden rounded-xl border border-[#D6DDCB] bg-white shadow-sm">
        <button
          type="button"
          onClick={zoomIn}
          disabled={zoom >= 1.6}
          aria-label="Palakihin ang mapa"
          className="flex h-10 w-10 items-center justify-center text-[#493D50] hover:bg-[#F1F2E1] disabled:opacity-40"
        >
          <Plus size={19} />
        </button>

        <span className="h-px bg-[#E6E6DE]" />

        <button
          type="button"
          onClick={zoomOut}
          disabled={zoom <= 1}
          aria-label="Paliitin ang mapa"
          className="flex h-10 w-10 items-center justify-center text-[#493D50] hover:bg-[#F1F2E1] disabled:opacity-40"
        >
          <Minus size={19} />
        </button>
      </div>

      {/* Preview label */}
      <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-[11px] font-medium text-[#665B49] backdrop-blur-sm">
        <Maximize2 size={14} />
        Ilustrasyon ng mapa
      </div>
    </div>
  );
}
