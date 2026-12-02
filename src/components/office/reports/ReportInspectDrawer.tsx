import { useEffect, useRef, useState } from "react";
import { AlertTriangle, X, RefreshCw } from "lucide-react";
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

  // Sync baseline version when selected report changes (avoids setState in useEffect)
  if (!reportId && baselineVersion !== null) {
    setBaselineVersion(null);
  } else if (reportId && baselineVersion?.reportId !== reportId) {
    setBaselineVersion({ reportId, updatedAt: reportUpdatedAt });
  }

  // Fresh read when drawer opens on a report so staff never edit stale list state
  useEffect(() => {
    if (!reportId) return;

    let cancelled = false;
    void onRefreshRef
      .current()
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setRefreshing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reportId]);

  if (!report) return null;

  const hasRemoteUpdate =
    Boolean(baselineVersion) &&
    baselineVersion?.reportId === report.id &&
    Boolean(baselineVersion?.updatedAt) &&
    Boolean(report.updated_at) &&
    baselineVersion?.updatedAt !== report.updated_at;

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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspect-drawer-title"
    >
      {/* Backdrop click to close */}
      <div className="flex-1" onClick={onClose} />

      {/* Slide-Over Panel */}
      <div className="flex h-full w-full max-w-2xl flex-col bg-alisto-cream shadow-2xl">
        {/* Top Header */}
        <div className="border-b border-alisto-surface-border bg-white px-6 pt-5 pb-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-alisto-primary">
                  {report.reference_code}
                </span>

                <span className="rounded-full border border-alisto-terracotta/40 bg-alisto-terracotta/10 px-2.5 py-0.5 text-[11px] font-bold text-alisto-terracotta-dark">
                  {report.severity_confirmed
                    ? `✓ ${report.ai_severity}`
                    : `Unverified AI • ${report.ai_severity}`}
                </span>

                <span className="rounded-full border border-amber-300/70 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold capitalize text-amber-800">
                  {report.status.replace(/_/g, " ")}
                </span>

                <span className="rounded-full border border-alisto-surface-border bg-alisto-surface px-2.5 py-0.5 text-[11px] font-semibold text-alisto-earth">
                  {report.requested_action}
                </span>
              </div>

              <h2
                id="inspect-drawer-title"
                className="mt-2 font-display text-xl font-bold capitalize text-alisto-primary"
              >
                {report.crop_type} — Brgy. {report.barangay}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing}
                title="Sync latest updates"
                aria-label="Refresh report details"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-alisto-surface-border bg-white text-alisto-text hover:bg-alisto-surface disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? "animate-spin" : ""}
                />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close inspection panel"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-alisto-surface-border bg-white text-alisto-text hover:bg-alisto-surface"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {hasRemoteUpdate && (
            <div
              role="status"
              className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0 text-amber-700" />
                <span>
                  Modified by another user while open. Your unsaved edits are
                  preserved, but saving will ask you to sync first.
                </span>
              </div>
              <button
                type="button"
                onClick={handleManualRefresh}
                className="shrink-0 rounded-lg bg-amber-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-900"
              >
                Acknowledge &amp; Sync
              </button>
            </div>
          )}

          {/* 3 Workflow Tabs */}
          <div className="mt-4 flex gap-6">
            {(
              [
                { key: "triage", label: "1. Assessment & Assignment" },
                { key: "validation", label: "2. Field Validation" },
                { key: "dispatch", label: "3. Resolution, Dispatch & PDF" },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`border-b-2 pb-3 text-xs font-bold transition ${
                    active
                      ? "border-[#8b453c] text-alisto-primary"
                      : "border-transparent text-alisto-muted hover:text-alisto-primary"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "triage" && (
            <TriageVerifierTab
              report={report}
              experts={experts}
              officerId={officerId}
              onRefresh={handleManualRefresh}
            />
          )}
          {activeTab === "validation" && (
            <FieldValidationTab
              report={report}
              experts={experts}
              onRefresh={handleManualRefresh}
            />
          )}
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