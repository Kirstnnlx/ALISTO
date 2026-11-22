
import { useEffect, useState } from "react";
import {
  CloudSun,
  Cloud,
  CloudDrizzle,
  CloudRain,
  CloudLightning,
  Sun,
  CloudFog,
  MapPin,
} from "lucide-react";

import FarmerFarmMap from "./FarmerFarmMap";

type FarmerDashboardCardsProps = {
  barangay: string | null;
  latitude: number | null;
  longitude: number | null;
};

type WeatherData = {
  temperature: number;
  weatherCode: number;
  isDay: boolean;
};

type WeatherStatus =
  | "loading"
  | "ready"
  | "error"
  | "no-location";

function getWeatherCondition(code: number): string {
  if (code === 0) return "Maaliwalas";
  if (code === 1) return "Bahagyang maaliwalas";
  if (code === 2) return "Bahagyang maulap";
  if (code === 3) return "Maulap";
  if (code === 45 || code === 48) return "Mahamog";
  if (code >= 51 && code <= 57) return "May ambon";
  if (code >= 61 && code <= 67) return "Maulan";
  if (code >= 71 && code <= 77) return "May niyebe";
  if (code >= 80 && code <= 82) return "May pag-ulan";
  if (code >= 85 && code <= 86) return "May niyebe";
  if (code >= 95) return "May pagkulog at pagkidlat";

  return "Hindi matukoy";
}

function WeatherIcon({
  code,
  isDay,
}: {
  code: number;
  isDay: boolean;
}) {
  const className =
    "h-11 w-11 shrink-0 sm:h-[60px] sm:w-[60px]";

  if (code === 0) {
    return isDay ? (
      <Sun
        className={`${className} text-[#D9A23E]`}
        strokeWidth={1.5}
      />
    ) : (
      <Cloud
        className={`${className} text-[#8B91A9]`}
        strokeWidth={1.5}
      />
    );
  }

  if (code <= 2) {
    return (
      <CloudSun
        className={`${className} text-[#D9A23E]`}
        strokeWidth={1.5}
      />
    );
  }

  if (code === 3) {
    return (
      <Cloud
        className={`${className} text-[#8B91A9]`}
        strokeWidth={1.5}
      />
    );
  }

  if (code === 45 || code === 48) {
    return (
      <CloudFog
        className={`${className} text-[#8B91A9]`}
        strokeWidth={1.5}
      />
    );
  }

  if (code >= 51 && code <= 57) {
    return (
      <CloudDrizzle
        className={`${className} text-[#6D9DB0]`}
        strokeWidth={1.5}
      />
    );
  }

  if (code >= 95) {
    return (
      <CloudLightning
        className={`${className} text-[#A66F66]`}
        strokeWidth={1.5}
      />
    );
  }

  return (
    <CloudRain
      className={`${className} text-[#6D9DB0]`}
      strokeWidth={1.5}
    />
  );
}

export default function FarmerDashboardCards({
  barangay,
  latitude,
  longitude,
}: FarmerDashboardCardsProps) {
  const location = barangay?.trim();

  const [weather, setWeather] =
    useState<WeatherData | null>(null);

  const [weatherStatus, setWeatherStatus] =
    useState<WeatherStatus>("loading");

  const validCoordinates =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  useEffect(() => {
    if (!validCoordinates) {
      setWeather(null);
      setWeatherStatus("no-location");
      return;
    }

    const controller = new AbortController();

    async function loadWeather() {
      setWeather(null);
      setWeatherStatus("loading");

      try {
        const params = new URLSearchParams({
          latitude: String(latitude),
          longitude: String(longitude),
          current:
            "temperature_2m,weather_code,is_day",
          timezone: "Asia/Manila",
        });

        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Weather request failed");
        }

        const data = await response.json();
        const current = data.current;

        if (
          !current ||
          typeof current.temperature_2m !== "number" ||
          typeof current.weather_code !== "number" ||
          typeof current.is_day !== "number"
        ) {
          throw new Error("Invalid weather response");
        }

        if (controller.signal.aborted) return;

        setWeather({
          temperature: current.temperature_2m,
          weatherCode: current.weather_code,
          isDay: current.is_day === 1,
        });

        setWeatherStatus("ready");
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error(
          "Failed to load weather:",
          error
        );

        setWeatherStatus("error");
      }
    }

    void loadWeather();

    return () => controller.abort();
  }, [latitude, longitude, validCoordinates]);

  return (
    <div className="mt-6 pb-5 sm:mt-8 sm:pb-7">
      <section aria-label="Buod ng kalagayan ng sakahan">
        {/* WEATHER + LOCATION CARD */}
        <article
          className="relative overflow-hidden rounded-[12px] border border-[#D8CCB8] bg-[#FFFDF7] transition-shadow duration-300"
          style={{
            boxShadow:
              "0 6px 12px rgba(73, 61, 80, 0.10), 0 18px 40px rgba(73, 61, 80, 0.24)",
          }}
        >
          {/* WEATHER + LOCATION INFORMATION */}
          <div className="grid grid-cols-2 items-center gap-3 px-4 py-5 sm:gap-8 sm:px-7 sm:py-7">
            {/* WEATHER */}
            <div className="flex min-w-0 flex-col justify-center">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.09em] text-[#92774F] sm:text-xs">
                Lagay ng Panahon
              </p>

              {weatherStatus === "ready" && weather ? (
                <>
                  <div className="flex items-center gap-2 sm:gap-4">
                    <WeatherIcon
                      code={weather.weatherCode}
                      isDay={weather.isDay}
                    />

                    <p className="font-[family-name:var(--font-display)] text-[clamp(28px,6.5vw,58px)] font-extrabold leading-none tracking-tight text-[#493D50]">
                      {Math.round(weather.temperature)}°C
                    </p>
                  </div>

                  <p className="mt-3 text-xs leading-5 text-[#795D44] sm:text-sm">
                    {getWeatherCondition(
                      weather.weatherCode
                    )}
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 sm:gap-4">
                    <CloudSun
                      size={43}
                      strokeWidth={1.5}
                      className="shrink-0 text-[#D9A23E] sm:h-[60px] sm:w-[60px]"
                    />

                    <p className="font-[family-name:var(--font-display)] text-[clamp(28px,6.5vw,58px)] font-extrabold leading-none text-[#493D50]">
                      —°
                    </p>
                  </div>

                  <p
                    role="status"
                    className="mt-3 text-xs leading-5 text-[#795D44] sm:text-sm"
                  >
                    {weatherStatus === "loading"
                      ? "Kinukuha ang panahon..."
                      : weatherStatus === "no-location"
                        ? "Walang lokasyon ng sakahan"
                        : "Hindi makuha ang panahon"}
                  </p>
                </>
              )}
            </div>

            {/* LOCATION */}
            <div className="flex min-w-0 flex-col justify-center border-l border-[#E9DFD0] pl-3 sm:pl-7">
              <div className="flex min-w-0 items-center gap-2">
                <MapPin
                  size={19}
                  className="shrink-0 text-[#A66F66]"
                />

                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#92774F]">
                    Lokasyon ng Sakahan
                  </p>

                  <p className="mt-1 break-words text-sm font-bold text-[#493D50] sm:text-base">
                    {location || "Hindi pa nakatala"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* INTERACTIVE LEAFLET MAP */}
          <div className="relative border-t border-[#E2E5D5]">
            <div className="h-[200px] w-full sm:h-[270px] lg:h-[320px]">
              <FarmerFarmMap
                barangay={barangay}
                latitude={latitude}
                longitude={longitude}
              />
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}
