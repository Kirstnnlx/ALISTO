import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, RefreshCw, ChevronRight, CircleAlert } from "lucide-react";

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

import "../../components/expert/layout/ExpertTheme.css";

/* =========================================
   FETCH EXPERT WORKSPACE DATA
========================================= */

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

    expertRole: profile?.specialization || "OCVAS Agricultural Field Verifier",

    cases: assignedCases,
  };
}

/* =========================================
   EXPERT DASHBOARD PAGE
========================================= */

export default function ExpertDashboardPage() {
  const navigate = useNavigate();

  /* DARK MODE */

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("expert-theme") === "dark";
  });

  useEffect(() => {
    localStorage.setItem("expert-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  /* WORKSPACE STATE */

  const [activeSection, setActiveSection] =
    useState<ExpertNavSection>("verifications");

  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  const [expertName, setExpertName] = useState("Field Specialist");

  const [expertRole, setExpertRole] = useState(
    "OCVAS Agricultural Field Verifier",
  );

  const [cases, setCases] = useState<ExpertAssignedCase[]>([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const realtimeTimerRef = useRef<number | null>(null);

  /* =========================================
     INITIAL WORKSPACE LOADING
  ========================================= */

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
            : "Failed to load assigned verifications.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  /* =========================================
     REFRESH WORKSPACE
  ========================================= */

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
          : "Failed to refresh assigned verifications.",
      );
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    return loadWorkspace(false);
  }, [loadWorkspace]);

  /* =========================================
     REALTIME WORKSPACE SUBSCRIPTION
  ========================================= */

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
        {
          event: "*",
          schema: "public",
          table: "incident_reports",
        },
        scheduleSilentSync,
      )

      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "report_assessments",
        },
        scheduleSilentSync,
      )

      .subscribe();

    return () => {
      if (realtimeTimerRef.current !== null) {
        window.clearTimeout(realtimeTimerRef.current);
      }

      void supabase.removeChannel(channel);
    };
  }, [loadWorkspace]);

  /* =========================================
     SIGN OUT
  ========================================= */

  async function handleSignOut() {
    await signOut();

    navigate("/login", {
      replace: true,
    });
  }

  /* =========================================
     ACTIVE CASE COUNT
  ========================================= */

  const activeCasesCount = cases.filter(
    (c) => !["resolved", "rejected"].includes(c.status.toLowerCase()),
  ).length;

  const isVerifications = activeSection === "verifications";

  /* =========================================
     WORKSPACE LAYOUT
  ========================================= */

  return (
    <div
      className="expert-theme flex min-h-screen flex-col lg:flex-row print:bg-white"
      data-theme={darkMode ? "dark" : "light"}
    >
      {/* EXPERT SIDEBAR */}

      <div className="shrink-0 lg:sticky lg:top-0 lg:h-screen print:hidden">
        <ExpertSidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          assignedCount={activeCasesCount}
          expertName={expertName}
          expertRole={expertRole}
          onSignOut={handleSignOut}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        />
      </div>

      {/* MAIN WORKSPACE */}

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto w-full max-w-[1800px] flex-1 space-y-4 px-4 py-4 sm:px-5 lg:px-6 lg:py-5 print:max-w-none print:p-0">
          {/* PAGE HEADER */}

          <header className="space-y-2 border-b border-[var(--expert-border)] pb-3 print:hidden">
            {/* WORKSPACE BREADCRUMB */}

            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[color:var(--expert-text-secondary)]">
              <span>Workspace</span>

              <ChevronRight size={12} strokeWidth={1.8} aria-hidden="true" />

              <span className="font-semibold text-[color:var(--expert-text)]">
                {isVerifications ? "Assigned Verifications" : "Field Schedule"}
              </span>
            </div>

            {/* PAGE TITLE AND ACTION */}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-[color:var(--expert-text)]">
                  {isVerifications
                    ? "On-Site Field Verification & Resource Endorsement"
                    : "Field Verification & 10-Day Revisit Schedule"}
                </h1>

                <p className="mt-0.5 text-[12px] leading-normal text-[color:var(--expert-text-secondary)]">
                  {isVerifications
                    ? "Validate farmer-reported field conditions on-site, record preventive actions, and schedule +10 day revisits"
                    : "Chronological schedule of initial farm inspections and 10-day follow-up revisits"}
                </p>
              </div>

              {/* REFRESH QUEUE BUTTON */}

              <button
                type="button"
                disabled={refreshing}
                onClick={() => void handleRefresh()}
                className="group inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--expert-border)] bg-[var(--expert-surface)] px-3 py-1.5 font-semibold text-[color:var(--expert-text)] transition-colors hover:border-[var(--expert-primary)] hover:bg-[var(--expert-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  fontSize: "12px",
                  lineHeight: "18px",
                }}
              >
                <RefreshCw
                  size={14}
                  strokeWidth={1.8}
                  className={refreshing ? "animate-spin" : ""}
                  aria-hidden="true"
                />

                <span>Refresh Queue</span>
              </button>
            </div>
          </header>

          {/* WORKSPACE ERROR NOTICE */}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[8px] border border-[var(--expert-danger-border)] bg-[var(--expert-danger-bg)] p-3.5 text-[12px] font-medium leading-relaxed text-[color:var(--expert-danger)] print:hidden"
            >
              <CircleAlert
                size={17}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />

              <span>{error}</span>
            </div>
          )}

          {/* WORKSPACE CONTENT */}

          {loading ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 rounded-[10px] border border-[var(--expert-border-strong)] bg-[var(--expert-surface)] py-16 text-[12px] text-[color:var(--expert-text-secondary)]"
            >
              <Loader2
                size={19}
                strokeWidth={2}
                className="animate-spin text-[color:var(--expert-primary)]"
                aria-hidden="true"
              />

              <span>Loading assigned field verifications...</span>
            </div>
          ) : isVerifications ? (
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
