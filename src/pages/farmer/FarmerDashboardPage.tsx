import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import FarmerDashboardCards from "../../components/farmer/FarmerDashboardCards";
import FarmerReportAction from "../../components/farmer/FarmerReportAction";
import FarmerAdvisoryPreview from "../../components/farmer/FarmerAdvisoryPreview";
import FarmerDashboardStatus from "../../components/farmer/FarmerDashboardStatus";

import { getMyProfile } from "../../lib/services/profile";

type DashboardState = "loading" | "ready" | "error" | "empty";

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

        if (!profile.full_name?.trim()) {
          setDashboardState("empty");
        } else {
          setDashboardState("ready");
        }
      } catch (error) {
        if (!active) return;

        console.error("Failed to load farmer profile:", error);
        setDashboardState("error");
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [navigate, retryCount]);

  return (
    <div className="min-h-screen bg-gray-50">
      <FarmerNavigation />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {dashboardState === "loading" ? (
          <FarmerDashboardStatus type="loading" />
        ) : dashboardState === "error" ? (
          <FarmerDashboardStatus type="error" onRetry={retryLoading} />
        ) : dashboardState === "empty" ? (
          <FarmerDashboardStatus type="empty" />
        ) : (
          <div>
            <h1 className="text-2xl font-semibold text-[#493D50]">
              Kumusta, {name}!
            </h1>

            <p className="mt-2 text-sm text-gray-600">
              Narito ang pangkalahatang impormasyon tungkol sa iyong sakahan.
            </p>

            <FarmerDashboardCards barangay={barangay} />

            <FarmerReportAction />

            <FarmerAdvisoryPreview />
          </div>
        )}
      </main>
    </div>
  );
}
