
// import { useNavigate } from "react-router-dom";
// import { signOut } from "../../lib/services/auth";

// export default function OfficeDashboardPage() {
//   const navigate = useNavigate();

//   async function handleSignOut() {
//     await signOut();
//     navigate("/login", { replace: true });
//   }

//   return (
//     <div className="p-6">
//       <h1 className="text-2xl font-semibold text-[#493D50]">
//         ALIS'TO — Office Dashboard
//       </h1>

//       <p className="mt-2 text-sm text-[#493D50]">
//         Temporary office dashboard for RBAC testing.
//       </p>

//       <button
//         type="button"
//         onClick={handleSignOut}
//         className="mt-4 rounded-full bg-red-400 px-4 py-2 text-sm text-white"
//       >
//         Sign out
//       </button>
//     </div>
//   );
// }


import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Clock,
  CheckCircle2,
  MapPin,
  ArrowRight,
  Users,
  Calendar,
  AlertTriangle,
  Sprout,
  RefreshCw,
  ImageOff,
} from "lucide-react";
import OfficeShell, {
  type OfficeNavKey,
} from "../../components/office/OfficeShell";
import {
  getAllOfficeReports,
  computeOfficeStats,
  buildOutbreakClusters,
  type OfficeReportItem,
  type OutbreakMapCluster,
  type OfficeDashboardStats,
} from "../../lib/services/report";
import {
  getActiveExperts,
  getCurrentStaffProfile,
  type OfficeExpertProfile,
  type CurrentOfficerProfile,
} from "../../lib/services/profile";
import { supabase } from "../../lib/supabase";

const PIN_POSITIONS = [
  { left: "44%", top: "34%" },
  { left: "64%", top: "52%" },
  { left: "31%", top: "66%" },
  { left: "55%", top: "25%" },
  { left: "72%", top: "38%" },
];

interface ExpertWithCaseload extends OfficeExpertProfile {
  activeCases: number;
  dutyStatus: "In Field" | "Available";
}

export default function OfficeDashboardPage() {
  const [activeNav, setActiveNav] = useState<OfficeNavKey>("dashboard");
  const [officer, setOfficer] = useState<CurrentOfficerProfile | null>(null);

  const [reports, setReports] = useState<OfficeReportItem[]>([]);
  const [experts, setExperts] = useState<ExpertWithCaseload[]>([]);
  const [clusters, setClusters] = useState<OutbreakMapCluster[]>([]);
  const [selectedCluster, setSelectedCluster] =
    useState<OutbreakMapCluster | null>(null);
  const [stats, setStats] = useState<OfficeDashboardStats>({
    totalReports: 0,
    pendingTriage: 0,
    verifiedApproved: 0,
    weeklyNew: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const applyDashboardPayload = useCallback(
    (
      fetchedReports: OfficeReportItem[],
      fetchedExperts: OfficeExpertProfile[],
      staffProfile: CurrentOfficerProfile | null
    ) => {
      setOfficer(staffProfile);
      setReports(fetchedReports);
      setStats(computeOfficeStats(fetchedReports));

      const builtClusters = buildOutbreakClusters(fetchedReports);
      setClusters(builtClusters);
      setSelectedCluster((prev) => prev ?? builtClusters[0] ?? null);

      const expertsWithCases: ExpertWithCaseload[] = fetchedExperts.map(
        (exp) => {
          const activeCases = fetchedReports.filter(
            (rep) =>
              rep.assigned_expert_id === exp.id &&
              !["resolved", "closed", "surveillance_logged"].includes(
                rep.status.toLowerCase()
              )
          ).length;

          return {
            ...exp,
            activeCases,
            dutyStatus: activeCases > 0 ? "In Field" : "Available",
          };
        }
      );

      setExperts(expertsWithCases);
    },
    []
  );

  useEffect(() => {
    let ignore = false;

    Promise.all([
      getAllOfficeReports(),
      getActiveExperts(),
      getCurrentStaffProfile(),
    ])
      .then(([fetchedReports, fetchedExperts, staffProfile]) => {
        if (ignore) return;
        applyDashboardPayload(fetchedReports, fetchedExperts, staffProfile);
        setError(null);
      })
      .catch((err: unknown) => {
        if (ignore) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load OCVAS dashboard data."
        );
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [applyDashboardPayload]);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);

    try {
      const [fetchedReports, fetchedExperts, staffProfile] = await Promise.all([
        getAllOfficeReports(),
        getActiveExperts(),
        getCurrentStaffProfile(),
      ]);
      applyDashboardPayload(fetchedReports, fetchedExperts, staffProfile);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load OCVAS dashboard data."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/staff/login";
  };

  const recentReports = reports.slice(0, 3);
  const fulfillmentRate =
    stats.totalReports > 0
      ? Math.round((stats.verifiedApproved / stats.totalReports) * 100)
      : 0;

  return (
    <OfficeShell
      activeNav={activeNav}
      onNavigate={setActiveNav}
      pendingCount={stats.pendingTriage}
      officerName={officer?.full_name || "Engr. Corazon Magpantay"}
      officerTitle={
        officer?.specialization || "OCVAS Supervising Agriculturist"
      }
      onSignOut={handleSignOut}
    >
      {activeNav === "dashboard" ? (
        <div className="space-y-6">
          {/* Page Header */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-alisto-primary">
                OCVAS Command &amp; Resource Dashboard
              </h1>
              <p className="mt-0.5 text-sm text-alisto-muted">
                Overview of Batangas City farmer reports, outbreak zones, field
                experts, and supply dispatches
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={loadDashboard}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-surface-border bg-white px-3.5 py-2.5 text-xs font-semibold text-alisto-primary hover:border-alisto-primary disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveNav("reports")}
                className="inline-flex items-center gap-2 rounded-xl bg-alisto-primary px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-alisto-plum"
              >
                <span>Open Reports Queue ({stats.totalReports})</span>
                <ArrowRight size={14} />
              </button>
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

          {/* TOP + MIDDLE BENTO GRID */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* LEFT 8 COLUMNS: 3 KPI Cards + Outbreak Map Overview */}
            <div className="flex flex-col gap-6 xl:col-span-8">
              {/* 3 Stat Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-alisto-muted">
                        Total Farmer Reports
                      </p>
                      <p className="mt-2 font-display text-3xl font-extrabold text-alisto-primary">
                        {loading
                          ? "—"
                          : String(stats.totalReports).padStart(2, "0")}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-alisto-pill-bg text-alisto-primary">
                      <FileText size={18} />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-alisto-muted">Batangas City</span>
                    <span className="font-semibold text-alisto-leaf">
                      +{stats.weeklyNew} this week
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-alisto-muted">
                        Pending Triage
                      </p>
                      <p className="mt-2 font-display text-3xl font-extrabold text-alisto-terracotta-dark">
                        {loading
                          ? "—"
                          : String(stats.pendingTriage).padStart(2, "0")}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-alisto-terracotta/15 text-alisto-terracotta-dark">
                      <Clock size={18} />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-alisto-muted">
                      Awaiting OCVAS review
                    </span>
                    <span className="font-semibold text-alisto-terracotta-dark">
                      {stats.pendingTriage > 0
                        ? "Action needed"
                        : "All caught up"}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-alisto-muted">
                        Verified &amp; Approved
                      </p>
                      <p className="mt-2 font-display text-3xl font-extrabold text-alisto-leaf">
                        {loading
                          ? "—"
                          : String(stats.verifiedApproved).padStart(2, "0")}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-alisto-leaf/15 text-alisto-leaf">
                      <CheckCircle2 size={18} />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-alisto-muted">
                      Validated reports
                    </span>
                    <span className="font-semibold text-alisto-leaf">
                      {fulfillmentRate}% rate
                    </span>
                  </div>
                </div>
              </div>

              {/* Outbreak Map Overview Card */}
              <div className="flex-1 rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-alisto-primary">
                      Outbreak Map Overview
                    </h2>
                    <p className="text-xs text-alisto-muted">
                      Grouped by Batangas City barangay • Select a marker to
                      inspect
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveNav("map")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-primary/20 bg-white px-3.5 py-2 text-xs font-semibold text-alisto-primary hover:bg-alisto-primary hover:text-white"
                  >
                    <span>View More</span>
                    <ArrowRight size={14} />
                  </button>
                </div>

                {clusters.length === 0 && !loading ? (
                  <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-alisto-surface-border bg-white text-xs text-alisto-muted">
                    No reported barangay clusters yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                    <div className="relative h-64 overflow-hidden rounded-xl border border-alisto-surface-border bg-[#efeae1] md:col-span-7">
                      <svg
                        className="h-full w-full opacity-55"
                        viewBox="0 0 400 260"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M-10 45 Q 130 95, 250 60 T 420 110"
                          stroke="#ffffff"
                          strokeWidth="8"
                        />
                        <path
                          d="M65 -10 Q 110 130, 95 270"
                          stroke="#ffffff"
                          strokeWidth="7"
                        />
                        <path
                          d="M235 -10 Q 210 120, 275 270"
                          stroke="#ffffff"
                          strokeWidth="6"
                        />
                        <path
                          d="M-10 185 Q 170 165, 415 215"
                          stroke="#d5c9b8"
                          strokeWidth="5"
                        />
                        <circle
                          cx="255"
                          cy="135"
                          r="56"
                          fill="#a66f66"
                          fillOpacity="0.14"
                        />
                        <circle
                          cx="176"
                          cy="88"
                          r="46"
                          fill="#d99c65"
                          fillOpacity="0.18"
                        />
                      </svg>

                      <span className="absolute bottom-2.5 left-3 rounded-md bg-white/85 px-2 py-0.5 text-[10px] font-semibold text-alisto-earth backdrop-blur-xs">
                        Batangas City Surveillance Zone
                      </span>

                      {clusters.map((cluster, idx) => {
                        const isSelected = selectedCluster?.id === cluster.id;
                        const pos = PIN_POSITIONS[idx % PIN_POSITIONS.length];
                        return (
                          <button
                            key={cluster.id}
                            type="button"
                            onClick={() => setSelectedCluster(cluster)}
                            style={{ left: pos.left, top: pos.top }}
                            className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                              isSelected
                                ? "z-20 scale-105"
                                : "z-10 hover:scale-105"
                            }`}
                          >
                            <div
                              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left shadow-md ${
                                isSelected
                                  ? "bg-alisto-primary text-white ring-2 ring-alisto-sand"
                                  : "border border-alisto-surface-border bg-white text-alisto-primary"
                              }`}
                            >
                              <MapPin
                                size={14}
                                className={
                                  isSelected
                                    ? "text-alisto-sand"
                                    : "text-alisto-terracotta-dark"
                                }
                              />
                              <div>
                                <div className="text-[10px] leading-none opacity-75">
                                  {cluster.reportCount}{" "}
                                  {cluster.reportCount === 1
                                    ? "report"
                                    : "reports"}
                                </div>
                                <div className="font-display text-xs font-bold leading-tight">
                                  {cluster.barangay}
                                </div>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedCluster && (
                      <div className="flex flex-col justify-between rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 md:col-span-5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-alisto-primary">
                              {selectedCluster.barangay}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                selectedCluster.severity === "Critical"
                                  ? "bg-alisto-danger/10 text-alisto-danger"
                                  : "bg-alisto-amber/20 text-alisto-earth"
                              }`}
                            >
                              {selectedCluster.severity}
                            </span>
                          </div>

                          <p className="mt-1.5 text-xs font-semibold text-alisto-terracotta-dark">
                            {selectedCluster.issue}
                          </p>

                          <dl className="mt-3 space-y-2 border-t border-alisto-surface-border pt-3 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <dt className="flex items-center gap-1.5 text-alisto-muted">
                                <Sprout size={13} />
                                <span>Primary Crop</span>
                              </dt>
                              <dd className="font-semibold text-alisto-text">
                                {selectedCluster.crop}
                              </dd>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <dt className="flex items-center gap-1.5 text-alisto-muted">
                                <MapPin size={13} />
                                <span>GPS</span>
                              </dt>
                              <dd className="font-mono text-[11px] text-alisto-text">
                                {selectedCluster.coords}
                              </dd>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <dt className="flex items-center gap-1.5 text-alisto-muted">
                                <AlertTriangle size={13} />
                                <span>Latest Status</span>
                              </dt>
                              <dd className="font-semibold capitalize text-alisto-leaf">
                                {selectedCluster.status.replace(/_/g, " ")}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveNav("map")}
                          className="mt-4 w-full rounded-xl border border-alisto-surface-border bg-white py-2 text-xs font-semibold text-alisto-primary hover:border-alisto-primary"
                        >
                          Open Full Outbreak Map
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT 4 COLUMNS: Field Experts Roster */}
            <div className="flex flex-col rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs xl:col-span-4">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-alisto-primary">
                    Field Experts Roster
                  </h2>
                  <p className="text-xs text-alisto-muted">
                    Active specialists ({experts.length}) &amp; caseload
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-alisto-pill-bg text-alisto-primary">
                  <Users size={17} />
                </div>
              </div>

              <div className="flex-1 space-y-3.5">
                {experts.length === 0 && !loading ? (
                  <div className="rounded-xl border border-dashed border-alisto-surface-border bg-white p-6 text-center text-xs text-alisto-muted">
                    No active experts found in{" "}
                    <code className="font-mono">profiles</code>.
                  </div>
                ) : (
                  experts.map((expert) => (
                    <div
                      key={expert.id}
                      className="rounded-xl border border-alisto-surface-border bg-white p-4 transition hover:border-alisto-primary/35"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-bold text-alisto-primary">
                            {expert.full_name}
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-alisto-terracotta-dark">
                            {expert.specialization ||
                              "General Agricultural Specialist"}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            expert.activeCases >= 3
                              ? "bg-alisto-amber/20 text-alisto-earth"
                              : "bg-alisto-leaf/15 text-alisto-leaf"
                          }`}
                        >
                          {expert.activeCases}{" "}
                          {expert.activeCases === 1
                            ? "Active Case"
                            : "Active Cases"}
                        </span>
                      </div>

                      {expert.barangay && (
                        <p className="mt-2 text-[11px] text-alisto-muted">
                          <span className="font-semibold text-alisto-text">
                            Base Zone:
                          </span>{" "}
                          {expert.barangay}
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between border-t border-alisto-surface-border pt-2.5 text-[11px]">
                        <span className="flex items-center gap-1.5 font-medium text-alisto-muted">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              expert.dutyStatus === "In Field"
                                ? "bg-alisto-amber"
                                : "bg-alisto-leaf"
                            }`}
                          />
                          {expert.dutyStatus}
                        </span>

                        <button
                          type="button"
                          onClick={() => setActiveNav("reports")}
                          className="font-semibold text-alisto-primary underline-offset-2 hover:underline"
                        >
                          Assign Case →
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM SECTION: Recent Farmer Reports */}
          <div className="rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-alisto-primary">
                  Recent Farmer Reports
                </h2>
                <p className="text-xs text-alisto-muted">
                  Latest field submissions synced from Supabase
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveNav("reports")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-primary/20 bg-white px-3.5 py-2 text-xs font-semibold text-alisto-primary hover:bg-alisto-primary hover:text-white"
              >
                <span>View More Reports</span>
                <ArrowRight size={14} />
              </button>
            </div>

            {recentReports.length === 0 && !loading ? (
              <div className="rounded-xl border border-dashed border-alisto-surface-border bg-white p-8 text-center text-xs text-alisto-muted">
                No farmer reports submitted yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {recentReports.map((report) => {
                  const formattedDate = new Date(
                    report.created_at
                  ).toLocaleDateString("en-PH", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });
                  const severityLabel = report.severity_confirmed
                    ? `✓ ${report.ai_severity}`
                    : `AI • ${report.ai_severity}`;

                  return (
                    <div
                      key={report.id}
                      onClick={() => setActiveNav("reports")}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          setActiveNav("reports");
                        }
                      }}
                      className="flex flex-col justify-between rounded-xl border border-alisto-surface-border bg-white p-4 transition hover:border-alisto-primary/40 hover:shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-[11px] font-bold text-alisto-muted">
                              {report.reference_code}
                            </span>
                            <h3 className="font-display text-sm font-bold text-alisto-primary">
                              {report.crop_type} • {report.barangay}
                            </h3>
                            <p className="text-[11px] text-alisto-muted">
                              Farmer:{" "}
                              <span className="font-medium text-alisto-text">
                                {report.farmer_name}
                              </span>
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              report.ai_severity.toLowerCase() === "critical"
                                ? "bg-alisto-danger/10 text-alisto-danger"
                                : "bg-alisto-amber/20 text-alisto-earth"
                            }`}
                          >
                            {severityLabel}
                          </span>
                        </div>

                        <div className="mt-3 flex items-start gap-3">
                          <p className="line-clamp-3 flex-1 text-xs leading-relaxed text-alisto-text/85">
                            {report.description}
                          </p>
                          {report.photo_url ? (
                            <img
                              src={report.photo_url}
                              alt={`${report.crop_type} in ${report.barangay}`}
                              className="h-14 w-14 shrink-0 rounded-lg border border-alisto-surface-border object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-alisto-surface-border bg-alisto-surface text-alisto-muted">
                              <ImageOff size={16} />
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-alisto-surface-border pt-2.5 text-[11px] text-alisto-muted">
                        <span className="flex items-center gap-1">
                          <Calendar size={12} />
                          {formattedDate}
                        </span>
                        <span className="font-semibold text-alisto-leaf">
                          {report.requested_action}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-alisto-surface-border bg-alisto-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold capitalize text-alisto-primary">
              {activeNav.replace(/-/g, " ")} View
            </h2>
            <button
              type="button"
              onClick={() => setActiveNav("dashboard")}
              className="rounded-xl bg-alisto-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-alisto-plum"
            >
              ← Back to Dashboard
            </button>
          </div>
          <p className="mt-2 text-xs text-alisto-muted">
            Connect your {activeNav} sub-view component here.
          </p>
        </div>
      )}
    </OfficeShell>
  );
}