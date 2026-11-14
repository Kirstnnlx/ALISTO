
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import FarmerWelcomeSection from "../../components/farmer/FarmerWelcomeSection";
import FarmerDashboardCards from "../../components/farmer/FarmerDashboardCards";
import FarmerReportAction from "../../components/farmer/FarmerReportAction";
import FarmerReportTracker from "../../components/farmer/FarmerReportTracker";
import FarmerDashboardStatus from "../../components/farmer/FarmerDashboardStatus";

import { getMyProfile } from "../../lib/services/profile";

type DashboardState = "loading" | "ready" | "error" | "empty";

type SectionWaveProps = {
  color: string;
  className?: string;
};

function SectionWave({
  color,
  className = "",
}: SectionWaveProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 110"
      preserveAspectRatio="none"
      fill="currentColor"
      className={`block h-[55px] w-full sm:h-[85px] ${className}`}
      style={{ color }}
    >
      <path d="M0 30C170 85 290 5 465 34C640 63 775 105 960 55C1150 5 1290 70 1440 25V110H0Z" />
    </svg>
  );
}

export default function FarmerDashboardPage() {
  const navigate = useNavigate();

  const [name, setName] = useState<string | null>(null);
  const [barangay, setBarangay] = useState<string | null>(null);

  const [dashboardState, setDashboardState] =
    useState<DashboardState>("loading");

  const [retryCount, setRetryCount] = useState(0);

  const retryLoading = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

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

        setDashboardState(
          profile.full_name?.trim() ? "ready" : "empty"
        );
      } catch (error) {
        if (!active) return;

        console.error(
          "Failed to load farmer profile:",
          error
        );

        setDashboardState("error");
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [navigate, retryCount]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFF8EC]">
      {/* Floating navigation */}
      <FarmerNavigation />

      {dashboardState === "loading" ? (
        <main className="mx-auto max-w-7xl px-5 py-12">
          <FarmerDashboardStatus type="loading" />
        </main>
      ) : dashboardState === "error" ? (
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
        <main className="pb-24 md:pb-0">
          {/* SECTION 1: WELCOME HERO */}
          <FarmerWelcomeSection
            name={name}
            barangay={barangay}
          />

          {/* SECTION 2: REPORTING */}
          <section
            aria-labelledby="farmer-services-title"
            className="relative bg-[#FFF8EC] px-5 pb-14 pt-8 sm:px-8 sm:pb-16 sm:pt-10"
          >
            {/* Narrower, centered reporting section */}
            <div className="mx-auto max-w-[1120px]">
              {/* Section heading */}
              <div className="mb-7">
                <div className="mb-3 flex items-center gap-3">
                  <span className="h-[2px] w-8 bg-[#A66F66]" />

                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8A795E]">
                    Pangunahing Serbisyo
                  </p>
                </div>

                <h2
                  id="farmer-services-title"
                  className="font-[family-name:var(--font-display)] text-[27px] font-extrabold leading-tight tracking-tight text-[#493D50] sm:text-[34px]"
                >
                  Protektahan ang Iyong Sakahan
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#665B49] sm:text-base">
                  Mag-ulat ng peste o sakit sa iyong
                  pananim at subaybayan ang progreso
                  ng iyong mga ulat.
                </p>
              </div>

              {/* Two balanced cards */}
              <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2 lg:gap-6">
                <FarmerReportAction />
                <FarmerReportTracker />
              </div>
            </div>
          </section>

          {/* WAVE: CREAM TO SAGE */}
          <div className="bg-[#FFF8EC]">
            <SectionWave color="#F1F2E1" />
          </div>

          {/* SECTION 3: FARM INFORMATION */}
          <section
            aria-labelledby="farmer-farm-title"
            className="bg-[#F1F2E1] px-5 pb-16 pt-6 sm:px-8 sm:pb-20"
          >
            <div className="mx-auto max-w-[1350px]">
              <div className="mb-2">
                <div className="mb-3 flex items-center gap-3">
                  <span className="h-[2px] w-8 bg-[#A2A77B]" />

                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#78885D]">
                    Impormasyon sa Sakahan
                  </p>
                </div>

                <h2
                  id="farmer-farm-title"
                  className="font-[family-name:var(--font-display)] text-[27px] font-extrabold leading-tight text-[#493D50] sm:text-[34px]"
                >
                  Kalagayan ng Iyong Sakahan
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#665B49]">
                  Alamin ang lagay ng panahon,
                  lokasyon, mga posibleng banta,
                  at mahahalagang impormasyon
                  tungkol sa iyong mga pananim.
                </p>
              </div>

              <FarmerDashboardCards barangay={barangay} />
            </div>
          </section>

          {/* WAVE: SAGE TO GREEN */}
          <div className="bg-[#F1F2E1]">
            <SectionWave color="#E8EDCE" />
          </div>

          {/* FOOTER */}
          <footer className="bg-[#E8EDCE] px-5 pb-10 pt-5 text-center">
            <div className="mx-auto max-w-[1120px]">
              <div className="flex items-center justify-center gap-2">
                <svg
                  width="27"
                  height="27"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#71874F"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 22v-8" />
                  <path d="M12 14C6 14 4 10 4 6c5 0 8 2 8 8Z" />
                  <path d="M12 14c0-6 3-8 8-8 0 4-2 8-8 8Z" />
                </svg>

                <p className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[#493D50]">
                  ALIS'TO
                </p>
              </div>

              <p className="mt-2 text-sm text-[#665B49]">
                Katuwang sa pangangalaga ng iyong sakahan.
              </p>

              <div className="mx-auto mt-5 h-px max-w-[350px] bg-[#C9D4B2]" />

              <p className="mt-4 text-xs text-[#7A806C]">
                ALIS'TO — Agricultural Monitoring
                and Reporting System
              </p>
            </div>
          </footer>
        </main>
      )}
    </div>
  );
}
