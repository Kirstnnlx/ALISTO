import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, RefreshCw } from "lucide-react";
import { signOut } from "../../lib/services/auth";
import { supabase } from "../../lib/supabase";
import {
  getAssignedExpertCases,
  type ExpertAssignedCase,
} from "../../lib/services/expert";
import ExpertSidebar, {
  type ExpertNavSection,
} from "../../components/expert/layout/ExpertSidebar";
import AssignedVerificationsView from "../../components/expert/verifications/AssignedVerificationsView";
import FieldScheduleView from "../../components/expert/schedule/FieldScheduleView";

async function fetchExpertWorkspaceData() {
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();

  if (authErr || !user) {
    throw new Error("Unable to verify signed-in Field Expert session.");
  }

  const [{ data: profile }, assignedCases] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, specialization")
      .eq("id", user.id)
      .single(),
    getAssignedExpertCases(user.id),
  ]);

  return {
    expertName: profile?.full_name || "Field Specialist",
    expertRole:
      profile?.specialization || "OCVAS Agricultural Field Verifier",
    cases: assignedCases,
  };
}

export default function ExpertDashboardPage() {
  const navigate = useNavigate();

  const [activeSection, setActiveSection] =
    useState<ExpertNavSection>("verifications");
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [expertName, setExpertName] = useState("Field Specialist");
  const [expertRole, setExpertRole] = useState(
    "OCVAS Agricultural Field Verifier"
  );
  const [cases, setCases] = useState<ExpertAssignedCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const realtimeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;

    fetchExpertWorkspaceData()
      .then((res) => {
        if (!active) return;
        setExpertName(res.expertName);
        setExpertRole(res.expertRole);
        setCases(res.cases);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load assigned verifications."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadWorkspace = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    setError(null);
    try {
      const res = await fetchExpertWorkspaceData();
      setExpertName(res.expertName);
      setExpertRole(res.expertRole);
      setCases(res.cases);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to refresh assigned verifications."
      );
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    return loadWorkspace(false);
  }, [loadWorkspace]);

  // Live Realtime subscription so assigned expert queue updates when OCVAS assigns/updates reports
  useEffect(() => {
    const scheduleSilentSync = () => {
      if (realtimeTimerRef.current !== null) {
        window.clearTimeout(realtimeTimerRef.current);
      }
      realtimeTimerRef.current = window.setTimeout(() => {
        realtimeTimerRef.current = null;
        void loadWorkspace(true);
      }, 400);
    };

    const channel = supabase
      .channel("ocvas-expert-dashboard-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "incident_reports" },
        scheduleSilentSync
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "report_assessments" },
        scheduleSilentSync
      )
      .subscribe();

    return () => {
      if (realtimeTimerRef.current !== null) {
        window.clearTimeout(realtimeTimerRef.current);
      }
      void supabase.removeChannel(channel);
    };
  }, [loadWorkspace]);

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  const activeCasesCount = cases.filter(
    (c) => !["resolved", "rejected"].includes(c.status.toLowerCase())
  ).length;

  return (
    <div className="flex min-h-screen flex-col bg-alisto-surface lg:flex-row print:bg-white">
      <div className="print:hidden">
        <ExpertSidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          assignedCount={activeCasesCount}
          expertName={expertName}
          expertRole={expertRole}
          onSignOut={handleSignOut}
        />
      </div>

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Page Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-alisto-surface-border bg-white px-6 py-4 print:hidden">
          <div>
            <h1 className="font-display text-lg font-bold text-alisto-text">
              {activeSection === "verifications"
                ? "On-Site Field Verification & Resource Endorsement"
                : "Field Verification & 10-Day Revisit Schedule"}
            </h1>
            <p className="mt-0.5 text-xs text-alisto-muted">
              {activeSection === "verifications"
                ? "Validate farmer-reported field conditions on-site, record preventive actions, and schedule +10 day revisits"
                : "Chronological schedule of initial farm inspections and 10-day follow-up revisits"}
            </p>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg px-3 py-2 text-xs font-semibold text-alisto-text hover:bg-alisto-pill-bg disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={refreshing ? "animate-spin" : ""}
            />
            <span>Refresh Queue</span>
          </button>
        </header>

        {/* Page Body */}
        <div className="mx-auto w-full max-w-7xl flex-1 space-y-5 p-6 print:max-w-none print:p-0">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-alisto-danger/30 bg-alisto-danger/10 p-4 text-xs font-medium text-alisto-danger print:hidden"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-alisto-surface-border bg-white py-16 text-xs text-alisto-muted shadow-2xs">
              <Loader2
                size={18}
                className="mr-2 animate-spin text-alisto-primary"
              />
              <span>Loading assigned field verifications...</span>
            </div>
          ) : activeSection === "verifications" ? (
            <AssignedVerificationsView
              key={selectedCaseId ?? "default"}
              cases={cases}
              onRefresh={handleRefresh}
              initialSelectedCaseId={selectedCaseId}
            />
          ) : (
            <FieldScheduleView
              cases={cases}
              expertName={expertName}
              onSelectCase={(report) => {
                setSelectedCaseId(report.id);
                setActiveSection("verifications");
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}