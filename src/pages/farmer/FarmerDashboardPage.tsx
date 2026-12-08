import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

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
    revisitDate:
      raw === "rejected" ? null : report.expertAssessment?.revisitDate,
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
          <FarmerAdvisoriesSection bulletins={bulletins} barangay={barangay} />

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

          <footer
            className="
              relative isolate overflow-hidden
              bg-[#FFFAF0]
              px-5 pb-24 pt-9
              sm:px-8 sm:pb-12 sm:pt-12
              lg:pb-10
            "
          >
            {/* Agricultural background */}
            <div
              aria-hidden="true"
              className="
                pointer-events-none absolute inset-0
                z-0 bg-cover bg-center bg-no-repeat
              "
              style={{
                backgroundImage: "url('/images/backgrounds/footer-bg.jpg')",
                filter: "saturate(0.65) brightness(0.90)",
              }}
            />

            {/* Soft background overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0"
              style={{
                background:
                  "linear-gradient(to bottom, #FFFAF0 0%, rgba(255,250,240,0.92) 20%, rgba(255,250,240,0.72) 55%, rgba(255,250,240,0.55) 100%)",
              }}
            />

            {/* Footer content */}
            <div
              className="
                relative z-10 mx-auto flex
                max-w-280 flex-col items-center text-center
              "
            >
              {/* OCVAS and ALIS'TO logos */}
              <div className="flex items-center justify-center gap-3">
                {/* OCVAS logo */}
                <div className="relative flex h-12 w-[56px] shrink-0 items-center justify-center overflow-hidden sm:h-14 sm:w-[65px]">
                  <img
                    src="/images/office/OCVAS-logo.png"
                    alt="OCVAS"
                    className="absolute left-1/2 top-1/2 w-[92px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain sm:w-[106px]"
                  />
                </div>

                {/* Vertical divider */}
                <div
                  aria-hidden="true"
                  className="h-9 w-px shrink-0 bg-[#B5A591]"
                />

                {/* ALIS'TO logo */}
                <AlistoLogo width={160} className="w-[145px] sm:w-[175px]" />
              </div>

              {/* Tagline */}
              <p
                className="
                  mt-3 text-[13px] leading-relaxed
                  text-alisto-primary sm:text-sm
                "
              >
                Katuwang sa pangangalaga ng iyong sakahan.
              </p>

              {/* Shared privacy policy */}
              <Link
                to="/privacy"
                className="
                  mt-4 inline-flex items-center justify-center
                  gap-1.5 rounded-md px-2 py-2
                  text-[12px] font-semibold
                  text-[#493D50]
                  underline underline-offset-4
                  transition-colors duration-200
                  hover:text-[#8A4F46]
                  focus-visible:outline-2
                  focus-visible:outline-offset-2
                  focus-visible:outline-[#493D50]
                  sm:text-[13px]
                "
              >
                <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
                Patakaran sa Privacy
              </Link>

              {/* Divider */}
              <div
                className="
                  mt-4 h-px w-full max-w-105
                  bg-[#A66F66]/35
                "
              />

              {/* Copyright */}
              <p
                className="
                  mt-4 text-[11px] leading-relaxed
                  text-[#665B49]
                "
              >
                © {new Date().getFullYear()} ALIS'TO. Lahat ng karapatan ay
                nakalaan.
              </p>

              <p className="mt-1 text-[11px] text-[#665B49]">
                Para sa mga magsasaka ng Lungsod ng Batangas.
              </p>
            </div>
          </footer>
        </main>
      )}
    </div>
  );
}
