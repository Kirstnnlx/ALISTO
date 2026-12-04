import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import FarmerWelcomeSection from "../../components/farmer/FarmerWelcomeSection";
import FarmerDashboardCards from "../../components/farmer/FarmerDashboardCards";
import FarmerReportAction from "../../components/farmer/FarmerReportAction";
import FarmerReportTracker, {
  type TrackerReportStatus,
} from "../../components/farmer/FarmerReportTracker";
import FarmerDashboardStatus from "../../components/farmer/FarmerDashboardStatus";
import AlistoLogo from "../../components/AlistoLogo";
import AlistoLoadingScreen from "../../components/common/AlistoLoadingScreen";
import FarmerAdvisoriesSection from "../../components/farmer/FarmerAdvisoriesSection";

import { getMyProfile } from "../../lib/services/profile";
import {
  getActiveOcvasBulletins,
  getFarmerReports,
  type FarmerReportItem,
  type OcvasBulletinItem,
} from "../../lib/services/farmer";
import { supabase } from "../../lib/supabase";

type DashboardState = "loading" | "ready" | "error" | "empty";

type TrackerLatestReport = {
  title: string;
  status: TrackerReportStatus;
  referenceNo?: string;
  description?: string;
  date?: string;
  updatedAt?: string | null;
  revisitDate?: string | null;
};

function mapReportToTracker(report: FarmerReportItem): TrackerLatestReport {
  const raw = report.rawStatus.toLowerCase();
  let status: TrackerReportStatus = "submitted";

  if (raw === "rejected") {
    status = "rejected";
  } else if (raw === "needs_info") {
    status = "needs_info";
  } else if (raw === "resolved" || raw === "verified" || report.stage === 5) {
    status = "resolved";
  } else if (raw === "under_review" || report.stage >= 2) {
    status = "reviewing";
  }

  return {
    title: report.title,
    status,
    referenceNo: report.referenceNo,
    description: report.description,
    date: report.date,
    updatedAt: report.updatedAt,
    revisitDate: raw === "rejected" ? null : report.expertAssessment?.revisitDate,
  };
}

function getLatestUpdatedReport(
  reports: FarmerReportItem[],
): FarmerReportItem | null {
  if (reports.length === 0) return null;

  return [...reports].sort((a, b) => {
    const timeA = new Date(a.updatedAt || a.date).getTime();
    const timeB = new Date(b.updatedAt || b.date).getTime();
    return timeB - timeA;
  })[0];
}

export default function FarmerDashboardPage() {
  const navigate = useNavigate();

  // FARMER PROFILE
  const [name, setName] = useState<string | null>(null);
  const [barangay, setBarangay] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  // REPORT TRACKER SUMMARY
  const [totalReports, setTotalReports] = useState(0);
  const [hasActiveReport, setHasActiveReport] = useState(false);
  const [latestReport, setLatestReport] = useState<TrackerLatestReport | null>(
    null,
  );

  // OCVAS ADVISORIES
  const [bulletins, setBulletins] = useState<OcvasBulletinItem[]>([]);

  // DASHBOARD STATUS
  const [dashboardState, setDashboardState] =
    useState<DashboardState>("loading");

  const [retryCount, setRetryCount] = useState(0);

  const retryLoading = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  // LOAD FARMER PROFILE, REPORT SUMMARY & LIVE OCVAS ADVISORIES
  useEffect(() => {
    let active = true;
    let farmerBarangay: string | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    async function syncBulletins() {
      const { data: activeBulletins } =
        await getActiveOcvasBulletins(farmerBarangay);
      if (active) {
        setBulletins(activeBulletins);
      }
    }

    function scheduleSync() {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        void syncBulletins();
      }, 300);
    }

    async function loadDashboard() {
      setDashboardState("loading");

      try {
        const [profile, reportsResult] = await Promise.all([
          getMyProfile(),
          getFarmerReports(),
        ]);

        if (!active) return;

        if (!profile) {
          navigate("/login", { replace: true });
          return;
        }

        const fullName = profile.full_name?.trim() || "";
        farmerBarangay = profile.barangay ?? null;

        setName(profile.full_name ?? null);
        setBarangay(farmerBarangay);
        setLatitude(profile.latitude ?? null);
        setLongitude(profile.longitude ?? null);

        const reports = reportsResult.data ?? [];
        setTotalReports(reports.length);
        setHasActiveReport(
          reports.some((r) => {
            const status = r.rawStatus.toLowerCase();
            return status !== "resolved" && status !== "rejected";
          }),
        );

        const featuredReport = getLatestUpdatedReport(reports);

        setLatestReport(
          featuredReport ? mapReportToTracker(featuredReport) : null,
        );

        await syncBulletins();
        if (!active) return;

        setDashboardState(fullName ? "ready" : "empty");
      } catch (error) {
        if (!active) return;

        console.error("Failed to load farmer profile:", error);
        setDashboardState("error");
      }
    }

    void loadDashboard();

    const bulletinChannel = supabase
      .channel("farmer-dashboard-bulletins-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ocvas_bulletins" },
        scheduleSync,
      )
      .subscribe();

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        scheduleSync();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      if (debounceTimer) clearTimeout(debounceTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      void supabase.removeChannel(bulletinChannel);
    };
  }, [navigate, retryCount]);

  if (dashboardState === "loading") {
    return (
      <AlistoLoadingScreen message="Kinukuha ang impormasyon ng iyong sakahan..." />
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFFAF0]">
      {/* FLOATING NAVIGATION */}
      <FarmerNavigation />

      {/* DASHBOARD STATES */}
      {dashboardState === "error" ? (
        <main className="mx-auto max-w-7xl px-5 py-12">
          <FarmerDashboardStatus type="error" onRetry={retryLoading} />
        </main>
      ) : dashboardState === "empty" ? (
        <main className="mx-auto max-w-7xl px-5 py-12">
          <FarmerDashboardStatus type="empty" />
        </main>
      ) : (
        <main>
          {/* SECTION 1: WELCOME HERO & BUBBLE NI MAYA */}
          <FarmerWelcomeSection
            name={name}
            barangay={barangay}
            bulletins={bulletins}
            totalReports={totalReports}
            hasActiveReport={hasActiveReport}
            latestReport={latestReport}
          />
          {/* SECTION 2: PRIMARY SERVICES */}
          <section
            aria-labelledby="farmer-services-title"
            className="
              relative bg-[#FFFAF0]
              px-4 pb-10 pt-8
              sm:px-8 sm:pb-14 sm:pt-12
            "
          >
            <div className="mx-auto max-w-280">
              <div className="mb-5 sm:mb-7">
                <div className="mb-2 flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-0.5 w-6 shrink-0 bg-[#C18C69]"
                  />

                  <span
                    className="
                      text-[10px] font-semibold
                      uppercase tracking-[0.13em]
                      text-[#756353]
                      sm:text-xs
                    "
                  >
                    Pangunahing Serbisyo
                  </span>
                </div>

                <h2
                  id="farmer-services-title"
                  className="
                    font-display
                    text-[clamp(26px,6.5vw,38px)]
                    font-extrabold
                    leading-[1.15]
                    tracking-tight
                    text-[#392C3D]
                  "
                >
                  Para sa Iyong Sakahan
                </h2>
              </div>

              <div
                className="
                  grid grid-cols-1
                  items-stretch gap-4
                  sm:gap-5
                  lg:grid-cols-2 lg:gap-6
                "
              >
                <FarmerReportAction />

                <FarmerReportTracker
                  totalReports={totalReports}
                  latestReport={latestReport}
                />
              </div>
            </div>
          </section>

          {/* SECTION 3: OCVAS ADVISORY CARDS & POPUP READER */}
          <FarmerAdvisoriesSection
            bulletins={bulletins}
            barangay={barangay}
          />

          {/* SECTION 4: WEATHER AND LOCATION */}
          <section
            aria-labelledby="farmer-farm-title"
            className="
              bg-[#FFFAF0]
              px-4 pb-8 pt-5
              sm:px-8 sm:pb-12 sm:pt-8
            "
          >
            <div className="mx-auto max-w-280">
              <div className="mb-5 sm:mb-7">
                <div className="mb-2 flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-0.5 w-6 shrink-0 bg-[#C18C69]"
                  />

                  <span
                    className="
                      text-[10px] font-semibold
                      uppercase tracking-[0.12em]
                      text-[#756353]
                      sm:text-xs
                    "
                  >
                    Impormasyon sa Sakahan
                  </span>
                </div>

                <h2
                  id="farmer-farm-title"
                  className="
                    font-display
                    text-[clamp(24px,6vw,34px)]
                    font-extrabold
                    leading-[1.15]
                    tracking-tight
                    text-[#392C3D]
                  "
                >
                  Panahon at Lokasyon
                </h2>
              </div>

              <FarmerDashboardCards
                barangay={barangay}
                latitude={latitude}
                longitude={longitude}
              />
            </div>
          </section>

          {/* FOOTER */}
          <footer
            className="
              relative isolate overflow-hidden
              bg-[#FFFAF0]
              px-5 pb-28 pt-14
              sm:px-8 sm:pb-16 sm:pt-16
              lg:pb-12
            "
          >
            <div
              aria-hidden="true"
              className="
                pointer-events-none absolute inset-0
                z-0 bg-cover bg-center bg-no-repeat
              "
              style={{
                backgroundImage: "url('/images/backgrounds/footer-bg.jpg')",
                filter: "saturate(0.55) brightness(0.85)",
              }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0"
              style={{
                background:
                  "linear-gradient(to bottom, #FFFAF0 0%, rgba(255,250,240,0.94) 15%, rgba(255,250,240,0.72) 42%, rgba(255,250,240,0.48) 75%, rgba(255,250,240,0.38) 100%)",
              }}
            />

            <div className="relative z-10 mx-auto flex max-w-280 flex-col items-center text-center">
              <AlistoLogo width={160} className="w-37.5 sm:w-43.75" />

              <p className="mt-3 text-[13px] leading-5 text-alisto-primary sm:text-sm">
                Katuwang sa pangangalaga ng iyong sakahan.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
                <span
                  title="Malapit na"
                  className="cursor-default text-[12px] font-medium text-alisto-primary sm:text-[13px]"
                >
                  Tungkol sa ALIS'TO
                </span>

                <span
                  title="Malapit na"
                  className="cursor-default text-[12px] font-medium text-alisto-primary sm:text-[13px]"
                >
                  Makipag-ugnayan
                </span>

                <span
                  title="Malapit na"
                  className="cursor-default text-[12px] font-medium text-alisto-primary sm:text-[13px]"
                >
                  Patakaran sa Privacy
                </span>
              </div>

              <div className="mt-6 h-px w-full max-w-105 bg-[#A66F66]/30" />

              <p className="mt-5 text-[11px] text-alisto-primary">
                © {new Date().getFullYear()} ALIS'TO. Lahat ng karapatan ay
                nakalaan.
              </p>

              <p className="mt-1.5 text-[11px] text-alisto-primary">
                Para sa mga magsasaka ng Lungsod ng Batangas.
              </p>
            </div>
          </footer>
        </main>
      )}
    </div>
  );
}