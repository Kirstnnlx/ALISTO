import { useState, useEffect, useCallback, useRef } from "react";
import { RefreshCw, LayoutDashboard, ChevronRight } from "lucide-react";
import OfficeShell, {
  type OfficeNavKey,
} from "../../components/office/layout/OfficeShell";
import OfficeStatCards from "../../components/office/dashboard/OfficeStatCards";
import OutbreakMapOverview from "../../components/office/dashboard/OutbreakMapOverview";
import FieldExpertsRoster, {
  type ExpertWithCaseload,
} from "../../components/office/dashboard/FieldExpertsList";
import RecentFarmerReportsSection from "../../components/office/dashboard/RecentFarmerReports";
import ReportsQueueView from "../../components/office/reports/ReportsQueueView";
import OutbreakMapView from "../../components/office/outbreak-map/OutbreakMapView";
import WarningsArticlesView from "../../components/office/warnings-articles/WarningsArticlesView";
import AnalyticsView from "../../components/office/analytics/AnalyticsView";
import {
  getAllOfficeReports,
  computeOfficeStats,
  buildOutbreakClusters,
  type OfficeReportItem,
  type OutbreakMapCluster,
  type OfficeDashboardStats,
} from "../../lib/services/office";
import {
  fetchOcvasBulletins,
  generateClusterWarningDraft,
  type BulletinDraftPayload,
  type OcvasBulletin,
} from "../../lib/services/office/bulletins";
import type {
  GeminiClusterInsight,
  SpatialOutbreakCluster,
} from "../../lib/services/office/outbreakClustering";
import {
  getActiveExperts,
  getCurrentStaffProfile,
  type OfficeExpertProfile,
  type CurrentOfficerProfile,
} from "../../lib/services/profile";
import { supabase } from "../../lib/supabase";

export default function OfficeDashboardPage() {
  const [activeNav, setActiveNav] = useState<OfficeNavKey>("dashboard");
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [officer, setOfficer] = useState<CurrentOfficerProfile | null>(null);
  const [pendingBulletinDraft, setPendingBulletinDraft] =
    useState<BulletinDraftPayload | null>(null);

  const [reports, setReports] = useState<OfficeReportItem[]>([]);
  const [bulletins, setBulletins] = useState<OcvasBulletin[]>([]);
  const [experts, setExperts] = useState<ExpertWithCaseload[]>([]);
  const [clusters, setClusters] = useState<OutbreakMapCluster[]>([]);
  const [selectedCluster, setSelectedCluster] =
    useState<OutbreakMapCluster | null>(null);
  const [stats, setStats] = useState<OfficeDashboardStats>({
    totalReports: 0,
    pendingReview: 0,
    verifiedApproved: 0,
    weeklyNew: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const realtimeTimerRef = useRef<number | null>(null);

  const applyDashboardPayload = useCallback(
    (
      fetchedReports: OfficeReportItem[],
      fetchedExperts: OfficeExpertProfile[],
      staffProfile: CurrentOfficerProfile | null,
      fetchedBulletins: OcvasBulletin[],
    ) => {
      setOfficer(staffProfile);
      setReports(fetchedReports);
      setBulletins(fetchedBulletins);
      setStats(computeOfficeStats(fetchedReports));

      const builtClusters = buildOutbreakClusters(fetchedReports);
      setClusters(builtClusters);
      setSelectedCluster((prev) =>
        prev
          ? (builtClusters.find((c) => c.id === prev.id) ??
            builtClusters[0] ??
            null)
          : (builtClusters[0] ?? null),
      );

      setExperts(
        fetchedExperts.map((exp) => {
          const activeCases = fetchedReports.filter(
            (rep) =>
              rep.assigned_expert_id === exp.id &&
              !["resolved", "rejected"].includes(rep.status.toLowerCase()),
          ).length;

          return {
            ...exp,
            activeCases,
            dutyStatus: activeCases > 0 ? "In Field" : "Available",
          };
        }),
      );
    },
    [],
  );

  useEffect(() => {
    let ignore = false;

    Promise.all([
      getAllOfficeReports(),
      getActiveExperts(),
      getCurrentStaffProfile(),
      fetchOcvasBulletins(),
    ])
      .then(
        ([fetchedReports, fetchedExperts, staffProfile, fetchedBulletins]) => {
          if (ignore) return;
          applyDashboardPayload(
            fetchedReports,
            fetchedExperts,
            staffProfile,
            fetchedBulletins,
          );
          setError(null);
        },
      )
      .catch((err: unknown) => {
        if (ignore) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load OCVAS dashboard data.",
        );
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [applyDashboardPayload]);

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);

      try {
        const [fetchedReports, fetchedExperts, staffProfile, fetchedBulletins] =
          await Promise.all([
            getAllOfficeReports(),
            getActiveExperts(),
            getCurrentStaffProfile(),
            fetchOcvasBulletins(),
          ]);
        applyDashboardPayload(
          fetchedReports,
          fetchedExperts,
          staffProfile,
          fetchedBulletins,
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load OCVAS dashboard data.",
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [applyDashboardPayload],
  );

  const handleSilentRefresh = useCallback(() => {
    void loadDashboard(true);
  }, [loadDashboard]);

  // Live Realtime subscription so office queues, bulletins & analytics stay synced across staff sessions
  useEffect(() => {
    const scheduleRefresh = () => {
      if (realtimeTimerRef.current !== null) {
        window.clearTimeout(realtimeTimerRef.current);
      }
      realtimeTimerRef.current = window.setTimeout(() => {
        realtimeTimerRef.current = null;
        handleSilentRefresh();
      }, 400);
    };

    const channel = supabase
      .channel("ocvas-office-dashboard-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "incident_reports" },
        scheduleRefresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "report_assessments" },
        scheduleRefresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ocvas_bulletins" },
        scheduleRefresh,
      )
      .subscribe();

    return () => {
      if (realtimeTimerRef.current !== null) {
        window.clearTimeout(realtimeTimerRef.current);
      }
      void supabase.removeChannel(channel);
    };
  }, [handleSilentRefresh]);

  const handleOpenReport = (reportId: string) => {
    setSelectedReportId(reportId);
    setActiveNav("reports");
  };

  const handleDraftWarningFromCluster = async (
    cluster: SpatialOutbreakCluster,
    insight?: GeminiClusterInsight,
  ) => {
    try {
      const draft = await generateClusterWarningDraft(cluster, insight);
      setPendingBulletinDraft(draft);
      setActiveNav("warnings");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate Early Warning draft from cluster.",
      );
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/staff/login";
  };

  return (
    <OfficeShell
      activeNav={activeNav}
      onNavigate={(nav) => {
        if (nav !== "reports") setSelectedReportId(null);
        setActiveNav(nav);
      }}
      pendingCount={stats.pendingReview}
      officerName={officer?.full_name || "Engr. Corazon Magpantay"}
      officerTitle={
        officer?.specialization || "OCVAS Supervising Agriculturist"
      }
      onSignOut={handleSignOut}
    >
      {activeNav === "dashboard" ? (
        <div className="space-y-6">
          {/* Header */}
          <div className="space-y-2 border-b border-[var(--office-border)] pb-3">
            {/* BREADCRUMB */}
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[color:var(--office-text-secondary)]">
              <LayoutDashboard size={14} strokeWidth={1.8} aria-hidden="true" />

              <span>Workspace</span>

              <ChevronRight size={12} aria-hidden="true" />

              <span className="font-semibold text-[color:var(--office-primary)]">
                Dashboard
              </span>
            </div>

            {/* PAGE TITLE AND ACTIONS */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-[color:var(--office-text)]">
                  Operations Overview
                </h1>

                <p className="mt-0.5 text-[12px] leading-normal text-[color:var(--office-text-secondary)]">
                  Monitor farmer reports, outbreak zones, field experts, and
                  resource dispatches.
                </p>
              </div>

              {/* DASHBOARD ACTIONS */}
              <div className="flex shrink-0 items-center gap-2.5 print:hidden">
                <button
                  type="button"
                  onClick={() => void loadDashboard(false)}
                  disabled={loading}
                  aria-busy={loading}
                  className="group inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--office-border)] bg-[var(--office-surface)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className={`text-[color:var(--office-primary)] ${
                      loading
                        ? "animate-spin motion-reduce:animate-none"
                        : "transition-transform duration-300 motion-safe:group-hover:rotate-45"
                    }`}
                  />

                  <span>{loading ? "Refreshing..." : "Refresh"}</span>
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-alisto-danger/25 bg-alisto-danger/10 p-3.5 text-xs font-medium text-alisto-danger"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
            <div className="flex min-w-0 flex-col gap-4 xl:col-span-8">
              <OfficeStatCards stats={stats} loading={loading} />

              <OutbreakMapOverview
                clusters={clusters}
                selectedCluster={selectedCluster}
                onSelectCluster={setSelectedCluster}
                onViewMore={() => setActiveNav("map")}
                loading={loading}
                reports={reports}
              />
            </div>

            <div className="relative min-h-0 min-w-0 xl:col-span-4">
              <FieldExpertsRoster
                experts={experts}
                loading={loading}
                onAssignCase={() => {
                  setSelectedReportId(null);
                  setActiveNav("reports");
                }}
              />
            </div>
          </div>

          {/* Bottom Recent Reports Section */}
          <RecentFarmerReportsSection
            reports={reports}
            loading={loading}
            onViewMore={() => {
              setSelectedReportId(null);
              setActiveNav("reports");
            }}
            onSelectReport={handleOpenReport}
          />
        </div>
      ) : activeNav === "reports" ? (
        <ReportsQueueView
          reports={reports}
          experts={experts}
          officerId={officer?.id}
          initialReportId={selectedReportId}
          onRefresh={() => loadDashboard(false)}
        />
      ) : activeNav === "map" ? (
        <OutbreakMapView
          reports={reports}
          loading={loading}
          onRefreshReports={() => void loadDashboard(false)}
          onSilentRefreshReports={handleSilentRefresh}
          onSelectReportForDrawer={(report) => handleOpenReport(report.id)}
          onDraftWarningFromCluster={(cluster, insight) =>
            void handleDraftWarningFromCluster(cluster, insight)
          }
        />
      ) : activeNav === "warnings" ? (
        <WarningsArticlesView
          currentUserId={officer?.id ?? ""}
          currentUserName={officer?.full_name || "Engr. Corazon Magpantay"}
          initialDraft={pendingBulletinDraft}
          onConsumeInitialDraft={() => setPendingBulletinDraft(null)}
        />
      ) : (
        <AnalyticsView
          reports={reports}
          bulletins={bulletins}
          loading={loading}
          error={error}
          onDraftWarningForCluster={(cluster) =>
            void handleDraftWarningFromCluster(cluster)
          }
        />
      )}
    </OfficeShell>
  );
}
