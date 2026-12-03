import { useEffect, useState } from "react";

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

type WeatherStatus = "loading" | "ready" | "error" | "no-location";

// WEATHER IMAGE DIRECTORY
const WEATHER_IMAGES = "/images/weather";

// WEATHER CONDITION LABELS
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
  if (code >= 95) return "May kulog at kidlat";

  return "Hindi matukoy";
}

// AUTOMATIC WEATHER BACKGROUND
function getWeatherBackground(code: number, isDay: boolean): string | null {
  // Clear weather at night
  if (!isDay && (code === 0 || code === 1)) {
    return null;
  }

  // Sunny
  if (code === 0) {
    return `${WEATHER_IMAGES}/sunny.webp`;
  }

  // Partly cloudy
  if (code === 1 || code === 2) {
    return `${WEATHER_IMAGES}/partly-cloudy.webp`;
  }

  // Cloudy
  if (code === 3) {
    return `${WEATHER_IMAGES}/cloudy.webp`;
  }

  // Foggy
  if (code === 45 || code === 48) {
    return `${WEATHER_IMAGES}/foggy.webp`;
  }

  // Drizzle, rain, and rain showers
  if (
    (code >= 51 && code <= 57) ||
    (code >= 61 && code <= 67) ||
    (code >= 80 && code <= 82)
  ) {
    return `${WEATHER_IMAGES}/rainy.webp`;
  }

  // Thunderstorm
  if (code === 95 || code === 96 || code === 99) {
    return `${WEATHER_IMAGES}/thunderstorm.webp`;
  }

  // Unsupported weather conditions
  return null;
}

export default function FarmerDashboardCards({
  barangay,
  latitude,
  longitude,
}: FarmerDashboardCardsProps) {
  const location = barangay?.trim();

  const [weather, setWeather] = useState<WeatherData | null>(null);

  const [weatherStatus, setWeatherStatus] = useState<WeatherStatus>("loading");

  // VALIDATE FARM COORDINATES
  const validCoordinates =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  // FETCH WEATHER DATA
  useEffect(() => {
    if (!validCoordinates) {
      setWeather(null);
      setWeatherStatus("no-location");
      return;
    }

    const controller = new AbortController();
    let isFetching = false;

    setWeather(null);
    setWeatherStatus("loading");

    async function loadWeather() {
      if (isFetching || controller.signal.aborted) {
        return;
      }

      isFetching = true;

      try {
        const params = new URLSearchParams({
          latitude: String(latitude),
          longitude: String(longitude),
          current: "temperature_2m,weather_code,is_day",
          timezone: "Asia/Manila",
        });

        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
          {
            signal: controller.signal,
          },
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
          typeof current.is_day !== "number" ||
          !Number.isFinite(current.temperature_2m) ||
          !Number.isFinite(current.weather_code)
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

        console.error("Failed to load weather:", error);

        setWeather(null);
        setWeatherStatus("error");
      } finally {
        isFetching = false;
      }
    }

    // Load weather immediately
    void loadWeather();

    // Refresh every 15 minutes
    const refreshInterval = window.setInterval(
      () => {
        void loadWeather();
      },
      15 * 60 * 1000,
    );

    return () => {
      controller.abort();
      window.clearInterval(refreshInterval);
    };
  }, [latitude, longitude, validCoordinates]);

  const hasWeather = weatherStatus === "ready" && weather !== null;

  // SELECT BACKGROUND USING ACTUAL WEATHER CONDITION
  const weatherBackground =
    hasWeather && weather
      ? getWeatherBackground(weather.weatherCode, weather.isDay)
      : null;

  return (
    <div className="mt-3 pb-3 sm:mt-5 sm:pb-5">
      <section aria-label="Buod ng kalagayan ng sakahan">
        <article
          className="
            relative overflow-hidden
            rounded-[18px]
            border border-[#D6C8B9]
            bg-white
          "
        >
          {/* DYNAMIC WEATHER PANEL */}
          <div
            className="
              relative isolate flex
              min-h-[142px]
              items-center overflow-hidden
              bg-[#FAF7F1]
              px-4 py-4
              sm:min-h-[175px]
              sm:px-6 sm:py-5
            "
          >
            {/* Weather background image */}
            {weatherBackground && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10"
                style={{
                  backgroundImage: [
                    "linear-gradient(90deg,",
                    "rgba(255,255,255,0.95) 0%,",
                    "rgba(255,255,255,0.90) 25%,",
                    "rgba(255,255,255,0.75) 40%,",
                    "rgba(255,255,255,0.45) 55%,",
                    "rgba(255,255,255,0.15) 75%,",
                    "rgba(255,255,255,0) 100%),",
                    `url("${weatherBackground}")`,
                  ].join(" "),
                  backgroundSize: "cover",
                  backgroundPosition: "center center",
                  backgroundRepeat: "no-repeat",
                }}
              />
            )}

            {/* Weather information */}
            <div
              className="
                relative z-10
                w-[62%] min-w-0
                sm:w-[55%]
              "
            >
              <p
                className="
                  text-[10px] font-semibold
                  uppercase tracking-[0.10em]
                  text-[#756353]
                  sm:text-xs
                "
              >
                Lagay ng Panahon
              </p>

              {hasWeather && weather ? (
                <>
                  {/* Temperature */}
                  <p
                    className="
                      mt-2
                      font-[family-name:var(--font-display)]
                      text-[36px] font-extrabold
                      leading-none tracking-tight
                      tabular-nums
                      text-[#493548]
                      sm:text-[48px]
                    "
                  >
                    {Math.round(weather.temperature)}

                    <span
                      className="
                        align-top text-[23px]
                        sm:text-[30px]
                      "
                    >
                      °C
                    </span>
                  </p>

                  {/* Weather description */}
                  <p
                    className="
                      mt-2 text-[13px]
                      font-medium leading-snug
                      text-[#493548]
                      sm:text-[15px]
                    "
                  >
                    {getWeatherCondition(weather.weatherCode)}
                  </p>
                </>
              ) : (
                <>
                  {/* Unavailable temperature */}
                  <p
                    className="
                      mt-2
                      font-[family-name:var(--font-display)]
                      text-[36px] font-extrabold
                      leading-none text-[#493548]
                      sm:text-[48px]
                    "
                  >
                    —°
                  </p>

                  <p
                    role="status"
                    className="
                      mt-2 text-[12px]
                      leading-snug text-[#756353]
                      sm:text-sm
                    "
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
          </div>

          {/* INTERACTIVE FARM MAP */}
          <div
            className="
              relative isolate
              border-t border-[#E5DCD0]
              bg-[#F1EFEA]
            "
          >
            {/* Existing Leaflet map */}
            <div
              className="
                relative z-0
                h-[190px] w-full
                sm:h-[240px]
                lg:h-[290px]
              "
            >
              <FarmerFarmMap
                barangay={barangay}
                latitude={latitude}
                longitude={longitude}
              />
            </div>

            {/* Compact location box */}
            <div
              className="
                pointer-events-none
                absolute right-2 top-2
                z-[500]
                max-w-[55%]
                rounded-[8px]
                border border-[#D6C8B9]
                bg-white
                px-3 py-1.5
                sm:right-3 sm:top-3
                sm:px-4 sm:py-2
              "
            >
              <p
                className="
                  text-[10px] font-medium
                  leading-tight text-[#756353]
                  sm:text-xs
                "
              >
                Lokasyon
              </p>

              <p
                className="
                  mt-0.5 break-words
                  text-[13px] font-bold
                  leading-tight text-[#392C3D]
                  sm:text-sm
                "
              >
                {location || "Hindi pa nakatala"}
              </p>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}
