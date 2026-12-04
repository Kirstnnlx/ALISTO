import { useEffect, useRef, useState } from "react";
import { AlertTriangle, X, RefreshCw, ShieldCheck, Cpu } from "lucide-react";

import type { OfficeReportItem } from "../../../lib/services/office";
import type { ExpertWithCaseload } from "../dashboard/FieldExpertsList";

import TriageVerifierTab from "./Assessment&AssignmentTab";
import FieldValidationTab from "./FieldValidationTab";
import ResourceDispatchTab from "./ResolutionDispatchTab";

type DrawerTab = "triage" | "validation" | "dispatch";

interface ReportInspectDrawerProps {
  report: OfficeReportItem | null;
  experts: ExpertWithCaseload[];
  officerId?: string;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

/* =========================================
   SHARED BADGE STYLING
========================================= */

const badgeClass =
  "inline-flex items-center gap-1 whitespace-nowrap rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold";

/* =========================================
   SEVERITY COLORS
========================================= */

function getSeverityBadgeClass(severity: string) {
  switch (severity.toLowerCase()) {
    case "critical":
      return "border-[var(--office-danger)] bg-[var(--office-danger-bg)] text-[color:var(--office-danger)]";

    case "high":
      return "border-[#B45D28] bg-[#B45D28]/10 text-[color:var(--office-text)]";

    case "moderate":
      return "border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]";

    case "low":
      return "border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text-secondary)]";

    default:
      return "border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text-secondary)]";
  }
}

/* =========================================
   REPORT STATUS COLORS
========================================= */

function getStatusBadgeClass(status: string) {
  switch (status.toLowerCase()) {
    case "pending":
    case "needs_info":
      return "border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]";

    case "under_review":
      return "border-[var(--office-info)] bg-[var(--office-info-bg)] text-[color:var(--office-info)]";

    case "verified":
      return "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]";

    case "resolved":
      return "border-[#24634B] bg-[#24634B] text-white";

    case "rejected":
      return "border-[var(--office-danger)] bg-[var(--office-danger-bg)] text-[color:var(--office-danger)]";

    default:
      return "border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text-secondary)]";
  }
}

/* =========================================
   HEADER ACTION BUTTONS
========================================= */

const headerButtonClass =
  "inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50";

/* =========================================
   REPORT INSPECTION DRAWER
========================================= */

export default function ReportInspectDrawer({
  report,
  experts,
  officerId,
  onClose,
  onRefresh,
}: ReportInspectDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>("triage");

  const [refreshing, setRefreshing] = useState(false);

  const [baselineVersion, setBaselineVersion] = useState<{
    reportId: string;
    updatedAt: string | null;
  } | null>(null);

  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const reportId = report?.id ?? null;
  const reportUpdatedAt = report?.updated_at ?? null;

  /* SYNC BASELINE VERSION */

  if (!reportId && baselineVersion !== null) {
    setBaselineVersion(null);
  } else if (reportId && baselineVersion?.reportId !== reportId) {
    setBaselineVersion({
      reportId,
      updatedAt: reportUpdatedAt,
    });
  }

  /* REFRESH WHEN DRAWER OPENS */

  useEffect(() => {
    if (!reportId) return;

    let cancelled = false;

    void onRefreshRef
      .current()
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setRefreshing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reportId]);

  if (!report) return null;

  /* REMOTE UPDATE DETECTION */

  const hasRemoteUpdate =
    Boolean(baselineVersion) &&
    baselineVersion?.reportId === report.id &&
    Boolean(baselineVersion?.updatedAt) &&
    Boolean(report.updated_at) &&
    baselineVersion?.updatedAt !== report.updated_at;

  /* MANUAL REFRESH */

  const handleManualRefresh = async () => {
    setRefreshing(true);

    try {
      await onRefresh();

      setBaselineVersion({
        reportId: report.id,
        updatedAt: report.updated_at ?? null,
      });
    } finally {
      setRefreshing(false);
    }
  };

  /* WORKFLOW TABS */

  const workflowTabs = [
    {
      key: "triage",
      label: "1. Assessment & Assignment",
    },
    {
      key: "validation",
      label: "2. Field Validation",
    },
    {
      key: "dispatch",
      label: "3. Resolution, Dispatch & PDF",
    },
  ] as const;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspect-drawer-title"
    >
      {/* BACKDROP */}

      <div className="flex-1" onClick={onClose} />

      {/* =========================================
          SLIDE-OVER PANEL
      ========================================= */}

      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text)] shadow-2xl">
        {/* =========================================
            TOP HEADER
        ========================================= */}

        <div className="shrink-0 border-b border-[var(--office-border-strong)] bg-[var(--office-surface)] px-5 pt-4 pb-3 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            {/* REPORT DETAILS */}

            <div className="min-w-0 flex-1">
              {/* REPORT BADGES */}

              <div className="flex flex-wrap items-center gap-1.5">
                {/* REFERENCE CODE */}

                <span className="mr-0.5 font-mono text-xs font-bold text-[color:var(--office-text)]">
                  {report.reference_code}
                </span>

                {/* AI VERIFICATION STATUS */}

                <span
                  className={`${badgeClass} ${
                    report.severity_confirmed
                      ? "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]"
                      : "border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]"
                  }`}
                >
                  {report.severity_confirmed ? (
                    <ShieldCheck size={12} strokeWidth={1.8} />
                  ) : (
                    <Cpu size={12} strokeWidth={1.8} />
                  )}

                  {report.severity_confirmed
                    ? "OCVAS Confirmed"
                    : "Unverified AI"}
                </span>

                {/* SEVERITY LEVEL */}

                <span
                  className={`${badgeClass} capitalize ${getSeverityBadgeClass(
                    report.ai_severity,
                  )}`}
                >
                  {report.ai_severity}
                </span>

                {/* REPORT STATUS */}

                <span
                  className={`${badgeClass} capitalize ${getStatusBadgeClass(
                    report.status,
                  )}`}
                >
                  {report.status.replace(/_/g, " ")}
                </span>

                {/* REPORT PURPOSE */}

                <span
                  className={`${badgeClass} max-w-full whitespace-normal border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text-secondary)]`}
                >
                  {report.requested_action}
                </span>
              </div>

              {/* REPORT TITLE */}

              <h2
                id="inspect-drawer-title"
                className="mt-2 font-display text-[24px] font-extrabold leading-tight tracking-tight capitalize text-[color:var(--office-text)]"
              >
                {report.crop_type} — Brgy. {report.barangay}
              </h2>
            </div>

            {/* HEADER ACTIONS */}

            <div className="flex shrink-0 items-center gap-1.5">
              {/* REFRESH */}

              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing}
                title="Sync latest updates"
                aria-label="Refresh report details"
                className={headerButtonClass}
              >
                <RefreshCw
                  size={15}
                  strokeWidth={1.8}
                  className={refreshing ? "animate-spin" : ""}
                />
              </button>

              {/* CLOSE */}

              <button
                type="button"
                onClick={onClose}
                title="Close inspection panel"
                aria-label="Close inspection panel"
                className={`${headerButtonClass} hover:border-[var(--office-danger)] hover:text-[color:var(--office-danger)]`}
              >
                <X size={16} strokeWidth={1.8} />
              </button>
            </div>
          </div>

          {/* =========================================
              REMOTE UPDATE WARNING
          ========================================= */}

          {hasRemoteUpdate && (
            <div
              role="status"
              className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--office-warning)] bg-[var(--office-warning-bg)] px-3 py-2 text-xs text-[color:var(--office-text)]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <AlertTriangle
                  size={15}
                  className="mt-0.5 shrink-0 text-[color:var(--office-warning)]"
                />

                <span className="leading-relaxed">
                  Modified by another user while open. Your unsaved edits are
                  preserved, but saving will ask you to sync first.
                </span>
              </div>

              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing}
                className="shrink-0 cursor-pointer rounded-md bg-[#986921] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#80561B] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Acknowledge &amp; Sync
              </button>
            </div>
          )}

          {/* =========================================
              THREE WORKFLOW TABS
          ========================================= */}

          <div
            className="mt-3 flex flex-nowrap items-center gap-1.5 overflow-x-auto"
            role="group"
            aria-label="Report inspection workflow"
          >
            {workflowTabs.map((tab) => {
              const active = activeTab === tab.key;

              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border px-2 py-1 text-[10px] font-semibold leading-tight transition-colors ${
                    active
                      ? "border-[#24343D] bg-[#24343D] text-white"
                      : "border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text-secondary)] hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)] hover:text-[color:var(--office-text)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================
            SCROLLABLE TAB BODY
        ========================================= */}

        <div
          className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--office-surface) 94%, var(--office-text) 6%)",
          }}
        >
          {/* ASSESSMENT & ASSIGNMENT */}

          {activeTab === "triage" && (
            <TriageVerifierTab
              report={report}
              experts={experts}
              officerId={officerId}
              onRefresh={handleManualRefresh}
            />
          )}

          {/* FIELD VALIDATION */}

          {activeTab === "validation" && (
            <FieldValidationTab
              report={report}
              experts={experts}
              onRefresh={handleManualRefresh}
            />
          )}

          {/* RESOLUTION, DISPATCH & PDF */}

          {activeTab === "dispatch" && (
            <ResourceDispatchTab
              report={report}
              experts={experts}
              officerId={officerId}
              onRefresh={handleManualRefresh}
            />
          )}
        </div>
      </div>
    </div>
  );
}
