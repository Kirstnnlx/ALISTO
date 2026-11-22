
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import FarmerWelcomeSection from "../../components/farmer/FarmerWelcomeSection";
import FarmerDashboardCards from "../../components/farmer/FarmerDashboardCards";
import FarmerReportAction from "../../components/farmer/FarmerReportAction";
import FarmerReportTracker from "../../components/farmer/FarmerReportTracker";
import FarmerDashboardStatus from "../../components/farmer/FarmerDashboardStatus";
import AlistoLogo from "../../components/AlistoLogo";

// Shared ALIS'TO loading screen
import AuthLoadingScreen from "../../components/auth/AuthLoadingScreen";

import { getMyProfile } from "../../lib/services/profile";

type DashboardState = "loading" | "ready" | "error" | "empty";

export default function FarmerDashboardPage() {
  const navigate = useNavigate();

  // FARMER PROFILE
  const [name, setName] = useState<string | null>(null);
  const [barangay, setBarangay] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  // DASHBOARD STATUS
  const [dashboardState, setDashboardState] =
    useState<DashboardState>("loading");

  const [retryCount, setRetryCount] = useState(0);

  const retryLoading = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  // LOAD FARMER PROFILE
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setDashboardState("loading");

      try {
        const profile = await getMyProfile();

        if (!active) return;

        if (!profile) {
          navigate("/login", { replace: true });
          return;
        }

        setName(profile.full_name ?? null);
        setBarangay(profile.barangay ?? null);
        setLatitude(profile.latitude ?? null);
        setLongitude(profile.longitude ?? null);

        setDashboardState(
          profile.full_name?.trim() ? "ready" : "empty"
        );
      } catch (error) {
        if (!active) return;

        console.error("Failed to load farmer profile:", error);
        setDashboardState("error");
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [navigate, retryCount]);

  // OFFICIAL FULL-SCREEN ALIS'TO LOADING
  if (dashboardState === "loading") {
    return (
      <AuthLoadingScreen message="Kinukuha ang impormasyon ng iyong sakahan..." />
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFF8EC]">
      {/* FLOATING NAVIGATION */}
      <FarmerNavigation />

      {/* DASHBOARD STATES */}
      {dashboardState === "error" ? (
        <main className="mx-auto max-w-7xl px-5 py-12">
          <FarmerDashboardStatus
            type="error"
            onRetry={retryLoading}
          />
        </main>
      ) : dashboardState === "empty" ? (
        <main className="mx-auto max-w-7xl px-5 py-12">
          <FarmerDashboardStatus type="empty" />
        </main>
      ) : (
        <main>
          {/* SECTION 1: WELCOME HERO */}
          <FarmerWelcomeSection
            name={name}
            barangay={barangay}
          />

          {/* SECTION 2: REPORTING */}
          <section
            aria-labelledby="farmer-services-title"
            className="relative bg-gradient-to-b from-[#FFF9EE] via-[#FFF2D9] to-[#FFF0CE] px-5 pb-14 pt-8 sm:px-8 sm:pb-16 sm:pt-10"
          >
            <div className="mx-auto max-w-[1120px]">
              <div className="mb-5 max-w-[650px] sm:mb-7">
                <div className="mb-2 flex items-center gap-2.5">
                  <span className="h-[2px] w-7 shrink-0 bg-[#A66F66]" />

                  <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#92774F] sm:text-xs">
                    Pangunahing Serbisyo
                  </span>
                </div>

                <h2
                  id="farmer-services-title"
                  className="font-[family-name:var(--font-display)] text-[clamp(25px,6.5vw,42px)] font-extrabold leading-[1.12] tracking-tight text-[#493D50]"
                >
                  Para sa Iyong Sakahan
                </h2>

                <p className="mt-2 max-w-[540px] text-[13px] leading-[1.6] text-[#795D44] sm:mt-3 sm:text-base">
                  Mag-ulat ng problema, humingi ng tulong, at
                  subaybayan ang iyong mga ulat.
                </p>
              </div>

              <div className="grid grid-cols-2 items-start gap-1.5 sm:gap-3 lg:gap-4">
                <FarmerReportAction />
                <FarmerReportTracker />
              </div>
            </div>
          </section>

          {/* SECTION 3: WEATHER AND LOCATION */}
          <section
            aria-labelledby="farmer-farm-title"
            className="bg-gradient-to-b from-[#FFF0CE] via-[#FFF6E5] to-[#FFF8EC] px-5 pb-6 pt-10 sm:px-8 sm:pb-10 sm:pt-14"
          >
            <div className="mx-auto max-w-[1120px]">
              <div className="mb-5 sm:mb-7">
                <div className="mb-2 flex items-center gap-2.5">
                  <span className="h-[2px] w-7 shrink-0 bg-[#A66F66]" />

                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#92774F] sm:text-xs">
                    Impormasyon sa Sakahan
                  </span>
                </div>

                <h2
                  id="farmer-farm-title"
                  className="font-[family-name:var(--font-display)] text-[clamp(24px,6vw,34px)] font-extrabold leading-[1.15] tracking-tight text-[#493D50]"
                >
                  Panahon at Lokasyon
                </h2>

                <p className="mt-2 text-[13px] leading-5 text-[#665B49] sm:text-sm">
                  Tingnan ang panahon at lokasyon ng iyong
                  sakahan.
                </p>
              </div>

              <FarmerDashboardCards
                barangay={barangay}
                latitude={latitude}
                longitude={longitude}
              />
            </div>
          </section>

          {/* FOOTER */}
          <footer className="relative isolate overflow-hidden bg-[#FFF8EC] px-5 pb-28 pt-14 sm:px-8 sm:pb-16 sm:pt-16 lg:pb-12">
            {/* Background image */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage:
                  "url('/images/backgrounds/footer-bg.jpg')",
                filter: "saturate(0.55) brightness(0.85)",
              }}
            />

            {/* Cream fade */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0"
              style={{
                background:
                  "linear-gradient(to bottom, #FFF8EC 0%, rgba(255,248,236,0.94) 15%, rgba(255,248,236,0.72) 42%, rgba(255,248,236,0.48) 75%, rgba(255,248,236,0.38) 100%)",
              }}
            />

            {/* Footer content */}
            <div className="relative z-10 mx-auto flex max-w-[1120px] flex-col items-center text-center">
              <AlistoLogo
                width={160}
                className="w-[150px] sm:w-[175px]"
              />

              <p className="mt-3 text-[13px] leading-5 text-[#493D50] sm:text-sm">
                Katuwang sa pangangalaga ng iyong sakahan.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
                <span
                  title="Malapit na"
                  className="cursor-default text-[12px] font-medium text-[#493D50] sm:text-[13px]"
                >
                  Tungkol sa ALIS'TO
                </span>

                <span
                  title="Malapit na"
                  className="cursor-default text-[12px] font-medium text-[#493D50] sm:text-[13px]"
                >
                  Makipag-ugnayan
                </span>

                <span
                  title="Malapit na"
                  className="cursor-default text-[12px] font-medium text-[#493D50] sm:text-[13px]"
                >
                  Patakaran sa Privacy
                </span>
              </div>

              <div className="mt-6 h-px w-full max-w-[420px] bg-[#A66F66]/30" />

              <p className="mt-5 text-[11px] text-[#493D50]">
                © {new Date().getFullYear()} ALIS'TO.
                Lahat ng karapatan ay nakalaan.
              </p>

              <p className="mt-1.5 text-[11px] text-[#493D50]">
                Para sa mga magsasaka ng Lungsod ng Batangas.
              </p>
            </div>
          </footer>
        </main>
      )}
    </div>
  );
}
