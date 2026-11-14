
import {
  AlertTriangle,
  CloudSun,
  Droplets,
  Leaf,
  MapPin,
  Sprout,
  Wind,
} from "lucide-react";

import FarmerFarmMap from "./FarmerFarmMap";
import FarmerAdvisories from "./FarmerAdvisories";

type FarmerDashboardCardsProps = {
  barangay: string | null;
};

// ======================================
// TEMPORARY FRONTEND DATA
// Backend integration comes later.
// ======================================

const weather = {
  temperature: 30,
  condition: "Bahagyang maulap",
  humidity: 76,
  windSpeed: 12,
};

export default function FarmerDashboardCards({
  barangay,
}: FarmerDashboardCardsProps) {
  const location = barangay?.trim();

  return (
    <div className="mt-8 space-y-16 sm:space-y-20">
      {/* =====================================
          FARM OVERVIEW
          ===================================== */}
      <section aria-label="Buod ng kalagayan ng sakahan">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          {/* LEFT: FARM MAP */}
          <div className="lg:col-span-5">
            <FarmerFarmMap barangay={barangay} />
          </div>

          {/* MIDDLE: WEATHER */}
          <article className="flex flex-col justify-center rounded-[24px] bg-[#FFF9F0] p-6 shadow-[0_8px_22px_rgba(73,61,80,0.045)] lg:col-span-3 lg:p-5 xl:p-6">
            <div className="flex items-center gap-2">
              <CloudSun
                size={23}
                className="text-[#D9A23E]"
                strokeWidth={1.8}
              />

              <h3 className="text-sm font-bold text-[#493D50]">
                Lagay ng Panahon
              </h3>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <CloudSun
                size={58}
                strokeWidth={1.5}
                className="shrink-0 text-[#D9A23E]"
              />

              <div>
                <p className="font-[family-name:var(--font-display)] text-[42px] font-extrabold leading-none text-[#493D50]">
                  {weather.temperature}°C
                </p>

                <p className="mt-2 text-xs text-[#665B49]">
                  {weather.condition}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3 text-xs text-[#665B49]">
              <div className="flex items-center gap-2">
                <Droplets
                  size={17}
                  className="shrink-0 text-[#617D30]"
                />
                <span>
                  Halumigmig: {weather.humidity}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Wind
                  size={17}
                  className="shrink-0 text-[#617D30]"
                />
                <span>
                  Bilis ng Hangin: {weather.windSpeed} km/h
                </span>
              </div>
            </div>
          </article>

          {/* RIGHT: FARM INFORMATION */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-4 lg:grid-cols-1">
            {/* LOCATION */}
            <article className="flex min-w-0 items-center gap-4 rounded-[20px] bg-[#FFF9F0] px-5 py-4 shadow-[0_6px_18px_rgba(73,61,80,0.04)]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] bg-[#E8F0DB] text-[#617D30]">
                <MapPin size={26} strokeWidth={2} />
              </span>

              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#493D50]">
                  Lokasyon
                </h3>

                <p className="mt-1 break-words text-sm text-[#665B49]">
                  {location || "Lokasyon ng sakahan"}
                </p>
              </div>
            </article>

            {/* POSSIBLE THREATS */}
            <article className="flex min-w-0 items-center gap-4 rounded-[20px] bg-[#FFF9F0] px-5 py-4 shadow-[0_6px_18px_rgba(73,61,80,0.04)]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] bg-[#FFF0D5] text-[#C18A35]">
                <AlertTriangle size={25} strokeWidth={1.9} />
              </span>

              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#493D50]">
                  Posibleng Banta
                </h3>

                <p className="mt-1 text-sm text-[#665B49]">
                  Wala pang datos ng babala
                </p>
              </div>
            </article>

            {/* PRIMARY CROP */}
            <article className="flex min-w-0 items-center gap-4 rounded-[20px] bg-[#FFF9F0] px-5 py-4 shadow-[0_6px_18px_rgba(73,61,80,0.04)]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] bg-[#E8F0DB] text-[#617D30]">
                <Sprout size={26} strokeWidth={1.9} />
              </span>

              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#493D50]">
                  Pangunahing Pananim
                </h3>

                <p className="mt-1 text-sm text-[#665B49]">
                  Palay
                </p>
              </div>
            </article>
          </div>
        </div>

        <p className="mt-3 text-xs text-[#8B806E]">
          Ang mapa, panahon, at pangunahing pananim ay
          may pansamantalang impormasyon para sa disenyo.
        </p>
      </section>

      {/* =====================================
          ADVISORIES
          ===================================== */}
      <FarmerAdvisories />

      {/* =====================================
          DECORATIVE DIVIDER
          ===================================== */}
      <div
        aria-hidden="true"
        className="flex items-center justify-center gap-3 pb-2 text-[#78885D]"
      >
        <span className="h-px w-16 bg-[#C9D4B8]" />
        <Leaf size={23} strokeWidth={1.5} />
        <span className="h-px w-16 bg-[#C9D4B8]" />
      </div>
    </div>
  );
}
